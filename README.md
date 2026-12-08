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
  <img src="docs/images/preview-conversion.png" alt="Prepiši on N1, Index.hr, and Klix — dialect and script conversion" width="100%">
</p>

Prepiši converts the text of the page you are reading, in place and reversibly.
Pick a script (Latin or Cyrillic) and a pronunciation (Ekavian, Ijekavian or
Ikavian beta) from the popup and the choice applies immediately. Conversion runs
locally in the browser from bundled data: there is no server, account, analytics
or telemetry, and no network request is made while you browse.

## Install

| Browser | Listing | Live version |
|---|---|---|
| Chrome / Chromium | [Chrome Web Store](https://chromewebstore.google.com/detail/prepi%C5%A1i/lgcbhfgbbjdhglmomlgkbeikcngjhikb) | 1.0.0 |
| Firefox (desktop and Android) | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/prepisi-converter/) | 1.0.0 |
| Microsoft Edge | [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/prepi%C5%A1i/idgdmkmmdemdhdkenlodijkljpbckool) | 1.0.0 |

Version 1.1.0 was submitted to all three stores on 2026-12-08 and is in review;
until it is approved the listings serve 1.0.0. 1.1.0 converts pages faster, uses
less memory per tab and covers about 29,500 Ekavian/Ijekavian form pairs; see
the [changelog](CHANGELOG.md). Store versions were last checked on
2026-12-08 (see [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md)). Safari
builds can be generated from the same source, but Prepiši is not on the App
Store.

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

### Screenshots

<p align="center">
  <img src="docs/images/store/screenshot-1-dialect-danas.png" alt="Dialect conversion on Danas" width="48%">
  <img src="docs/images/store/screenshot-2-script-rts.png" alt="Script conversion on RTS" width="48%">
</p>
<p align="center">
  <img src="docs/images/store/screenshot-3-script-jutarnji.png" alt="Script conversion on Jutarnji.hr" width="48%">
  <img src="docs/images/store/screenshot-4-privacy-klix.png" alt="Privacy summary shown with Klix.ba" width="48%">
</p>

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
steps are in [`docs/LOCAL_INSTALL.md`](docs/LOCAL_INSTALL.md). The browser tests
and the manual test matrix are described under
[Testing in detail](#testing-in-detail).

The extension cannot run on browser system pages, extension stores or other pages
where browsers forbid extensions. Temporary access normally ends when you leave
the page. Prepiši never uses a registrable-domain wildcard and never requests
required access to every site; see the
[curated portal catalog and research](research/CURATED_EDITORIAL_PORTALS.md).

Firefox Android manual conversion has passed, but automatic remembered
navigation has not yet passed in an unsigned temporary installation. See the
[dated Android test](docs/FIREFOX_ANDROID_TEST.md) and the
[MV3 event-page research](research/FIREFOX_MV3_ANDROID_EVENT_PAGES.md).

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
| `docs/` | Status, release notes, test reports, dialect-data guide, screenshots and badges |
| `design/` | Brand concept sketches |

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md): what changed in each release.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): local setup, pull requests, and the safe review workflow for `jat-candidates.csv`.
- [`docs/DIALECT_DATA.md`](docs/DIALECT_DATA.md): what each pronunciation choice means, evidence levels, source files, and how to add or reject a relation.
- [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md): verified baseline, store status and next release work.
- [`docs/RELEASE_1.1.0.md`](docs/RELEASE_1.1.0.md): 1.1.0 release notes, memory and speed measurements, permission diff and store checklists.
- [`docs/RELEASE_1.0.0.md`](docs/RELEASE_1.0.0.md): 1.0.0 release notes, permission diff and store checklists.
- [`docs/RELEASE_COVERAGE.md`](docs/RELEASE_COVERAGE.md): release coverage notes.
- [`docs/LOCAL_INSTALL.md`](docs/LOCAL_INSTALL.md): per-browser development installs.
- [`HUMAN_TEST.md`](HUMAN_TEST.md): the pre-publication real-site pass.
- [`research/BROWSER_COMPATIBILITY.md`](research/BROWSER_COMPATIBILITY.md): browser support decisions and official vendor sources.
- [`research/DIALECT_RESEARCH.md`](research/DIALECT_RESEARCH.md), [`research/COUNTRY_DEMONYM_AUDIT.md`](research/COUNTRY_DEMONYM_AUDIT.md), [`research/CAPITAL_NAMES.md`](research/CAPITAL_NAMES.md), [`research/SERBIAN_EXONYM_AUTHORITIES.md`](research/SERBIAN_EXONYM_AUTHORITIES.md), [`research/LOANWORD_SPELLINGS.md`](research/LOANWORD_SPELLINGS.md): evidence behind the data.
- [`SECURITY.md`](SECURITY.md), [`PRIVACY.md`](PRIVACY.md), [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md): security policy, privacy policy, source credits, community standards.
- [`AGENTS.md`](AGENTS.md): repository guardrails for coding agents.

