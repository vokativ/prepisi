# Wall-clock, CPU, GPU and hardware performance of a conversion

Question: where does the time go between the click on "Prepiši" and a converted page, which
levers could shorten it or stop it blocking the page, and which are worth their complexity?
No file under `src/` was changed. Everything below was measured on a frozen copy of `main`
at `d8a05c7` (1.1.0 candidate); the prototypes that produced the "after" numbers live in
git-ignored scratch (`research/cache/perf/`).

**Update: `main` has since moved to `d36b4b3`** (packed dialect table, no dialect files in script-only
tabs, no retained converted output in `content.js`). Nothing was re-measured on it. What that changes:
- Section 3 lever "skip comtext/lexicon/dialect-data for script-only" and the packed table are now
  in `main`: the 46 ms injection saving and the lexicon parse cost (41 ms of the 91 ms evaluate in 1.1)
  should already be gone for script-only tabs, and shrunk for dialect tabs [INFERENCE: the memory note
  measured injection 97 -> 67 ms for the packed table]. Ranked option 3 is therefore done; the JSON-string
  lexicon idea is obsolete.
- `content.js` no longer keeps `lastOutput` text (a fingerprint instead) and Restore walks the document: the
  per-node `renderNode` and the observer's `nodeValue === lastOutput` early-out discussed in 4.3 now work on
  a fingerprint; the pass structure measured here is otherwise the same. The converter hot spots
  (`separatedDigraphIndexes`, `latinToCyrillic`, `addStructural`, `protectedTermRanges`, and the
  `highlight.css` injection) were not part of that commit as far as its description says, so ranked
  options 1, 2 and the size-gated slicing still apply, while the dialect profile rows
  (`GROUPS`/`INDEX` build, `convertDialectLatin` Map lookups) describe the pre-packed table and will differ.

## Summary

1. **Time is almost entirely JavaScript in the converter, not the DOM.** On the 205 KB / 605-node
   news page, script-only (Latin to Cyrillic) apply takes about 0.5-0.7 s and dialect apply
   about 0.3-0.4 s in Chrome. Of that, writing `nodeValue` is about 2-3 % of the *optimised*
   cost (23 ms for 6,163 nodes), layout/paint after the write is 20-40 ms, injection
   (parse + run of the eight files) is 70-100 ms, GC is 5 %.
2. **Four hot spots explain the CPU**, all in `converter.js` / `content.js`: 18 regex literals
   re-created per Latin word in `separatedDigraphIndexes`; per-character `slice` +
   `toLocaleLowerCase("sr")` in `latinToCyrillic`; five structural regexes (with unguarded
   lookahead patterns) run on every text node; and a per-node rebuild of the protected-term
   list. Fixing them (about 100 changed lines, no behaviour change) cuts apply CPU by
   **4.0-5.1x (Chrome script-only), 2.4-3.2x (Chrome dialect), 2.3-4.3x (Firefox)** and the 2 MB page
   from 4.8 s to 0.94 s. Output is byte-identical to `main` on 306,929 conversions and the 136
   existing converter/content/homograph/loanword/capital-exonym tests pass.
3. **A one-shot apply is a single long task** (0.4-0.8 s on the 205 KB page, 4.5-8 s on a 2 MB
   page) and nothing is painted until it ends. Time-slicing with viewport-first ordering gives
   a converted first screen in **13-30 ms** and caps input delay at **20-60 ms**, but total
   time rises **+29-45 %** (+60-70 % with the optimised converter) because every frame between slices costs about 40 ms on a 2 MB page.
   Which yield primitive is used matters enormously (see 4.1); `setTimeout` makes a
   *hidden* tab 85-100x slower.
4. Everything heavier (Web Workers, offscreen document, WebAssembly, SharedArrayBuffer, GPU,
   V8 code cache, per-word memo) is either unavailable to a content script, blocked by page
   CSP, or buys little after item 2. Details and sources in sections 5-7.
5. Two cheap side findings: `insertCSS("highlight.css")` forces a **full-document style
   recalculation even when highlighting is off** (139 ms and +126 ms of latency on a page with
   30k elements); and the script-only path loads **46 ms of lexicon/dialect code it never uses**
   (injection 69 ms -> 23 ms).

Recommended order (section 8): converter hot paths, CSS only when highlighting, skip dialect
data for script-only, and only then a size-gated viewport-first sliced pass as a safety net.

## Method

- **Machine:** AMD Ryzen 9 3900XT, 12 logical cores, Linux 7.0, shared with other agents (load
  average 3-4 during some runs, about 1 during the quiet ones). **Absolute times of the same build
  varied by up to 1.4x between sessions** (e.g. baseline 205 KB script-only apply: 692, 501, 626 ms).
  Ratios therefore come only from runs where variants were measured interleaved in one
  session (the A/B in section 2.2, the micro-bench, the chunking runs, each with its own baseline).
- **Browsers:** Chrome 158.0.8127.107 headless (`--headless=new`, software GL / SwiftShader),
  driven by `scripts/lib/browser-drivers.mjs` (CDP over a pipe, temp profile, never the owner's
  Chrome on 9222), one browser at a time. Firefox 162.0 headless via the same driver (WebDriver BiDi,
  temp profile in the snap-visible directory).
