# Prepiši 1.1.0 — release preparation

Status (2026-12-07): **prepared, not submitted.** Source version is 1.1.0
(`package.json` and `manifest.json`; `scripts/build-extension.mjs` and
`scripts/package.mjs` read them, so `dist/prepisi-1.1.0-*.zip` is what
`npm run package` produces). The performance and stylesheet work is uncommitted
on `main`; there is no
`v1.1.0` tag yet. The live version on Chrome Web Store, Microsoft Edge Add-ons and
Firefox AMO is 1.0.0 (see [`RELEASE_1.0.0.md`](RELEASE_1.0.0.md)).

## What changed since 1.0.0

Full list in [`CHANGELOG.md`](../CHANGELOG.md). In short:

- Ekavian/Ijekavian/Ikavian data grows from 3,845 to 29,508 distinct surface
  pairs (generated module 152 KB to 1.22 MB; 29,623 exact groups). Source: the
  RSJ 2011 reference lemmas (3,469 pairs, Matica srpska) expanded through
  srLex/hrLex morphology (Tier A) and a grammar generator that ships only forms
  attested in the lexicons (Tier B), plus owner-reviewed corrections (341 jat
  candidates approved, 26 rejected, each with a page citation).
- Input-only Ijekavian aliases (`sjedjeti`, `vrijedjeti`, `naslijeđe`, ...)
  are recognised but never emitted.
- A lexical frequency guard in the data build drops pairs whose Ekavian form is a
  normal Croatian word, whose Ijekavian form is a normal Serbian word, or that
  are only proper nouns (231 distinct pairs; a second guard on generated and dictionary rows drops homographs and proper names, 78 more). `data/jat-discovery/blocked.json`
  grows from 1 to 180 reviewed rejections (`sedam`, `veče`, `test`, `uvreda`,
  `plesni`, `svete`, `nego`, `nega`, `podne`, 3rd-person-plural present forms such
  as `dožive`, `razvijati`/`zavijati`, names such as Zenica, Sutjeska, Brest).
- Context rules in `src/converter.js`: `video`, `leti`/`leta`/`letu`/`letom`,
  `sveta`/`svetu`, `svetom` and `veće`/`veća`/`veću`/`većem` convert only in
  the marked reading.
- Fixes of 1.0.0 behaviour with an Ijekavian target (checked on the `v1.0.0`
  source): `nego` became `njego`, `podne` became `podnije`, the comparative
  `veće` became `vijeće`, and the noun `video` became `vidio`.
- Names that are also common words keep their spelling: `Vera`, `Levi`, `Bela`
  (capitalised mid-sentence, or followed by a capitalised surname) are not turned
  into `Vjera`, `Lijevi`, `Bijela`; `mesni`/`mesna` stay "of meat" and become
  `mjesni`/`mjesna` only before a local noun (`mesna zajednica`). See
  [`DIALECT_DATA.md`](DIALECT_DATA.md).
