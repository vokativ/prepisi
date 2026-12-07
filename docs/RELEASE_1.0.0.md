# Prepiši 1.0.0 — release preparation

Status (2026-12-07): **1.0.0 is approved and live on Chrome Web Store, Microsoft Edge Add-ons and Firefox AMO** (submitted 2026-12-04; verified publicly 2026-12-07). 0.9.3 is superseded. Commit `1f9c11d` and tag `v1.0.0` are pushed to origin.
Submission states on 2026-12-04 were Chrome: Pending review (automatic publishing), Edge: In review, Firefox AMO (desktop + Android): Awaiting Review.
Source version is 1.0.0 (`package.json` and `manifest.json`;
`scripts/build-extension.mjs` and `scripts/package.mjs` read them, so
`dist/prepisi-1.0.0-*.zip` is what `npm run package` produces).

Live check 2026-12-07 without logging in (one request per store):

| Store | Live version | Evidence |
| --- | --- | --- |
| Chrome Web Store | 1.0.0, "Updated December 4, 2026" | public listing page |
| Firefox AMO | 1.0.0, add-on last updated 2026-12-04T02:01:46Z | `https://addons.mozilla.org/api/v5/addons/addon/prepisi-converter/` (`current_version`) |
| Microsoft Edge Add-ons | 1.0.0, last update 2026-12-04 | public `getproductdetailsbycrxid` listing endpoint |

Baseline before approval (checked 2026-12-03): 0.9.3 on all three stores
(Chrome "Updated August 27, 2026"; AMO file created 2026-08-25; Edge last update 2026-08-25).

## What changed since 0.9.3

- New option **Prilagođeni nazivi stranih glavnih gradova** (options page,
  `chrome.storage.local` key `localizeCapitals`, **on by default**). Capital-city
  exonyms for all world capitals, Serbian target forms from the government
  commission list (Washington → Вашингтон, Bruxelles → Брисел, Washington, D.C. →
  Вашингтон, Canberra → Канбера). Mexico City converts to the colloquial Serbian
  form Мексико Сити. When off, the original Latin name is kept.
- Loanword spellings (127 lemmas): summit → самит, jazz → џез, e-mail → имејл.
- Cyrillic → Latin now covers Ukrainian, Belarusian, Russian, Bulgarian,
  Macedonian and Kazakh letters; Russian follows the Pravopis transcription
  (Объект → Objekt, Ельцин → Jeljcin), with a lexicon of major Russian cities
  and figures (Sankt Peterburg, Rostov na Donu, Dostojevski).
