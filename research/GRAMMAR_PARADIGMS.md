# Grammar-driven Ekavian/Ijekavian paradigms

Research note, 2026-12-04. Question from the owner: *"cases are a pretty subtle thing in Serbian — isn't there a grammar to
consult for the rules?"* Goal: generate inflected Ekavian↔Ijekavian surface pairs for the 3,648 RSJ-derived lemma pairs
(`research/cache/rsjscratch/lem_pairs.json`), of which only 1,768 (48.5 %) have both lemmas in srLex/hrLex, so that
`scripts/build-lexicon-data.mjs` can currently expand only those.

Sections 1–7 were produced by throw-away code in `research/cache/grammar/` (git-ignored); the grammars themselves stay
local. Section 8 describes the Node port and the reference list that were afterwards committed.

**Short answer.** Yes, there is a normative description, and the jat rules are compact (Section 2). But the rules only say *how*
a stem behaves once you know which exceptional class it belongs to. Which words shorten `ije`→`je` in a given form is
lexical, and RSJ already records that lexical information in the exact (roman-type) part of each headword line. A
generator that combines (a) a small variety-neutral inflection engine, (b) the grammar's alternation rules and (c) RSJ's
per-lemma hints reproduces **95 % of the srLex/hrLex-derived noun pairs, 94 % of adjective pairs and 90 % of verb pairs** on
the covered half, with 0.5–1 % of generated pairs contradicting the lexicons (Section 5). It is accurate enough to be a
*supplementary, reviewed* source for core forms; it is not accurate enough to ship blindly for comparatives, passive
participles, imperfect and gerunds (Section 6).

## 1. Sources

| Source | Where / availability | Licence status | Local copy and text quality |
|---|---|---|---|
| **Правопис српскога језика** (Pešikan, Jerković, Pižurica; Matica srpska, Novi Sad 2010, Ekavian ed.), §§6–12 "Екавски и ијекавски изговор" pp. 22–29 | <https://archive.org/details/pravopismaticesrpske2010> (user upload, 509 pp). Publisher pages: <https://www.maticasrpska.org.rs/pravopis-srpskoga-jezika>, Ijekavian edition <https://www.maticasrpska.org.rs/en/pravopis-srpskoga-jezika-ijekavsko-izdanje> | © Matica srpska, "reprinting forbidden"; the archive.org copy is an unlicensed upload. Private reference only; quote short examples with page numbers | `pravopis2010.pdf` → `pdftotext -layout`. ABBYY text layer, good. PDF page = printed page. Stray lookalike glyphs (`ce` for `се`, `Mjepa` in one table row) |
| **Нормативна граматика српског језика** (Piper, Klajn; Matica srpska 2013, 4th ed. with R. Dragićević 2022; Ijekavian edition 2015, 590 pp.) | Publisher: <https://www.maticasrpska.org.rs/normativna-gramatika-srpskog-jezika-ijekavsko-izdanje/>, <https://www.maticasrpska.org.rs/normativna-gramatika-iv>; SANU page and COBISS are metadata only (<https://www.sanu.ac.rs/normativna-gramatika-srpskog-jezika>). **No legal full-text copy found**; a Scribd upload exists | © Matica srpska, commercial. **Owner holds a print copy (confirmed 2026-12-04)**; citing it and using online copies as reference is approved. Short quotations with page references only | Online copy used as a lookup aid only; the print copy is the authority for page references. This is the book that gives declension/conjugation tables in Ijekavian |
| **Граматика српскога језика** (Stanojčić, Popović; Zavod za udžbenike), §§145–150 "Фонетске вредности некадашњег вокала ѣ" pp. 60–62 | Third-party PDF uploads: <https://slavovs.wordpress.com/wp-content/uploads/2015/07/stanojc48dic487-popovic487-gramatika-srpskoga-jezika-1992.pdf> and <https://volitesrpskijezik.wordpress.com/wp-content/uploads/2019/10/stanojcic-popovic-gramatika-1.-deo.pdf>. Slideshare: <https://www.slideshare.net/slideshow/stanojcic-popovicgramatikasrpskogajezika/29222414> | © authors/publisher; unauthorised uploads. **Owner holds a print copy (confirmed 2026-12-04)**; citing it and using the online copies as reference is approved. Short quotations with page references only; also used to confirm page references for rules that Pravopis and Hrvatska gramatika state | `stanojcic1992.pdf`, 397 pp., Paper Capture OCR, readable but ѣ/ђ and ligatures damaged. Printed page = pdf page + 1 |
| **Ivan Klajn, Граматика српског језика** (Zavod za udžbenike 2005, Latin) | <https://archive.org/details/ivan-klajn-gramatika-srpskog-jezika> | © author; unlicensed upload | `klajn.pdf`, 259 pp., ABBYY, good. **Not useful for jat**: only pp. 13–14 mention ekavski/ijekavski; no alternation rules |
| **Hrvatska gramatika** (Barić, Lončarić, Malić, Pavešić, Peti, Zečević, Znika; Školska knjiga 1997) §§192–201 "Alternacije ije, je, e, i, ∅" pp. 88–90, p. 145 (neuters in -et-) | <https://archive.org/details/hrvatska-gramatika-1997> | © Školska knjiga; unlicensed upload. Croatian norm, i.e. the norm hrLex follows | `hrgram1997_djvu.txt`, archive.org OCR (`ĕ`→`ć/č` noise in examples); chunked, no page markers, cited via running heads |
| **T. Maretić, Gramatika i stilistika hrvatskoga ili srpskoga književnoga jezika** (1899, 2nd ed. 1931; also *Hrvatska ili srpska gramatika*, 1913) | <https://archive.org/details/maretic-gramatika-i-stilistika-1931>, `…-1899`, <https://archive.org/details/maretic-hrvatska-ili-srpska-gramatika-za-srednje-skole-1913> | **Public domain** (Public Domain Mark 1.0 on archive.org; Maretić † 1938) | `maretic1931_djvu.txt`, good Latin OCR. Treats comparatives (`bijel — bjelji`, 1931 ed. pp. ~181–182) and historical jat. Not mined further |
| Hrvatski pravopis, 3.3 "Ije/je/e" | <https://pravopis.hr/pravilo/ije-je-e/9> | Public web page (Institute for Croatian language) | Fetched for the Croatian rule statement only |
| Pravila ijekavskog izgovora (University of Montenegro) | <https://www.ucg.ac.me/skladiste/blog_19952/objava_76163/fajlovi/Pravila%20ijekavskog%20izgovora.pdf> | Public PDF | Not mined; Montenegrin jotation is out of scope here |