- Memory per converted tab drops below 1.0.0 (details under "Memory and package
  size"): the content script keeps neither the converted text nor a strong node
  list (the latter was unbounded growth on dynamic pages), the dialect data ships
  as a compact packed table (`src/generated/dialect-packed.js`) instead of the raw
  rows, and script-only tabs do not load dialect data. The popup injects only
  missing files; remembered-site registration and the Firefox background injection
  follow the stored rule.
- Conversion is faster without an output change: repeated regular expressions
  and locale operations are prepared once, parent eligibility is reused within
  one pass, and highlight styling loads only when dialect highlighting is on.
  Installed popup timing on a 180 KB article fell from 507 to 151 ms (Cyrillic)
  and 326 to 146 ms (Ijekavian) in Chrome 158, and from 351 to 129 ms and 289
  to 129 ms in Firefox 162. A 25,020-output detailed comparison had no
  differences.
- The dialect index is built lazily on the first dialect conversion.
- Linux browser tests (`npm run test:browser-dom`, `npm run test:extension-smoke`)
  and `npm run bench`.
- No change to the options page layout, locales, manifests or permissions.

## Memory and package size

Chrome 158, 205 KB / 605-text-node test page, retained V8 heap after apply
(median of 5 runs; protocol and tables in
[`research/MEMORY_FOOTPRINT.md`](../research/MEMORY_FOOTPRINT.md)):

| Scenario | 1.0.0 | 1.1.0 without these changes | 1.1.0 now |
|---|---:|---:|---:|
| Script only (Cyrillic) | 3.51 MB | 5.65 MB | 1.04 MB |
| Ijekavian | 2.83 MB | 6.86 MB | 1.67 MB |
| Cyrillic + Ijekavian | 3.48 MB | 7.95 MB | 1.92 MB |

The 1.1.0 figures include 0.30 MB of typed arrays in dialect tabs. Appending and
removing 2,000 paragraphs on a page used to leave 4,041 detached nodes and 6.4 MB;
it now leaves 0.11 MB and none. Firefox 162 (JS zone, after apply, measured with
caveats): 2.44 to 1.58 MB script-only, 1.97 to 1.08 MB Ijekavian. Injecting a
script-only tab takes about 47 ms instead of 76 ms (1.0.0).

Package (`npm run package` output, verified 2026-12-07 in a temporary build root):

| | 1.0.0 | 1.1.0 |
|---|---:|---:|
| Chromium / Edge zip | 150,382 B | 199,377 B |
| Firefox zip | 153,165 B | 202,161 B |
| Unpacked Chromium build | 512,154 B | 732,916 B |
| Unpacked Firefox build | 531,720 B | 752,482 B |

The raw lexicon rows (`src/generated/comtext-pairs.js`, `lexicon-pairs.js`, 1.22 MB)
are build input only and are no longer packaged; the extension ships
`src/generated/dialect-packed.js` (369,732 B) in their place.

## Permission diff (1.0.0 → 1.1.0): none

Method (2026-12-07, re-run after the memory work): `git archive v1.0.0` extracted to a temporary directory,
`node scripts/build-extension.mjs all --build-root=/tmp/prep-rel-b-old` there and
`node scripts/build-extension.mjs all --build-root=/tmp/prep-rel-b-new` in the
working tree (uncommitted 1.1.0), then `diff` of the four generated
`manifest.json` files and of the file lists.

- Chromium, Edge, Firefox and Safari manifests: **identical except for `version`**
  (`1.0.0` → `1.1.0`); the generated file list of every target differs by one
  entry: `src/generated/comtext-pairs.js` and `src/generated/lexicon-pairs.js` are
  replaced by `src/generated/dialect-packed.js`.
- Chromium/Edge/Safari: `activeTab`, `scripting`, `storage` plus
  `optional_host_permissions` `http://*/*`, `https://*/*` (unchanged). Firefox adds
  `webNavigation` and 600 generated `host_permissions` patterns (unchanged).
- `git diff v1.0.0 --stat -- manifests src/curated-portals.js` is empty;
  `scripts/build-extension.mjs` changed only to leave the two raw data files out of
  the package (manifest generation is untouched). The `src/` files that differ are
  `converter.js`, `dialect-data.js`, `content.js`, `site-persistence.js`,
  `popup/popup.js`, `firefox-background.js`, `options/options.html` (script tags
  only) and the generated data files; they change which files are injected and what
  stays in memory, not what the extension may access. The new
  `src/generated/dialect-packed.js` is the only added shipped file.
- The shipped `src/` files contain no `fetch`, `XMLHttpRequest`, `WebSocket`,
  `sendBeacon`, `importScripts`, `eval` or `new Function` (checked with `grep` on
  `dialect-packed.js`, `dialect-data.js`, `converter.js`, `content.js`,
  `popup.js` and `site-persistence.js`), and `dialect-packed.js` and `dialect-data.js`
  contain no URL.
- Unpacked size of the Chromium package: 512,154 B (1.0.0) to 732,916 B (1.1.0);
  Firefox 531,720 B to 752,482 B.

Re-run the method on the final committed tree if `manifests/`,
`scripts/build-extension.mjs` or `src/curated-portals.js` change before submission.

## Store text

### Firefox AMO — "Release notes" (≤500 characters)

English (480 characters):

```text
Ijekavian/Ekavian conversion now covers about 29,500 word-form pairs (up from about 3,800), checked against the Matica srpska dictionary (2011). Words that are the same in both dialects stay unchanged (nego, podne, sedam, comparative veće); video, leti, sveta, svetom and veće (council) convert only in context, and names such as Vera, Levi and Bela keep their spelling. Fixes 1.0.0 mistakes such as nego → njego. Less memory per tab than 1.0.0. No new permissions; fully offline.
```

Serbian, Latin (479 characters):

```text
Ijekavska i ekavska konverzija sada obuhvata oko 29.600 parova oblika (ranije oko 3.800), proverenih prema rečniku Matice srpske (2011). Reči iste u oba izgovora ostaju neizmenjene (nego, podne, sedam, veće kao komparativ); video, leti, sveta, svetom i veće (savet) menjaju se samo prema kontekstu, a imena poput Vera, Levi i Bela zadržavaju pisanje. Ispravljene greške iz 1.0.0, na primer nego → njego. Manje memorije po kartici nego u 1.0.0. Bez novih dozvola, potpuno offline.
```

Serbian, Cyrillic (473 characters):

```text
Ијекавска и екавска конверзија сада обухвата око 29.600 парова облика (раније око 3.800), проверених према речнику Матице српске (2011). Речи исте у оба изговора остају неизмењене (nego, podne, sedam, веће као компаратив); video, leti, sveta, svetom и веће (савет) мењају се само према контексту, а имена попут Vera, Levi и Bela задржавају писање. Исправљене грешке из 1.0.0, на пример nego → njego. Мање меморије по картици него у 1.0.0. Без нових дозвола, потпуно офлајн.
```

Croatian (489 characters):

```text
Ijekavska i ekavska pretvorba sada obuhvaća oko 29.600 parova oblika (prije oko 3.800), provjerenih prema rječniku Matice srpske (2011). Riječi iste u oba izgovora ostaju nepromijenjene (nego, podne, sedam, veće kao komparativ); video, leti, sveta, svetom i veće (vijeće) mijenjaju se samo prema kontekstu, a imena poput Vera, Levi i Bela zadržavaju pisanje. Ispravljene greške iz 1.0.0, npr. nego → njego. Manje memorije po kartici nego u 1.0.0. Bez novih dopuštenja, potpuno izvanmrežno.
```

### Microsoft Edge — "Notes for certification" (1147 characters, limit 2,000)

```text
No new permissions or host permissions vs 1.0.0: the Chromium and Edge manifests differ from 1.0.0 only by "version". Fully offline: no network requests, telemetry or remote code; all data is bundled static JS. Changes: (1) the Ekavian/Ijekavian/Ikavian word list grows from about 3,800 to about 29,500 form pairs and is shipped as one packed static table, src/generated/dialect-packed.js (package 199 KB zipped, 0.73 MB unpacked; 1.0.0: 150 KB and 0.51 MB); (2) a few ambiguous words convert only from context, and names such as Vera, Levi and Bela keep their spelling; (3) lower memory per tab than 1.0.0: the content script keeps less data and script-only (Latin/Cyrillic) tabs do not load the dialect data. Test: open any page and use the popup. Dialect: Ijekavian. "Video sam film. Gradsko veće je odlučilo. Ovog leta putujemo. Putuje svetom." becomes "Vidio sam film. Gradsko vijeće je odlučilo. Ovog ljeta putujemo. Putuje svijetom." Unchanged on purpose: "Bolje nego juče, u podne. Imamo veće iskustvo. Pogledajte video. Avion leti. Sveta Gora. Vera Jovanović." Restore returns the original text exactly. Source: github.com/vokativ/prepisi
```

### Chrome Web Store

The dashboard has no changelog field and the listing description is unchanged.
Privacy tab: keep the 1.0.0 answers (no data collected, no remote code, same
permission justifications). Reviewer note:

```text
Version 1.1.0 has no new permissions or host permissions compared with 1.0.0; the manifest differs only by "version". 100% offline: no network requests, no remote code, no telemetry. The change is bundled static data: the Ekavian/Ijekavian word list grows from about 3,800 to about 29,500 form pairs, packed into src/generated/dialect-packed.js (replaces the two raw data files of the earlier build; package 199 KB zipped), and src/converter.js adds context rules for a few ambiguous words and names. The content script also keeps less data in memory, and script-only tabs do not load the dialect table. To test: open any page, popup > Ijekavian: "Video sam film. Gradsko veće je odlučilo." becomes "Vidio sam film. Gradsko vijeće je odlučilo."; "Bolje nego juče, u podne. Pogledajte video. Vera Jovanović." stays unchanged. Source: github.com/vokativ/prepisi
```

## Packaging commands

```text
npm run check
npm run build:all
npm run package          # dist/prepisi-1.1.0-{chromium,edge,firefox,safari-source}.zip
node scripts/verify-build-outputs.mjs
npx web-ext lint --source-dir build/firefox
```

`npm run check` and `web-ext lint` have not been run for this preparation; run
them on the final committed tree. `build/` and `dist/` are git-ignored; never
commit them.

AMO source-code archive (the package contains generated data), built from the
committed tag after `v1.1.0` exists:

```text
git archive --format=zip --prefix=prepisi-1.1.0-source/ -o dist/prepisi-1.1.0-source.zip v1.1.0
```

Build notes for the reviewer are the same as for 1.0.0: Node.js, no dependencies
to reproduce the package; `npm run build:firefox` (or `npm run package`) and compare
`build/firefox` with the submitted zip. `npm run build:data` regenerates the
data only when the uncommitted large local inputs (`research/cache/`, srLex/hrLex
archives) are supplied; the generated files are committed.

## Pre-submission checklist

Common (all stores):

- [ ] Working tree committed, tagged `v1.1.0` and pushed (the store notes link to
      the public repository; the CHANGELOG compare links expect the tag).
- [ ] CHANGELOG `[1.1.0] - unreleased` replaced by the submission date and
      `docs/PROJECT_STATUS.md` updated.
- [ ] `npm run check` passes; `npm run build:all` and `npm run package` produce
      1.1.0 artifacts; manifest `version` reads `1.1.0` in every target.
- [ ] Permission diff re-run against the final tree if `manifests/`,
      `scripts/build-extension.mjs`, `src/curated-portals.js` or
      `src/registered-highlight.js` changed.
- [ ] Manual smoke test below passed on at least Chrome and Firefox desktop.

Chrome Web Store (dashboard, automatic publishing as for 1.0.0):

- [ ] Upload `dist/prepisi-1.1.0-chromium.zip`.
- [ ] Privacy tab unchanged; add the reviewer note above.

Microsoft Edge Add-ons (Partner Center):

- [ ] Upload `dist/prepisi-1.1.0-edge.zip`.
- [ ] Paste the "Notes for certification" text above.

Firefox AMO (desktop and Android):

- [ ] `web-ext lint` reports 0 errors/warnings.
- [ ] Upload `dist/prepisi-1.1.0-firefox.zip`.
- [ ] Upload the source-code archive (command above).
- [ ] Paste the release notes (en, and sr-Latn, sr-Cyrl, hr where the listing
      has those locales); no data-collection change.

Safari: **postponed** (Apple Developer Program not enrolled); the
`safari-source` zip is generated for the future wrapper only.

## Manual smoke test

Run on Chrome and Firefox desktop with the built 1.1.0 package
(`npm run test:extension-smoke` automates the installed-package part):

1. Open a page with the sentences from the Edge notes above (any local HTML file
   works), popup > Ijekavian: `Video sam film` → `Vidio sam film`, `Gradsko veće
   je odlučilo` → `Gradsko vijeće je odlučilo`, `Ovog leta` → `Ovog ljeta`,
   `Putuje svetom` → `Putuje svijetom`.
2. The same page: `Bolje nego juče, u podne`, `Imamo veće iskustvo`,
   `Pogledajte video`, `Avion leti`, `Sveta Gora`, `Vera Jovanović`, `mesne
   prerađevine` stay unchanged; `mesna zajednica` becomes `mjesna zajednica`.
3. Switch to Ekavian: the Ijekavian forms from step 1 return; Restore returns the
   original text exactly.
4. Cyrillic and Latin script conversion, the capital-city option and a remembered
   site behave as in 1.0.0.

## Known limitations

- Memory per converted tab is lower than in 1.0.0 (see "Memory and package
  size"), but not zero: a dialect tab keeps the 370 KB packed table plus 0.30 MB of
  typed arrays, so an Ijekavian tab (about 1.7 MB on the 205 KB test page) costs
  about 0.6 MB more than a script-only tab. Firefox was measured only as the JS zone
  of the tab, not of the content-script sandbox, and Ekavian and the churn test were
  not run there.
- Some homographs are still converted without context because their two spellings
  are about equally frequent in both dialects and no rule exists yet: `reci`
  (`rijeci`) and `seli` (`sjeli`) are rewritten in every reading (checked on the
  current tree; `setom` is no longer rewritten). Context-gated forms (`video`, `leti`, `leta`,
  `letu`, `letom`, `sveta`, `svetu`, `svetom`, `veće`, `veća`, `veću`, `većem`)
  stay unchanged when no marking context is found, so some correct conversions are
  skipped (`Pogledajte video` is left alone).
- Names are gated by capitalisation and the following word, not by a name list:
  place names such as `Bela Crkva` and `Bela Palanka` stay unchanged (accepted), and
  a sentence-initial `Vera`, `Levi` or `Bela` converts unless a capitalised word
  follows. `mesni`/`mesna` stay unchanged before a local noun that is not in the
  short list in `docs/DIALECT_DATA.md`.
- Dialect conversion is a lexical and inflectional mapping, not a translation;
  forms the lexicons do not attest are not generated (Tier C, 12,922 candidate
  pairs, is deliberately not shipped).

## Owner actions

- Decide when to submit; nothing has been uploaded to any dashboard.
- Commit, tag `v1.1.0`, push, create the AMO source archive.
- Re-check live store versions after approval and before announcing.
- Still open from earlier releases: retest the Mozilla-signed XPI on Firefox
  desktop and Android (remembered navigation); optional Edge desktop/mobile smoke
  tests.