- **Frozen build:** `git worktree add /tmp/prepisi-perf d8a05c7`, `node scripts/build-extension.mjs
  chromium firefox --build-root=/tmp/prepisi-perf-build`. Both removed at the end.
- **Flow measured** = what `popup.js` does: `insertCSS(highlight.css)`, `executeScript({files:[8 files]})`,
  `executeScript({func: apply(settings)})`, issued from the options page with `activeTab` granted by
  `Extensions.triggerAction`, on a fresh tab per run (run 0 of each series discarded as warm-up,
  medians reported).
- **Pages** (`research/cache/perf/pages/`):

  | Page | Size | Text nodes converted | Shape |
  |---|---:|---:|---|
  | `p205` | 205 KB | 605 | the readiness-review news page: 15 sentences repeated, ekavian+ijekavian |
  | `p2m` | 2.0 MB | 6,163 | same generator, 10x |
  | `pfrag` | 1.5 MB | 30,834 (61,670 text nodes incl. whitespace) | 10k `<li><a>..</a> <span>..</span> <em>..</em></li>`: menu/link-list shape, many tiny nodes |
  | `zipf205`, `zipf2m` | 210 KB, 2.1 MB | 563, 5,655 | words sampled from the real srLex/hrLex frequency distribution (type/token 0.35 and 0.15), so word repetition is realistic rather than 15 repeated sentences |
  | `pdyn` | 5 KB + feed | 20 -> 420+ paragraphs | appends paragraphs in bursts or rewrites one text node every 16 ms |
  | `pcsp` | tiny | 1 | `Content-Security-Policy: worker-src 'none'` |

- **Instruments:** `Performance.getMetrics` deltas (ScriptDuration, V8CompileDuration, Layout/RecalcStyle
  durations, TaskDuration); **CDP trace** (`devtools.timeline`, `v8`, `disabled-by-default-v8.compile`,
  `cc`, `viz`, `gpu`) for per-file compile/run and per-frame rendering; **CDP `Profiler`** (100 us sampling)
  for self/inclusive time per function; in-page probes for rAF gaps, `MessageChannel` ping gaps, input
  delay (`pointerdown` `timeStamp` vs handler time, real CDP mouse events) and time-to-viewport (a
  `MutationObserver` in the main world). `PerformanceObserver("longtask")` was *not* used for long tasks: in
  these runs it missed the isolated-world task on the small page and saw 207 ms of a 6.9 s task on the large
  one; trace `RunTask` durations are used instead.
- **Parity of the prototypes:** every optimised converter variant was run against the frozen
  converter on 43,847 texts (all text nodes of the five pages plus 23 edge strings: URLs, e-mails, product
  names, Cyrillic input, q/w/x/y names, ch/sh/th names, `nj/dž` prefix cases, Turkish dotted I, ...) x 7
  option sets (cyrillic, three dialects, `localizeCapitals:false`, latin+custom terms, cyrillic+custom terms) =
  **306,929 comparisons, 0 mismatches** (`parity.cjs`; JSON of `convertTextDetailed` compared). The 136 tests of
  `converter`, `content`, `homograph-guard`, `loanword-spellings` and `capital-exonyms` pass with the final
  variant's `converter.js` + `content.js` dropped into a copy of the repo.
- **Not measured:** real GPUs (headless uses software GL), Firefox CPU profile or trace (no equivalent
  driver), Safari, low-end/mobile hardware, battery drain, memory of the optimised variants except the
  JS-heap delta below.

## 1. Where the wall time goes (frozen `main`, Chrome)

### 1.1 Click to converted page, 205 KB page (trace, one run each)

| Step | Script-only (`cyr`) | Dialect (`ijek`) | Notes |
|---|---:|---:|---|
| `insertCSS(highlight.css)` | 1-7 ms | 1-7 ms | triggers a full style recalculation (section 1.4) |
| `executeScript(files)`: IPC + dispatch | about 12 ms | about 12 ms | `RunTask` 103 ms vs 91 ms of script evaluation |
| ...parse+compile of the 8 files | 49 ms | 53 ms | **41 ms of it is `lexicon-pairs.js`** (1.2 MB of array literals) |
| ...run top-level code of the 8 files | 32 ms | 38 ms | company-names 9.5, converter 10.5, capital-exonyms 6.1, loanword 5.5, lexicon 4.7 |
| `apply()`: one synchronous task | **765 ms** | **423 ms** | GC inside it: 48 ms / 15 ms (Scavenges only) |
| ...first dialect conversion builds `GROUPS`/`INDEX` | - | about 20 ms | profile: `build` 11.6 + closure 5.8 + `GROUPS` getter 2.2 |
| next frame: style + layout + prepaint + paint + commit | 39 ms (layout 30) | 20 ms (layout 14) | one frame, runs *after* the task ends |
| **Click to painted** | about 0.9 s | about 0.55 s | quiet-machine A/B flow totals are 0.58 s and 0.38 s before the final frame (section 2.2) |

Per-file injection (p205 `ijek` trace; EvaluateScript ms = compile + run):

