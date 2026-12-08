# Changelog

All notable changes to Prepiši are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Store availability
and review state are tracked in [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

## [Unreleased]

### Fixed

- Site names written as domains (`Nova.rs`, `N1info.rs`, `b92.net`, photo
  credits such as `Vesna Lalić/Nova.rs`) stay in Latin when converting to
  Cyrillic instead of becoming `Нова.рс`.

## [1.1.0] - in review

Submitted to Chrome Web Store, Firefox Add-ons and Microsoft Edge Add-ons.
`v1.0.0` remains the published version at the time of submission. Changes since the
`v1.0.0` tag. No permission changes compared with 1.0.0. Chrome and Edge
restore remembered-site registrations after update without requesting new
access (see [`docs/RELEASE_1.1.0.md`](docs/RELEASE_1.1.0.md)).

### Added

- Dialect data from owner-reviewed corrections against Matica srpska, *Rečnik
  srpskoga jezika* (2011): 341 jat candidates approved and 26 rejected, each
  with a page citation. The RSJ reference lemmas (3,469 pairs) are expanded
  through srLex/hrLex morphology (Tier A) and a grammar generator (Tier B,
  attested forms only). The generated lexicon grows from 3,845 rows (152 KB) to
  29,508 distinct surface pairs (1.22 MB, about 183 KiB gzipped), merged into
  29,623 exact dialect groups.
- Input-only Ijekavian aliases (for example `sjedjeti`, `vrijedjeti`,
  `naslijeđe`, `bljesak`, `usljed`) that are recognised on input but never emitted.
- A lexical frequency guard in the lexicon build (`createLexicalGuard`): every
  pair that srLex/hrLex morphology produces is checked against wordform
  statistics of both lexicons and dropped when its Ekavian form is also a normal
  Croatian word, its Ijekavian form is also a normal Serbian word, or either form
  is only a proper noun. It rejects 231 distinct pairs and is reported in
  `research/generated/rsj-tiers.json`.
- Context rules for homographs that the data cannot separate: `leti`, `leta`,
  `letu`, `letom` (summer or flight/flying), `sveta`, `svetu`, `svetom` (world or
  holy), `veće`, `veća`, `veću`, `većem` (council or comparative) and `video`
  (participle or noun). Each form converts only in its marked reading and is
  otherwise left unchanged; the reverse direction is unaffected.
- Cross-platform browser tests for Chrome and Firefox: `npm run test:browser-dom`
  (fixture checks) and `npm run test:extension-smoke` (installs the built
  extension and drives the options page and popup). Written for Linux, macOS and
  Windows; verified on Linux.
- `npm run bench` for converter load time and throughput.

### Changed

- Variant-slot and `-eo/-io` participle recovery with homograph guards; the
  dialect index is built lazily on the first dialect conversion.
- `data/jat-discovery/blocked.json` grows from 1 to 180 reviewed rejections and
  now applies to every generated source, with an optional `scope: "surface"`
  that rejects one inflected row but keeps its lemma relation.
- Memory per converted tab is lower than in 1.0.0 although the lexicon is about
  eight times larger (Chrome 158, 205 KB test page, retained V8 heap after
  apply, median of 5 runs): script-only 3.51 to 1.04 MB, Ijekavian 2.83 to
  1.67 MB, Cyrillic plus Ijekavian 3.48 to 1.92 MB (dialect figures include
  0.30 MB of typed arrays). The same page with the 1.1.0 data but without these
  changes needed 5.65, 6.86 and 7.95 MB. Firefox JS zone after apply (measured
  with caveats): 2.44 to 1.58 MB script-only, 1.97 to 1.08 MB Ijekavian. Method
  and tables in [`research/MEMORY_FOOTPRINT.md`](research/MEMORY_FOOTPRINT.md).
  How:
  - The content script no longer keeps the converted text of every node (a
    32-bit fingerprint is enough to recognise its own output) and no longer
    holds a strong list of converted nodes. Appending and removing 2,000
    paragraphs on a dynamic page used to leave 4,041 detached nodes and 6.4 MB
    behind; it now leaves 0.11 MB and no nodes. Restore walks the live document
    instead.
  - The dialect data ships as a compact packed table
    (`src/generated/dialect-packed.js`, front-coded forms and delta-coded group
    rows, about 370 KB) built by `npm run build:packed` and checked by
    `test/dialect-packed.test.js`, instead of the raw lexicon rows.
  - Script-only (Latin/Cyrillic) tabs do not load the dialect data at all. The
    popup injects only the files that are missing in the tab, and both the
    remembered-site registration and the Firefox background injection follow the
    stored rule, so a script-only rule never loads dialect data.
- The same conversion is faster without changing its output. Repeated regular
  expressions and locale operations are prepared once, and a parent element's
  eligibility is reused within one conversion pass. Highlight styling is loaded
  only when dialect highlighting is actually on, for both the popup and
  remembered sites. On the final packed build, an installed-extension popup
  click over a 180 KB mixed article took 507 to 151 ms for Cyrillic and 326 to
  146 ms for Ijekavian in Chrome 158, and 351 to 129 ms and 289 to 129 ms in
  Firefox 162 (median of three interleaved runs; the earlier research prototype
  measured up to 4–5× on larger pages). A 25,020-output comparison against the
  preceding packed build had no text or highlight-offset differences.
- Package size: the Chromium/Edge zip is 201,774 bytes (1.0.0: 150,382) and
  `build/chromium` is 739,357 bytes unpacked (1.0.0: 512,154). The raw lexicon
  rows (1.22 MB) stay in the repository as build input and are no longer
  packaged. Per-tab injection of a script-only page takes about 47 ms instead of
  76 ms.

### Fixed

- Homograph rewrites in 1.0.0: with an Ijekavian target `Bolje nego juče, u podne`
  became `Bolje njego juče, u podnije`, `Imamo veće iskustvo` became `Imamo
  vijeće iskustvo` and `Pogledajte video` became `Pogledajte vidio`. `nego`,
  `podne` and the comparative `veće` now stay, the council `veće` and `video`
  convert only in their marked reading (context rules above).
- Names that are also common words keep their spelling: `Vera`, `Levi` and `Bela`
  (and the other forms of `vera`/`bela`), written with a capital mid-sentence or
  followed by a capitalised surname, no longer become `Vjera`, `Lijevi` or
  `Bijela` (`Vera Jovanović`, `Primo Levi`, `Bela Bartok`); lower-case use and
  `Bela kuća` still convert. `mesni`, `mesna` and the other forms stay "of
  meat" (`mesne prerađevine`) and become `mjesni`/`mjesna` only before a
  local-administration noun (`mesna zajednica` becomes `mjesna zajednica`).
  Rules in `docs/DIALECT_DATA.md`.
- Reviewed blocks keep the larger 1.1.0 lexicon from rewriting other words: the
  numeral `sedam`, `veče`, `test` (`testa`, `testu`, `testom`, `testima`), `uvreda`
  (`uvrede`, `uvredi`), `plesni`, `svete` and the pronoun `njega` (`nega`); the
  Ekavian 3rd-person-plural present forms that are spelled the same in Ijekavian
  (`dožive`, `izvole`, `izgore`, ...); `razvijati` and `zavijati` (RSJ's different
  verbs `razvejati` and `zavejati` are withheld); and proper names such as
  `Zenica`, `Sutjeska`, `Brest`, `Sena`, `Celje`, `Bled` and the surnames `Delić`
  and `Cvetić`.

## [1.0.0] - 2026-12-04

Submitted to the Chrome Web Store, Microsoft Edge Add-ons and Firefox Add-ons
(desktop and Android) on 2026-12-04; approved and live on all three stores
(verified 2026-12-07), superseding 0.9.3. Tag `v1.0.0`. No permission
changes compared with 0.9.3 (see [`docs/RELEASE_1.0.0.md`](docs/RELEASE_1.0.0.md)).

### Added

- Capital-city exonyms for all world capitals, following the Serbian government
  commission list (`Washington` → `Вашингтон`, `Bruxelles` → `Брисел`). The new
  options-page setting **Prilagođeni nazivi stranih glavnih gradova** is on by
  default; when off, the original Latin name is kept.
- A reviewed table of 127 loanword spellings that Croatian keeps and Serbian
  adapts (`summit` → `самит`, `jazz` → `џез`, `e-mail` → `имејл`).
- Cyrillic → Latin conversion for Ukrainian, Belarusian, Russian, Bulgarian,
  Macedonian and Kazakh letters. Russian follows the Pravopis transcription
  (`Объект` → `Objekt`, `Ельцин` → `Jeljcin`) with a lexicon of major Russian
  cities and figures.
- Protected names extended from 711 to 805 unique entries with free and
  open-source software foundations and projects such as Apache, Mozilla,
  Eclipse and Debian.
- Research notes on capital names, loanword spellings and Serbian exonym
  authorities.

### Fixed

- Foreign names such as `Ciudad de México`, `Chicago` and `St. George's Hospital`
  are no longer half-converted.
- Digraph exceptions derived from OOoTranslit (`инјекција`, `Танјуг`, `оджалити`,
  `поджупан`) and an exact-term overlap.

## 0.9.3 - 2026-08-25

Source version 0.9.3 (no tag). Live on Firefox Add-ons and Microsoft Edge Add-ons from 2026-08-25; submitted to
the Chrome Web Store on 2026-08-27 and live there at the last check on
2026-12-03.

### Added

- The curated remembered-site catalog grew from 81 to 137 reviewed editorial
  portal families: regional IT and technology outlets, dedicated regional sports
  publications, betting-linked sports portals (on a narrow tier), long-form
  culture press, and three multi-language broadcaster sections (Deutsche Welle,
  BBC News na srpskom, SBS). Firefox predeclares 600 explicit host patterns for
  the catalog; Chromium, Edge and Safari still request a host only after the user
  opts into **Remember on this site**.

## [0.9.2] - 2026-08-24

Tag `v0.9.2`.

### Added

- Localized extension name and description for English, Serbian, Croatian and
  Bosnian (`_locales/`). Chrome's fixed locale list excludes Bosnian, so Chrome
  falls back to English there.
- `npm run package` now runs on any operating system with only Node.js, using a
  dependency-free ZIP writer; the Windows-only PowerShell packager was removed.

### Fixed

- The build verifier no longer rejects the tokenized `__MSG_extName__` manifest
  name.

## [0.9.1] - 2026-08-17

Tag `v0.9.1`. First version submitted to the stores.

### Added

- Chrome, Edge and Firefox (desktop and Android) packages generated from one
  offline engine, plus Safari source for macOS and iOS.
- Original `PRE` / `ПРЕ` toolbar icons.

### Fixed

- Restore is page-local; `rts.rs` and `www.rts.rs` share one remembered rule
  while unrelated hosts such as Klix stay isolated.

## 0.9.0 and earlier - 2026-08-12

Initial development. Established the architecture and feature set that later
releases build on:

- Latin ↔ Cyrillic conversion and Ekavian ↔ Ijekavian conversion, with reviewed
  three-way Ikavian coverage, built from reviewed families, aligned-corpus
  observations (COMtext.SR, Mići Princ) and srLex/hrLex-derived inflections.
- Popup controls that apply immediately and are tab-local, optional
  **Remember on this site** persistence, a Latin/Cyrillic interface switch, and
  dialect-only highlighting that does not rewrite page HTML.
- Protected names, code, editable fields, URLs and foreign-language spans;
  reversible conversion and a scoped observer for dynamic pages.
- Offline-only design: no server, telemetry, analytics, account or browsing-time
  network request.

[Unreleased]: https://github.com/vokativ/prepisi/compare/v1.1.0...main
[1.1.0]: https://github.com/vokativ/prepisi/compare/v1.0.0...main
[1.0.0]: https://github.com/vokativ/prepisi/compare/v0.9.2...v1.0.0
[0.9.2]: https://github.com/vokativ/prepisi/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/vokativ/prepisi/releases/tag/v0.9.1
