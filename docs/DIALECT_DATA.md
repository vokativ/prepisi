# Dialect data model and review policy

This document explains how Prepiši represents jat-pronunciation choices, what
each evidence label means, and how contributors can adjust the vocabulary without
turning a corpus statistic or spelling pattern into a hard linguistic rule.

## What a dialect button means

Prepiši currently exposes three jat-reflex targets:

- **Ekavian**, such as `vetar`, `mleko`, and `vreme`;
- **Ijekavian**, including both `je` and `ije`, such as `vjetar`, `mlijeko`, and
  `vrijeme`;
- **Ikavian (beta)**, such as `vitar`, `mliko`, and `vrime`, only where a reviewed
  third form exists.

These are exact lexical and inflectional relations. They are not a general
Serbian-Croatian-Bosnian-Montenegrin translator and do not select a national
standard. Vocabulary, syntax, foreign-name transcription, and Montenegrin
jekavian jotation are separate product choices.

Script conversion is also independent. For example, `vjetar -> вјетар` combines
an Ijekavian lexical choice with Cyrillic transliteration. It does not make
`dj` a letter: `dj`, `đ`, and `dž` remain distinct.

## Runtime representation

At runtime the converter receives exact rows in this form:

```text
[Ekavian surface form, Ijekavian surface form, Ikavian surface form or null]
```

`null` is an intentional coverage boundary. It means the first two forms are
supported and the Ikavian form is not sufficiently established. The runtime does
not fill that gap with a spelling guess.

The converter builds bidirectional indexes from these rows. Ambiguous surfaces
and ordinary homographs therefore need explicit review: a correct forward mapping
can still be unsafe in reverse. Unchanged forms are valid too; not every inflection
exposes jat on the surface.

## Sources of truth

| Path | Authority | Notes |
|---|---|---|
| `src/dialect-data.js` | Manually reviewed surface rows | Small curated families and regression vocabulary |
| `data/lemma-relations/reviewed.json` | Reviewed seed lemma relations | Additive and explicitly non-exhaustive |
| `data/lemma-relations/human-reviewed.json` | Generated view of approved human reviews | Regenerate from the durable CSV ledger |
| `data/lemma-relations/rsj-2011-reviewed.json` | Owner-reviewed corrections checked against Matica srpska, Речник српскога језика (2011) | Lemma pairs plus the optional `formAlignments`, `surfacePairs` and input-alias fields described below; every note cites "RSJ 2011 p.N" |
| `data/lemma-relations/generated-frequent.json` | Strict generated lemma relations | Admitted only when its release-audit hash passes |
| `data/ikavian-relations/mici-princ.json` | Reviewed Ikavian selections and exclusions | Attestation plus human collision review |
| `data/jat-discovery/reviews.csv` | Durable reviewer decisions | Safe to edit through the documented columns |
| `data/jat-discovery/blocked.json` | Reviewed rejections | Prevents spelling lookalikes from returning; both generated builds also drop any listed Ekavian/Ijekavian pair, whether it is a lemma relation or an inflected surface pair |
| `data/jat-discovery/audit.json` | Whole-generated-set approval | Must not be updated without a complete audit |
| `research/country-demonym-candidates.json` | Scoped geographic seed list | Jat-sensitive country, demonym, and direction concepts; deliberately not every country |
| `research/generated/country-demonym-audit.json` | Full srLex/hrLex evidence report | Exact paradigms, frequency, POS, compatible slots, and explicit corpus gaps |
| `src/generated/comtext-pairs.js` | Generated aligned-corpus observations | Secondary evidence; not a closed dictionary |
| `src/generated/lexicon-pairs.js` | Generated inflected runtime rows and input aliases | Derived from relation inputs plus srLex/hrLex morphology |
| `src/generated/dialect-packed.js` | The merged groups and input aliases packed for the browser: front-coded form blob plus delta-coded group rows (about 370 KB, 68 KB gzipped) | Derived from the two files above by `npm run build:packed`; the extension ships it instead of both raw row files |
| `data/rsj-2011/lemmas.json` | RSJ 2011 reference list: 3,469 lemma pairs with the RSJ page of the head line and the printed grammatical hints | Cited reference, no dictionary text; every pair was confirmed or generated from open sources. Feeds Tier A and Tier B below |
| `research/generated/rsj-tiers.json` | Build report for the RSJ tiers | Per-tier counts and drop reasons, Tier C sizing and 30 sample pairs, module sizes; rewritten by `npm run build:lexicons` |
| `research/generated/*.csv` | Reproducible worklists and reports | Not durable decisions except for designated review columns before import |