All grammars except Maretić are copyrighted. The note quotes only short example pairs with page numbers.

**Print copies (2026-12-04).** The owner owns print copies of Piper–Klajn, *Normativna gramatika srpskog jezika*, and Stanojčić–Popović, *Gramatika srpskoga jezika*, and approves citing them and using the online copies as reference. No text is copied beyond short quotations with page references; the online copies are not redistributed.

**Local index.** `python3 research/cache/grammar/index.py build` indexes the five texts into `grammar.sqlite` (page level for the
three with form feeds, 70-line chunks for the two djvu texts), then
`python3 research/cache/grammar/index.py query дијете дјетета [--source pravopis|stanojcic|klajn|hrgram|maretic]`.

## 2. The rules that matter for surface conversion

Citation key: **P** = Pravopis MS 2010 (printed pages), **SP** = Stanojčić–Popović, **HG** = Barić et al. 1997.

### 2.1 Basic correspondences (what a *lemma* pair already encodes)

1. Ekavian long *e* from long jat ↔ Ijekavian `ије`; Ekavian short *e* ↔ `је` (P §8a–b pp. 22–23; SP §147 p. 60).
   `цвет/цвијет`, `река/ријека`, `снег/снијег`; `мера/мјера`, `деца/дјеца`, `лето/љето`.
2. Secondary lengthening gives `је`, not `ије`: in the genitive plural (`дела/дјела`), before a cluster whose first member is a
   sonorant (`сенка/сјенка`, `одељак/одјељак`), in hypocoristics (`дева/дјева`) and in iteratives (`намештати/намјештати`)
   (P §8в pp. 23; SP §148а–б p. 61).
3. `е > и`: before *j* (`вејати/вијати`, `умеју/умију`), before *o* that stems from final *л* (`видео/видио`, `део/дио`,
   `цео/цио`, `желео/желио`) and in `биљег` (P §8г pp. 23–24; SP §148в p. 61; HG §196, §199 pp. 89–90). The
   feminine/plural forms keep the stem: `видјела`, `дијела` (SP §148, note 1, p. 61).
4. After a consonant cluster ending in *р* the distinction is neutralised: `е` in both (`брегови`, `времена`, `вредноћа`,
   `дремљив`, `срећа`), with explicit exceptions (`рјечник`, `горјети`, `корјенчић`, `старјешина`; doublets
   `разрјеђивати/разређивати`) (P §8д p. 24 with notes; SP §149–150 p. 61; HG §195 p. 89).
5. Verbs in `-ети/-јети` that mean "become X" differ from `-ити` factitives: `белети/бијељети` vs `белити/бијелити`
   (P §8ђ pp. 24–25). Doublets `сједјети/сједити`, `вриједјети/вриједити`, `мрзјети/мрзити` (P §10д p. 27); l-participle
   doublets `сио/сјео`, `дио/дјео`, `срио/срео` (P §10ђ p. 27).
6. Prefix `пре-`/`прије-`: `пре-` before short syllables, `прије-` before long ones, with wide spread of `пре-` and a
   short list of `пријевод`-type words (P §8е pp. 25–26).

### 2.2 Alternation inside one paradigm (the part a surface generator must model)

P §9 (pp. 26–27) and HG §§193–201 (pp. 88–90) list where an Ijekavian stem changes between `ије` and `је` (or `е`, `и`, ∅)
across forms or derivatives. Only the *inflectional* rows matter for the converter; derivational ones (diminutives,
augmentatives, `-ар/-ски` formations) are separate lemma pairs in RSJ.