| File | KB | ms | compile | run |
|---|---:|---:|---:|---:|
| `generated/company-names.js` | 21 | 10.3 | 0.8 | 9.5 |
| `generated/comtext-pairs.js` | 34 | 2.5 | 2.1 | 0.3 |
| `generated/lexicon-pairs.js` | 1,223 | **45.6** | **40.8** | 4.7 |
| `dialect-data.js` | 23 | 1.3 | 1.0 | 0.2 |
| `capital-exonyms.js` | 67 | 7.9 | 1.8 | 6.1 |
| `loanword-spellings.js` | 11 | 6.6 | 1.1 | 5.5 |
| `converter.js` | 66 | 15.7 | 5.1 | 10.5 |
| `content.js` | 7 | 0.7 | 0.5 | 0.2 |
| **Total** | 1,452 | **90.6** | 52.8 | 37.5 |

Remembered sites pay this injection on **every page load** (registered content scripts, top frame only,
`document_idle`), apply or not.

### 1.2 CPU profile of `apply()` (CDP Profiler, baseline converter)

Share of the sampled main-thread time inside `apply` (self/inclusive from the profile; total in ms):

| Function (inclusive) | p205 cyr (890) | p205 ijek (457) | p2m ijek (2,886) | pfrag cyr (2,771) |
|---|---:|---:|---:|---:|
| `convertTextDetailed` | 751 (84 %) | 391 (86 %) | 2,633 (91 %) | 2,270 (82 %) |
| `findProtectedRanges` | 321 (36 %) | 284 (62 %) | 2,140 (74 %) | 1,247 (45 %) |
| ...`addStructural` (5 regexes per node) | 227 (26 %) | 220 (48 %) | 1,794 (62 %) | 425 (15 %) |
| ...`protectedTermRanges` | 32 | 32 | 203 | **692 (25 %)** |
| ...`findForeignNamePhrases` | 29 | 26 | 132 | 54 |
| `convertUnprotectedTextDetailed` | 426 (48 %) | 103 (22 %) | 472 (16 %) | 1,005 (36 %) |
| ...`latinToCyrillic` | **386 (43 %)** | - | - | 896 (32 %) |
| ......`separatedDigraphIndexes` | **172 (19 %)** | - | - | 331 (12 %) |
| ...`convertDialectLatin` | - | 71 (16 %) | 247 (9 %) | 3 |
| `isEligible` (two `closest()` per node) | 6 | 5 | 23 | 83 (3 %) |
| `renderNode` + `walk` self | 17 | 4+ | 22+ | 94 |
| GC | 48 (5 %) | 20 (4 %) | 47 (2 %) | 45 (2 %) |
| native `(program)` incl. `nodeValue` writes | 55 (6 %) | - | 146 (5 %) | 259 (9 %) |

Reading it: the engine's own `RegExp:` rows are small (the two lookahead-heavy structural patterns are
27-32 and 16-18 ms on p205, 173 and 140 ms on p2m) but `addStructural` self time is 165-1,419 ms: the rest is
per-node pattern execution, `matchAll` iterators and match objects. That cost vanishes when each pattern is guarded by a
linear necessary-condition test (section 2), so it is per-node execution, not rare matches; and per-node fixed overhead
(pfrag: protected-term list rebuilt, sorted and lower-cased for each of 30,834 nodes) is 25 % of a page of
small nodes. Per node the baseline costs 0.8-1.1 ms (p205 cyr), 0.5-0.75 ms (p205 ijek), 0.08 ms (pfrag), i.e. about
**2.6-3.6 us per character** script-only and 1.5-2.0 us dialect; a 30 KB article therefore takes roughly 0.1 s.

### 1.3 Scale: where it stops being fine (baseline, trace `RunTask`)

| Page / target | Apply task | GC in it | Frame after (layout + prepaint) | Long tasks > 50 ms |
|---|---:|---:|---:|---|
| p205 cyr | 765 ms | 48 | 39 ms (30 + 7) | inject 91, apply 765 |
| p205 ijek | 423 | 15 | 20 (14 + 4) | 103, 423 |
| p2m cyr (6,163 nodes) | **7,456** | 299 | **353 (279 + 68)** | 100, 7,457, 353 |
| p2m ijek | 3,590 | 119 | 167 (118 + 41) | 95, 3,590, 167 |
| pfrag cyr (30,834 nodes) | 4,006 | 199 | **594 (355 + 211 + 36 paint)** | 248 (CSS style recalc frame), 84, 4,007, 594 |
| zipf2m cyr | 6,892 | 303 | 373 (298 + 69) | 93, 6,893, 373 |

The page does not paint, scroll or react to input for the length of the task (measured: a real click
sent during a 7 s apply was handled up to **7,025 ms** late; max rAF gap 7.6 s). Layout after the write grows with page size and
changed nodes (14 ms on 205 KB ijek, 30 ms cyr; 118 ms on 2 MB ijek, 279 ms cyr; 355 ms on pfrag); paint is 1-5 ms; **GPU/compositor work is
negligible** (GPU process `VizCompositorThread` busy 54 ms over the whole 205 KB run, compositor thread 58 ms;
with the caveat that this is software GL).

### 1.4 The CSS injection

`insertCSS(highlight.css)` is issued on every apply (after a `removeCSS`), and registered with every
remembered site, but the file only styles `::highlight(prepisi-dialect-change)`. A new author stylesheet
invalidates style for the whole document. Measured (cyr, baseline, 5 runs each after warm-up, interleaved; `inject` includes
the wait for that recalculation):

| Page | style recalc with CSS | without | `inject` step with / without |
|---|---:|---:|---:|
| p205 (1k elements) | 2 ms | 0 | 69 / 72 ms |
| p2m (6k `<p>`) | 16 ms | 0 | 73 / 70 ms |
| pfrag (30k elements) | **139 ms** | 0 | **199 / 73 ms** |