All relation-source files are additive. A source count is never used as the
maximum possible vocabulary.

## Evidence levels

The `status` and `role` fields describe why a relation is present. They are not
interchangeable confidence decorations.

### 1. Reviewed primary relation

Examples: `reviewed / primary-seed` and `reviewed / primary-human-review`.

A person has evaluated the lexical equivalence, not merely its spelling. The pull
request should identify the reviewer or normative source, provenance, regional
scope, and relevant homographs. Morphological expansion is still allowed to
reject ambiguous inflection slots.

### 2. Audited strict generation

Example: `generated-strict / supplementary`.

The relation passed documented automatic constraints against pinned srLex/hrLex
archives and the complete accepted set was then audited. The audit pins the
ordered accepted-pair hash. A future algorithm or source change invalidates that
approval until the complete new set is inspected.

This tier is deliberately conservative. Passing a spelling rule alone is not
sufficient.

### 2a. RSJ 2011 reference expansion (Tier A)

Example: `reference-confirmed / supplementary`, source label `rsj-2011`.

Every `data/rsj-2011/lemmas.json` entry is a lemma relation that goes through the
same srLex/hrLex slot matching and variant-slot recovery as any other relation. A
pair that no other source supplies is held to a stricter admission rule: each
surface pair it yields (strict or recovered) must pass the same guards as a
recovered pair, so the tier only ever adds rows (see "The RSJ 2011 tiers").

### 2b. Grammar-generated RSJ paradigms (Tier B)

Example: source label `rsj-2011-generated`.

For RSJ entries whose Ekavian or Ijekavian lemma is missing from srLex/hrLex,
`scripts/lib/jat-paradigms.mjs` generates the core-family surface pairs from the
lemma pair and its RSJ hints (research/GRAMMAR_PARADIGMS.md, section 8). A
generated pair ships only if its Ekavian form occurs in srLex or its Ijekavian form
occurs in hrLex, so the grammar supplies only the missing partner of a form that
real text already contains. These rows are the tail of `pairs` with evidence `0`
(`generatedPairs` in the module names the range); dropping the tier means dropping
that tail. Pairs with neither form attested are Tier C: reported, never shipped.

### 3. Aligned-corpus observation

Example: `corpus-observed / secondary` for COMtext.SR.

The forms or lemmas occurred at aligned positions in one parallel corpus. This is
useful empirical evidence, especially for inflections, but it can contain domain
choices and annotation errors. COMtext's current 316 distinct lemma relationships
and 748 distinct surface relationships describe that legal corpus only. Neither
number is a hard rule.

### 4. Corpus-attested and reviewed Ikavian relation

Example: `corpus-attested-reviewed / supplementary-ikavian`.

An independently supported Ekavian/Ijekavian relation produced an Ikavian
candidate that occurs exactly in a named corpus, after which a reviewer considered
regional fit and reverse collisions. Attestation is necessary in this workflow,
but not sufficient: `bilo`, for example, is too collision-prone to act as a blind
reverse mapping for `bijelo`.

### 5. Mechanical candidate

Examples: unreviewed rows in `research/generated/jat-candidates.csv` and mechanical
Ikavian suggestions.

These belong in research reports only. They must not be imported into runtime data
until promoted through one of the reviewed paths above.

## Current reproducible snapshot

The following figures describe the version 0.9.1 language-data snapshot
as generated on 2026-12-04. They are
useful audit checks, not language-wide totals or permanent acceptance thresholds:

- 52 manually curated families and 29,623 merged exact surface groups;
- 257 merged groups have a reviewed Ikavian third form;
- 3,631 deduplicated lemma relationships were considered by the lexicon builder,
  3,453 of them from `data/rsj-2011/lemmas.json`;
- 1,796 lemma relationships matched srLex/hrLex morphology;
- 29,508 distinct lexicon-expanded surface pairs were emitted, including 104 with
  an Ikavian form: 9,975 from the relation sources other than the RSJ tiers (1,732
  of them recovered from variant slots and `-eo/-io` participles that the strict
  slot rules discarded), 16,782 from Tier A and 2,751 from Tier B;
  the module is 1.22 MB (about 183 KiB gzipped at level 9), up from 405 KB;
- the form-by-form pairing of slots with competing variants recovered pairs from
  5,306 of the slots the strict rules rejected; the rest stay rejected (their
  variants share no jat correspondence, such as `ej/ij` or `št/šć`);