| # | Context | Examples (Ijekavian) | Source |
|---|---|---|---|
| A1 | Neuter nouns with augment (`-ет-`, `-ес-`, `-ен-`) | `дијете — дјетета`, `звијер — звјерета`, `тијело — тјелеса`, `вријеме — времена` (r-neutralisation) | P §9г p. 26; HG §193a p. 88, p. 145 |
| A2 | Plural of short monosyllabic masculines with infix `-ов-/-ев-` | `цвијет — цвјетови`, `свијет — свјетови`, `мијех — мјехови (и мијехови)`, `снијег — сњегови`, `лијес — љесови`; doublets `вијек — вијекови/вјекови`, `лијек`, `дио — дијелови/дјелови`, `бријест — бријестови/брестови` | P §9д + note, p. 26; HG §193a, §194a p. 88 |
| A3 | Comparative of adjectives | `бијел — бјељи`, `лијеп — љепши`, `ријетак — рјеђи`, `блијед — бљеђи`, `тијесан — тјешњи`, `биједан — бједнији`, `смијешан — смјешнији` | P §9ђ p. 26; HG §193c p. 88, §195c p. 89; Maretić 1931 pp. ~181–182 |
| A4 | Imperfectivisation / iteratives | `замијенити — замјењивати`, `оцијенити — оцјењивати`; but `доспијевати`, `засијецати`, `залијевати` (with `-ије-`) | P §9е p. 27, §10а–б p. 27; HG §193b p. 88, §198 p. 89, §200–201 p. 90 |
| A5 | Verb conjugation (infinitive stem vs. present stem) | `сјећи, сјекох — сијечем, сијецијах`; `умријети`-type `ије/∅` (`умријети — умрем — умро`); `хтјети — хтио, хтјела`; `бдјети — бдим` | P §9ж p. 27; HG §197 p. 89, §198 p. 89, §199 p. 89 |
| A6 | Feminine genitive plural with inserted *a* | `приповијетка — приповједака`, `двоцијевка — двоцјевака` | HG §193a p. 88 |
| A7 | After `љ/њ` (and `н` of `Нијемац`) | `лијес — љесови`, `снијег — сњегови`, `Њемица`, `љепота`, `сљепоћа`; no `с`/`з` change before `љ/њ`: `сљедећи`, `сњежни (и снијежни)` | P §10л p. 28; HG §194 p. 88 |
| A8 | `ије/и` before `-о` and `-ј-` | `дијела — дио`, `цијела — цио`, `донијела — донио`; `смијем — смијати се` | HG §196 p. 89, §199 p. 89 |
| A9 | Exceptions and norm differences | `блијесак/бљесак`, `гнијездо/гњездо`; Serbian prefers `Нијемац/Њемац` doublet; Croatian prefers `snjegovi`, `bjegovi`; `ијек. нијесам` | P §10к, ј p. 28, §11д p. 29; HG §194 p. 88 |

Important structural observations from the grammars:

* The change is determined by **syllable quantity in the form concerned**, which is not visible in the unaccented spelling.
  P §9 itself says the relationships are described apart from the prosodic moment and are important mainly for the
  Ijekavian pronunciation (p. 26). Hence the grammar can state the *pattern* (A1–A8) but not which monosyllables shorten in the plural:
  P lists doublets (`вијек — вијекови и вјекови`) rather than a rule.
* P §10 (pp. 27–29) is an explicit list of word-by-word norm decisions (doublets, "only X is correct"). Treating A2/A3 as
  exceptionless rules would be wrong; treating them as lexical facts is what the dictionary does.
* The Croatian and Serbian grammars disagree on several of the same words (A2, A9, `дио/dio` compounds `predio` →
  `predjela`). hrLex follows the Croatian norm; RSJ and Pravopis the Serbian one. Backtest "errors" against hrLex partly
  measure that difference (Section 5.3).

### 2.3 How RSJ encodes the same information

The roman-type head of an RSJ entry is exact (the italic definition is not; see `scripts/rsj-index.py`). Its grammar is
`EK-lemma[, hint…] јек. IJ-lemma[, hint…] POS (keyed hints)`. A hint is printed **once** when it is identical in both varieties
(`видети јек. видјети, -дим`), and as an **ek/ij pair** when it differs. `-xyz` abbreviates a form that continues or replaces the
tail of the head word (`извештач, -ача`, `белац, -лца`, `ждребац, -епца`).

| Word class | What RSJ prints | Encodes which alternation | Example (p. = RSJ 2011 page) |
|---|---|---|---|
| Noun | gender; genitive stem when it changes; `(инстр. …)`, `(мн. … јек. …)`, `(ген. мн. …)`, `(зб. им. …)` | A1, A2, A6, fleeting vowels, `-ио/-ео` stems | `дете, детета јек. дијете, дјетета с` (p. 258); `снег јек. снијег м (мн. снегови јек. сњегови)` (p. 1226); `део, дела јек. дио, дијела`; `раздео, -дела јек. раздио (раздјел), -дјела` |
| Adjective | `-а, -о` or fem. stem (`-дна`), `(одр. …; комп. … јек. …)` | A3, fleeting `а`, `-ео/-ел-` stems | `бео, бела, -о јек. бијел, бијела, -о (одр. белй јек. бијелй; комп. бељй јек. бјељй)` (p. 72); `блед … (комп. блеђй јек. бљеђй)` |
| Adverb | `(комп. … јек. …)` | A3 | `лепо јек. лијепо ПРИЛ. (комп. лепше и лепше јек. љепше и љепше)` (p. 1013) |
| Verb | present 1sg (`-им/-ём/-ам` or full form), `(трп. …)`, `(аор. …)`, `(имп. …)`, `(импф. …)`, `(р. пр. … јек. …)`, `(3. л. мн. …)` | A4, A5, A8 (`-io`), present/infinitive stem split | `пресећи јек. пресјећи, -ечем (3. л. мн. -еку; аор. пресекох, пресече јек. пресијече; имп. пресеци јек. пресијеци; р. пр. пресекао, -кла; трп. пресечен)` (p. 1008); `бдети јек. бдјети, бдим (р. пр. бдео, бдела јек. бдио, бдјела)`; `сећи јек. сјећи, сијечем (3. л. мн. секу јек. сијеку)` |

