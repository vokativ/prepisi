# Prepiši 1.1.0 — release preparation

Status (2026-12-08): Chrome **Pending review** (automatic publishing enabled);
Firefox desktop/Android **Awaiting Review** (tagged source attached); Edge
**In review** (Partner Center, 7 business days expected). Source version is 1.1.0
(`package.json` and `manifest.json`; `scripts/build-extension.mjs` and
`scripts/package.mjs` read them, so `dist/prepisi-1.1.0-*.zip` is what
`npm run package` produces). See the submission checklist below. The previous
published version, 1.0.0, is documented in [`RELEASE_1.0.0.md`](RELEASE_1.0.0.md).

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
| Chromium / Edge zip | 150,382 B | 201,774 B |
| Firefox zip | 153,165 B | 204,517 B |
| Unpacked Chromium build | 512,154 B | 739,357 B |
| Unpacked Firefox build | 531,720 B | 758,849 B |

The raw lexicon rows (`src/generated/comtext-pairs.js`, `lexicon-pairs.js`, 1.22 MB)
are build input only and are no longer packaged; the extension ships
`src/generated/dialect-packed.js` (369,732 B) in their place.

## Permission diff (1.0.0 → 1.1.0): none

Method (2026-12-07, re-run after the memory work): `git archive v1.0.0` extracted to a temporary directory,
`node scripts/build-extension.mjs all --build-root=/tmp/prep-rel-b-old` there and
`node scripts/build-extension.mjs all --build-root=/tmp/prep-rel-b-new` in the
working tree (uncommitted 1.1.0), then `diff` of the four generated
`manifest.json` files and of the file lists.

- The permissions and host patterns are unchanged. Chrome and Edge add
  an update-only background worker to restore remembered registrations
  that still have permission. Firefox keeps its event page and its existing
  600 explicit host patterns. Safari source does not use the new worker.
- The popup lists the exact reviewed aliases before requesting website
  access; the privacy policy describes the same scope. Non-catalog sites
  remain exact-host only. The worker uses only bundled scripts and never
  requests additional access.

Re-run the method on the final committed tree if `manifests/`,
`scripts/build-extension.mjs` or `src/curated-portals.js` change before submission.

## Store text

### Firefox AMO — "Release notes" (≤500 characters)

English:

```text
Faster page conversion, lower memory use per tab, and better Ekavian and Ijekavian coverage. No new permissions. Works fully offline.
```

Serbian, Latin:

```text
Brža konverzija stranica, manja potrošnja memorije po kartici i bolja pokrivenost ekavskih i ijekavskih oblika. Bez novih dozvola. Radi potpuno oflajn.
```

Serbian, Cyrillic:

```text
Бржа конверзија страница, мања потрошња меморије по картици и боља покривеност екавских и ијекавских облика. Без нових дозвола. Ради потпуно офлајн.
```

Croatian:

```text
Brža pretvorba stranica, manja potrošnja memorije po kartici i bolja pokrivenost ekavskih i ijekavskih oblika. Bez novih dopuštenja. Radi u potpunosti izvanmrežno.
```

### Microsoft Edge — "Notes for certification"

```text
Prepiši 1.1.0 speeds up page conversion, uses less memory per tab, and improves Ekavian and Ijekavian coverage. It remains fully offline, with no new permissions or data collection. To test, select Ijekavian on a page containing ‘Gradsko veće je odlučilo.’ It becomes ‘Gradsko vijeće je odlučilo.’ Enable dialect highlighting to mark the changed word, then use Restore to return the original.
```

### Chrome Web Store

The dashboard has no changelog field and the listing description is unchanged.
Privacy tab: keep the 1.0.0 answers (no data collected, no remote code, same
permission justifications). Reviewer note:

```text
Prepiši 1.1.0 speeds up page conversion, uses less memory per tab, and improves Ekavian and Ijekavian coverage. It remains fully offline, with no new permissions or data collection. To test, select Ijekavian on a page containing ‘Gradsko veće je odlučilo.’ It becomes ‘Gradsko vijeće je odlučilo.’ Restore returns the original.
```

## Packaging commands

```text
npm run check
npm run build:all
npm run package          # dist/prepisi-1.1.0-{chromium,edge,firefox,safari-source}.zip
node scripts/verify-build-outputs.mjs
npx web-ext lint --source-dir build/firefox
```

Run these checks on the final committed tree. `build/` and `dist/` are
git-ignored; never commit them.

AMO source-code archive (the package contains generated data), built from the
committed tag after `v1.1.0` exists:

```text
git archive --format=zip --prefix=prepisi-1.1.0-source/ -o dist/prepisi-1.1.0-source.zip v1.1.0
```

AMO source build: using Node.js 22 (no dependencies), run
`npm run build:packed` and `npm run build:firefox`. Compare `build/firefox`
with the submitted ZIP. The source archive includes the raw row modules;
regenerating those modules from the upstream corpora is not needed.

## Pre-submission checklist

Common (all stores):

- [x] Working tree committed, tagged `v1.1.0` and pushed (the store notes link to
      the public repository; the CHANGELOG compare links expect the tag).
- [x] Record observed submission status in `CHANGELOG.md` and
      `docs/PROJECT_STATUS.md`.
- [x] `npm run check` passes; `npm run build:all` and `npm run package` produce
      1.1.0 artifacts; manifest `version` reads `1.1.0` in every target.
- [x] Permission diff re-run against the final tree if `manifests/`,
      `scripts/build-extension.mjs`, `src/curated-portals.js` or
      `src/registered-highlight.js` changed.
- [ ] Manual smoke test below passed on at least Chrome and Firefox desktop.

Chrome Web Store (dashboard, automatic publishing as for 1.0.0):

- [x] Uploaded `dist/prepisi-1.1.0-chromium.zip` and submitted for review.
- [x] Privacy tab unchanged; saved the approved reviewer note above.

Microsoft Edge Add-ons (Partner Center):

- [x] Uploaded `dist/prepisi-1.1.0-edge.zip` (verified; 1.1.0 In review).
- [x] Pasted the approved "Notes for certification" text above.

Firefox AMO (desktop and Android):

- [x] `web-ext lint` reports 0 errors/warnings.
- [x] Uploaded `dist/prepisi-1.1.0-firefox.zip` and submitted for desktop and Android.
- [x] Uploaded the source-code archive (command above).
- [x] Saved the English, Serbian Cyrillic and Croatian notes. AMO offers no
      separate Serbian Latin locale for version notes.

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

- Re-check live store versions after approval and before announcing.
- After Chrome and Edge approve 1.1.0, replace their listing screenshots with
  the re-rendered `docs/images/store/` slides (AMO already has them). Editing
  those listings during review would resubmit the item and restart the review.
- Still open from earlier releases: retest the Mozilla-signed XPI on Firefox
  desktop and Android (remembered navigation); optional Edge desktop/mobile smoke
  tests.
