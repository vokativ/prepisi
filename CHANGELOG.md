# Changelog

All notable changes to Prepiši are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Store availability
and review state are tracked in [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

## [Unreleased]

Work on `main` after the `v1.0.0` tag (commit `e7559c2`).

### Added

- Dialect data from owner-reviewed corrections against Matica srpska, *Rečnik
  srpskoga jezika* (2011): 341 jat candidates approved and 26 rejected, each
  with a page citation. The RSJ reference lemmas are expanded through srLex/hrLex
  morphology (Tier A) and a grammar generator (Tier B, attested forms only),
  bringing the lexicon-expanded set to 29,755 distinct surface pairs.
- Input-only Ijekavian aliases (for example `sjedjeti`, `vrijedjeti`,
  `naslijeđe`, `bljesak`, `usljed`) that are recognised on input but never emitted.
- Cross-platform browser tests for Chrome and Firefox: `npm run test:browser-dom`
  (fixture checks) and `npm run test:extension-smoke` (installs the built
  extension and drives the options page and popup). Written for Linux, macOS and
  Windows; verified on Linux.
- `npm run bench` for converter load time and throughput.

### Changed

- Variant-slot and `-eo/-io` participle recovery with homograph guards; the
  dialect index is built lazily.
- A context rule distinguishes the noun `video` from the participle `video`
  (`vidio`, `vidija`).

## [1.0.0] - 2026-12-04

Submitted to the Chrome Web Store, Microsoft Edge Add-ons and Firefox Add-ons
(desktop and Android) on 2026-12-04 and in review at the time of writing; 0.9.3
remains the live store version until approval. Tag `v1.0.0`. No permission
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

[Unreleased]: https://github.com/vokativ/prepisi/compare/v1.0.0...main
[1.0.0]: https://github.com/vokativ/prepisi/compare/v0.9.2...v1.0.0
[0.9.2]: https://github.com/vokativ/prepisi/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/vokativ/prepisi/releases/tag/v0.9.1