- 349 recovered pairs were dropped: 214 with length marks, 32 blocked, 20 whose
  Ekavian form would have named two groups, 17 `-eo/-io` participles whose
  `-io` or `-eo` form also reads as another word (`opustio` of `opustiti`, `video`
  the noun), and 66 by the lexical guard (`sedam`, `nego`, `vide`); 67 Ekavian forms
  remain ambiguous in the merged groups, exactly as before recovery;
- the top-10,000 discovery report contains 876 candidates: 537 already known
  (including 341 approved on 2026-12-04 after a check against RSJ 2011),
  59 strict audited additions, and 280 review candidates, 26 of them rejected as
  spelling lookalikes because RSJ 2011 gives a different Ijekavian form;
- 35 input-only Ijekavian aliases are read but never emitted;
- 733 rows have a mechanical Ikavian suggestion, but only the reviewed subset is
  eligible for runtime use;
- Mići Princ yielded 37 exact candidate-lemma attestations; 15 reviewed lemma
  families are selected in the durable relation file.

The build report `research/generated/rsj-tiers.json` carries the RSJ tier counts.
Tier A: 2,891 lemma pairs that only RSJ supplies, 1,135 of them found in both
lexicons, 17,523 surface candidates, 102 already present, 16,782 added; 639
dropped: 304 with length marks, 71 with an Ekavian form that would name two
groups, 24 homographs, 62 by the lexical guard, 44 by the generated-tier guard, 94
`-eo/-io` participles whose Ijekavian form has no jat letter (`pustio`, `letio` are
also Ekavian forms of `-iti` verbs), 3 whose forms differ by more than a jat
reflex, 36 blocked and 1 aliased. Tier B: 1,768 entries generated, 3,396 pairs
with an attested form, 333 already present, 2,751 added; 312 dropped (75 Ekavian
collisions, 1 Ijekavian collision, 35 homographs, 103 by the lexical guard, 37 by
the generated-tier guard, 8 `-eo/-io` participles whose form also reads as another
word (`obeleo`, `posedeo`), 32 participles, 17 not jat-related, 4 blocked). Tier C
(not shipped): 12,922 candidate pairs, 12,573 of which would pass the same guards;
adding them would make the module 1.74 MB (263 KB gzipped, +75 KB). No form that
converted before the RSJ tiers converts differently now. The lexical guard (below)
rejects 231 distinct pairs across all stages, 110 of which were shipped before it
existed, and the generated-tier guard (below) a further 78; with the reviewed blocks
the shipped set went from 29,755 to 29,508 pairs and gained none.

To inspect the live generated counts without editing files:

```text
node -e "const d=require('./src/dialect-data.js'); console.log({families:d.FAMILIES.length,groups:d.GROUPS.length,threeWay:d.GROUPS.filter(row=>row[2]).length})"
node -e "const d=require('./src/generated/lexicon-pairs.js'); console.log({lemmas:d.lemmaPairsConsidered,matched:d.matchedLemmaPairs,pairs:d.pairs.length,ikavian:d.pairs.filter(row=>row[2]).length,rejected:d.rejectedVariantSlots})"
```

## Adding or adjusting data

### Countries and demonyms

The general top-frequency discovery excludes `PROPN`: a capitalised place name
must not become a dialect rule merely because its letters resemble one. Country
and citizen names therefore use a separate, named seed list and an exhaustive
scan of both pinned lexicons. Run `npm run audit:countries` to regenerate the
report after editing that list.

Unicode CLDR 48.1 supplies the complete territory-name check: 264 entries were
compared across Serbian Latin, Croatian, and Bosnian. The four relevant jat
families are Germany, Belarus, `sever/sjever` in three northern territory names,
and `Devičanska/Djevičanska` in the Virgin Islands. The other cross-locale
differences are separate vocabulary or transcription choices.

The morphology list is scoped to country-related concepts whose jat reflex can
actually differ, rather than pretending every ISO country name needs a mapping.
Germany is supported as `Nemačka ↔ Njemačka`, `Nemac ↔ Nijemac`, `Nemica ↔
Njemica`, and `nemački ↔ njemački`, including reviewed inflections. The two
lexicons support the country, male demonym, and adjective families. srLex omits
`Nemica`; that regular paradigm is separately cross-checked against the Croatian
Language Portal and Columbia University's BCMS vocabulary. Belarusian adjectives
and `sever ↔ sjever` are supported, including North Korean adjective and reviewed
demonym forms. The Virgin Islands adjective family is also supported. Belarus
country and citizen nouns remain research candidates because the paired lexicon
evidence is incomplete.

### A small reviewed family