Measured on the 3,648 pairs (`research/cache/grammar/rsjhead.py`): the head parses to the pair lemmas in 98.2 % of entries; 110 entries
(3 %) have OCR-garbled hints (`ПРЕюјећи`, `пресG)екох`). Hint presence: 33 % of feminine, 39 % of masculine and 25 % of
neuter noun entries carry a genitive hint; ~89 % of verb entries carry a present-stem hint; 82 % of the entries without a POS
abbreviation (mostly adjectives) carry `-а, -о` or a feminine stem. Keyed hints inside parentheses are OCR-damaged in many cases
(only 2 usable `комп.` hints parsed on adjectives without a POS token). So RSJ's hints are the right lexical record, but they are
only partly machine-readable.

RSJ's own POS tag is unreliable for entries without a POS abbreviation; the prototype falls back to the `pos_hint` column
except when the hints look adjectival (`-а, -о`).

## 3. Generator design

Files: `research/cache/grammar/{rsjhead,morph,proj,gen}.py`. Entry point `gen.generate(ek, ij, entry)`, where `entry` is the
parsed RSJ head (`rsjhead.parse_entry`).

1. **Head parser** (`rsjhead.py`). Normalises the OCR (`јек.` variants, stress marks), splits ek/ij parts, reads POS, unlabelled
   hints (`-дим`) and keyed hints; `expand_hint` expands `-xyz` against the head word by longest-prefix overlap
   (`белац,-лца → белца`; `ismijavati, -ijavam → ismijavam`; verbs never overlap into `-eti`).
2. **Hint sharing** (`gen.H`). Once-printed hints apply to both varieties unchanged; abbreviated ones are expanded against
   each lemma; a hint printed only for the Ekavian lemma is expanded for the Ijekavian one only when abbreviated.
3. **Variety-neutral inflection engine** (`morph.py`, `gen.py`). The same code is run twice, once per lemma + hints.
   Nouns: three genders, `-a`, consonant/`-ост` i-stems, masculine `-ов-/-ев-` plurals, sibilarisation (`к→ц`), vocative palatalisation,
   instrumental `-ошћу`, fleeting vowels from hints, G pl `a`-insertion. Adjectives: indefinite and definite paradigms,
   comparatives and `naj-` superlatives from the `комп.` hint, else regular `-ији`. Adverbs: positive, comparative, superlative.
   Verbs: infinitive, present (`a`/`e`/`i` types, `-ује` verbs, `-нети/-нијети` ("донесем") and `-рети/-ријети` ("умрем")
   classes), imperative, l-participle (with `-јео→-ио`), aorist, imperfect, past/present gerund, passive participle +
   its full adjective paradigm. Pluralia tantum are skipped.
4. **Jat alternation layer.** Alternations A1/A5/A8 fall out of using the lemma's own stem plus RSJ's second-stem hints; A3 comes
   from `комп.` hints; A2 is a rule (`R2` below). Everything else defaults to the stable reflex of the lemma.
   `R2`: monosyllabic masculine with `-ов-` plural and no plural hint, Ijekavian stem `…[C]ије C`, not after *р* and not
   ending in `-ст/-ев/-еж/-еч` → `је` in the plural stem (P §9д p. 26; HG §193a). Turning R2 on raised exact matches by 19
   noun pairs and removed 19 contradictions, so it stays on; its exceptions (`brijest`, `trijem`, `zijev`, `krijes`) are
   exactly the words where grammar gives no rule.
5. **Output.** `[(slot, ek_form, ij_form)]`; only pairs with `ek ≠ ij` matter for the runtime (unchanged forms need no row).

## 4. Backtest method

Truth = the pairs `build-lexicon-data.mjs` would derive: match srLex and hrLex forms by MSD slot and keep the unique changed
pair (the prototype's `truth.py` copies `evaluateCandidateForms`, but uses a slightly wider jat-compatibility test that also
accepts `-ео/-ио`, which the current builder rejects). 1,768 lemma pairs, 55,968 matched slots, 52,877 of them changed.
The generator gets **only** RSJ data (no lexicon form is read), so the 1,765 classified covered lemma pairs are an honest
test. Scripts: `bt.py`, `final_eval.py`, `families2.py`. Generated pairs are classified as:

* **exact** – in truth;
* **attested, unpaired** – both forms occur in srLex/hrLex under that lemma but the builder drops the slot (variant slots,
  e.g. `-ог/-ога`);