Bad-conversion and dialect-data issue forms are under `.github/ISSUE_TEMPLATE`,
and the [continuous-integration workflow](.github/workflows/ci.yml) runs
`npm run check`, the all-target build and the build verification on every push
and pull request.

## License and attribution

Prepiši is distributed under the **GNU General Public License v3.0 only**
(`GPL-3.0-only`); see [`LICENSE`](LICENSE). Language data keeps durable
attribution to its source datasets in [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md),
including COMtext.SR, srLex/hrLex, the Mići Princ corpus, Unicode CLDR and
Matica srpska's RSJ 2011. See [License and integration](#license-and-integration)
below for the licensing details.

## Testing in detail

For a controlled installed-extension test, serve `test/fixture.html` from a
local HTTP server, load the extension, and exercise the matrix below through the
extension popup—not the fixture's green development buttons.

Two automated browser commands drive Chrome and Firefox headless (written for
Linux, macOS and Windows; verified on Linux). Each run uses a fresh temporary
profile and ephemeral ports and never attaches to a browser you already have open:

- `npm run test:browser-dom` serves `test/fixture.html` and runs the fixture checks
  in each browser. Because the fixture imports repository source directly, it does
  not validate extension installation, popup controls, the manifest, or browser
  permissions.
- `npm run test:extension-smoke` rebuilds `build/chromium` and `build/firefox`,
  installs each unpacked into its browser, and drives the real options page and
  popup against `test/smoke-page.html`: the capitals toggle
  (Washington → Вашингтон, Bruxelles → Брисел; off keeps them Latin while
  `summit` → самит still converts), protected text, and exact Restore. The
  scripts' header comments list the automation compromises (toolbar click via the
  DevTools `Extensions.triggerAction` in Chrome; a curated-portal hostname for
  the Firefox page).

Both accept `--browser=chrome|firefox|all` (default `all`); a missing browser is
skipped with a message and the command fails only if no browser is found. Browser
discovery: `PREPISI_CHROME` / `PREPISI_FIREFOX` (full path to the binary), else
`google-chrome`, `google-chrome-stable`, `chromium`, `chromium-browser` /
`firefox` on `PATH`, else the standard macOS and Windows install locations. Chrome
137+ ignores `--load-extension`, so the smoke test installs through the DevTools
pipe with `--enable-unsafe-extension-debugging`; Firefox is driven over WebDriver
BiDi. On Ubuntu's snap Firefox the temporary profile is created under
`~/snap/firefox/common/` because the snap cannot read `/tmp`.

For the pre-publication real-site pass, follow [`HUMAN_TEST.md`](HUMAN_TEST.md).

| Source | Target script | Target pronunciation | Expected sample |
|---|---|---|---|
| `mleko` | Latin | Ijekavian | `mlijeko` |
| `млијеко` | Latin | Ekavian | `mleko` |
| `Njegoš` | Cyrillic | Original | `Његош` |
| `ЉУБЉАНА` | Latin | Original | `LJUBLJANA` |
| `vrijeme` | Cyrillic | Ikavian | `ВРИМЕ` only when source is uppercase; otherwise `вриме` |

Also check restoration, dynamically added text, protected brands, custom protected
terms, English `lang` spans, and skipped `code` content.

## Linguistic scope