## 2. What the optimised converter looks like (prototype, `o2-all.diff`)

All changes keep output identical (parity above):

| # | Change | Why it is equivalent |
|---|---|---|
| a | `separatedDigraphIndexes`: hoist the 18 regex literals to module constants, return early unless the word contains `nj` or `dž` | every pattern needs one of those two substrings; `matchAll` clones a global regex, so sharing is safe |
| b | `latinToCyrillic`: `toLowerCase()` once per word instead of `toLocaleLowerCase("sr")` per character, no `slice` unless the char is `n/l/d`, precomputed upper-case table | `sr` has no special casing; the word is already restricted to `BSH_LATIN_WORD_RE` letters |
| c | `findProtectedRanges`: hoist the 5 structural regexes, guard each with a linear necessary-condition test: `/:\/\/\|www\.\|@/iu`, `/\p{N}/u`, `/\p{Ll}\p{Lu}/u`, `/[QWXYqwxy]/u`, `/ch\|sh\|th\|ph\|ck\|tz\|sz\|cz\|gy\|[CSTP]h/u` | skipped patterns could not have matched |
| d | `protectedTermRanges`: cache the sorted, lower-cased term list (key `""` when only the defaults are present), `toLowerCase` for the text | list depends only on the term set |
| e | `convertDialectLatin`: `toLowerCase()` | same as b |
| f | `content.js` `isEligible`: cache the parent-level verdict (`closest(EXCLUDED_SELECTOR)` + `lang`) in a per-apply / per-observer-batch `WeakMap` | siblings share one parent; cache is reset at each apply and each mutation batch |

### 2.1 First pass in a fresh renderer, in-page micro-benchmark (ms, median of 3 fresh tabs)

Main-world, `convertTextDetailed` over every text node, no DOM writes. "first" = the first pass
(what a user gets); `v-all` = a+b+c+d; `wc` = additionally a per-word memo (50k-entry cap).

| Variant | p205 cyr | p205 ijek | zipf205 cyr | zipf205 ijek |
|---|---:|---:|---:|---:|
| baseline | 655 | 364 | 732 | 403 |
| a only | 543 | (386, noise) | 552 | (404, noise) |
| a + b | 326 | (376, noise) | 350 | (399, noise) |
| c + d only | 463 | 180 | 473 | 144 |
| memo only | 325 | 332 | 554 | 432 |
| **a + b + c + d** | **125** | **161** | **146** | **194** |
| a-d + memo | 97 | 128 | 140 | 200 |

The memo adds at most 10 % to a first pass on text with a realistic vocabulary (zipf: 146 -> 140,
194 -> 200), costs memory, and needs invalidation; not worth it.

### 2.2 End to end, real extension, interleaved A/B (quiet machine; medians of 6; ms)

`css`/`inject`/`apply` are the three steps of the flow; "total" is the sum measured in the options page.

| Page | Target | Baseline apply | `v-all` apply | `o2-all` apply | Speed-up (o2) | Baseline total | o2 total |
|---|---|---:|---:|---:|---:|---:|---:|
| p205 | cyr | 501 | 114 | 124 | **4.0x** | 584 | 209 |
| p205 | ijek | 293 | 121 | 111 | 2.6x | 375 | 194 |
| zipf205 | cyr | 510 | 127 | 126 | 4.0x | 591 | 209 |
| zipf205 | ijek | 314 | 140 | 130 | 2.4x | 395 | 217 |
| pfrag | cyr | 2,389 | 571 | 564 | **4.2x** | 2,592 | 802 |
| pfrag | ijek | 1,616 | 539 | 500 | 3.2x | 1,829 | 730 |
| p2m | cyr | 4,803 | 983 | 935 | **5.1x** | 4,890 | 1,019 |
| p2m | ijek | 2,662 | 933 | 831 | 3.2x | 2,756 | 921 |

(Non-interleaved sessions on a busier host gave up to 7.3x on p2m cyr because the baseline ran slower there; the interleaved figures are the reference.)
Residual hot spots of the optimised build: `convertDialectLatin` (196 ms of 1,096 on p2m ijek: three Map
lookups per word), `findForeignNamePhrases` (100 ms), `addStructural` (135 ms), `isHomographKeptForContext` (54 ms);
`nodeValue` writes about 23 ms per 6,163 nodes. JS heap growth during the flow on p2m cyr fell from 39 to
25 MB (less garbage). The minimum of the whole click-to-painted path on the 205 KB page is now about
**0.2 s** (injection 75 ms + apply 110-125 ms + one frame about 20-35 ms).

### 2.3 Firefox 162 (same prototype, same driver; ms, median)

| Page | Target | Baseline apply | `o2` apply | Speed-up | Inject (base / o2) |
|---|---|---:|---:|---:|---|
| p205 | cyr | 404 | 112 | 3.6x | 81 / 78 |
| p205 | ijek | 276 | 122 | 2.3x | 75 / 76 |
| p2m | cyr | 3,439 | 803 | 4.3x | 77 / 75 |
| p2m | ijek | 2,403 | 724 | 3.3x | 73 / 76 |