* **conflict** – the Ekavian form is a lexicon form but the lexicons pair it with a different Ijekavian form (or vice versa);
* **half** – one side is attested for the lemma, the other not;
* **unattested** – neither form appears under the lemma: morphological over-generation *or* a lexicon gap (comparatives of relational
  adjectives, rare cases). Not an error count.

## 5. Backtest results (covered half: 1,765 lemma pairs)

### 5.1 By part of speech (distinct changed surface pairs)

| POS | lemma pairs | truth pairs | generated | exact | strict precision¹ | valid precision² | recall | conflict | half |
|---|---|---|---|---|---|---|---|---|---|
| noun | 687 | 4,069 | 4,392 | 3,881 | 88.4 % | 94.4 % | **95.4 %** | 24 (0.5 %) | 31 (0.7 %) |
| adjective | 302 | 5,410 | 10,669 | 5,090 | 47.7 % | 74.6 % | **94.1 %** | 27 (0.3 %) | 561 (5.3 %) |
| verb | 590 | 13,092 | 16,869 | 11,831 | 70.1 % | 81.2 % | **90.4 %** | 117 (0.7 %) | 190 (1.1 %) |
| adverb | 184 | 459 | 486 | 391 | 80.5 % | 81.1 % | 85.2 % | 2 (0.4 %) | 36 (7.4 %) |

¹ exact / generated. ² (exact + attested-unpaired) / generated. Low adjective/verb precision is dominated by unattested forms
the lexicons do not list (comparative/superlative of every adjective, passive-participle paradigms, imperfect); see 5.2.

### 5.2 By form family

| family | truth pairs | recall | generated | exact | attested, unpaired | conflict | half | unattested |
|---|---|---|---|---|---|---|---|---|
| noun (all cases) | 4,133 | 94.9 % | 4,392 | 88.4 % | 6.1 % | 0.5 % | 0.8 % | 4.3 % |
| verb infinitive | 556 | 100 % | 590 | 98.1 % | 1.9 % | 0 | 0 | 0 |
| verb present | 1,881 | 94.2 % | 2,412 | 94.8 % | 1.0 % | 1.0 % | 2.2 % | 1.0 % |
| verb l-participle | 2,747 | 95.6 % | 2,700 | 97.3 % | 2.3 % | 0 | 0.4 % | 0 |
| verb imperative | 1,064 | 92.4 % | 729 | 87.2 % | 2.5 % | 1.2 % | 3.7 % | 5.3 % |
| verb aorist | 1,775 | 89.6 % | 2,421 | 84.1 % | 2.2 % | 1.6 % | 0.4 % | 11.8 % |
| verb imperfect | 927 | 96.4 % | 1,003 | 28.1 % | 0.6 % | 0 | 0.9 % | 70.4 % |
| verb gerunds | 519 | 95.8 % | 967 | 51.4 % | 2.2 % | 0.3 % | 0.9 % | 45.2 % |
| passive participle (+adjective paradigm) | 3,630 | 80.2 % | 6,047 | 47.8 % | 27.5 % | 0 | 2.0 % | 22.8 % |
| adjective indefinite/definite | 2,714 | 95.4 % | 4,455 | 59.8 % | 30.5 % | 0.2 % | 0.1 % | 9.4 % |
| adjective comparative | 1,493 | 92.4 % | 3,107 | 44.1 % | 27.4 % | 0.3 % | 1.4 % | 26.9 % |
| adjective superlative | 1,167 | 90.7 % | 3,107 | 34.1 % | 21.1 % | 0.3 % | 16.5 % | 28.1 % |
| adverb positive | 178 | 100 % | 184 | 98.9 % | 1.1 % | 0 | 0 | 0 |
| adverb comparative / superlative | 129 / 94 | 95.3 % / 92.6 % | 151 / 151 | 80.8 % / 57.6 % | ≈0 | 0.7 % | 1.3 % / 22.5 % | 17 % / 19 % |

Every family has recall ≥ 80 %. Families that are reliable in *both* directions (exact + attested ≥ 94 %, contradictions ≤ 1.0 %)
are noun, verb infinitive/present/l-participle and the positive adverb. Imperative, aorist and the adjective base paradigm are 86–90 % exact-or-attested with ≤ 1.6 % contradictions
(the rest is unattested). "Attested, unpaired" is not an error:
the current builder discards those slots; the generator can emit them (4,993 additional attested pairs on the covered half
alone: 266 noun, 1,863 verb, 2,864 adjective).

### 5.3 How much of the work is rules vs. lexical hints

