# Memory footprint of a converted tab

Question: once a page has been converted, how much RAM does the content script
keep in that tab, and how can it be cut? No file under `src/` was changed; every
number below comes from prototypes in a scratch directory (`research/cache/ram/`,
git-ignored) that copy the 20:21 `build/chromium` output of `main`.

## Method

- Headless Chrome 158.0.8127.107, temporary profile, unpacked extension loaded through
  `scripts/lib/browser-drivers.mjs`; one tab per measurement; the 205 KB, 605-text-node
  news page from the earlier readiness review (`research/cache/readiness/perf/page.html`).
- Metric: CDP `Runtime.getHeapUsage` `usedSize` after two forced `HeapProfiler.collectGarbage`
  calls, minus the same tab before injection. This is the metric the readiness review used.
  The extension's isolated world shares the renderer's V8 isolate, so the number is the
  extension's cost. Repeat runs agree within about ±0.1 MB.
- `usedSize` does **not** include `ArrayBuffer` backing stores. Where a prototype uses
  typed arrays (option D below) their size (0.51 MB, read from the snapshot) is added
  explicitly.
- Attribution: heap snapshots (`HeapProfiler.takeHeapSnapshot`, four forced GCs first) of the
  content-script world, dominator tree and retained sizes computed with a small parser,
  cross-checked against stage-by-stage deltas (inject one file at a time, GC, measure) and
  against prototypes that remove one component at a time.
- Whole-process RSS was tried and rejected: a control that only rewrites the page's text nodes
  with no extension at all moved renderer RssAnon by the same ~12.7 MB as the real extension
  (layout and text shaping of the new text dominate), so extension cost cannot be isolated that way.
- Not measured: Firefox (no heap API in the drivers). SpiderMonkey has equivalent structures,
  so the relative ranking should hold. [INFERENCE]

## Why `main` is about 4 MB heavier than v1.0.0

v1.0.0 already kept `lastOutput` and `trackedNodes`. The difference is the generated lexicon:
152 KB / 3,845 rows then, 1.23 MB / ~29,900 rows now. Every tab that gets the content script
pays for it, including script-only (Latin<->Cyrillic) tabs that never read a dialect row,
because `lexicon-pairs.js` builds its 30k array literals at injection time.

## Findings: where the retained heap goes (main, 205 KB page)

All values MB retained after GC. "Script-only" = Cyrillic; "Dialect" = Ijekavian.