Firefox's unoptimised converter is 5-20 % faster than Chrome's here; the hot spots are the same
code, so the gain carries over. Firefox has no equivalent of the trace/profile used above in this setup,
so its per-phase split is [INFERENCE] by analogy.

## 3. Injection cost levers (Chrome, baseline, p205 / p2m / pfrag medians of 5)

| Change | `inject` step | Page effect |
|---|---:|---|
| baseline (8 files, CSS) | 69-73 ms (pfrag 199 incl. style recalc) | |
| skip `comtext-pairs.js`, `lexicon-pairs.js`, `dialect-data.js` for script-only | **23-24 ms (-46..-49 ms)**; p2m 37 ms with CSS | `apply` unchanged (the converter falls back to its legacy table, unused for script-only) |
| JSON-in-a-string for the two lexicon arrays (`JSON.parse('...')`) | file 29.5 -> **16.3 ms** (compile + run, median of 7 fresh renderers) | -13 ms for dialect tabs; V8's `JSON.parse` fast path, [v8.dev "Cost of JavaScript"](https://v8.dev/blog/cost-of-javascript-2019) |
| packed table (the memory-footprint prototype) | 97 -> 67 ms (from `MEMORY_FOOTPRINT.md`, not re-measured) | also -4.4 MB heap |
| code caching | not available to content scripts (section 7) | |

## 4. Making conversion non-blocking

All runs: p2m (6,163 nodes), script-only, page scrolled to mid-height so "viewport" is a real
subset; baseline converter unless stated. "To first change" / "to viewport done" are times from the
start of `apply` until the first / last visible text node changed; input delay is the worst of 5-18 real CDP
clicks sent during the run. Prototype = `content.js` walks with a `TreeWalker`, converts for a time budget,
yields, repeats; "vp-first" starts at the text node under `caretPositionFromPoint(w/2, 4)` and wraps
to the top afterwards. The observer is disconnected during the pass in the prototype (a shipped version must
keep it connected, see 4.3).

### 4.1 Yield primitive and slice budget

Quiet-machine run (sync baseline 4,720 ms):

| Variant | Total apply | Max rAF gap | Input delay (max) | To first change | To viewport done | Page `MessageChannel` ping, max gap |
|---|---:|---:|---:|---:|---:|---:|
| synchronous (today) | 4,720 | 4,991 | **4,352** | 4,719 | 4,719 | blocked |
| vp-first, `scheduler.yield()`, 8 ms | 6,204 (**+31 %**) | 128 | 20 | 13 | 29 | **6,204** (page tasks starve) |
| vp-first, `MessageChannel` yield, **50 ms** | 6,081-6,595 (**+29-40 %**) | 79-83 | 55-60 | 13-19 | 28-33 | **83** |
| vp-first, `MessageChannel`, 16 ms | 8,562 (+81 %) | 75 | 47 | 13 | 47 | - |

Earlier, noisier run (sync baseline 8,585 ms, same ordering): `scheduler.yield()` 8 ms +45 %, document-order
`yield` (not viewport-first) **6.7 s to first change**, `scheduler.postTask` user-visible 8 ms 47.7 s (**5.5x**), `MessageChannel` 8 ms 47.8 s,
`setTimeout(0)` 47.1 s, `requestIdleCallback` 51.7 s, `postTask` background 35.6 s; `isInputPending()`-driven
50 ms slices behaved like `scheduler.yield()` (12.7 s). With the optimised converter (sync 1,842 ms):
`yield` 8 ms 3,078 ms (+67 %), `yield` 50 ms 3,009 ms with 95 ms input delay.

**Why slicing costs time, quantified:** a trace of the 8 ms `scheduler.yield()` run shows 91 frames costing
**4.1 s in total** (45 ms each: PrePaint 19, Layout 18, Paint 5); the 16 ms `MessageChannel` run has
472 frames costing **18.5 s** (39 ms each). A frame after any text change costs time proportional to the *page*
(PrePaint and the layout walk touch every node), not to the nodes changed. Total time is therefore about
`work + frames x (page-size dependent cost)`; the one-shot version pays that cost once (353 ms on p2m).
So the slice length must be chosen against the frame cost, and the number of frames kept to roughly one per
50-130 ms.

**Why the primitive matters** (MDN, [scheduler.yield](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield)):
`scheduler.yield()` continuations go to the *front* of their priority queue, so rendering and input are served
but same-priority page tasks (timers, `postMessage`, fetch callbacks) wait until the whole pass finishes
(measured: ping gap = full run). A `MessageChannel` / `postTask` continuation is FIFO with page tasks (ping gap
83 ms) but gives the renderer a frame opportunity after every slice. `postTask({priority:"background"})` is only
run when nothing else is pending: 35.6 s on the 2 MB page here, and starved indefinitely (> 3 min) with a busy
page task loop.

### 4.2 Hidden tabs (remembered sites load in background tabs too)

p205 script-only, target tab hidden behind a foreground tab (`visibilityState = hidden`), 2 runs:

| Variant | Apply |
|---|---:|
| synchronous | 931 / 971 ms |
| `scheduler.yield()` 8 ms | 977 / 993 |
| `MessageChannel` 8 ms | 1,082 / 1,017 |
| `postTask` background | 729 / 734 |
| `requestIdleCallback` | 4,443 / 4,427 (4.6x) |
| **`setTimeout(0)`** | **93,063 / 77,464 (80-100x)** |