Use `src/dialect-data.js` when the contribution is a small set of explicitly
reviewed surface forms that should be understandable next to its tests. Include
all safe directions, capitalization behavior where relevant, and restoration.
Do not manufacture a complete paradigm from intuition.

### A reusable lemma source

Put a separate JSON file in `data/lemma-relations/` so provenance remains visible.
It must contain `name` and `pairs`; it should also declare `status`, `role`,
`exhaustive`, `license`, and `source`. Two-column rows provide Ekavian/Ijekavian
lemmas. A reviewed third string provides the Ikavian lemma. A source-specific
fourth value may hold evidence metadata, but the current builder does not use it
to decide acceptance.

Then run:

```text
npm run build:lexicons
npm run build:packed
npm run check
```

`build:packed` regenerates `src/generated/dialect-packed.js` from `src/dialect-data.js`, so it
must follow every `build:lexicons` or `build:comtext` run (`npm run build:data` does both).
It is deterministic, fails if a form or group no longer fits the 16-bit ids, and
`test/dialect-packed.test.js` fails while the file is stale or differs from the raw rows.

The builder matches equal morphosyntactic descriptions in srLex and hrLex. A slot
with one form on each side, or one unique jat-compatible pair, is paired directly.
A slot with competing variants (adjective `-og/-oga`, `-om/-ome/-omu`, srLex rows
that also list the Ijekavian spelling, `-eo/-io` participles) is paired form by
form: each Ijekavian form is matched to the single Ekavian form of the slot that
the ordinary `ije/je -> e` rule, or the word-final `-io -> -eo` rule (`video/vidio`,
`sedeo/sjedio`; Pravopis 2010 §§6-12, pp. 22-29), can spell it from. Never a cross
product. A recovered pair is dropped, and counted in `droppedRecoveredPairs`, when it
is blocked, equals an input alias, contains a length mark (`bedâ`), makes an
Ekavian, Ijekavian or Ikavian form name a second group, or reads one group's form
as another group's other-dialect form. A recovered `-eo/-io` pair is also dropped
when its Ijekavian `-io` form or its Ekavian `-eo` form has a reading in srLex or
hrLex that the pair was not recovered from: `opustio` is also the `-iti` verb
`opustiti`'s participle in both dialects, so `opusteo/opustio` would rewrite
correct Ijekavian text, and `video` is also a noun. The adjective that the
lexicons list under the participle itself (`oboleo`, `Agpmsnn`) is the same word and
does not count. A withheld pair stays in the collision maps of the later tiers, so
a competing spelling cannot take its place (`zastarjeo` against `zastario`).
Recovery only adds rows, and the build
fails if it makes any form ambiguous that was not already ambiguous without it.
`research/generated/rsj-tiers.json` (`recovery`) lists every withheld pair and the
readings that withheld it, and any strict `-eo/-io` row with the same property
(reported, not changed).

### Context-gated homographs

`video` stays a curated Ekavian row (`video/vidio/vidija`), but `src/converter.js`
converts it only in its verb reading (the l-participle of `videti`). Within one
clause (no punctuation between the words) it is the verb when an adjacent word, or
one past a single clitic (`ga`, `je`, `ih`, `se`, `to`, ...), is a form of the
auxiliary `biti` (`sam`, `je`, `nije`, `bih`, `bi`, ...): `Video sam`, `Nije video`,
`Ko je video`, `Video ga je`. A preceding masculine adjective or demonstrative
(`novi`, `taj`, `kratki`) or a following compound partner (`snimak`, `igra`, `klip`,
`konferencija`, ...) makes it the noun even beside `je` (`Novi video je objavljen`).
Otherwise it is left unchanged (`Pogledajte video`). Ijekavian `vidio` has no noun
homograph and always converts.

Three more Ekavian forms are gated the same way, with the data rows left as they
are and the default being "unchanged" unless the context marks the converting
reading. A rule is either a trigger list (`video`) or a `decide(context)` function
that sees the clause neighbours, the surrounding text and the casing:

- `leti` becomes `ljeti` only as the adverb "in summer": after a time determiner
  (`ovog`, `prošlog`, `sledećeg`, `svakog`, `celog`, ...), before a year
  (`leti 2025.`, but not a measure such as `leti 2000 metara`), or next to another
  season (`zimi i leti`, `leti i zimi`). `Avion leti`, `Leti na Mars` and `Leti je
  toplo` stay the verb.
- `leta`, `letu`, `letom` become `ljeta`, `ljetu`, `ljetom` only with the same
  summer cues as `leti` (`ovog leta`, `leta 2025.`, `zime i leta`); `otkazivanje
  leta`, `u letu` stay the flight.
