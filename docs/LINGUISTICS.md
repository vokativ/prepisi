# Linguistic scope

What Prepiši converts, what it deliberately leaves alone, and why. The data
model and evidence levels behind the pronunciation choices are in
[`DIALECT_DATA.md`](DIALECT_DATA.md); the resource and library audit is in
[`../research/DIALECT_RESEARCH.md`](../research/DIALECT_RESEARCH.md).

## Jat reflexes and script

The standard high-level division by the reflex of historical *jat* is Ekavian,
(I)jekavian, and Ikavian. Short `je` and long `ije` are normally part of the same
Ijekavian system, not separate extension targets. Matica hrvatska describes the
three reflexes with examples such as `svet / svijet / svit`.

Script conversion is largely deterministic. Pronunciation conversion is not: word
history, inflection, meaning, and regional usage matter. Prepiši therefore does
not apply a global `e → ije` rule, which would corrupt ordinary words. It starts
from 52 auditable word families and 317 reviewed form rows in
`src/dialect-data.js` and adds compact generated rows from pinned source data;
the merged table has 29,623 exact Ekavian/Ijekavian groups (most of the growth
comes from the Matica srpska *Rečnik srpskoga jezika* 2011 reference list). 257
groups also carry a reviewed Ikavian form, including 80 inflections derived from
15 Mići Princ-attested lemma families; the remainder deliberately support the
safer Ekavian/Ijekavian directions only. Ikavian is labelled beta because it has
multiple regional realizations and more collisions with unrelated standard
words. The vocabulary grows through reviewed families and real-page regression
cases such as `vetar ↔ vjetar`. The live counts are in the snapshot section of
[`DIALECT_DATA.md`](DIALECT_DATA.md#current-reproducible-snapshot).

## Foreign names

Foreign-name spelling is a separate layer. For example, `Richter ↔ Rihter` is
not a dialect change. Prepiši preserves a detected source-spelled foreign name
rather than producing broken character-by-character Cyrillic; converting such
names would be a separate, explicit option that needs source-language
transcription rules and a reviewed name vocabulary.

Detection is deliberately conservative and cannot identify every personal name
from spelling alone. A name containing a strong foreign signal such as `y`, `w`,
`x`, `q`, `th`, or `ch` is preserved with adjacent capitalized name parts. A name
such as `Taron Egerton`, whose letters are all valid in ordinary BCMS Latin text,
currently falls through to script conversion, while `Toma Hardyja` is preserved
because of `y`. This is a known heuristic boundary, not a linguistic judgment
about either name. Protecting every capitalized phrase would also freeze many
local names that should be transliterated.

### Brand and name preservation

Unknown names cannot always be distinguished from ordinary sentence-initial
words without a remote model, so the extension combines a small built-in list,
automatically protected structural text (code, form fields, URLs, emails,
handles), foreign-language markup, and a local user-maintained list. The company
snapshot adds 715 list positions (711 unique names) and the software-foundation
list adds 94, together 809 positions (805 unique names). All are protected
case-sensitively, so `Orange` can remain a company while ordinary lowercase
`orange` is still convertible. The list is bundled and never refreshed while a
user browses. Optional on-device name recognition is research-only; see
[`../research/ON_DEVICE_NAME_RECOGNITION.md`](../research/ON_DEVICE_NAME_RECOGNITION.md).

## `dj`, `đ`, and `dž`

`dj` is not a single letter in the shared Latin alphabet. The single letter is
`đ` (Cyrillic `ђ`), while `dž` is one of the three digraph letters together with
`lj` and `nj`. Therefore standard Ijekavian `ovdje` contains separate `d + j` and
transliterates as `овдје`, not `овђе`. The converter has a regression test for
`ovdje / đe / džem` so these three cases cannot collapse into one another.

Montenegrin adds a language-standard distinction rather than a jat-reflex rule:
its orthography lists both non-jotated `ovdje` and jotated `ovđe`, and similarly
`gdje / đe`, as doublets. Prepiši keeps `ovdje` for the general Ijekavian target;
a Montenegrin-jotation preference would be a separate option, not hidden inside
the Ijekavian button.

## How the larger lexicons fit

The “millions” in srLex/hrLex are inflected, morphologically tagged rows, not
millions of dictionary headwords; their sizes are in
[`../research/DIALECT_RESEARCH.md`](../research/DIALECT_RESEARCH.md). Those full
files are build-time inputs only. The generated extension files are roughly
35 KB for corpus observations and 1.2 MB (about 183 KiB gzipped) for
lexicon-expanded forms. Runtime conversion remains self-contained: no server,
model download, or page-text upload occurs.

srLex/hrLex are not themselves a parallel dialect dictionary. Prepiši supplies
lemma relationships from independent reviewed files and secondary corpora, then
uses matching morphological tags to expand safe inflections. COMtext
contributes 316 lemma relationships observed in one legal corpus, but that
number is explicitly non-exhaustive and is neither a rule nor a cap. The source
folder is additive so a larger Leximirka export or author-supplied list can be
included without changing the converter.

## Frequent-word discovery

`npm run discover:jat` streams the pinned official archives and ranks the 10,000
most frequent hrLex lemma families. Repeated analyses of the same lemma and
surface form are deduplicated before their absolute frequencies are summed. The
scanner proposes `ije/je → e` matches in srLex, checks equal part of speech and
morphosyntactic slots, and keeps `i → e` and all mechanical Ikavian suggestions
in the review queue only.

The pass examines 10,000 of 99,544 eligible hrLex lemmas. Strict automatic
candidates are admitted only after a complete release audit; the rest stay
review-only in the generated worklist `research/generated/jat-candidates.csv`.
A semantic blocklist keeps lookalikes such as `preko / prijeko` out, and a
pinned hash prevents a changed automatic list from entering a later runtime
build without a new audit. Current counts are in the snapshot section of
[`DIALECT_DATA.md`](DIALECT_DATA.md#current-reproducible-snapshot).

`npm run discover:ikavian` intersects those mechanical Ikavian suggestions with
the locally cached Mići Princ text and regenerates
`research/generated/ikavian-attestations.csv`. The pinned scan found 37 exact
lemma attestations; 15 are selected and the unsafe exclusions are recorded with
reasons in `data/ikavian-relations/mici-princ.json`.

### Reviewing candidate rows

`jat-candidates.csv` is a generated worklist. Fill only the `decision`,
`reviewer`, and optional `review_notes` columns (`approve`, `reject` or
`defer`); do not edit `generated_status`. `npm run apply:jat-reviews` copies the
decisions to the durable ledger `data/jat-discovery/reviews.csv`, creates the
reviewed relation source, and updates the semantic blocklist. `npm run
discover:jat` and `npm run build:data` run this import automatically before they
overwrite the generated report. The step-by-step workflow is in
[`../CONTRIBUTING.md`](../CONTRIBUTING.md#review-frequency-ranked-jat-candidates)
and [`DIALECT_DATA.md`](DIALECT_DATA.md#a-candidate-report-decision).

## Sources for the script and dialect rules

- [Unicode Latin digraphs matching Serbian Cyrillic letters](https://www.unicode.org/charts/nameslist/n_0180.html)
- [Unicode documentation of Montenegrin Cyrillic `с́ / з́`](https://www.unicode.org/L2/L2011/11369-cyrillic-vip-issues.pdf)
- [Unicode CLDR Latin–Cyrillic transforms](https://www.unicode.org/cldr/cldr-aux/charts/22/transforms/Latin-Cyrillic.html)
- [Matica hrvatska on Ekavian, (I)jekavian, and Ikavian jat reflexes](https://www.matica.hr/kolo/374/dokument-hazu-o-povijesti-i-ustroju-hrvatskoga-jezika-2007-21638/)
- [COMtext.SR parallel Ekavian/Ijekavian corpus](https://github.com/ICEF-NLP/COMtext.SR)
- [srLex and hrLex inflectional lexicons](https://reldi.rs/blog/serbian-lexicon/)
- [Mići Princ open Chakavian text and speech corpus](https://hdl.handle.net/11356/1765)
- [Croatian orthography: `dž`, `lj`, `nj`, and `đ`](https://pravopis.hr/slova/)
- [Montenegrin orthography: `ovdje / ovđe` doublets](https://ucg.ac.me/skladiste/blog_19952/objava_68038/fajlovi/pravopis_crnogorskoga_jezika.pdf)

Browser platform references used by the permission and highlighting design:

- [Chrome activeTab permission](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
- [Chrome extension privacy guidance](https://developer.chrome.com/docs/extensions/develop/security-privacy/user-privacy)
- [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API)
- [MDN scripting API compatibility](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/scripting)