The standard high-level division by the reflex of historical *jat* is Ekavian,
(I)jekavian, and Ikavian. Short `je` and long `ije` are normally part of the same
Ijekavian system, not separate extension targets. Matica hrvatska describes the
three reflexes with examples such as `svet / svijet / svit`.

Script conversion is largely deterministic. Pronunciation conversion is not: word
history, inflection, meaning, and regional usage matter. The prototype therefore
starts with 52 auditable word families and 317 reviewed form rows in
`src/dialect-data.js` instead of a global `e → ije` rule that would corrupt
ordinary words. It then adds compact generated rows from pinned source data,
for 4,102 exact rows in version 0.9 and 29,869 merged exact rows now (most of
the growth comes from the Matica srpska RSJ 2011 reference list). There are 257 three-way
Ekavian/Ijekavian/Ikavian rows, including 80 inflections derived from 15
Mići Princ-attested lemma families; the remainder deliberately support the safer
Ekavian/Ijekavian directions only. Ikavian is labeled beta because it has
multiple regional realizations and more collisions with unrelated standard
words. The vocabulary grows through reviewed families and real-page regression
cases such as `vetar ↔ vjetar`.

Foreign-name spelling is a separate layer. For example, `Richter ↔ Rihter` is
not a dialect change. Version 0.4 preserves a detected source-spelled foreign
name rather than producing broken character-by-character Cyrillic; a future
orthography option will require source-language transcription rules and a
reviewed name vocabulary.

Detection is deliberately conservative and cannot identify every personal name
from spelling alone. A name containing a strong foreign signal such as `y`, `w`,
`x`, `q`, `th`, or `ch` is preserved with adjacent capitalized name parts. A name
such as `Taron Egerton`, whose letters are all valid in ordinary BCMS Latin text,
currently falls through to script conversion, while `Toma Hardyja` is preserved
because of `y`. This is a known heuristic boundary, not a linguistic judgment
about either name. Protecting every capitalized phrase would also freeze many
local names that should be transliterated.

### `dj`, `đ`, and `dž`

`dj` is not a single letter in the shared Latin alphabet. The single letter is
`đ` (Cyrillic `ђ`), while `dž` is one of the three digraph letters together with
`lj` and `nj`. Therefore standard Ijekavian `ovdje` contains separate `d + j` and
transliterates as `овдје`, not `овђе`. The converter has a regression test for
`ovdje / đe / džem` so these three cases cannot collapse into one another.

Montenegrin adds a language-standard distinction rather than a jat-reflex rule:
its orthography lists both non-jotated `ovdje` and jotated `ovđe`, and similarly
`gdje / đe`, as doublets. Prepiši keeps `ovdje` for the general Ijekavian target;
a future Montenegrin-jotation preference should be a separate option, not hidden
inside the Ijekavian button.

The resource and library audit, including COMtext.SR, srLex/hrLex, CLASSLA,
Epitran, and existing transliteration packages, is in
[`research/DIALECT_RESEARCH.md`](research/DIALECT_RESEARCH.md).

### How the larger lexicons fit

The “millions” in srLex/hrLex are inflected, morphologically tagged rows, not
millions of dictionary headwords. srLex 1.3 contains 169,328 lemmas and
6,905,941 rows; hrLex 1.3 contains 164,206 lemmas and 6,427,709 rows. The
official gzip files are about 54.2 MiB and 52.0 MiB, while their tabular text
expands to about 1.19 GiB and 1.10 GiB because each form repeats eight fields.

Those full files are build-time inputs only. The current generated extension
files are roughly 35 KiB for corpus observations and 1.2 MB (about 175 KiB
gzipped) for lexicon-expanded
forms. Runtime conversion remains self-contained: no server, model download, or
page-text upload occurs.

srLex/hrLex are not themselves a parallel dialect dictionary. Prepiši supplies
lemma relationships from independent reviewed files and secondary corpora, then
uses matching morphological tags to expand safe inflections. COMtext currently
contributes 316 lemma relationships observed in one legal corpus, but that number
is explicitly non-exhaustive and is neither a rule nor a cap. The source folder
is additive so a larger Leximirka export or author-supplied list can be included
without changing the converter.

### Frequent-word discovery