- `sveta`, `svetu` become `svijeta`, `svijetu` ("world") by default, but a
  capitalised mid-sentence `Sveta`/`Svetu` or a holy noun after it (`sveta tajna`,
  `svetu vodicu`, `Svetu Goru`) stay the holy feminine.
- `svetom` becomes `svijetom` only as "world", after `s`, `sa`, `pred`, `nad`,
  `za`, `među` (also `sa celim svetom`) or a verb of travelling (`putuje svetom`).
  A following capitalised name or a holy-thing noun (`sa svetom Savom`, `pred svetom
  vodom`) and a capitalised `Svetom` mid-sentence stay the saint's title.
- `veće`, `veća`, `veću`, `većem` become `vijeće`, `vijeća`, `vijeću`, `vijećem`
  only as "council": after a council adjective (`gradsko`, `opštinskog`, `sudskom`,
  `nadzornim`, ...) or noun (`član veća`, `sednica veća`), mid-sentence `Veće`, or
  before a council verb (`Veće je odlučilo`). The comparative (`veće iskustvo`, `sve
  veće`, `veću kuću`) is the same word in every dialect and stays.

Names and one more common word are gated the same way:

- `Vera` (`Vjera`), `Levi` (`Lijevi`) and `Bela` (`Bijela`) are also first names and
  surnames (`Vera Jovanović`, `Primo Levi`, `Levi Strauss`, `Bela Bartok`). The forms
  `vera`, `vere`, `veri`, `veru`, `verom`, `vero`, `levi`, `bela` stay as written when
  they are capitalised and mid-sentence, or open a sentence and a capitalised word
  follows. Lower-case and ALL CAPS forms are the common word and convert (`moja
  vera`, `levi bok`, `Vera je velika.`). The oblique forms `Bele`, `Belu`, `Beli`,
  `Belom` are common adjectives and stay only before a capitalised word (`Koncert
  Bele Bartoka`, `Beli Manastir`). A capitalised `Bela` before `kuća`, `garda`,
  `armija`, `knjiga` or `Rusija` is still "white" and converts (`Bela kuća` →
  `Bijela kuća`). Place names such as `Bela Crkva` and `Bela Palanka` therefore stay
  unchanged, which is accepted because they are proper names.
- `mesni`, `mesna`, `mesne`, `mesnih`, ... (14 forms) mean "of meat" in Serbian
  (`mesne prerađevine`, `mesni narezak`, `mesna industrija`) and stay unchanged.
  They become `mjesni`, ... only when a local-administration noun follows, directly
  or after an adjective or `i`/`ili` (`mesni narodni odbor`, `mesni i opštinski
  odbori`): `zajednica`, `odbor`, `kancelarija`, `ured`, `sud`, `groblje`,
  `organizacija`, `samouprava`, `vlast`, `stanovništvo`, `prilike`, `crkva`, in any
  case. The word before is not consulted (`zajednica mesnih prerađivača`).

The opposite direction is unaffected: `vijeće`, `ljeti` and `svijetom` are not
homographs and always convert to `veće`, `leti` and `svetom`. The per-form rules
live in `HOMOGRAPH_CONTEXT_RULES` in `src/converter.js`; further homographs are
added there.

### Corrections that spelling rules cannot express

`data/lemma-relations/rsj-2011-reviewed.json` shows the two optional refinements
that a relation file may carry, both intended for forms that a dictionary
corrects but the lexicons or COMtext get wrong. Cite the page in every note, for
example `RSJ 2011 p.830`.

- `formAlignments` names a lemma pair from the same file and gives a fixed
  Ekavian and Ijekavian prefix, for instance `obele-` and `obilje-`. The builder
  then rewrites each hrLex form to its Ekavian counterpart and keeps the pair only
  when srLex has that exact form in the same morphosyntactic slot. This replaces
  the generic `je -> e` check for that lemma pair, which would otherwise select
  the invalid Ekavian `obiležiti` that srLex lists beside `obeležiti`.
- `surfacePairs` adds exact reviewed surface rows without morphology expansion,
  for forms that neither lexicon provides, such as `sediti -> sijediti`.

A pair that must disappear from generated data goes into
`data/jat-discovery/blocked.json`. Entries added by hand need a `source`
other than `jat-reviews`, because the review importer rewrites that source on
every run. Both builds apply the block, so a COMtext surface form such as
`redosledu -> redosljedu` is removed and replaced by the reviewed
`redosledu -> redoslijedu`. Re-run `npm run build:comtext` and
`npm run build:lexicons` after changing either file.