- Foreign names are no longer half-converted (Ciudad de México, Chicago,
  St. George's Hospital).
- OOoTranslit-derived digraph exceptions (инјекција, Танјуг, оджалити, поджупан)
  and an exact-term overlap fix.
- Protected names: 711 → 805 unique (software foundations and projects such as
  Apache, Mozilla, Eclipse, Debian).
- Research notes: `research/CAPITAL_NAMES.md`, `research/LOANWORD_SPELLINGS.md`,
  `research/SERBIAN_EXONYM_AUTHORITIES.md`.

## Permission diff (0.9.3 → 1.0.0): none

Method (2026-12-03): extracted `git HEAD` to a temporary directory, ran
`node scripts/build-extension.mjs all --build-root=…` there and in the working
tree (before the version bump), and diffed the four generated
`manifest.json` files.

- Chromium, Edge, Firefox and Safari manifests: **byte-identical**.
- `git diff HEAD --stat` shows no change to `manifests/`,
  `scripts/build-extension.mjs` or `src/curated-portals.js`; `manifest.json`
  differs only by `version`.
- Chromium/Edge/Safari: `activeTab`, `scripting`, `storage` plus
  `optional_host_permissions` `http://*/*`, `https://*/*` (unchanged). Firefox adds
  `webNavigation` and 600 generated `host_permissions` patterns (unchanged; the
  live AMO 0.9.3 file reports the same four permissions and 600 host patterns).
- The `src/` diff adds no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`,
  `importScripts` or remote URL use. The only added URLs are citation strings in
  the bundled company-name data. The new `src/capital-exonyms.js` and
  `src/loanword-spellings.js` are static data files, loaded by `options.html` and
  by the existing `scripting.executeScript` file list in `src/site-persistence.js`.

## Store text

### Firefox AMO — "Release notes" (en, 447 characters)

```text
New setting "Prilagođeni nazivi stranih glavnih gradova" (on by default): foreign capitals such as Washington, Bruxelles, Mexico City become Serbian Cyrillic names (Вашингтон, Брисел, Мексико Сити); off keeps the original Latin name. Also: fuller Cyrillic→Latin for Russian, Ukrainian, Belarusian, Bulgarian, Macedonian, Kazakh; loanwords (summit→самит, jazz→џез); more protected names (Apache, Mozilla, Debian). No new permissions; fully offline.
```

### Microsoft Edge — "Notes for certification" (451 characters)

```text
No new permissions or host permissions vs 0.9.3. Fully offline: no network requests, telemetry or remote code; all data is bundled static JS. New: options-page checkbox "Prilagođeni nazivi stranih glavnih gradova" (storage.local key localizeCapitals, default on). Test: open any page with "Washington" and "Bruxelles", convert Latin→Cyrillic: on gives Вашингтон/Брисел; untick, Save, convert again: names stay Latin. Source: github.com/vokativ/prepisi
```

### Chrome Web Store

The dashboard has no changelog field; the listing description is unchanged and
may stay as is. Optional single added sentence for the description (en):
"Foreign capital names can be rendered as Serbian Cyrillic exonyms (Washington →
Вашингтон); a setting turns this off." For the privacy tab keep the 0.9.3
answers (no data collected, no remote code, same permissions). Reviewer note,
same as 0.9.3: 100% offline, no remote code, source at the GitHub URL.

### Other languages (store-ready, 408–413 characters each)

Serbian, Latin:

```text
Nova opcija „Prilagođeni nazivi stranih glavnih gradova” (podrazumevano uključena): Washington, Bruxelles, Mexico City postaju Вашингтон, Брисел, Мексико Сити; isključena, ostaje izvorni naziv. Bolja ćirilica→latinica za ruski, ukrajinski, beloruski, bugarski, makedonski i kazahstanski; pozajmljenice (summit→самит, jazz→џез); više zaštićenih naziva (Apache, Mozilla, Debian). Bez novih dozvola, potpuno offline.
```

Serbian, Cyrillic:

```text
Нова опција „Прилагођени називи страних главних градова” (подразумевано укључена): Washington, Bruxelles, Mexico City постају Вашингтон, Брисел, Мексико Сити; искључена, остаје изворни назив. Боља ћирилица→латиница за руски, украјински, белоруски, бугарски, македонски и казахстански; позајмљенице (summit→самит, jazz→џез); више заштићених назива (Apache, Mozilla, Debian). Без нових дозвола, потпуно офлајн.
```

Croatian:

```text
Nova opcija „Prilagođeni nazivi stranih glavnih gradova” (zadano uključena): Washington, Bruxelles, Mexico City postaju Вашингтон, Брисел, Мексико Сити; isključena, ostaje izvorni naziv. Bolja ćirilica→latinica za ruski, ukrajinski, bjeloruski, bugarski, makedonski i kazahstanski; posuđenice (summit→самит, jazz→џез); više zaštićenih naziva (Apache, Mozilla, Debian). Bez novih dopuštenja, potpuno izvanmrežno.
```

## Packaging commands

```text
npm run check
npm run build:all
npm run package          # dist/prepisi-1.0.0-{chromium,edge,firefox,safari-source}.zip
node scripts/verify-build-outputs.mjs
npx web-ext lint --source-dir build/firefox
```

`npm run check` and `web-ext lint` have not been run for this preparation; run
them on the final committed tree. `build/` and `dist/` are git-ignored; never
commit them.

## Pre-submission checklist

Common (all stores):

- [x] Working tree committed, tagged `v1.0.0`, and pushed (the store notes link
      to the public repository).
- [x] `npm run check` passes; `npm run build:all` and `npm run package` produce
      1.0.0 artifacts; manifest `version` reads `1.0.0` in every target.
- [ ] Permission diff re-run against the final tree if `manifests/`,
      `scripts/build-extension.mjs` or `src/curated-portals.js` changed.
- [ ] Manual smoke test below passed on at least Chrome and Firefox desktop.

Chrome Web Store (dashboard, automatic publishing as for 0.9.3):

- [x] Upload `dist/prepisi-1.0.0-chromium.zip`.
- [ ] Privacy tab unchanged (no data collected; same permission justifications).
- [ ] Optional description sentence (above); add reviewer note.

Microsoft Edge Add-ons (Partner Center):

- [x] Upload `dist/prepisi-1.0.0-edge.zip`.
- [x] Paste the "Notes for certification" text above.

Firefox AMO (desktop and Android):

- [x] `web-ext lint` reports 0 errors/warnings.
- [x] Upload `dist/prepisi-1.0.0-firefox.zip`.
- [x] **Source-code archive required**: the package contains generated data
      (`src/generated/*.js`, company-name, lexicon and comtext data) that reviewers
      cannot read as hand-written source. Upload the tagged source archive, built
      from the committed tag so git-ignored caches and archives are excluded:
      `git archive --format=zip --prefix=prepisi-1.0.0-source/ -o dist/prepisi-1.0.0-source.zip v1.0.0`.
      Build notes for the reviewer: Node.js, no dependencies required to
      reproduce the package; run `npm run build:firefox` (or `npm run package`)
      and compare `build/firefox` with the submitted zip. `npm run build:data`
      regenerates the data only when the uncommitted large local inputs
      (`research/cache/`, srLex/hrLex archives) are supplied; the generated
      files are committed.
- [x] Paste the AMO release notes above (en); no data-collection change.

Safari: **postponed** (Apple Developer Program not enrolled); the
`safari-source` zip is generated for the future wrapper only and is not uploaded to any store.

## Manual smoke test of the new toggle

Automated version of steps 2–4 (Chrome and Firefox, headless, installed build):
`npm run test:extension-smoke`. The manual run on a real page remains:

Run on Chrome and Firefox desktop with the built 1.0.0 package:

1. Open an Index.hr (or other Croatian news) article that mentions Washington,
   Bruxelles or a summit; if none is current, use any page containing those words.
2. Popup → Cyrillic: Washington → Вашингтон, Bruxelles → Брисел, summit → самит.
3. Options → untick **Prilagođeni nazivi stranih glavnih gradova** (shown in the
   interface script), Save, reload/reconvert: capital names stay Latin
   (Washington, Bruxelles); loanwords such as summit → самит are unaffected.
4. Re-tick, Save, reconvert: the Cyrillic forms return. Restore must return the
   original text exactly in both states.

## Owner actions

- Submitted to the Chrome, Edge and AMO dashboards on 2026-12-04.
- Created the `v1.0.0` tag and the AMO source archive.
- Re-check live store versions after approval and before announcing.
- `npm run test:extension-smoke` passed 9/9 in headless Chrome 158 and
  Firefox 161 on Linux (2026-12-04): installed package, options toggle default
  on, popup conversion with capitals on and off, exact Restore. A manual pass on
  a real Croatian news page remains.
- Retest the Mozilla-signed XPI on Firefox desktop and Android (remembered
      navigation); still open from 0.9.3.
- Optional: Edge desktop/mobile smoke tests and a Linux smoke pass remain open as
      before.