* Stable-reflex projection alone (replace the lemma's jat site in every form, no alternation) is already right for 97.7 % of
  noun and 96 % of verb truth pairs (alternating truth pairs: noun 92 / 4,069, verb 514 / 13,092, i.e. incl. the `-ио` rule).
  Adjectives and adverbs have 22 % alternating pairs, almost all comparatives/superlatives (`лепши`, `бјељи`).
* The generator recovers 36 of 92 alternating noun pairs (39 %), 215 of 514 verb pairs (42 %), 1,101 of 1,227 adjective
  pairs (90 %) and 88 of 101 adverb pairs (87 %). The adjective/adverb gain is the RSJ `комп.` hint; the noun and verb
  gaps are the alternation classes in 2.2 that RSJ prints only for irregular words (A2 without hint, `-ћи`/`-сти` verbs, `-реши` classes).

### 5.4 Error classes (covered half)

| Class | Count (nouns / verbs / adjectives / adverbs) | Cause | Fix status |
|---|---|---|---|
| Contradiction, stable projection is the lexicon answer ("rule gap") | 9 / 32 / 8 / 1 | alternation rule that fires too late or not at all (`мијехови` doublets, comparative with `-ије-` vs `-је-`) | needs hints or per-class review |
| Contradiction, wrong alternation or hint | 12 / 36 / 19 / 1 | Serbian RSJ vs Croatian hrLex norm (`звјерета` vs RSJ `звијерета`, `видјеоца` vs `видиоца`, `однесен` vs `однет`), OCR-garbled hints (`ждријешца`) | norm-dependent, not a generator bug |
| One-side attested only | 31 / 190 / 561 / 36 | forms that exist in one lexicon (mostly superlatives, `-ши/-ше` comparatives) | harmless; mostly lexicon gaps |
| Unattested | 190 / 2,868 / 2,127 / 54 | over-generation (imperfect, gerund, `naj-` forms of relational adjectives) or lexicon gaps | unknowable from the lexicon |
| Contradiction on the Ijekavian side (the lexicon pairs the Ijekavian form with another Ekavian form) | 3 / 49 / 0 / 0 | homographs across MSD slots (aorist 3sg = present 3pl `bazde/bazdje`), norm differences in passive participles | not a generator bug |
| Misclassified POS (bug class found by audit) | not counted | `celo`, neuters in `-nje/-stvo` tagged as adjective; RSJ POS missing | partly fixed with suffix heuristics |

A manual read of about 100 random unattested forms found these systematic defects: pluralia tantum (`лестве`, `недра`; now skipped),
OCR-garbled hint expansion (`мешанацпца`), `-ести/-ијети` irregular classes, `-ог/-ога` doublets, and a few `-ео` adjective
lemmas. None is a jat-rule error; they are inflection-engine or data issues.

## 6. Recommendation

1. **Do not ship the generated paradigms wholesale.** On the uncovered half (1,876 lemma pairs) the generator produces
   36,207 changed surface pairs (31,832 on the covered half). Those 1,876 lemmas are, by construction, the ones that occur
   in neither srLex nor hrLex, i.e. rare derivatives and compounds: only **2.9 %** (4.6 % in the core families) of generated
   pairs have both forms attested anywhere in the lexicons (15.1 % / 21.1 % for either side), against 81.5 % on the covered half.
   The generator cannot be validated on them, and the runtime value per pair is low.
2. **Ship only core, hint-clean families as a supplementary tier.** Families with ≥ 86 % exact-or-attested and ≤ 1.6 % contradictions:
   noun, adjective indefinite/definite, positive adverb, verb infinitive/present/imperative/l-participle (aorist after review).
   Drop comparative, superlative, passive participle, imperfect and gerund families, which are 25–70 % unattested and
   include most "half" disagreements. Require, per lemma pair, a clean head parse and no OCR-garbled hint. For alternating
   classes (A2, A3, `-ћи/-сти`, neuter augment) emit slots only when RSJ prints the ek/ij form explicitly; otherwise keep
   the stable reflex only for forms that never appear in A1–A8.
3. **Evidence label and review.** Label the tier `generated-paradigm / supplementary`, keep it behind the documented evidence
   ladder (above `mechanical candidate`, below `audited strict`), and review by class, not by pair: 30 random lemma pairs per
   ending class (`-ост`, `-ица`, `-ина`, `-ник`, `-ац`, `-ње`, `-тво`, `-ски/-чки`, `-ати`, `-ити`, `-ети`) rendered as the paradigm table from
   `gen.generate`. Then freeze the class list with a hash like `data/jat-discovery/audit.json`.
4. **Alternatively expand at build time instead of shipping rows.** `build-lexicon-data.mjs` already expands lemma pairs by
   lexicon slots; add a second expander that runs this engine for lemma pairs with no lexicon paradigm. The runtime then
   receives the same `[ek, ij, null]` rows; only the build gains a code path (and the committed prototype classes need review).
5. **Independently of the uncovered half, fix the covered half.** The current builder keeps only unique MSD slots; the
   generator shows 4,993 attested-but-dropped pairs on the covered half alone (`-ог/-ога`, `-ом/-ому/-оме`, variant forms)
   and `-ио/-ео` participles/nouns (`предео/предио`, `видео/видио`) that the allowed-jat-pair test rejects. The simplest
   way to claim those is to let the generated paradigm *validate* lexicon forms (slot-agnostic matching) rather than
   rely on one form per MSD.
6. **Get Piper–Klajn (Ijekavian edition) if a citable declension grammar is wanted.** Pravopis §§8–10 and Hrvatska gramatika
   §§192–201 cover the jat rules; the inflection engine itself (declension classes, fleeting vowels, sibilarisation,
   jotation) is textbook material and the weakest part of the prototype relative to the jat layer.

### Expected bundle impact

JSON rows `[ek,ij]`, deduplicated against the 4,102 groups in the scratch `groups.json`; the current
`src/generated/lexicon-pairs.js` carries 8,325 pairs in 278 KB and the extension zips are ~150 KB.

| Variant | pairs | raw | gzip |
|---|---|---|---|
| Uncovered half, core families (noun, adj. base, adverb positive, verb inf/pres/imp/l-part) | 17,429 | 489 KB | 83 KB |
| … plus aorist | 20,189 | 566 KB | 97 KB |
| Uncovered half, every family | 36,072 | 1,082 KB | 173 KB |
| Uncovered half, core families, either side attested in srLex/hrLex | 3,570 | 95 KB | 17 KB |
| Uncovered half, core families, both sides attested | 697 | 17 KB | 3 KB |
| Covered + uncovered halves, core families | 30,528 | 843 KB | 144 KB |
| Covered + uncovered halves, every family | 64,508 | 1,914 KB | 310 KB |

The attested-either subset (≈ 3.6 k pairs, 17 KB gzip) is the one worth shipping first: the forms already occur in real text
under some lemma, so the generator's role is only to supply the missing Ijekavian/Ekavian partner. Anything larger
approximately doubles the extension package for pairs that are very unlikely to occur in browsing text.

## 7. Reproducing

```text
cd /home/nemanja/Projects/prepisi
node research/cache/grammar/dump.mjs                  # srLex/hrLex paradigms of the pair lemmas -> lexdump.json
python3 research/cache/grammar/bt.py                  # per-POS backtest (caches parsed RSJ heads in entries.pkl)
python3 research/cache/grammar/final_eval.py          # precision/recall, error classes, alternation counts
python3 research/cache/grammar/families2.py           # per-family table (Section 5.2)
python3 research/cache/grammar/uncovered.py           # generate covered/uncovered sets -> gen_out.json
node research/cache/grammar/present.mjs               # which generated forms occur as srLex/hrLex word forms (cand_forms.json)
python3 research/cache/grammar/index.py build         # page index over the grammars
```

Files: `truth.py` (MSD-matched truth), `proj.py` (lemma alignment and stable projection), `rsjhead.py`, `morph.py`, `gen.py`,
`bt.py`, `final_eval.py`, `families2.py`, `uncovered.py`, `index.py`, plus the dumps and the grammar texts. The prototype is research code; it
has no tests and several class-specific heuristics (Section 5.4) that must be reviewed before any of its output is promoted
into `data/`.

## 8. Implementation notes (Node port and reference list)

Files: `scripts/lib/jat-paradigms.mjs` (generator), `data/rsj-2011/lemmas.json` (reference list),
`test/jat-paradigms.test.js` with `test/fixtures/jat-paradigms-backtest-sample.json` (tests and fixed backtest sample).

### 8.1 Generator

`generateParadigm(entry, { families, includeUnchanged })` → `[{ ek, ij, family }]`, Latin lowercase, distinct, in
generation order. It is a line-by-line port of `gen.py`/`morph.py`/`proj.py` (alternation rules A1–A9 and R2 as in
Sections 2–3). It is pure and dependency-free; hints are read only from `entry.hints`, the engine never touches the
lexicons. Pairs with identical varieties are dropped unless `includeUnchanged` is set. The port was checked against the
Python prototype on all 3,469 reference entries and all families: 65,119 generated pairs, identical sets for every entry
except `trem/trijem` (see 8.2). Exports `CORE_FAMILIES`, `OPTIONAL_FAMILIES`, `ALL_FAMILIES`, `alignJat`.

| family | slots | default |
|---|---|---|
| `noun` | all cases, singular and plural (no pluralia tantum) | core |
| `adj` | positive, all genders and cases, indefinite and definite incl. short/long `-ог/-ога`, `-ом/-ому/-оме` | core |
| `adv` | positive adverb | core |
| `verb-inf`, `verb-pres`, `verb-imp`, `verb-lpart` | infinitive, present, imperative, l-participle (`-ио` rule) | core |
| `adj-comp`, `adj-sup`, `adv-comp`, `adv-sup`, `verb-aor`, `verb-impf`, `verb-ger`, `verb-ppp` | Section 6 "drop" families plus aorist | only when named in `families` |

Over the reference list the core families yield 31,332 changed surface pairs (30,748 distinct); all families 65,119
(63,741 distinct): noun 8,936, adj 9,096, adv 276, verb-inf 1,160, verb-pres 4,944, verb-imp 1,575, verb-lpart 5,345;
optional: adj-comp/adj-sup 6,279 each, adv-comp/adv-sup 209 each, verb-aor 4,776, verb-impf 1,949, verb-ger 1,931,
verb-ppp 12,155. The same surface pair can occur in several lemmas' paradigms and in several families; only the first
family is reported per pair within one entry.

### 8.2 Reference list `data/rsj-2011/lemmas.json`

`{ source, entries: [{ ek, ij, pos, page, hints? }] }`, one entry per line, Latin lowercase. `pos` is
`noun|adj|verb|adv|other` and already resolves the prototype's POS fallbacks (adjective-tagged heads in `-а` that are
nouns are `noun`; entries without an RSJ POS use the `pos_hint` column). `page` is the RSJ 2011 page of the head line.
`hints` carries what RSJ prints, expanded against each lemma and always as `{ek, ij}` with the once-printed
(variety-common) case already copied to both sides:

| hint | POS | meaning |
|---|---|---|
| `gender` (`m`/`f`/`n`, a plain string) | noun | gender |
| `gen` | noun | genitive singular chosen by `pick_gen` (A1, A6, fleeting vowels, `-ио/-ео`) |
| `pl` | noun | plural (A2) |
| `fem` | adj | feminine form, determines the stem of `-ео/-ел-` adjectives |
| `comp` | adj, adv | comparative (A3) |
| `pres` | verb | first unlabelled RSJ hint, normally present 1sg (A5) |
| `lpart` | verb | l-participle masculine (`-ао` stems without `-ти` infinitive) |
| `impf`, `ppp` | verb | imperfect 1sg, passive participle; only used by the optional families |

If only one side is present the other is derived (`gen`: projected from the Ekavian hint with the lemma's jat alignment,
as in the prototype). Aorist and imperative hints are not stored because the generator does not read them.

Counts: 3,648 RSJ lemma pairs → **3,469 entries** (noun 1,411, verb 1,160, adj 617, adv 276, other 5; 3,040 carry
hints) and **179 exclusions**:

| reason | count |
|---|---|
| head line does not parse to the pair's two lemmas (OCR damage in the lemma, wrong entry picked: `cešidlaka`, `dren/drijen`, `htenje`…) | 65 |
| OCR-garbled hint token in the head (`ПРЕюјећи`-type, Section 2.3) | 110 |
| Latin lookalike letters or other non-Serbian-Latin characters in a lemma | 0 (the extraction regex rejects mixed-script tokens; 294 unparsed candidate rows were dropped upstream) |
| pair in `data/jat-discovery/blocked.json` (`preko/prijeko`, `usled/usljed`) | 2 |
| Ijekavian lemma is a reviewed input alias that the owner replaced (`vredeti/vrijedjeti` → reviewed `vrijediti`) | 1 |
| generated forms contradict `surfacePairs` of `rsj-2011-reviewed.json` (`sedeti/sijedjeti`: `sedela/sjedila` is the owner decision) | 1 |