An entry rejects the lemma relation of that spelling and every row expanded from
it. A wrong inflected row of a correct lemma pair needs `"scope": "surface"`: only
that surface row goes, the lemma pair stays (`sedam -> sjedam` is blocked, the
verb `sedati/sjedati` is not; `nega -> njega` is blocked, the rest of the `nega`
paradigm is not). `"withholdsRsjLemma": true` marks an RSJ-confirmed lemma pair
that the build withholds on purpose (`razvejati/razvijati`, RSJ 2011 p.1089,
would rewrite the common verb `razvijati`); the reference-list test accepts those
and nothing else. The `reason` of an entry cites its RSJ page or the srLex/hrLex
frequencies that show the collision.

### Input-only Ijekavian aliases

Every group has exactly one Ijekavian form, and that form is the output. Output is
Croatian-style (`sjediti`, `vrijediti`, `redoslijed`), but other valid Ijekavian
spellings must still be read: Serbian Ijekavian `sjedjeti`, `usljed`, Croatian
`naslijeđe`. An *input alias* is such a spelling. It is read as its group's
Ijekavian form (so it converts to Ekavian, and to Ikavian when the group has an
Ikavian form), is never emitted, and is left unchanged when the target is
Ijekavian. Case and Cyrillic input work as for any other form.

A relation file may carry three optional fields; every alias needs a note citing
the dictionary page in the file's `reviews` list:

- `inputAliases`: `[alias, canonical Ijekavian form]` rows, for example
  `["usljed", "uslijed"]`;
- `inputAliasLemmas`: `{ "alias": hrLexLemma, "canonical": hrLexLemma }`. The
  builder aligns the two hrLex lemmas slot by slot and emits an alias wherever
  both sides have exactly one form, for example `naslijeđe` against `nasljeđe`.
  Slots with competing variants are skipped, not guessed;
- `inputAliasRewrites`: `{ "canonical": hrLexLemma, "canonicalPrefix": …,
  "aliasPrefix": … }`, which rewrites every hrLex form of the canonical lemma by a
  fixed prefix (`redoslij-` to `redoslj-`) for spellings that hrLex does not list.

The builder writes the rows to `inputAliases` in `src/generated/lexicon-pairs.js`.
`src/dialect-data.js` resolves each alias to the one group whose Ijekavian form is
the canonical form and exports the result as `INPUT_ALIASES`
(`[alias, groupIndex]`); the converter reads them after the three dialect indexes,
so an alias can never make an Ekavian, Ijekavian or Ikavian form ambiguous. Two
rules are enforced when the data loads, and the builder runs that load after every
build:

- an alias equal to any group's Ekavian, Ijekavian or Ikavian form is rejected
  with an error, as is an alias that resolves to two groups;
- an alias whose canonical form names no group, or more than one, is skipped and
  listed in `SOURCES.inputAliases.unresolved`; the builder prints that list.

Do not alias a corpus misspelling: `tromjesječje` stays unconverted. Add the
group first when the alias needs one (`blesak`/`blijesak` exists so that Croatian
`bljesak` can be read); a rejected output pair stays rejected and its note in
`reviews.csv` records that the other spelling is an accepted input alias.

### A candidate-report decision

In `research/generated/jat-candidates.csv`, edit only:

- `decision`: `approve`, `reject`, or `defer`;
- `reviewer`: a stable name or handle;
- `review_notes`: the evidence, ambiguity, or reason for rejection.

Then run `npm run apply:jat-reviews`. The importer copies the decision to durable
data before any discovery command overwrites the generated report. An approval
becomes a reviewed relation; a rejection becomes a semantic block. A deferral
remains visible without entering runtime data.

### A changed strict-generation result

Run `npm run discover:jat`. If the accepted set differs from the hash in
`data/jat-discovery/audit.json`, the failure is intentional. Review every accepted
pair, record rejected semantic lookalikes in the blocklist, then update the audit
date, reviewer, count, and hash as one deliberate review change. Never copy the
new hash without inspecting the set it represents.

### An Ikavian relation

State which Ikavian variety the evidence represents. Prefer a downloadable,
versioned corpus or dictionary with clear reuse terms. Exact occurrence confirms
attestation, not general equivalence, so review both directions and record unsafe
targets under `excludedAfterReview`. Keep the UI's beta claim until coverage is
broad across relevant varieties and collision behavior has been independently
evaluated.

### The RSJ 2011 tiers

`npm run build:lexicons` streams both archives, expands `data/rsj-2011/lemmas.json`
(Tier A) and generates the missing paradigms (Tier B). Admission rules:

- blocked pairs, input aliases, reviewed `surfacePairs`, curated groups and corpus
  groups win: a candidate that contradicts one is dropped and counted;
- a candidate whose Ekavian, Ijekavian or Ikavian form would name two groups, or
  that reads one group's form as another group's other-dialect form, is dropped;
- every difference between the two forms must be a jat reflex (each Ekavian `e`
  stands as `e`, `i`, `je` or `ije`); other differences are slot mismatches such as
  `zavejem/zavijam`;
- `-eo/-io` participles without a jat letter in the Ijekavian form are withheld
  because the Ijekavian `-io` is also the Ekavian form of `-iti` verbs;
- homograph guard from srLex/hrLex wordform frequencies (proper nouns excluded):
  a form that is frequent in hrLex and at least 3 times as frequent as its
  Ijekavian partner there is a Croatian word (`leži`, `meni`), and an Ijekavian
  form frequent in srLex, at least 10 times as frequent as its Ekavian partner
  and not rarer in srLex than in hrLex is a Serbian Ekavian word (`dosije`,
  `sijalica`);
- the lexical guard below, which every lexicon-derived pair meets;
- the generated-tier guard below, which every RSJ-tier candidate (A, B and C) meets;
- the build fails if any form that converted without the RSJ tiers converts
  differently with them.

To drop Tier B, cut the last `generatedPairs.count` rows (or filter on evidence 0)
and rebuild the report; to opt in Tier C, append the pairs of the report's
`tierC` computation (`wouldAdd`) the same way. Review a sample of 30 pairs per
ending class before promoting either tier.

### The lexical guard

A lemma pair can be right while one of its inflected rows rewrites another word:
`sedam` (the numeral) from `sedati/sjedati`, `veče` from `vek/vijek`, `testa` from
`testo/tijesto`, `nego` from `nega/njega`. `createLexicalGuard` in
`scripts/build-lexicon-data.mjs` judges every pair that srLex/hrLex morphology
produces (strict slot rows, recovered pairs, Tier A and Tier B, whichever relation
supplied the lemma pair) from wordform statistics of the two lexicons. Reviewed
`surfacePairs` and the curated groups are not judged. The thresholds are the
exported `LEXICAL_GUARD` constants:

- **Ekavian side.** The Ekavian form has at least 20 occurrences in srLex under any
  reading and is itself a normal Croatian word: at least 100 common-word
  occurrences in hrLex and at least 1.6 times as many as its Ijekavian partner has
  there. hrLex holds almost no Ekavian text, so that profile marks a word of both
  dialects (`sedam` 142,953 against `sjedam` 1,273; `testa` 10,934 against
  `tijesta` 5,909; `veče` 4,645 against 0).
- **Ijekavian side.** The mirror test: at least 20 occurrences in hrLex, at least
  100 common-word occurrences in srLex, 10 times the Ekavian partner's srLex count,
  and at least a tenth of the form's hrLex count. The last condition separates a
  plain Serbian word (`njega` 'him', `razvija`) from Ijekavian text in srLex
  (`sudionik` has 119 occurrences in srLex against 11,272 in hrLex).
- **Proper nouns.** An Ekavian form that srLex lists only as a proper noun, or an
  Ijekavian form that hrLex lists only as one, with at least 20 occurrences
  (`Zenica`, `Sutjeska`), is a name. A rarer surname next to a common word does not
  count.

`pobeda/pobjeda`, `lekari/ljekari`, `svet/svijet`, `stoleće/stoljeće`,
`ozleđen/ozlijeđen`, `sudeonik/sudionik` and `hleb/hljeb` pass. The frequency
tests are heuristics: pairs whose two spellings are about equally common in hrLex
(`leti/ljeti`, `veće/vijeće`, `reci/rijeci`, `seli/sjeli`) are real homographs that
no threshold separates; the guard leaves them to the converter's context rules,
and `CONTEXT_GATED_PAIRS` exempts the ones that have such a rule (`leti`, `svetom`,
`veće`, `veća`, `veću`, `većem`) even where the numbers would reject them, and
`letu` and `letom`, the same homograph class, which still wait for a rule.

`research/generated/rsj-tiers.json` (`lexicalGuard`) lists the thresholds, the
counts by reason and by first stage, and the 50 highest-frequency rejected pairs
for review. A rejected pair is reported even when a blocklist entry or another
guard would also have dropped it. After a change to the thresholds or the
blocklist, read that list before accepting the rebuilt module.

### The generated-tier guard

