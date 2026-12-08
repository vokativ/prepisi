# Prepiši

> Read Serbian, Croatian, Bosnian and Montenegrin web pages in the script and
> pronunciation you prefer: Latin ↔ Cyrillic and Ekavian ↔ Ijekavian ↔ Ikavian,
> entirely offline.

[![Checks](https://github.com/vokativ/prepisi/actions/workflows/ci.yml/badge.svg)](https://github.com/vokativ/prepisi/actions/workflows/ci.yml)

<p align="center">
  <a href="https://chromewebstore.google.com/detail/prepi%C5%A1i/lgcbhfgbbjdhglmomlgkbeikcngjhikb">
    <img src="docs/images/badges/badge-chrome.svg" alt="Available in the Chrome Web Store" height="48">
  </a>
  <a href="https://addons.mozilla.org/firefox/addon/prepisi-converter/">
    <img src="docs/images/badges/badge-firefox.svg" alt="Available on Firefox Add-ons" height="48">
  </a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/prepi%C5%A1i/idgdmkmmdemdhdkenlodijkljpbckool">
    <img src="docs/images/badges/badge-edge.svg" alt="Available on Microsoft Edge Add-ons" height="48">
  </a>
</p>

<p align="center">
  <img src="docs/images/preview-conversion.png" alt="Before and after Prepiši on four news portals: Danas converted from Ekavian to Ijekavian with changed words highlighted, and Jutarnji, N1 and Klix converted from Latin to Cyrillic with foreign names and brands left unchanged" width="100%">
</p>

Prepiši converts the text of the page you are reading, in place and reversibly.
Pick a script (Latin or Cyrillic) and a pronunciation (Ekavian, Ijekavian or
Ikavian beta) from the popup and the choice applies immediately. Conversion runs
locally in the browser from bundled data: there is no server, account, analytics
or telemetry, and no network request is made while you browse.

## Install

| Browser | Listing | Live version |
|---|---|---|
| Chrome / Chromium | [Chrome Web Store](https://chromewebstore.google.com/detail/prepi%C5%A1i/lgcbhfgbbjdhglmomlgkbeikcngjhikb) | 1.1.0 |
| Firefox (desktop and Android) | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/prepisi-converter/) | 1.1.0 |
| Microsoft Edge | [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/prepi%C5%A1i/idgdmkmmdemdhdkenlodijkljpbckool) | 1.1.0 |

Version 1.1.0 is live on all three stores (see the [changelog](CHANGELOG.md)
and [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md)). Safari builds can be
generated from the same source, but Prepiši is not on the App Store.

To run the current source instead, see [Quickstart for developers](#quickstart-for-developers).

## Features

- **Script conversion:** Latin ↔ Cyrillic, including `lj`, `nj` and `dž`
  capitalization, Montenegrin `ś / ź`, and false-digraph cases such as
  `injekcija`. The interface script can be switched independently.
- **Ekavian ↔ Ijekavian ↔ Ikavian:** reviewed word families and exact forms
  built from pinned sources, including the Matica srpska *Rečnik srpskoga jezika*
  (2011) reference list, with srLex/hrLex-derived inflections. Ikavian is
  labelled beta and covers a smaller reviewed set. Conversions combine, for
  example Ijekavian Cyrillic → Ekavian Latin. Details and evidence levels:
  [`docs/DIALECT_DATA.md`](docs/DIALECT_DATA.md).
- **Capital-city exonyms:** foreign capitals become Serbian Cyrillic names
  (`Washington` → `Вашингтон`, `Bruxelles` → `Брисел`). The options-page setting
  **Prilagođeni nazivi stranih glavnih gradova** is on by default; off keeps the
  original Latin name.
- **Loanwords:** a reviewed table of 127 spellings that Croatian keeps and
  Serbian adapts (`summit` → `самит`, `jazz` → `џез`, `e-mail` → `имејл`).
- **Russian and other Cyrillic → Latin:** Ukrainian, Belarusian, Russian,
  Bulgarian, Macedonian and Kazakh letters; Russian follows the Pravopis
  transcription (`Объект` → `Objekt`, `Ельцин` → `Jeljcin`) with a lexicon of
  major cities and figures.
- **Protected names:** code, form fields, editable areas, URLs, emails, handles,
  explicitly foreign-language spans, built-in brands, 805 official-capitalization
  company and open-source names, and your own custom protected terms stay
  untouched; foreign names are not half-converted.
- **Reversible and page-aware:** every conversion is recalculated from the
  original text, a scoped observer handles dynamic pages, and an optional
  highlight marks only dialect changes using browser-native text ranges without
  rewriting page HTML.
- **Remember on this site:** optionally reapply your choices after navigation,
  for the exact host or a finite reviewed list of news-portal aliases. The popup
  lists the exact hostnames before asking for access.
- **Fast and light:** converts a long article in a fraction of a second, loads
  the dialect vocabulary only when a pronunciation is chosen, and keeps no copy
  of the converted text in memory.
- **Privacy:** offline, no telemetry, no browsing-data storage, minimal
  permissions. See [`PRIVACY.md`](PRIVACY.md) and [`SECURITY.md`](SECURITY.md).

## Quickstart for developers

The runtime and the ordinary tests and builds need only Node.js (22 is what
continuous integration uses; [`CONTRIBUTING.md`](CONTRIBUTING.md) documents 18 or
newer) and no `npm install`.

```text
npm run check               # syntax checks plus the offline test suite
npm run build:all           # unpacked chromium, edge, firefox, safari in build/
node scripts/verify-build-outputs.mjs   # structural check of build/
npm run package             # ZIPs in dist/ (Chromium, Edge, Firefox, Safari source)
npm run test:browser-dom    # fixture checks in headless Chrome and Firefox
npm run test:extension-smoke  # installs the built extension and drives popup/options
npm run bench               # converter load time and throughput
```

`build/` and `dist/` are git-ignored. To load a build, open `chrome://extensions`
(or `edge://extensions`), enable **Developer mode**, choose **Load unpacked** and
select `build/chromium` (or this repository folder). Firefox temporary-add-on
steps are in [`docs/LOCAL_INSTALL.md`](docs/LOCAL_INSTALL.md); the browser tests
and the manual test matrix are in [`docs/TESTING.md`](docs/TESTING.md).

The extension cannot run on browser system pages, extension stores or other pages
where browsers forbid extensions. Temporary access normally ends when you leave
the page. Prepiši never uses a registrable-domain wildcard and never requests
required access to every site; see the
[curated portal catalog and research](research/CURATED_EDITORIAL_PORTALS.md).

Known limits: automatic remembered navigation in the Mozilla-signed Firefox
package still needs a desktop and Android retest
([dated Android test](docs/FIREFOX_ANDROID_TEST.md)), and Prepiši is not in the
Apple App Store. The dated list of next steps is in
[`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

## Project layout

| Path | Contents |
|---|---|
| `src/` | Runtime: converter, dialect data, content script, popup, options, platform adapter, and `src/generated/` data |
| `manifest.json`, `manifests/` | Base (Chromium) manifest and the Edge, Firefox and Safari overlays merged at build time |
| `_locales/` | Extension name and description in English, Serbian, Croatian and Bosnian |
| `assets/` | Toolbar icons and popup wordmark |
| `data/` | Reviewed dialect-relation inputs, review ledgers and RSJ 2011 lemma data |
| `scripts/` | Data builders, discovery and audit tools, build, verify and package scripts, browser test drivers, benchmark |
| `test/` | Unit, integration and fixture tests (`node --test`) |
| `research/` | Evidence notes and generated review reports |
| `docs/` | Status, release notes, test reports, linguistics and dialect-data guides, screenshots and badges |
| `design/` | Brand concept sketches |

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md): what changed in each release.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): local setup, pull requests, and the safe review workflow for `jat-candidates.csv`.
- [`docs/LINGUISTICS.md`](docs/LINGUISTICS.md): linguistic scope: jat reflexes, `dj`/`đ`/`dž`, foreign names and brand protection, how the lexicons fit, frequent-word discovery, and the sources used for the rules.
- [`docs/DIALECT_DATA.md`](docs/DIALECT_DATA.md): what each pronunciation choice means, evidence levels, source files, and how to add or reject a relation.
- [`docs/TESTING.md`](docs/TESTING.md): automated and browser test commands, and the manual test matrix.
- [`HUMAN_TEST.md`](HUMAN_TEST.md): the pre-release real-site pass.
- [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md): verified baseline, store status and next release work.
- [`docs/RELEASE_1.1.0.md`](docs/RELEASE_1.1.0.md), [`docs/RELEASE_1.0.0.md`](docs/RELEASE_1.0.0.md), [`docs/RELEASE_COVERAGE.md`](docs/RELEASE_COVERAGE.md): release notes, permission diffs, store checklists and coverage.
- [`docs/LOCAL_INSTALL.md`](docs/LOCAL_INSTALL.md): per-browser development installs.
- [`research/BROWSER_COMPATIBILITY.md`](research/BROWSER_COMPATIBILITY.md): browser targets, support decisions and official vendor sources.
- [`research/DIALECT_RESEARCH.md`](research/DIALECT_RESEARCH.md), [`research/COUNTRY_DEMONYM_AUDIT.md`](research/COUNTRY_DEMONYM_AUDIT.md), [`research/CAPITAL_NAMES.md`](research/CAPITAL_NAMES.md), [`research/SERBIAN_EXONYM_AUTHORITIES.md`](research/SERBIAN_EXONYM_AUTHORITIES.md), [`research/LOANWORD_SPELLINGS.md`](research/LOANWORD_SPELLINGS.md): evidence behind the data.
- [`SECURITY.md`](SECURITY.md), [`PRIVACY.md`](PRIVACY.md), [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md): security policy, privacy policy, source credits, community standards.
- [`AGENTS.md`](AGENTS.md): repository guardrails for coding agents.

Bad-conversion and dialect-data issue forms are under `.github/ISSUE_TEMPLATE`,
and the [continuous-integration workflow](.github/workflows/ci.yml) runs
`npm run check`, the all-target build and the build verification on every push
and pull request.

## License

Prepiši is distributed under the **GNU General Public License v3.0 only**
(`GPL-3.0-only`); see [`LICENSE`](LICENSE). Copyright © 2026 Prepiši
contributors. Language data keeps durable attribution to its source datasets in
[`ATTRIBUTIONS.md`](ATTRIBUTIONS.md), including COMtext.SR, srLex/hrLex, the
Mići Princ corpus, Unicode CLDR and Matica srpska's RSJ 2011; the licensing
matrix is in [`docs/DIALECT_DATA.md`](docs/DIALECT_DATA.md#licensing-matrix-and-public-release-gate).
If an organization has an integration need that cannot use GPLv3, contact the
maintainers.