No pair contradicts the reviewed lemma pairs (`obeležiti/obilježiti`, `blesak/blijesak`, …). Single generated surface pairs
that hit `blocked.json` (`preko/prijeko` from `prek/prijek`, `preseče/presječe`, `razmene/razmijene`, `smeška/smiješka`)
stay in the generator output; the integrating build must apply the usual blocked-pair filter to them, as it does to every
other source. Hint values of at most two letters (OCR residue such as `ž`, `p`, `is`, `vi`) are dropped; this changed one
entry (`trem/trijem` now plural `tremovi/trijemovi` instead of junk). The list is built by
`research/cache/grammar/export_lemmas.py` (local, git-ignored; needs the research caches).

### 8.3 Backtest (`test/jat-paradigms.test.js`)

Same method as Section 4 (srLex/hrLex MSD-slot truth, wide jat test). The test draws on 200 fixed covered lemma pairs
(`test/fixtures/jat-paradigms-backtest-sample.json`, stratified: 80 noun, 64 verb, 34 adjective, 22 adverb), streams both
archives (`PREPISI_SRLEX_PATH`/`PREPISI_HRLEX_PATH` or `research/cache/lex/`, size/SHA-256 verified; skipped when absent; about
one to two minutes), and requires per core family a strict precision (exact / generated) at least the Section 5.2 "exact" figure
and a per-POS recall of at least 80 %. Results, core families only (valid precision = exact + both forms attested under the
lemma but unpaired):

| scope | POS | lemmas | truth pairs | generated (core) | strict precision | valid precision | recall (all families) |
|---|---|---|---|---|---|---|---|
| sample 200 | noun | 80 | 468 | 508 | 90.6 % | 96.3 % | 98.3 % |
| | adjective | 34 | 645 | 502 | 62.0 % | 92.4 % | 95.3 % |
| | adverb | 22 | 61 | 22 | 100 % | 100 % | 86.9 % |
| | verb | 64 | 1,412 | 688 | 95.9 % | 96.8 % | 87.0 % |
| all covered (1,687) | noun | 676 | 3,988 | 4,305 | 88.8 % | 94.9 % | 95.9 % |
| | adjective | 290 | 5,198 | 4,281 | 59.7 % | 90.2 % | 94.7 % |
| | adverb | 181 | 454 | 181 | 98.9 % | 100 % | 85.5 % |
| | verb | 538 | 11,870 | 5,919 | 95.2 % | 97.0 % | 91.2 % |

Per core family on the sample (strict / valid): verb-inf 98.4 / 100 %, verb-pres 95.0 / 95.0 %, verb-lpart 98.2 / 100 %,
verb-imp 88.9 / 88.9 %. The full covered set (1,687 pairs after the exclusions of 8.2, versus 1,768 before) reproduces the
Section 5 numbers within one point (noun 88.8 vs 88.4 %, adjective 59.7 vs 59.8 %, verb inf/pres/lpart/imp 98.3/94.6/97.4/87.0 vs
98.1/94.8/97.3/87.2 %, adverb 98.9 %).