The RSJ tiers pair forms by a lemma and a rule, not by a reviewed relation, so a
candidate can rewrite a surname, a place name or a word that is spelled the same in
both dialects (`delaš`, `lesić`, `zane`, `vesnica`, `izrekom`). `createGeneratedPairGuard`
judges every Tier A, B and C candidate on hrLex alone. hrLex is Croatian text, in
which an Ekavian-looking form is a name or a word of both dialects; srLex mixes the
two dialects and files Ekavian forms under variant lemmas (`cel` for `ceo`,
`bezbednosan` for `bezbednostan`). The thresholds are the exported
`GENERATED_GUARD` constants:

- **`properNounEkavianInHrLex`.** hrLex lists the Ekavian form only as a proper
  noun, at least 20 times, and those names are at least 30% of that count plus the
  form's common frequency in srLex, and also at least 30% of that count plus the
  common frequency of the Ijekavian partner in hrLex. `delaš` (1,951 names, no
  common reading), `lesić`, `deverić`, `zdene`, `rudela`, `les`, `lesko`, `zane`,
  `leha`, `vesnica` and `senka` are rejected; `beli` (3,947 names against 1,338
  common in srLex and 33,587 for `bijeli` in hrLex), `cela` and `bleda` stay.
- **`ekavianIsOtherLemma`.** hrLex lists the Ekavian form, at least 20 times, as a
  common word of a lemma that the pair's lemmas do not own: `izrekom` is the
  noun `izreka`, `prekrste` a form of `prekrstiti`, `naseli` of `naseliti`. A
  lemma that only adds `a`, `e` or `o` to an owned lemma is the same word (RSJ
  `ded`, lexicons `deda`).

`CONTEXT_GATED_PAIRS` are exempt. The guard cannot see a homograph whose other
reading belongs to one of the pair's own lemmas or looks like one (`setom`: the RSJ
entry `set/sjet`; `tremom`: `trema` next to the owned `trem`; `umeću`), or a form
where the name is a minority in both lexicons (`senkom`, `senu`, `senom`); those
are reviewed blocks in `data/jat-discovery/blocked.json`. A reviewed block can also
be needed when the guard removes one row and lets a competing one in (`levak`).
`research/generated/rsj-tiers.json` lists every pair the guard rejected under
`lexicalGuard.generatedGuardPairs`.

## Licensing matrix and public-release gate

| Material | Current terms | Repository treatment |
|---|---|---|
| Project code and original project data | GPL-3.0-only | Covered by `LICENSE` |
| srLex/hrLex-derived generated forms | GPL-3.0-only distribution through CC BY-SA 4.0 → GPLv3 compatibility | Keep provenance, transformation record, and source attribution in `ATTRIBUTIONS.md` |
| Mići Princ-derived Ikavian evidence | GPL-3.0-only distribution through CC BY-SA 4.0 → GPLv3 compatibility | Keep dataset handle, creators, method, and license attribution |
| COMtext.SR observations | CC BY 4.0 International, confirmed 2026-08-13 in upstream `## Licence` section (any purpose incl. commercial, with attribution) | Resolved — keep pinned provenance, license link, and attribution in `ATTRIBUTIONS.md` |
| Balkan Sans source font | Privately purchased license | Never commit ZIP/OTF files. Toolbar icons are original as of 2026-08-17; the popup wordmark still needs a raster-output-right confirmation or replacement |
| Company-name snapshots | Compiled names and source links | Retain snapshot methodology and avoid copying protected editorial content |

The repository-level GPL-3.0-only license gives the project one primary license,
but it does not erase source attribution, compatibility, or asset obligations.
Every new source needs an explicit compatibility check. “Available online” and
“downloadable” do not mean redistributable.

The repository is public. Toolbar icons use an original `PRE` / `ПРЕ` lockup;
the popup wordmark is still Balkan Sans-derived and remains the outstanding
raster-output-right or replacement gate. Balkan Sans ZIP/OTF files stay ignored
and uncommitted. COMtext.SR redistribution was resolved 2026-08-13; see
`ATTRIBUTIONS.md`.

## Review questions

For every proposed relation, ask:

1. Does it express jat pronunciation rather than vocabulary, translation, or an
   orthographic-standard choice?
2. What supports the lemma equivalence independently of the generated spelling?
3. Does morphology support the proposed inflected forms without competing slots?
4. Is either direction an ordinary homograph or a more common unrelated word?
5. Is the form national, regional, historical, or corpus-specific?
6. Can a regression test show conversion and exact restoration?
7. Are source, version, transformation, license, and reviewer durable in the
   repository?