`npm run discover:jat` streams the pinned official archives and ranks the 10,000
most frequent hrLex lemma families. Repeated analyses of the same lemma and
surface form are deduplicated before their absolute frequencies are summed. The
scanner proposes `ije/je → e` matches in srLex, checks equal part of speech and
morphosyntactic slots, and keeps `i → e` and all mechanical Ikavian suggestions
in the review queue only.

Version 0.5 examined 10,000 of 99,544 eligible hrLex lemmas. It found 876
candidates: 195 are now known, 58 new relationships met the strict automatic
criteria and passed a complete release audit, and 623 remain review-only. The
review report is `research/generated/jat-candidates.csv`. A semantic blocklist
keeps lookalikes such as `preko / prijeko` out, and a pinned hash prevents a
changed automatic list from entering a later runtime build without a new audit.

`npm run discover:ikavian` intersects those mechanical Ikavian suggestions with
the locally cached Mići Princ text and regenerates
`research/generated/ikavian-attestations.csv`. The pinned scan found 37 exact
lemma attestations; version 0.6 selects 15 and records unsafe exclusions with
reasons in `data/ikavian-relations/mici-princ.json`.

#### Reviewing candidate rows

`research/generated/jat-candidates.csv` is a generated worklist. Fill only the
`decision`, `reviewer`, and optional `review_notes` columns; use `approve`, `reject`,
or `defer`. Do not edit `generated_status`.

Run `npm run apply:jat-reviews` before regenerating the report. It copies decisions
to the durable ledger at `data/jat-discovery/reviews.csv`, creates the reviewed
relation source, and updates the semantic blocklist. `npm run discover:jat` and
`npm run build:data` perform this import automatically before they overwrite the
generated report. The earlier `OK (human review)` edit was migrated this way as the
approved `sudelovanje ↔ sudjelovanje` relation; its five safe inflection pairs now
ship in the runtime data.

Brand preservation is similarly explicit. Unknown names cannot always be
distinguished from ordinary sentence-initial words without a remote model, so the
extension combines a small built-in list, automatically protected structural text,
foreign-language markup, and a local user-maintained list.
The company snapshot adds 715 list positions (711 unique names) and the
software-foundation list adds 94, together 809 positions (805 unique names). All are protected
case-sensitively, so `Orange` can remain a company while ordinary lowercase
`orange` is still convertible. The list is bundled and never refreshed while a
user browses.

Toolbar icons are original stacked `PRE` / `ПРЕ` lockups. The popup wordmark is
currently a Balkan Sans-derived raster; its distribution right is outstanding
until confirmed with Typotheque or replaced. Font binaries are not part of the
repository or extension archive.

## Sources used for the first rules