Chrome aligns background timers to 1 per second and applies a time budget after 10 s hidden
([Chrome background-tab and timer-throttling docs](https://developer.chrome.com/blog/timer-throttling-in-chrome-88),
[background_tabs](https://developer.chrome.com/blog/background_tabs)). `setTimeout` (the documented fallback
for Safari / old browsers) must not be the yield used in a content script; use `MessageChannel`.

### 4.3 Dynamic pages and the MutationObserver

`pdyn.html` after apply (cyr); "script" = renderer `ScriptDuration` over the feed (control = same page, no
extension):

| Feed | Control | Baseline | `o2-all` | Max rAF gap (base / o2) |
|---|---:|---:|---:|---|
| 20 bursts x 20 paragraphs (every 100 ms; ~130 KB new text) | 4 ms | 331 ms (0.8 ms/paragraph) | 71 ms | 26 / 18 ms |
| 8 bursts x 100 paragraphs (every 250 ms) | 4 | **666 ms (83 ms per burst task)** | 146 | **101** / 29 ms |
| one text node rewritten every 16 ms, 250 times | 7 | 104 (0.4 ms each) | 47 | 18 / 17 |

The observer callback runs in the same task as the page's DOM write, so a burst of more than about 60
paragraphs becomes a long task with the baseline converter and none with the optimised one. Coalescing
(deduplicating nodes per animation frame) can only help when the page rewrites the same node several times
per frame; with one write per frame the cost is one conversion per frame regardless. I did not prototype it
(estimate: nothing on these feeds). Two code facts that matter for any sliced design: `trackedNodes`/
`lastOutput` growth on churning pages is covered in `MEMORY_FOOTPRINT.md`; and in the observer, a
`characterData` record produced by the script's own write is re-rendered once more (`renderNode` has no
`nodeValue === lastOutput` early-out), so keeping the observer connected during a sliced pass would double the
work unless that check is added.

## 5. Hardware and off-main-thread options

### 5.1 Web Worker (Chrome, optimised converter inside the worker, p2m = 6,163 nodes, 1.97 M chars)

| Workers | Spawn + load | Convert (slowest worker) | Round trip | Main-thread cost: `postMessage` + write |
|---|---:|---:|---:|---:|
| none (main thread) | - | 930 ms | - | 930 + 23 ms (blocked) |
| 1 | 270 ms (worker's own `importScripts` 68 ms) | 891 | 924 | **4.5 + 7.5 ms** |
| 2 | 229 | 415 | 432 | 4.1 + 8.6 |
| 4 | 303 (load 112) | 260 | 270 | 3.8 + 5.9 |
| 8 | 386 (load 187) | 208 | 212 | 4.3 + 10.1 |

On the 205 KB page: main thread 111 ms; 1 worker 95 ms spawn + 102 ms convert; 4 workers 141 + 50 ms; main-thread
cost 0.4 + 0.8 ms. Structured clone of the 2 MB text list costs 9.5 ms; `postMessage` call 4.6 ms.

Reading: a worker removes ~97 % of the main-thread blocking and 4 workers cut the 2 MB page's conversion from
0.93 s to 0.26 s, but it **adds 100-300 ms of spawn/load per page** (no win on 205 KB), duplicates the lexicon
and converter heap per worker (each worker is its own isolate: memory doc's 3.5-7 MB per worker [INFERENCE for
workers specifically; the 4 MB-per-tab figure is measured for the main isolate]), and it is blocked or fragile
in a content script:

- `new Worker(chrome.runtime.getURL(...))` throws `SecurityError` (measured: "Script at
  'chrome-extension://...' cannot be accessed from origin 'http://127.0.0.1:...'");
- a **blob worker works on a normal page and fails on a page with `worker-src 'none'`** (measured on `pcsp.html`:
  constructor succeeds, `onerror` fires with an empty message), so a main-thread fallback is mandatory;
- building the blob needs the worker source in the content script (an embedded string; or fetching a
  `web_accessible_resources` file, which lets any page probe for the extension and conflicts with the privacy
  stance unless `use_dynamic_url` is used) ([Extension.js workers note](https://extension.js.org/docs/implementation-guide/web-workers)).

### 5.2 Offscreen document / background page (Chrome offscreen API; Firefox has none)

`chrome.runtime.sendMessage` round trip from the isolated world to an extension page that replies with a
count (the request carries the strings, the reply is tiny): **3.8-7.4 ms (205 KB, 605 strings), 46-58 ms (2 MB, 6,163
strings)**, i.e. about 25 ms per MB of request (Chrome serialises messages as JSON, unlike Firefox's structured clone: [messaging docs](https://developer.chrome.com/docs/extensions/develop/concepts/messaging)). Converting remotely would
therefore cost about 5-10 % of the optimised conversion in IPC and could share one lexicon across all tabs
(the 4-5 MB per-tab data of `MEMORY_FOOTPRINT.md`). Against that: one offscreen document per profile
(`runtime` API only; reason `WORKERS` has no lifetime limit, [offscreen API](https://developer.chrome.com/docs/extensions/reference/api/offscreen))
serialises all tabs through one thread, adds the `offscreen` permission and a new lifecycle, needs a separate
Firefox path (event page, which is unloaded when idle), and every batch from the MutationObserver pays a round
trip. Not worth it after the converter fix.

### 5.3 WebAssembly, SharedArrayBuffer, GPU

- **SharedArrayBuffer:** `crossOriginIsolated === false` and `typeof SharedArrayBuffer === "undefined"` in the isolated
  world (measured). Extensions can opt their *own pages* into cross-origin isolation via `cross_origin_embedder_policy`/
  `cross_origin_opener_policy` ([Chrome docs](https://developer.chrome.com/docs/extensions/develop/concepts/cross-origin-isolation)),
  not content scripts on arbitrary pages. Irrelevant here: the data to move is a few MB of strings.
- **WebAssembly:** the work is Unicode regex scanning, Map lookups and string building. Wasm has no regex engine,
  cannot touch the DOM, and strings cross the boundary by copy; the measured JS hot spots are removed by
  ordinary JS changes (section 2) and the remaining floor is dominated by string concatenation and
  `matchAll`. No evidence it would beat optimised JS. [INFERENCE]
- **GPU / WebGPU:** no. Conversion is branchy, dictionary- and regex-driven work on short strings with an
  8-bit-to-16-bit string representation switch; a GPU compute path would need to upload code points, replicate
  60k-form lookups and regex semantics, and read back, with adapter/pipeline setup alone costing more than the
  whole 120 ms optimised conversion of a typical large page. The GPU's role in this feature is
  rasterising and compositing the changed text, which the trace shows is small and already off the main thread
  (GPU-process Viz thread 54 ms, compositor 58 ms for the whole 205 KB run, on software GL; real-GPU numbers not
  measured). [INFERENCE for WebGPU; trace numbers measured]

### 5.4 OS and hardware hooks available to an extension

| Hook | State |
|---|---|
| CPU pinning / affinity / priority | none exist for extensions; Chrome lowers background renderers itself |
| `navigator.hardwareConcurrency` | 12 here; only useful to size a worker pool, which is not recommended |
| `chrome.system.cpu` (permission `system.cpu`) | read-only metadata (cores, model, features, per-core usage, temperatures); Chrome only; adds an install permission; would only serve adaptive worker sizing |
| `scheduler.postTask` priorities | `user-blocking` / `user-visible` / `background`; background starves under any busy page (4.1) |
| `scheduler.yield()` | Chrome 129+, Firefox 142+, **not Safari** ([web.dev](https://web.dev/articles/optimize-long-tasks), [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield)); present in the isolated world (measured) |
| `navigator.scheduling.isInputPending()` | Chromium only, MDN marks it superseded by `scheduler.yield()` and web.dev advises against it; measured no better than `yield` (12.7 s vs 12.9 s for plain document-order `yield`) |
| `requestIdleCallback` | present in the isolated world; 4.6x slower in a hidden tab, 6x slower on the 2 MB page in a visible one |
| Battery (`navigator.getBattery`) | exists in Chrome secure contexts ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Battery_Status_API)); using it to throttle is a fingerprinting surface and is not available everywhere; not recommended. Energy follows CPU-seconds, so the converter fix (3-5x fewer CPU-seconds per conversion) is the real power lever; slicing adds 30-45 % CPU-seconds, workers add the 100-300 ms spawn/load per page per worker |
| `content-visibility: auto` | page-author CSS; injecting it into pages changes layout (intrinsic size placeholders, scroll jumps); rejected |

## 6. Firefox differences

- Same content script, same hot spots; measured gains section 2.3. Firefox apply for the baseline is 5-20 % faster than
  Chrome on this host.
- `scheduler.yield()` is available from Firefox 142 (the build under test is 162, so the primary path works;
  not measured in Firefox); `isInputPending` is Chromium-only; `requestIdleCallback` exists; Chrome-only
  `offscreen`, `system.cpu`.
- Firefox runs the same content-script-injection model (executeScript compiles the source each time; no
  extension code cache either, [INFERENCE: no Mozilla document found stating otherwise]). The Firefox build
  injects the same eight files for registered sites through its background event page; the cost measured here
  (75-81 ms) matches Chrome's.
- Workers: creation from an extension URL in a content script is refused in Chromium; Firefox was not measured
  ([source](https://extension.js.org/docs/implementation-guide/web-workers) says only Chromium was measured, Firefox fires an `error` event).

## 7. V8 code caching

- Chrome gives **content scripts no code cache**: `ScriptInjection` hands `WebScriptSource` strings to
  `RequestExecuteScript` ([`script_injection.cc`](https://github.com/chromium/chromium/blob/main/extensions/renderer/script_injection.cc),
  no cache handler); the bug is tracked at [crbug 40480216](https://issues.chromium.org/issues/40480216). The
  extension-page compile cache added in Chrome 123 ([thread](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/_QYvKQ5woBI))
  applies only to `chrome-extension://` pages (popup, options), not to the injected files measured here.
- Even if it applied, the upper bound is small: with Node's V8 (12.4) and a cache produced *after* conversions had
  run, compile+run of the seven converter files went from 35.2 ms to 33.8 ms (lexicon: 18.2 -> 18.4 ms;
  converter 9.8 -> 8.0 ms), because most of the cost is *running* top-level code (30k array literals) rather
  than parsing. Chrome's own 41 ms parse of `lexicon-pairs.js` is real but the remedy is to change what is
  parsed (JSON string, packed table, or not loading it, section 3), not to cache it.

## 8. Ranked options

Gain on the 205 KB page unless noted; "risk" is regression risk to conversion behaviour or privacy/permissions.

| Rank | Option | Measured gain | Complexity | Risk | Recommendation |
|---:|---|---|---|---|---|
| 1 | **Converter hot paths** (a-f of section 2: hoist/guard regexes, no per-char locale calls, cached term list and eligibility) | Chrome apply 4.0x (cyr) / 2.6x (ijek); 2 MB page 4.8 s -> 0.94 s; Firefox 3.6x / 2.3x; also removes the long task for bursts on dynamic pages; CPU-seconds and energy fall in proportion | Low (about 100 lines, diff in `research/cache/perf/o2-all.diff`) | Low (306,929 identical conversions, 136 tests) | **Do first** |
| 2 | **Inject `highlight.css` only when "highlight dialect changes" is on** (and `removeCSS` only then) | pfrag: -139 ms style recalc and -126 ms latency; p2m -16 ms; ~0 on small pages | Trivial | Very low (remembered-site registration `css:` entry must follow the setting) | **Do** |
| 3 | **Do not inject lexicon/comtext/dialect data for script-only** (`MEMORY_FOOTPRINT.md` option 1); optionally JSON-string the lexicon arrays | injection 69 -> 23 ms (-46 ms) on every load of a remembered Cyrillic site; JSON string: -13 ms for dialect tabs | Low-medium (injection list depends on the stored rule; converter reads dialect data at use time) | Low | **Do** (shares work with the memory plan) |
| 4 | **Size-gated, viewport-first, sliced apply** (`MessageChannel` yield, 50 ms slices, `caretPositionFromPoint` start, keep observer connected, add `nodeValue === lastOutput` early-out) | first screen converted in 13-30 ms, input delay <= 60 ms, no long task; costs +29-40 % total time on a 2 MB page, hence gate it on estimated work (e.g. more than about 150 ms: after item 1 that is roughly >250 KB of text) | Medium-high (observer interplay, Restore during a pass, partial pages seen by find-in-page/selection) | Medium | Only after 1-3, as a safety net; never `setTimeout`, never `postTask(background)`/`requestIdleCallback`; `scheduler.yield` only if starving page timers is acceptable |
| 5 | Further converter tuning: `convertDialectLatin` (three Maps per word), `findForeignNamePhrases`, `addStructural` residue | est. another 15-25 % of the optimised dialect path (profile: 196 + 100 + 135 of 1,096 ms on p2m ijek) | Low-medium | Low | Optional, after item 1 |
| 6 | MutationObserver coalescing / dedupe per frame | none measurable on the dynamic feeds (0.8 -> 0.18 ms per paragraph came from item 1) | Low | Low | Skip |
| 7 | Per-word memo | <= 10 % on a first pass with realistic vocabulary | Low | Medium (memory, invalidation) | Skip |
| 8 | Web Worker pool (blob) | main thread 97 % free; 2 MB page 0.93 s -> 0.26 s with 4 workers; no wall gain on 205 KB (+95-141 ms spawn) | High (embedded worker source, CSP fallback to main thread, pool lifecycle, restore/observer protocol) | High (CSP failure mode silent; per-worker memory; web-accessible-resource fingerprinting if fetched) | Skip |
| 9 | Offscreen document / background converter | IPC 4-7 ms per 205 KB, 46-58 ms per 2 MB; shares one lexicon | High (Chrome only, Firefox needs another path) | Medium | Skip |
| 10 | IntersectionObserver lazy conversion | would drop CPU on pages never scrolled [INFERENCE] | High | High (find-in-page, copy, Restore semantics) | Skip |
| 11 | WebAssembly, SharedArrayBuffer, GPU/WebGPU | none credible; SAB unavailable to content scripts | - | - | Do not pursue |
| 12 | V8 code cache | not available for content scripts; <= 4 % even in theory | - | - | Not possible |

Suggested acceptance checks for 1-3 when implemented: a parity run of the new converter against the frozen one
on the corpora used here (script in `research/cache/perf/parity.cjs`), `npm run check`, and re-measuring the
interleaved A/B (`ab-bench.mjs`) on `p205`, `p2m`, `pfrag`.

## Reproduce

```sh
git worktree add /tmp/prepisi-perf d8a05c7
(cd /tmp/prepisi-perf && node scripts/build-extension.mjs chromium firefox --build-root=/tmp/prepisi-perf-build)
cd research/cache/perf                 # git-ignored scratch; scripts import ../../../scripts/lib/browser-drivers.mjs
node gen-pages.mjs; node gen-zipf.mjs  # pages/ (zipf needs research/cache/lex/*.gz)
node variants.mjs                      # builds /tmp/prepisi-perf-build/<variant> from the frozen chromium build
node parity.cjs v-all o2-all           # 306,929 comparisons vs frozen converter
node ab-bench.mjs chromium,v-all,o2-all p205,zipf205,pfrag,p2m 6
node chunk-bench.mjs chromium,k-mc50 p2m cyr 2   # PERF_PING=0 for no page ping loop
node trace.mjs p205 ijek && node analyze-trace.mjs trace-p205-ijek.json
node profile.mjs p205 cyr              # CDP profile of apply
node inject-variants.mjs; node lexjson.mjs; node feasibility.mjs; node worker-bench.mjs p2m v-all; node dyn-bench.mjs
git worktree remove --force /tmp/prepisi-perf
```