| Component | Script-only | Dialect | How measured |
|---|---:|---:|---|
| `PrepisiLexiconData.pairs`: 30k frozen 4-slot row arrays + outer array | 1.25 | 1.25 | snapshot, dominator subtree |
| Lexicon strings (about 60k distinct forms, two-byte because of č ć š ž đ) | 1.48 | 1.48 (shared with GROUPS and INDEX) | snapshot (cyr: strings under `pairs` total 2.73 with the arrays) |
| `PrepisiComtextData` raw rows | 0.09 | 0.09 | stage delta |
| Dialect `GROUPS` (new frozen 3-slot array per row, 30k) | - | 1.14 | snapshot |
| Dialect `INDEX` Maps (ekavian 0.44, ijekavian 0.44, ikavian ~0) + alias Map | - | 0.88 + ~0.05 | snapshot; first dialect conversion adds 2.07 in total |
| Converter, company-names, capital-exonyms, loanwords, dialect-data code, content.js, converter Maps | 0.65 | 0.65 | stage delta (`+converter` 0.24, `+capital` 0.10, `+loanwords` 0.09, `+company-names` 0.1-0.2) |
| **`lastOutput` WeakMap values**: the `convertTextDetailed().text` of every text node, kept as unflattened cons-string trees | **1.80** | **1.16** | prototype without it; snapshot shows 915 top-level cons strings, 1.81 MB, each held by a `part of key (Text) -> value` ephemeron edge |
| Apply residue: bytecode and feedback of the executed converter paths, `originalText` strings (about the page's text size, 0.2 MB), `trackedNodes` Set, WeakMap tables | 0.56 | 0.55 | `restore` row of the stage run (everything but `lastOutput` stays after Restore) |
| Highlight ranges (`highlightDialectChanges` on, 1,613 ranges) | - | 0.08 | one run with the option on |
| MutationObserver | native, negligible | | not visible in V8 heap |
| **Total measured** | **5.84** | **7.25** (7.72 with Cyrillic) | stage run, apply row |

Sums check out: Cyrillic 2.73 + 0.09 + 0.65 + 1.80 + 0.56 = 5.83; Ijekavian 2.73 + 0.09 + 2.07 +
0.65 + 1.16 + 0.55 = 7.25.

Things that scale differently:

- Fixed per tab, independent of page size: lexicon, comtext, GROUPS, INDEX, converter (about
  3.5 MB loaded, +2.1 MB on the first dialect conversion).
- Proportional to the page: `lastOutput` (about 6-9 bytes per text character, 1.2-1.8 MB for
  this 205 KB page; a 30 KB article would be about 0.2 MB) and `originalText` (about 1 byte per
  character).
- **Unbounded on dynamic pages**: `trackedNodes` is a strong `Set` of every converted text node
  and is only pruned by Restore. Each node the page later removes stays alive with its detached
  subtree, and `lastOutput` values stay alive because their keys do. A churn test (40 rounds,
  50 paragraphs of 360 characters appended then removed, observer active, forced GC after)
  retained **6.39 MB of V8 heap and 4,041 DOM nodes** on `main` (v1.0.0 has the same code).
  Infinite scroll, live blogs and SPAs grow like this until the tab closes.
- Regexes: the big alternations (`EXONYM_RE`, `CASE_SENSITIVE_TERM_RE`, `LOANWORD_RE`, the
  protected-term regexes) show about 1 MB of compiled irregexp `Code` in the snapshot (0.33 +
  0.28 + 0.16 + 0.25). It does not show up in `usedSize` deltas, which grew only 0.10 MB after
  a tiny conversion, so its real cost is unresolved. It is the same in v1.0.0 and no option
  below depends on it. [INFERENCE: code space is outside `usedSize`]
- Isolated-world lifetime: the world and everything above live until the frame navigates (or
  the tab is discarded). Chrome keeps one world per frame, never shared between tabs;
  `executeScript` re-injection does not leak (tested: three consecutive full injections add
  0.02 MB) because every file has a load guard.

## Options, ranked

Savings are measured on the prototypes unless marked estimate. "Cyr" = script-only, "Ijek" =
Ijekavian, on the 205 KB page.

| # | Option | Cyr | Ijek | Complexity | Risk | Effect on Restore / observer / remembered sites / latency |
|---|---|---:|---:|---|---|---|
| 1 | **Do not inject the dialect files for script-only use.** Skip `comtext-pairs.js`, `lexicon-pairs.js`, `dialect-data.js` when `targetDialect === "original"`; inject them (and let the converter find them at use time) when a dialect is first chosen | -2.83 (5.84 -> 3.01) | 0 | Low-medium | Low | Restore and observer unchanged. Remembered sites: the registered script list (`registrationFor`, `CONTENT_SCRIPTS`, `firefox-background.js`) must depend on the stored rule and be re-registered when the rule changes (today `saveSiteRule` does not re-register; `registerSite` runs on popup open and on enabling). Converter must read `root.PrepisiDialectData` at use time instead of capturing it at load. Injection is 38 ms instead of 96 ms; first apply is unchanged |
| 2 | **Stop retaining converted output** (`lastOutput`). Keep a 32-bit hash plus length per node (exactly equivalent to today's `!==` test), or drop it and de-duplicate nodes per observer batch | -1.80 | -1.16 | Trivial | Very low; a hash keeps the "page wrote our own output" case identical | No effect on Restore; observer logic unchanged; remembered sites gain it for free; cost is one pass over the converted text |
| 3 | **Remove the `trackedNodes` Set**: Restore walks the document's text nodes and uses the `originalText` WeakMap (a node never in the map is untouched) | 0 on static pages | 0 | Low | Low; Restore costs a TreeWalker pass (milliseconds), same coverage as `walk()` (no shadow roots, same as today) | Removes the unbounded leak: churn test 6.39 MB / 4,041 nodes retained -> 0.09 MB / +1 node (with option 2). Observer and remembered sites unaffected. `getStatus().trackedTextNodes` is unused elsewhere in `src`, `test`, `scripts` and would be dropped |
| 4 | **Packed dialect table** (below): resolve the merge at build time and ship one Latin-1 string of sorted forms plus two `Uint16Array`s; no `GROUPS`, no `INDEX` Maps, no raw rows | n/a | -4.41 (7.25 -> 2.84), -3.90 counting the 0.51 MB of `ArrayBuffer`s; with option 2 and 3: **2.34 including typed arrays** | Medium-high | Medium: new generated artifact, converter lookup rewritten. Parity: 539,676 conversions (every form in every group, every alias and ambiguous form, three casings, three target dialects, plus misses) are byte-identical to `main` | Restore and observer unchanged. First dialect conversion does no build (Node: 87 ms -> 12 ms); injection 97 -> 67 ms; conversion throughput unchanged (156 ms vs 157-166 ms for the 194k-character page in Node). Tests that read `DIALECT_GROUPS`/`SOURCES` keep using the full `dialect-data.js` in Node |
| 5 | Drop the raw generated globals after `build()` (replace `PrepisiLexiconData` and `PrepisiComtextData` with frozen `{ consumed: true }` stubs so the load guards stay true) | 0 | -1.30 (7.25 -> 5.95) | Trivial | Low (note: stubs must stay, because popup re-injection re-runs the generated files) | Nothing user-visible. A cheap interim step; superseded by option 4 |
| 6 | Front-coded blocks for the packed blob (restart every 16 forms; one prefix-length byte) | 0 | about -0.45 more (estimate: blob 669 KB -> 206 KB, offsets table shrinks to 3.7k entries) | Medium | Medium | Package size also falls from about 1.1 MB to about 0.5 MB. Not prototyped |
| 7 | Flat `GROUPS` (one array of 3N strings) or reuse the raw rows as `GROUPS` | 0 | -0.8 / -1.14 (estimate from the snapshot) | Low | Medium: `GROUPS` is a public export used by tests | Superseded by option 4 |
| 8 | Drop `GROUPS`/`INDEX` when idle and rebuild on the next mutation | 0 | about -2.1 (estimate) | Medium | Medium | Needs the raw rows kept (2.7 MB) or re-injection by the background; rebuild is about 40-90 ms on the main thread. Not worth it once option 4 exists |
| 9 | Store originals only for changed nodes | 0 | -0.1 (estimate: 56% of nodes are unchanged on this page, they cost about 1 byte per character) | Low | Low | Not worth it alone |
| 10 | Drop all content-script state after applying (no observer, no Restore) | -1.2 | -1.8 | Low | **High**: loses dynamic pages and Restore (would need a reload) | Rejected; the floor is deliberate |

Prototype results, measured together (MB, 205 KB page; "+0.51" = typed arrays that `usedSize`
does not count):

| Variant | Cyr | Ijek | Cyr+Ijek |
|---|---:|---:|---:|
| `main` | 5.84 | 7.25 | 7.72 |
| 1 (no dialect files for script-only) | 3.01 | - | - |
| 2 | 4.04 | 6.09 | - |
| 2 + 5 | - | 4.79 | 4.84 |
| 1 + 2 + 3 | **1.19** | - | - |
| 4 (packed, without 2/3) | - | 2.84 + 0.51 | - |
| 1 + 2 + 3 + 4 | **1.19** | **1.82 + 0.51 = 2.33** | **1.87 + 0.51 = 2.38** |
| v1.0.0 (readiness review) | 4.5 | 3.4 | 4.5 |

Combined, every scenario ends up below v1.0.0, and a script-only tab drops from 5.8 to 1.2 MB
(ten remembered-site tabs: about 58 MB -> 12 MB). The remaining floor is the converter's own
code and Maps (0.65 MB) plus its executed-path residue (0.55 MB).

## Packed dialect table (prototype)

Build time (done from `dialect-data.js` in Node, so the existing review, ambiguity and alias
validation stays the source of truth):

1. Collect every distinct form of every merged group (59,916 forms, 611k characters).
2. Map č ć š ž đ to five unused Latin-1 code points (V8 then stores the string one-byte;
   with the real characters it is two-byte) and sort in code-unit order.
3. `blob` = forms joined by `\n` (669 KB). `offsets` = `Uint32Array`, rebuilt at load with
   `indexOf("\n")`.
4. `gid[formId]` (`Uint16Array`) = group index for the form, resolved exactly as
   `convertDialectLatin` does today: first of ekavian, ijekavian, ikavian whose index entry is
   non-null; `0xFFFF` otherwise. Ambiguous (`null`) forms therefore need no special case.
5. `groupForms[group * 3 + dialect]` (`Uint16Array`) = form id of the target, `0xFFFF` for a
   missing Ikavian form. Group count (29,869) and form count (59,916) both fit in 16 bits; the
   build must fail loudly if they stop doing so (use `Uint32Array` then, +0.15 MB).
6. The 35 input aliases stay a tiny plain object checked after the table, with the same
   "alias is read but never rewritten to Ijekavian" rule.
7. The typed arrays are shipped base64-encoded and decoded with `atob` at load.

Run time: lower-case, encode the five letters, binary search the blob with `charCodeAt` (no
allocation), read `gid`, read the target form id, slice, decode, `applyCase`. About 16 steps
per lookup; no measurable change in whole-page throughput.

The data script must stay a separate file from any retained function so V8 can drop its
source (an external 1.1 MB string) after load; only the frozen object of typed arrays and the
blob string stay alive.

## Recommendation

1. Do options 1, 2 and 3 first. They are small, independent of the dialect data work in
   flight, remove 4.6 MB from every script-only tab and the unbounded growth on dynamic pages,
   and change no behaviour. Option 2 should keep exact semantics with the hash. Option 1 also
   needs the popup to stop re-injecting all files on every click: it already calls `pageStatus`,
   so it can inject only what is missing.
2. Then option 4 (packed table). It is the only change that makes Ijekavian/Ekavian/Ikavian
   tabs cheap (7.25 -> 2.3 MB) and it also shrinks injection time and removes the 30k-row
   build. Ship option 5 as a one-hour interim only if option 4 cannot be scheduled before the
   next release.
3. Keep option 6 as a follow-up; skip options 7-10.

Open points to settle during implementation:

- `registrationFor(site)` becomes `registrationFor(site, rule)`; `saveSiteRule` must re-register
  (Chrome) and `firefox-background.js` must pick the file list from the stored rule.
- A dialect chosen later in an already-converted tab: popup injects the dialect file; the converter
  must resolve the lookup lazily (`root.PrepisiPackedDialect` or `root.PrepisiDialectData`).
- A parity test that loads both the full `dialect-data.js` and the packed file and compares
  conversions for every form, alias and ambiguity (the prototype check script did exactly this).
- Firefox: measure once with `about:memory` before and after; the Latin-1 packing trick helps
  SpiderMonkey the same way (one-byte vs two-byte strings). [INFERENCE]

## Reproduce (scratch, not committed)

`research/cache/ram/`: `lib.mjs` (session, GC-then-measure helpers, CDP event capture),
`stage.mjs` (per-file and per-step heap), `snap.mjs` + `hs.mjs` + `tree.mjs` + `agg.mjs`
(snapshot, dominator tree, attribution), `churn.mjs` (detached-node leak), `func.mjs`
(behaviour check of the content.js change: page write, two writes in one batch, added node,
moved node, Restore all match `main`), `gen-packed.mjs` + `eq.cjs` (packed build and parity),
`bench.cjs` / `timing.mjs` (throughput and injection time), `ext-B` / `ext-F` / `ext-C` /
`ext-D` / `ext-E` / `ext-G` (prototype extension copies).

The content.js change prototyped for options 2 and 3, in essence:

```diff
-  const lastOutput = new WeakMap();
-  const trackedNodes = new Set();
   function remember(node) {
-    if (!originalText.has(node)) { originalText.set(node, node.nodeValue); trackedNodes.add(node); }
+    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
   }
-    lastOutput.set(node, converted.text);
   function restoreOriginal() {
-    for (const node of trackedNodes) { ... }
+    const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
+    for (let node; (node = walker.nextNode());) { /* clear highlight, write originalText.get(node) back */ }
   }
   // observer: one rewrite per node per batch instead of comparing with lastOutput
+    const rewritten = new Set();
+      if (mutation.type === "characterData" && !rewritten.has(mutation.target)) {
+        rewritten.add(mutation.target);
+        originalText.set(mutation.target, mutation.target.nodeValue);
+        renderNode(mutation.target, stats);
+      }
```