- [Unicode Latin digraphs matching Serbian Cyrillic letters](https://www.unicode.org/charts/nameslist/n_0180.html)
- [Unicode documentation of Montenegrin Cyrillic `с́ / з́`](https://www.unicode.org/L2/L2011/11369-cyrillic-vip-issues.pdf)
- [Unicode CLDR Latin–Cyrillic transforms](https://www.unicode.org/cldr/cldr-aux/charts/22/transforms/Latin-Cyrillic.html)
- [Matica hrvatska on Ekavian, (I)jekavian, and Ikavian jat reflexes](https://www.matica.hr/kolo/374/dokument-hazu-o-povijesti-i-ustroju-hrvatskoga-jezika-2007-21638/)
- [Chrome activeTab permission](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
- [Chrome extension privacy guidance](https://developer.chrome.com/docs/extensions/develop/security-privacy/user-privacy)
- [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API)
- [MDN scripting API compatibility](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/scripting)
- [COMtext.SR parallel Ekavian/Ijekavian corpus](https://github.com/ICEF-NLP/COMtext.SR)
- [srLex and hrLex inflectional lexicons](https://reldi.rs/blog/serbian-lexicon/)
- [Mići Princ open Chakavian text and speech corpus](https://hdl.handle.net/11356/1765)
- [Croatian orthography: `dž`, `lj`, `nj`, and `đ`](https://pravopis.hr/slova/)
- [Montenegrin orthography: `ovdje / ovđe` doublets](https://ucg.ac.me/skladiste/blog_19952/objava_68038/fajlovi/pravopis_crnogorskoga_jezika.pdf)

## Browser targets

All browser packages use the same files in `src/`, including one small
`browser`/`chrome` namespace adapter. Browser-specific settings live under
`manifests/` and are merged only while generating `build/<target>`.

| Target | Repository state | Distribution path |
|---|---|---|
| Chrome desktop | Generated Chromium build; tested primary target; v1.0.0 published | Chrome Web Store |
| Edge desktop, Android, and iOS | Generated Edge package; v1.0.0 published; desktop and both mobile platforms still require smoke tests | Microsoft Edge Add-ons |
| Brave and Opera desktop | Chromium compatibility candidates; test before claiming support | Chrome Web Store / Opera Add-ons |
| Firefox desktop and Android | Generated MV3 build; v1.0.0 signed and published; exact signed-package device regression remains | Mozilla Add-ons |
| Safari macOS, iOS, and iPadOS | Generated web-extension source; Apple wrapper and device QA still required; App Store submission postponed | Xcode/App Store/TestFlight |
| Yandex Android | Exploratory Chromium-mobile target after a published Chrome build | Chrome/Opera catalog or developer loading |
| Orion iOS/iPadOS | Exploratory manual Safari-extension compatibility test, not a release target | User-installed compatible extension |
| Samsung Internet | Not a ZIP port; Samsung approval and an Android application wrapper are required | Samsung closed partner program/Galaxy Store |
| Chrome Android and Firefox iOS | Not supported by those browsers' public extension models | None |

The Edge target is a separately named package for Microsoft Partner Center but
shares the Chromium manifest and runtime. Its v1.0.0 package is published
in Microsoft Edge Add-ons; desktop and mobile smoke tests remain separate from
store publication. The Firefox target declares desktop 140 and Android 142
minimums, a stable add-on ID, and no data collection; its v1.0.0 listing is
signed and live, while exact signed-package regression testing remains open.
The Safari target declares 17.2 for consistent Custom Highlight support but has
not been submitted to Apple's store. See the compatibility research for the
official sources and the remaining real-device test gates.

## License and integration

Prepiši is distributed under the **GNU General Public License v3.0 only**
(`GPL-3.0-only`). This gives everyone the freedom to use, study, modify, and
redistribute the extension while keeping distributed modified versions open.
Copyright © 2026 Prepiši contributors.

The generated language tables retain durable attribution to their source
datasets in [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md). CC BY-SA 4.0 is officially
one-way compatible with GPLv3, which lets the project distribute compatible
adapted language data with the GPLv3 program while preserving the source
credits. Unicode data retains its required Unicode notice.

If an organization has a serious integration need that cannot use GPLv3—for
example, incorporation into a proprietary product—contact the maintainers.
Relicensing would require us to obtain suitable permission from the relevant
data authors or replace those derived tables. In particular, explicit COMtext.SR
redistribution terms remain a public-release gate even though the project owners
describe the resources as intended for unrestricted, including commercial, use.
The privately licensed Balkan Sans font binaries are never part of this repository.

## Open work

The dated list of next steps lives in [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).
Items that affect what is claimed here:

- Resolve the popup-wordmark rights question (the current raster is Balkan Sans-derived;
  the font binaries are never in this repository) or replace `assets/wordmark.png`.
- Retest the Mozilla-signed Firefox package on desktop and Android before
  describing remembered navigation as fully supported there.
- Safari: Apple wrapper and device QA remain, and no App Store submission has been made.
- Obtain a larger reviewed lemma-relation source and keep improving the
  conservative morphology matcher; continue reviewing the remaining ranked Ikavian
  candidates (only the 15 safe Mići Princ-attested lemma families ship).
- Add foreign-name orthography only as a separate, explicit user choice; optional
  Windows ML/Core ML name recognition stays research-only
  ([`research/ON_DEVICE_NAME_RECOGNITION.md`](research/ON_DEVICE_NAME_RECOGNITION.md)).
- Human-test the remember-this-site prompt and navigation flow in every release
  browser, and test shadow DOM, frames, very large pages and accessibility.
