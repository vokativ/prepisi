# Capital-city names: Latin-script sources converted to Cyrillic

This audit measures what Prepiši does today with the capital cities of the
sovereign states of Europe (including the transcontinental ones), North America
(including Central America and the Caribbean), and South America. It focuses on
**Latin-script source pages** (Croatian, Bosnian, Montenegrin, Serbian-Latin
news) converted to Cyrillic. Croatian media tend to keep foreign names in their
original or Croatianised form, while Serbian practice transcribes fully
(`Njujork` / `Њујорк`, `Minhen` / `Минхен`, `Vašington` / `Вашингтон`), so the same city
often has different Latin spellings that the converter cannot reconcile.

It is research and measurement only. No policy is chosen here; see
[Options for the owner](#options-for-the-owner). Country-name and demonym
differences are covered elsewhere and not repeated:
[`COUNTRY_DEMONYM_AUDIT.md`](COUNTRY_DEMONYM_AUDIT.md) and
`scripts/audit-cldr-territories.mjs`.

Review date: **2026-12-02**. Converter measured: `src/converter.js` in the working
tree at `ab3659f` (the tree also carries uncommitted edits to
`src/generated/company-names.js`, which supplies the case-sensitive protected
names). `src/converter.js` itself was unmodified when the measurements were taken;
re-run them if the converter changes afterwards. Every output below was produced by
`convertText(form, { targetScript: "cyrillic" | "latin" })`; nothing is guessed.

> **Status (2026-12-02).** The measurement sections below are the original audit of Europe and
> the Americas. The policy has since been decided and implemented: Prepiši covers **all world
> capitals**, and the Serbian target form is the Government commission list «Имена држава на
> српском језику» (RGZ, 2025). See [Serbian authority](#serbian-authority-the-rgz-commission-list),
> [Switched to RGZ](#switched-to-rgz), [Africa](#africa), [Asia and Oceania, remaining
> capitals](#asia-and-oceania-remaining-capitals), [Further rows](#further-rows-europe-americas-asia),
> [Exclusions](#exclusions) and [Totals](#totals-before-and-after). "No policy is chosen"
> below describes the audit, not the shipped state.

## Method

### Scope: 87 capital rows

| Group | Countries | Rows |
|---|---:|---:|
| Europe: 42 UN members + Vatican City (§) + Kosovo (‡) | 44 | 44 |
| Transcontinental, marked † (Russia, Turkey, Georgia, Armenia, Azerbaijan, Cyprus, Kazakhstan) | 7 | 7 |
| North America incl. Central America and the Caribbean (23 UN members) | 23 | 23 |
| South America (12 UN members; Bolivia has two capitals) | 12 | 13 |
| **Total** | **86** | **87** |

Rows with more than one capital function or several official-language forms
(Bolivia, Netherlands, Switzerland, Belgium, Luxembourg, Cyprus, Ireland,
Finland, Belarus, Montenegro) are discussed in
[Special cases](#special-cases-multiple-capitals-and-official-language-variants).

### Name sources

| Column | Source | How fetched |
|---|---|---|
| Capital per country, English name, Wikipedia titles, Wikidata labels, native-language labels | Wikidata (`P36` capital, current statements only), with hr/bs/sr/en Wikipedia sitelinks | Wikidata SPARQL endpoint and `wbgetentities`, 2026-12-02 |
| Croatian standard form | **LZMK “Hrvatski egzonimi”** (Leksikografski zavod Miroslav Krleža, the Croatian Encyclopaedia's publisher), entries with subtype “glavni grad”; hr.wikipedia title shown when it differs | `https://egzonimi.lzmk.hr/zapisi.php?upit=…`, one entry per capital |
| Bosnian form | bs.wikipedia article title (parenthetical disambiguators removed) | Wikidata sitelinks |
| Serbian Cyrillic | Wikidata `sr` label (the sr.wikipedia title in most rows; where the article title differs, for example a `(град)` disambiguator or `Кастриз` versus `Кастри`, it is shown in brackets) | Wikidata |
| Serbian Latin | mechanical Cyrillic→Latin transliteration of the previous column, written separately from the Prepiši converter so the control is independent | script |

The LZMK registry is the closest thing to an authority for Croatian exonym
spelling. For example its entry for Moscow is
[`Moskva`](https://egzonimi.lzmk.hr/?p=3169). Where LZMK lists two forms
(`Kijev / Kijiv`, `Brasília / Brazilija`) both are measured; the first is used
as the row's Croatian form for flagging.

### Flags

Each measurement is classified against the Serbian form of the same city
(Serbian Cyrillic when converting to Cyrillic; Serbian Latin when converting a
Cyrillic source to Latin):

| Flag | Meaning |
|---|---|
| **OK** | output is exactly the Serbian form |
| **KEPT-LATIN** | output equals the input: the converter protected or skipped the word, so a Latin island remains in Cyrillic text |
| **LETTER-MANGLED** | all-Cyrillic output that differs from the Serbian form and misrepresents the name's sounds or uses spelling no Serbian text would print: Latin `c` or `ch` read as ц/цх, silent final `-e`, vowel clusters left unspaced by `ј` (`ia`, `ai`, `ue`, `eau`), palatal `ll`, German `z`, and apostrophe-s |
| **DIFFERENT-EXONYM** | all-Cyrillic output that is a clean, correctly pronounced rendering of a *different* name form than the Serbian one (Croatian `Atena` → `Атена` versus Serbian `Атина`; French `Paris` → `Парис` versus `Париз`) |
| **MIXED-SCRIPT** | output contains both Latin and Cyrillic letters |
| n/a | the source is Greek, Georgian or Armenian script; the converter leaves it untouched in both directions |

LETTER-MANGLED versus DIFFERENT-EXONYM is a reviewer judgement. The raw outputs
are in the measurement tables so every row can be re-bucketed. Doubled
consonants alone (`Tallinn` → `Таллинн`, `Valletta` → `Валлетта`) were not treated as
mangling.

Compact codes in the measurement tables: OK = OK, KEPT = KEPT-LATIN, MANG =
LETTER-MANGLED, EXO = DIFFERENT-EXONYM, MIX = MIXED-SCRIPT. The “Flag” column
always uses the full name and describes the primary Croatian form.

### Mechanisms found in `src/converter.js`

1. **Word alphabet guard** (`latinToCyrillic`, `BSH_LATIN_WORD_RE`): a word is
   converted only if every letter is in `A–P R–V Z č ć ž š đ` (plus `ś ź`).
   Any other character (`q w x y`, or an accented vowel such as `á é í ó ú ñ ü ë ï ø ş ș ı ā`)
   makes the *whole word* stay Latin. Neighbouring words still convert, which is
   how `Ciudad de México` becomes `Циудад де México`.
2. **Letter-by-letter mapping for everything else.** Latin `c` is always ц and
   `ch` becomes ц+х, so Spanish `Caracas` → `Царацас`, `Chile` → `Цхиле`.
3. **`ch/sh/th/ph/ck/…` name protection is not word-initial.** The structural
   pattern requires a capital letter *before* the digraph, so `Prishtine`,
   `Richter`, `Schengen`, `Stockholm` stay Latin, while initial-digraph names are
   mangled: `Chisinau` → `Цхисинау`, `Chicago` → `Цхицаго`, `Shanghai` →
   `Схангхаи`, `Sheffield` → `Схеффиелд`.
4. **Inflected forms inherit the guard.** `Washington` is kept, so
   `Washingtona` / `u Bruxellesu` / `u Reykjaviku` are kept too (see the sentence
   checks), leaving Latin words inside otherwise Cyrillic sentences.
5. **Cyrillic → Latin only knows the Serbian/Macedonian alphabet.** The 21
   letters `ё ы э ъ ь щ ю я є ї і ґ ў ө ү қ ң ғ ә ұ һ` are all passed through
   unchanged, so Ukrainian, Belarusian, Bulgarian and Russian forms come out
   half-converted.

## Summary

### Counts by flag

All counts are rows. “Croatian” is the first LZMK form per capital. “Native, Latin
script” counts the first native form where it is Latin (76 rows).

| Flag | Croatian (LZMK primary) → Cyrillic (n=87) | Bosnian (bs.wiki) → Cyrillic (n=87) | English → Cyrillic (n=87) | Native, Latin script → Cyrillic (n=76) | Serbian Latin → Cyrillic (control) (n=87) |
|---|---:|---:|---:|---:|---:|
| OK | 52 | 51 | 30 | 22 | 87 |
| KEPT-LATIN | 12 | 15 | 22 | 22 | 0 |
| LETTER-MANGLED | 14 | 14 | 22 | 16 | 0 |
| DIFFERENT-EXONYM | 8 | 5 | 11 | 10 | 0 |
| MIXED-SCRIPT | 1 | 2 | 2 | 6 | 0 |

By region, Croatian (LZMK primary) form → Cyrillic:

| Region (rows) | OK | KEPT-LATIN | LETTER-MANGLED | DIFFERENT-EXONYM | MIXED-SCRIPT |
|---|---:|---:|---:|---:|---:|
| Europe incl. transcontinental (51) | 40 | 3 | 2 | 6 | 0 |
| North America (23) | 7 | 5 | 8 | 2 | 1 |
| South America (13) | 5 | 4 | 4 | 0 | 0 |
| All (87) | 52 | 12 | 14 | 8 | 1 |

### Findings

- **Serbian Latin → Cyrillic is a perfect control: 87 of 87 OK.** The converter has
  no problem with capitals when the Latin spelling is the Serbian one.
- **Every failure is a spelling difference, and every spelling difference fails.**
  The Croatian form differs from the Serbian Latin form for 35 rows, and these are
  exactly the 35 rows that are not OK (12 KEPT-LATIN, 14 LETTER-MANGLED, 8
  DIFFERENT-EXONYM, 1 MIXED-SCRIPT). The other 52 rows (60%) share the Serbian
  spelling and convert correctly, including all the high-traffic ones: `Moskva`,
  `Kijev`, `Beč`, `Prag`, `Pariz`, `Rim`, `Lisabon`, `Berlin`, `London`, `Beograd`,
  `Sarajevo`, `Zagreb`, `Podgorica`.
- **Croatian keeps the original spelling for most non-European capitals and a few
  European ones**, where Serbian transcribes: `Washington` / `Вашингтон`, `Bruxelles` /
  `Брисел`, `Brasília` / `Бразилија`, `Caracas` / `Каракас`, `Quito` / `Кито`,
  `Tegucigalpa` / `Тегусигалпа`, `Ottawa` / `Отава`, `Stockholm` / `Стокхолм`,
  `Tallinn` / `Талин`, `Dublin` / `Даблин`, `Vilnius` / `Вилњус`. Only 40 of 51 European
  rows are OK versus 7 of 23 North American and 5 of 13 South American rows.
- **Croatian and Bosnian agree almost everywhere.** bs.wikipedia differs from every
  Croatian form measured for only 4 rows: Guatemala (`Guatemala City`), Athens
  (`Atina`), Yerevan (`Jerevan`), Panama (`Panama City`). Bosnian `Atina` and
  `Jerevan` equal the Serbian forms; Croatian `Atena` and `Erevan` do not.
- **The converter's dangerous outputs are the 14 mangled + 1 mixed Croatian rows,
  not the 12 kept-Latin ones.** KEPT-LATIN is lossless (the name stays readable
  in Latin). LETTER-MANGLED (`Царацас`, `Суцре`, `Цастриес`, `Росеау`, `Сантиаго де Цхиле`,
  `Порт-ау-Принце`) is wrong output with no signal that anything went wrong.
- **Multi-word names break worst.** `Ciudad de México` → `Циудад де México`,
  `San José` → `Сан José`, `Città del Vaticano` → `Città дел Ватицано`: half Cyrillic, half
  Latin, in the same name.
- **English forms are the weakest input** (30 OK of 87): `Moscow` (`w`) and `Athens` (`th`) stay
  Latin, `Prague` → `Прагуе`, `Vienna` → `Виенна`, `Copenhagen` →
  `Цопенхаген`, `Brussels` → `Брусселс`. Croatian pages do not normally use them.
- **Native Latin forms with diacritics are always kept** (`Reykjavík`, `București`,
  `Chișinău`, `Bogotá`, `Brasília`, `Asunción`, `Tiranë`, `Rīga`, `København`, `Bakı`,
  `Prishtinë`, `Lefkoşa`), but their ASCII-folded spellings are converted letter by
  letter (`Chisinau` → `Цхисинау`, `Bucuresti` → `Буцурести`, `Brasilia` →
  `Брасилиа`). See [Diacritic and ASCII-folded forms](#diacritic-and-ascii-folded-native-forms).
- **Cyrillic sources: 7 of 17 forms are MIXED-SCRIPT.** Russian `Москва`, Serbian
  `Београд`, Kazakh `Астана` are fine; Ukrainian `Київ` → `Kiїv`, Belarusian `Мінск` →
  `Mіnsk`, Bulgarian `София` → `Sofiя`, Russian `Кишинёв` → `Kišinёv`. Of the
  seven capitals whose primary native form is Cyrillic, only Serbia, Russia and
  Kazakhstan are clean. Macedonian `Скопје` → `Skopje` is clean script-wise but is not the
  Serbian `Skoplje`.
- **Greek, Georgian and Armenian capitals** (`Αθήνα`, `თბილისი`, `Երևան`) are
  untouched in both directions; any decision about them is a different feature.

## Moscow case study

**Question: how do Croatian news outlets write Moscow?** *Answer: “Moskva”, in
every outlet checked and in every grammatical case; no other spelling turned up
in any of the results.*

Reference works:

- Hrvatska enciklopedija: [Moskva](https://www.enciklopedija.hr/clanak/moskva-grad)
- LZMK Hrvatski egzonimi: [Moskva](https://egzonimi.lzmk.hr/?p=3169) (original name
  `Moskva`, Russian; genitive `Moskve`, locative `u Moskvi`, adjective `moskovski`,
  demonym `Moskovljanin`)
- hr.wikipedia: [Moskva](https://hr.wikipedia.org/wiki/Moskva); bs.wikipedia `Moskva`;
  sr.wikipedia `Москва`

News usage found by search on 2026-12-02:

| Outlet | Date | Headline (Moscow form in bold) | URL |
|---|---|---|---|
| HRT | 20.11.2026 | **Moskva** pozvala Njemačku, Francusku i Britaniju na razgovore o Ukrajini | https://vijesti.hrt.hr/svijet/moskva-kaze-da-je-pozvala-njemacku-francusku-i-britaniju-na-razgovore-o-ukrajini-13019761 |
| HRT | 23.11.2026 | **Moskva** optužila Estoniju za neprijateljstva koja su "na rubu izazivanja rata" | https://vijesti.hrt.hr/svijet/moskva-optuzila-estoniju-za-neprijateljstva-koja-su-na-rubu-izazivanja-rata--13024542 |
| HRT | 09.11.2026 | **Moskva** i Kijev žele ojačati pozicije uoči pregovora u Abu Dhabiju | https://vijesti.hrt.hr/svijet/kremlj-nijece-da-ce-europljani-sudjelovati-na-pregovorima-u-abu-dhabiju-13001062 |
| HRT | 11.11.2026 | Moguć sporazum **Moskve** s članicama NATO-a o nenapadanju? | https://vijesti.hrt.hr/svijet/ruski-diplomat-moskva-bi-mogla-sklopiti-sporazume-o-nenapadanju-s-clanicama-nato-a-13004806 |
| HRT | 12.10.2026 | Šef NATO-a za Europu upozorava **Moskvu**: Slomit ćemo sustav napada | https://vijesti.hrt.hr/svijet/sef-nato-a-za-europu-uputio-ostru-poruku-moskvi-12953260 |
| Index.hr | 29.06.2026 | Šire se snimke iz **Moskve**. Golemi redovi za benzin, ljudi se tuku na pumpama | https://www.index.hr/vijesti/clanak/sire-se-snimke-iz-moskve-golemi-redovi-za-benzin-ljudi-se-tuku-na-pumpama/2807972.aspx |
| Index.hr | (history feature) | **Moskva** stoljećima nije bila glavni grad Rusije. Zašto je to postala? | https://www.index.hr/vijesti/clanak/kad-i-kako-je-moskva-postala-glavni-grad-rusije/2650413.aspx |
| Večernji list | 04.05.2026 | Zelenski zaprijetio **Moskvi**: 'Rusija više nije snažna kao prije…' | https://www.vecernji.hr/vijesti/zelenski-ukrajinski-dronovi-mogli-bi-gadati-paradu-9-svibnja-1956933 |
| Večernji list | 01.10.2026 | URL slug `moskva-zestoko-uzvratila-madarima` (headline “Kremlj ne prašta…”) | https://www.vecernji.hr/vijesti/moskva-zestoko-uzvratila-madarima-imaju-rok-od-dva-tjedna-da-napuste-rusiju-2000403 |
| Večernji list | 09.09.2026 | body text: “**Moskva** pokušava iskoristiti američku ovisnost…” | https://www.vecernji.hr/vijesti/putinova-velika-ponuda-trumpu-nudi-mu-arktik-a-za-zamjenu-trazi-ovo-1993508 |
| Jutarnji list | 2026 | SRAMOTA U **MOSKVI**: Ovo je prvi Putinov potez nakon završetka pregovora s Ukrajincima | https://www.jutarnji.hr/vijesti/svijet/ovo-je-prvi-putinov-potez-nakon-zavrsetka-pregovora-s-ukrajincima-15764620 |
| Jutarnji list | 2026 | ŠOK U **MOSKVI**: Raste broj mrtvih… | https://www.jutarnji.hr/vijesti/svijet/eksplozija-restoran-balzi-rossi-moskva-pet-mrtvih-istraga-terorizma-15733529 |
| Jutarnji list | 03.02.2007 | **Moskva** - Najskuplji grad s najviše milijardera i beskućnika | https://www.jutarnji.hr/naslovnica/moskva-najskuplji-grad-s-najvise-milijardera-i-beskucnika-3839826 |

The nominative (`Moskva`), genitive (`Moskve`), dative/locative (`Moskvi`) and
accusative (`Moskvu`) all occur, so any rule has to cover the declension, not
only the headword.

**Prepiši on Moscow forms:**

| Input | → Cyrillic | → Latin |
|---|---|---|
| `Moskva` | `Москва` | `Moskva` |
| `Moskve` | `Москве` | `Moskve` |
| `Moskvi` | `Москви` | `Moskvi` |
| `Moskvu` | `Москву` | `Moskvu` |
| `Moskvom` | `Москвом` | `Moskvom` |
| `MOSKVA` | `МОСКВА` | `MOSKVA` |
| `moskovski` | `московски` | `moskovski` |
| `Moskovljanin` | `Московљанин` | `Moskovljanin` |
| `Moskovljani` | `Московљани` | `Moskovljani` |
| `Moscow` | `Moscow` | `Moscow` |
| `Москва` | `Москва` | `Moskva` |

Result: Croatian `Moskva` and all its inflected forms already convert to Serbian
`Москва`, in running sentences too (`Putin je u Moskvi.` → `Путин је у Москви.`),
and Russian `Москва` converts back to `Moskva`. Moscow needs no special handling.
It is the baseline “shared spelling” case, and it is not representative of the
non-European capitals. The English form `Moscow` stays Latin because it contains
`w` and is not Croatian news usage anyway.

## Sentence-level checks

Inflected Croatian forms inside running text, converted to Cyrillic:

| Input sentence | Output | Remark |
|---|---|---|
| Putin je u Moskvi. | Путин је у Москви. | Moskva (HRT/Index/Jutarnji style, locative) |
| Šire se snimke iz Moskve. | Шире се снимке из Москве. | genitive |
| Zelenski je zaprijetio Moskvi. | Зеленски је запријетио Москви. | dative |
| ŠOK U MOSKVI | ШОК У МОСКВИ | all caps headline |
| Moskva i Kijev žele ojačati pozicije. | Москва и Кијев желе ојачати позиције. | two capitals |
| Kijevu prijeti napad iz Moskve. | Кијеву пријети напад из Москве. | dative + genitive |
| Rubio je u Ateni poručio Europi. | Рубио је у Атени поручио Еуропи. | Atena, locative |
| Vlasti u Kišinjevu su zatvorile zračni prostor. | Власти у Кишињеву су затвориле зрачни простор. | Kišinjev, locative |
| Sandu je iz Kišinjeva poručila. | Санду је из Кишињева поручила. | genitive |
| Zelenski je u Erevanu govorio. | Зеленски је у Еревану говорио. | Erevan |
| Sastanak u Astani je odgođen. | Састанак у Астани је одгођен. | Astana |
| Vlada u Tbilisiju je pala. | Влада у Тбилисију је пала. | Tbilisi |
| Svečanost u Bogoti. | Свечаност у Боготи. | Bogota (LZMK) |
| Plenković je stigao u Washington. | Пленковић је стигао у Washington. | Washington, base form |
| Odlazak iz Washingtona u Beč. | Одлазак из Washingtona у Беч. | Washington, genitive |
| Milanović je u Bruxellesu rekao ne. | Милановић је у Bruxellesu рекао не. | Bruxelles, locative |
| Sastanak je održan u Reykjaviku. | Састанак је одржан у Reykjaviku. | Reykjavik, locative |
| Dolazak u Reykjavík u petak. | Долазак у Reykjavík у петак. | Reykjavík |
| Premijer je putovao u Tallinn i Helsinki. | Премијер је путовао у Таллинн и Хелсинки. | Tallinn |
| Potres u Ciudad de México je jak. | Потрес у Циудад де México је јак. | multi-word name |
| Predsjednik Brazila u Brasíliji. | Предсједник Бразила у Brasíliji. | Brasília, locative |
| Sastanak u Chisinau je odgođen. | Састанак у Цхисинау је одгођен. | ASCII-folded Chișinău |
| Stigli smo u Lisabon, Madrid i Prag. | Стигли смо у Лисабон, Мадрид и Праг. | unproblematic baseline |

Reading: names whose base form is converted follow their inflections correctly
(`Moskvi`, `Kišinjevu`, `Ateni`, `Erevanu`, `Astani`, `Tbilisiju`). Names that are
kept Latin leave an inflected Latin island (`Washingtona`, `Bruxellesu`,
`Reykjaviku`, `Brasíliji`) in the middle of a Cyrillic sentence. The
folded `Chisinau` is mangled to `Цхисинау`.

## Croatian-media usage of other capitals

The Croatian spellings in the tables are the standard ones, not just the
registry's. Spot checks of current Croatian-language usage (all 2025–2026):

| Capital | Croatian usage | URL |
|---|---|---|
| Washington | HRT: “Trump vrlo ozbiljno shvaća iranske prijetnje **Washingtonu**” (17.11.2026) | https://vijesti.hrt.hr/svijet/trump-vrlo-ozbiljno-shvaca-iranske-prijetnje-washingtonu-13015019 |
| Bruxelles | Index.hr: “Milanović novinaru: Muktario si u stanu u **Bruxellesu**…” (01.07.2026) | https://www.index.hr/vijesti/clanak/milanovic-se-svadjao-s-novinarima-mozete-li-jos-nesto-gluplje-smisliti/2808815.aspx |
| Atena | HRT: “Rubio u **Ateni** poručio Europi” (07.10.2026) | https://vijesti.hrt.hr/svijet/rubio-u-ateni-porucio-europi-probudi-se-iz-dugog-sna-12945555 |
| Erevan | HRT: “Summit u **Erevanu**: Armenija se približava EU-u…” (04.05.2026) | https://vijesti.hrt.hr/eu/plenkovic-u-erevanu-hrvatska-i-armenija-jacaju-stratesku-suradnju-12701336 |
| Kijev | Index.hr: “Napadnut **Kijev**, upozorenja se nisu oglasila…”; HRT “Moskva i **Kijev** žele ojačati pozicije” | https://www.index.hr/vijesti/clanak/rusi-nastavljaju-s-brutalnim-napadima-bijela-kuca-trump-je-bijesan-na-zelenskog/2844574.aspx |
| Kišinjev | DW (hr): “Optužbe **Kišinjeva**: Obučavani u Srbiji za nerede u Moldaviji?” (23.09.2025); Oslobođenje (bs): “Ruski dron letio iznad **Kišinjeva**” (17.11.2026) | https://www.dw.com/hr/optu%C5%BEbe-ki%C5%A1injeva-obu%C4%8Davani-u-srbiji-za-nerede-u-moldaviji/a-74106036 · https://www.oslobodjenje.ba/vijesti/svijet/ruski-dron-letio-iznad-kisinjeva-putnicki-avioni-preusmjereni-u-rumuniju |
| Reykjavik | HRT photo captions “**Reykjavik**, Island” (28.08.2026; no accent, matching hr.wikipedia) | https://vijesti.hrt.hr/svijet/hoce-li-island-nastaviti-put-prema-eu-u-gradani-odlucuju-o-nastavku-pregovora-12880621 |

Conclusions that matter for policy: Croatian does keep original forms for
Washington and Brussels (`Bruxelles`), while it Croatianises Athens (`Atena`),
Yerevan (`Erevan`), Chișinău (`Kišinjev`), Reykjavík (`Reykjavik`, no accent).
The same Croatian text can therefore contain both kinds in one article.

## Diacritic and ASCII-folded native forms

Native Latin-script forms carrying diacritics are left whole; the same names
with the diacritics stripped (as often happens in headlines, URLs and social
posts) are converted letter by letter. Initial `Ch` is a recurring failure
(see mechanism 3). Folded names that contain `y`, `w` or a `th/sh/tz` digraph
(`Reykjavik`, `Wien`, `Prishtine`, `Baile Atha Cliath`, `Letzebuerg`) stay Latin.

| Input | → Cyrillic |
|---|---|
| `Chișinău` | `Chișinău` |
| `Chisinau` | `Цхисинау` |
| `București` | `București` |
| `Bucuresti` | `Буцурести` |
| `Brasília` | `Brasília` |
| `Brasilia` | `Брасилиа` |
| `Bogotá` | `Bogotá` |
| `Bogota` | `Богота` |
| `Asunción` | `Asunción` |
| `Asuncion` | `Асунцион` |
| `Reykjavík` | `Reykjavík` |
| `Reykjavik` | `Reykjavik` |
| `Tiranë` | `Tiranë` |
| `Tirane` | `Тиране` |
| `Prishtinë` | `Prishtinë` |
| `Prishtine` | `Prishtine` |
| `Lefkoşa` | `Lefkoşa` |
| `Lefkosa` | `Лефкоса` |
| `København` | `København` |
| `Kobenhavn` | `Кобенхавн` |
| `Ciudad de México` | `Циудад де México` |
| `Ciudad de Mexico` | `Циудад де Mexico` |
| `Ciudad de Panamá` | `Циудад де Panamá` |
| `Ciudad de Panama` | `Циудад де Панама` |
| `San José` | `Сан José` |
| `San Jose` | `Сан Јосе` |
| `Pòtoprens` | `Pòtoprens` |
| `Potoprens` | `Потопренс` |
| `Città del Vaticano` | `Città дел Ватицано` |
| `Citta del Vaticano` | `Цитта дел Ватицано` |
| `Baile Átha Cliath` | `Baile Átha Cliath` |
| `Baile Atha Cliath` | `Baile Atha Cliath` |
| `Lëtzebuerg` | `Lëtzebuerg` |
| `Letzebuerg` | `Letzebuerg` |
| `Rīga` | `Rīga` |
| `Bakı` | `Bakı` |
| `Wien` | `Wien` |
| `Chile` | `Цхиле` |
| `Chicago` | `Цхицаго` |

## Cyrillic-source forms converted to Latin

| Cyrillic native / exonym form | Prepiši → Latin | Flag vs Serbian Latin |
|---|---|---|
| `Москва` (ru) | `Moskva` | OK (Serbian Latin `Moskva`) |
| `Киев` (ru) | `Kiev` | DIFFERENT-EXONYM (Serbian Latin `Kijev`) |
| `Київ` (uk) | `Kiїv` | MIXED-SCRIPT (Serbian Latin `Kijev`) |
| `Мінск` (be) | `Mіnsk` | MIXED-SCRIPT (Serbian Latin `Minsk`) |
| `Минск` (ru) | `Minsk` | OK (Serbian Latin `Minsk`) |
| `София` (bg) | `Sofiя` | MIXED-SCRIPT (Serbian Latin `Sofija`) |
| `Скопје` (mk) | `Skopje` | DIFFERENT-EXONYM (Serbian Latin `Skoplje`) |
| `Кишинёв` (ru (Chișinău)) | `Kišinёv` | MIXED-SCRIPT (Serbian Latin `Kišinjev`) |
| `Кишинів` (uk (Chișinău)) | `Kišinіv` | MIXED-SCRIPT (Serbian Latin `Kišinjev`) |
| `Вильнюс` (ru) | `Vilьnюs` | MIXED-SCRIPT (Serbian Latin `Vilnjus`) |
| `Астана` (kk) | `Astana` | OK (Serbian Latin `Astana`) |
| `Нұр-Сұлтан` (kk (2019–2022 name)) | `Nұr-Sұltan` | MIXED-SCRIPT (Serbian Latin `Astana`) |
| `Ереван` (ru (Yerevan)) | `Erevan` | DIFFERENT-EXONYM (Serbian Latin `Jerevan`) |
| `Београд` (sr) | `Beograd` | OK (Serbian Latin `Beograd`) |
| `Подгорица` (cnr/sr) | `Podgorica` | OK (Serbian Latin `Podgorica`) |
| `Сарајево` (bs/sr) | `Sarajevo` | OK (Serbian Latin `Sarajevo`) |
| `Приштина` (sr) | `Priština` | OK (Serbian Latin `Priština`) |

## Capital tables

† transcontinental, ‡ partially recognised (not a UN member), § not a UN member.
“LZMK” is the Croatian exonym registry; where it lists several forms they are
shown with “/”. Native name column lists official forms per Wikidata with the
language code.

### Europe

#### Names

| Country | Capital (EN) | Native name (language) | Croatian: LZMK (hr.wikipedia if different) | Bosnian (bs.wikipedia) | Serbian Latin | Serbian Cyrillic (sr.wikipedia) |
|---|---|---|---|---|---|---|
| Albania | Tirana | Tiranë (sq) | Tirana | Tirana | Tirana | Тирана |
| Andorra | Andorra la Vella | Andorra la Vella (ca) | Andorra la Vella | Andorra la Vella | Andora la Velja | Андора ла Веља |
| Armenia † | Yerevan | Երևան (hy) | Erevan | Jerevan | Jerevan | Јереван |
| Austria | Vienna | Wien (de) | Beč | Beč | Beč | Беч |
| Azerbaijan † | Baku | Bakı (az) | Baku | Baku | Baku | Баку |
| Belarus | Minsk | Мінск (be)<br>Минск (ru) | Minsk | Minsk | Minsk | Минск |
| Belgium | Brussels | Bruxelles (fr)<br>Brussel (nl) | Bruxelles | Bruxelles | Brisel | Брисел |
| Bosnia and Herzegovina | Sarajevo | Sarajevo (bs)<br>Сарајево (sr, Cyrl) | Sarajevo | Sarajevo | Sarajevo | Сарајево |
| Bulgaria | Sofia | София (bg) | Sofija | Sofija | Sofija | Софија |
| Croatia | Zagreb | Zagreb (hr) | Zagreb | Zagreb | Zagreb | Загреб |
| Cyprus † | Nicosia | Λευκωσία (el)<br>Lefkoşa (tr) | Nikozija | Nikozija | Nikozija | Никозија |
| Czechia | Prague | Praha (cs) | Prag | Prag | Prag | Праг |
| Denmark | Copenhagen | København (da) | Kopenhagen | Kopenhagen | Kopenhagen | Копенхаген |
| Estonia | Tallinn | Tallinn (et) | Tallinn | Tallinn | Talin | Талин |
| Finland | Helsinki | Helsinki (fi)<br>Helsingfors (sv) | Helsinki | Helsinki | Helsinki | Хелсинки |
| France | Paris | Paris (fr) | Pariz | Pariz | Pariz | Париз |
| Georgia † | Tbilisi | თბილისი (ka) | Tbilisi | Tbilisi | Tbilisi | Тбилиси |
| Germany | Berlin | Berlin (de) | Berlin | Berlin | Berlin | Берлин |
| Greece | Athens | Αθήνα (el) | Atena | Atina | Atina | Атина |
| Hungary | Budapest | Budapest (hu) | Budimpešta | Budimpešta | Budimpešta | Будимпешта |
| Iceland | Reykjavík | Reykjavík (is) | Rejkjavik / Reykjavík (hr.wiki: Reykjavik) | Reykjavík | Rejkjavik | Рејкјавик |
| Ireland | Dublin | Baile Átha Cliath (ga)<br>Dublin (en) | Dublin | Dublin | Dablin | Даблин |
| Italy | Rome | Roma (it) | Rim | Rim | Rim | Рим |
| Kazakhstan † | Astana | Астана (kk) | Astana | Astana | Astana | Астана |
| Kosovo ‡ | Pristina | Prishtinë (sq)<br>Приштина (sr, Cyrl) | Priština | Priština | Priština | Приштина |
| Latvia | Riga | Rīga (lv) | Riga | Riga | Riga | Рига |
| Liechtenstein | Vaduz | Vaduz (de) | Vaduz | Vaduz | Vaduc | Вадуц |
| Lithuania | Vilnius | Vilnius (lt) | Vilnius | Vilnius | Vilnjus | Вилњус |
| Luxembourg | Luxembourg | Lëtzebuerg (lb)<br>Luxembourg (fr)<br>Luxemburg (de) | Luxembourg | Luxembourg | Luksemburg | Луксембург |
| Malta | Valletta | Valletta (mt) | Valletta | Valletta | Valeta | Валета |
| Moldova | Chișinău | Chișinău (ro) | Kišinjev | Kišinjev | Kišinjev | Кишињев |
| Monaco | Monaco | Monaco (fr) | Monako / Monaco | Monako | Monako | Монако |
| Montenegro | Podgorica | Podgorica (cnr)<br>Подгорица (cnr, Cyrl) | Podgorica | Podgorica | Podgorica | Подгорица |
| Netherlands | Amsterdam | Amsterdam (nl) | Amsterdam | Amsterdam | Amsterdam | Амстердам |
| North Macedonia | Skopje | Скопје (mk) | Skoplje | Skoplje | Skoplje | Скопље |
| Norway | Oslo | Oslo (nb) | Oslo | Oslo | Oslo | Осло |
| Poland | Warsaw | Warszawa (pl) | Varšava | Varšava | Varšava | Варшава |
| Portugal | Lisbon | Lisboa (pt) | Lisabon | Lisabon | Lisabon | Лисабон |
| Romania | Bucharest | București (ro) | Bukurešt | Bukurešt | Bukurešt | Букурешт |
| Russia † | Moscow | Москва (ru) | Moskva | Moskva | Moskva | Москва |
| San Marino | San Marino | Città di San Marino (it) | San Marino | San Marino | San Marino | Сан Марино |
| Serbia | Belgrade | Београд (sr, Cyrl)<br>Beograd (sr, Latn) | Beograd | Beograd | Beograd | Београд |
| Slovakia | Bratislava | Bratislava (sk) | Bratislava | Bratislava | Bratislava | Братислава |
| Slovenia | Ljubljana | Ljubljana (sl) | Ljubljana | Ljubljana | Ljubljana | Љубљана |
| Spain | Madrid | Madrid (es) | Madrid | Madrid | Madrid | Мадрид |
| Sweden | Stockholm | Stockholm (sv) | Stockholm | Stockholm | Stokholm | Стокхолм |
| Switzerland | Bern | Bern (de)<br>Berne (fr)<br>Berna (it) | Bern | Bern | Bern | Берн |
| Turkey † | Ankara | Ankara (tr) | Ankara | Ankara | Ankara | Анкара |
| Ukraine | Kyiv | Київ (uk) | Kijev / Kijiv | Kijev | Kijev | Кијев |
| United Kingdom | London | London (en) | London | London | London | Лондон |
| Vatican City § | Vatican City | Città del Vaticano (it) | Vatikan | Vatikan | Vatikan | Ватикан |

Notes:

- **Amsterdam (Netherlands)**: Amsterdam is the constitutional capital; the government seat is The Hague (Den Haag; hr.wiki `Hag`, LZMK `Haag / Hag`, bs.wiki `Den Haag`, sr `Хаг`). Measured separately in the multi-capital table.
- **Bern (Switzerland)**: Bern is the federal city; de `Bern`, fr `Berne`, it `Berna` (LZMK lists all three). `Berne`/`Berna` are not Serbian forms.
- **Brussels (Belgium)**: Capital region is bilingual: fr `Bruxelles`, nl `Brussel`, de `Brüssel`. HR/BS keep the French spelling; Serbian transcribes it as `Брисел`.
- **Luxembourg (Luxembourg)**: lb `Lëtzebuerg`, fr `Luxembourg`, de `Luxemburg`. sr.wikipedia title is `Луксембург (град)` (disambiguated from the country).
- **Helsinki (Finland)**: fi `Helsinki`, sv `Helsingfors` (second official language).
- **Nicosia (Cyprus)**: **Transcontinental** (geographically Asia; EU member). el `Λευκωσία`, tr `Lefkoşa`; the island is divided.
- **Dublin (Ireland)**: ga `Baile Átha Cliath`, en `Dublin`.
- **Minsk (Belarus)**: Belarusian Cyrillic `Мінск` uses `і`, which the converter does not map; Russian `Минск` is fine.
- **Podgorica (Montenegro)**: Latin and Cyrillic both official in Montenegrin; Cetinje is the historic capital (not measured).
- **Sarajevo (Bosnia and Herzegovina)**: hr/bs/sr all `Sarajevo` / `Сарајево`.
- **Pristina (Kosovo)**: Partially recognised; not a UN member.
- **Vatican City (Vatican City)**: City-state; not a UN member (observer). Wikidata uses the state as its own capital; it `Città del Vaticano`.
- **San Marino (San Marino)**: Capital is the City of San Marino (wikis append `(grad)`).
- **Chișinău (Moldova)**: ro `Chișinău` (also written `Chişinău`); ru `Кишинёв`. The HR/BS/SR form `Kišinjev` derives from the Russian name; bs.wiki Wikidata label is `Chișinău`.
- **Moscow (Russia)**: **Transcontinental**. See the Moscow case study.
- **Ankara (Turkey)**: **Transcontinental**.
- **Tbilisi (Georgia)**: **Transcontinental** (Caucasus). Georgian script is not touched by the converter in either direction.
- **Yerevan (Armenia)**: **Transcontinental** (Caucasus). LZMK `Erevan` (transcribed from `Erewan`), bs `Jerevan`, sr `Јереван`: three different forms. Armenian script is untouched.
- **Baku (Azerbaijan)**: **Transcontinental** (Caucasus). az `Bakı`.
- **Astana (Kazakhstan)**: **Transcontinental** (mostly Asia). Wikidata also lists `Нұр-Сұлтан` (the 2019–2022 name); `ұ` is not mapped by the converter (`Nұr-Sұltan`).
- **Kyiv (Ukraine)**: uk `Київ`; ru `Киев`. LZMK lists `Kijev / Kijiv`.
- **Reykjavík (Iceland)**: LZMK `Rejkjavik / Reykjavík`; hr.wiki `Reykjavik`; bs.wiki `Reykjavík`.

#### Measurements

| Capital | Croatian form → Cyrillic | Flag | English → Cyrillic | Native → Cyrillic / Latin | Bosnian, if different from Croatian → Cyrillic | Note |
|---|---|---|---|---|---|---|
| Tirana | `Tirana` → `Тирана` OK | OK | `Tirana` → `Тирана` OK | `Tiranë` →Cyr `Tiranë` KEPT | = |  |
| Andorra la Vella | `Andorra la Vella` → `Андорра ла Велла` MANG | LETTER-MANGLED | `Andorra la Vella` → `Андорра ла Велла` MANG | `Andorra la Vella` →Cyr `Андорра ла Велла` MANG | = | Serbian form: Андора ла Веља |
| Yerevan | `Erevan` → `Ереван` EXO | DIFFERENT-EXONYM | `Yerevan` → `Yerevan` KEPT | `Երևան` → `Երևան` n/a (other script) | `Jerevan` → `Јереван` OK | Serbian form: Јереван |
| Vienna | `Beč` → `Беч` OK | OK | `Vienna` → `Виенна` MANG | `Wien` →Cyr `Wien` KEPT | = |  |
| Baku | `Baku` → `Баку` OK | OK | `Baku` → `Баку` OK | `Bakı` →Cyr `Bakı` KEPT | = |  |
| Minsk | `Minsk` → `Минск` OK | OK | `Minsk` → `Минск` OK | `Мінск` →Lat `Mіnsk` MIX<br>`Минск` →Lat `Minsk` OK | = |  |
| Brussels | `Bruxelles` → `Bruxelles` KEPT | KEPT-LATIN | `Brussels` → `Брусселс` EXO | `Bruxelles` →Cyr `Bruxelles` KEPT<br>`Brussel` →Cyr `Бруссел` EXO | = | kept: contains `x` (outside the BCMS alphabet); Serbian form: Брисел |
| Sarajevo | `Sarajevo` → `Сарајево` OK | OK | `Sarajevo` → `Сарајево` OK | `Sarajevo` →Cyr `Сарајево` OK<br>`Сарајево` →Lat `Sarajevo` OK | = |  |
| Sofia | `Sofija` → `Софија` OK | OK | `Sofia` → `Софиа` MANG | `София` →Lat `Sofiя` MIX | = |  |
| Zagreb | `Zagreb` → `Загреб` OK | OK | `Zagreb` → `Загреб` OK | `Zagreb` →Cyr `Загреб` OK | = |  |
| Nicosia | `Nikozija` → `Никозија` OK | OK | `Nicosia` → `Ницосиа` MANG | `Λευκωσία` → `Λευκωσία` n/a (other script)<br>`Lefkoşa` →Cyr `Lefkoşa` KEPT | = |  |
| Prague | `Prag` → `Праг` OK | OK | `Prague` → `Прагуе` MANG | `Praha` →Cyr `Праха` EXO | = |  |
| Copenhagen | `Kopenhagen` → `Копенхаген` OK | OK | `Copenhagen` → `Цопенхаген` MANG | `København` →Cyr `København` KEPT | = |  |
| Tallinn | `Tallinn` → `Таллинн` EXO | DIFFERENT-EXONYM | `Tallinn` → `Таллинн` EXO | `Tallinn` →Cyr `Таллинн` EXO | = | Serbian form: Талин |
| Helsinki | `Helsinki` → `Хелсинки` OK | OK | `Helsinki` → `Хелсинки` OK | `Helsinki` →Cyr `Хелсинки` OK<br>`Helsingfors` →Cyr `Хелсингфорс` EXO | = |  |
| Paris | `Pariz` → `Париз` OK | OK | `Paris` → `Парис` EXO | `Paris` →Cyr `Парис` EXO | = |  |
| Tbilisi | `Tbilisi` → `Тбилиси` OK | OK | `Tbilisi` → `Тбилиси` OK | `თბილისი` → `თბილისი` n/a (other script) | = |  |
| Berlin | `Berlin` → `Берлин` OK | OK | `Berlin` → `Берлин` OK | `Berlin` →Cyr `Берлин` OK | = |  |
| Athens | `Atena` → `Атена` EXO | DIFFERENT-EXONYM | `Athens` → `Athens` KEPT | `Αθήνα` → `Αθήνα` n/a (other script) | `Atina` → `Атина` OK | Serbian form: Атина |
| Budapest | `Budimpešta` → `Будимпешта` OK | OK | `Budapest` → `Будапест` EXO | `Budapest` →Cyr `Будапест` EXO | = |  |
| Reykjavík | `Rejkjavik` → `Рејкјавик` OK<br>`Reykjavík` → `Reykjavík` KEPT<br>`Reykjavik` → `Reykjavik` KEPT | OK | `Reykjavík` → `Reykjavík` KEPT | `Reykjavík` →Cyr `Reykjavík` KEPT | = |  |
| Dublin | `Dublin` → `Дублин` EXO | DIFFERENT-EXONYM | `Dublin` → `Дублин` EXO | `Baile Átha Cliath` →Cyr `Baile Átha Cliath` KEPT<br>`Dublin` →Cyr `Дублин` EXO | = | Serbian form: Даблин |
| Rome | `Rim` → `Рим` OK | OK | `Rome` → `Роме` MANG | `Roma` →Cyr `Рома` EXO | = |  |
| Astana | `Astana` → `Астана` OK | OK | `Astana` → `Астана` OK | `Астана` →Lat `Astana` OK | = |  |
| Pristina | `Priština` → `Приштина` OK | OK | `Pristina` → `Пристина` EXO | `Prishtinë` →Cyr `Prishtinë` KEPT<br>`Приштина` →Lat `Priština` OK | = |  |
| Riga | `Riga` → `Рига` OK | OK | `Riga` → `Рига` OK | `Rīga` →Cyr `Rīga` KEPT | = |  |
| Vaduz | `Vaduz` → `Вадуз` MANG | LETTER-MANGLED | `Vaduz` → `Вадуз` MANG | `Vaduz` →Cyr `Вадуз` MANG | = | Serbian form: Вадуц |
| Vilnius | `Vilnius` → `Вилниус` EXO | DIFFERENT-EXONYM | `Vilnius` → `Вилниус` EXO | `Vilnius` →Cyr `Вилниус` EXO | = | Serbian form: Вилњус |
| Luxembourg | `Luxembourg` → `Luxembourg` KEPT | KEPT-LATIN | `Luxembourg` → `Luxembourg` KEPT | `Lëtzebuerg` →Cyr `Lëtzebuerg` KEPT<br>`Luxembourg` →Cyr `Luxembourg` KEPT<br>`Luxemburg` →Cyr `Luxemburg` KEPT | = | kept: contains `x` (outside the BCMS alphabet); Serbian form: Луксембург |
| Valletta | `Valletta` → `Валлетта` EXO | DIFFERENT-EXONYM | `Valletta` → `Валлетта` EXO | `Valletta` →Cyr `Валлетта` EXO | = | Serbian form: Валета |
| Chișinău | `Kišinjev` → `Кишињев` OK | OK | `Chișinău` → `Chișinău` KEPT | `Chișinău` →Cyr `Chișinău` KEPT | = |  |
| Monaco | `Monako` → `Монако` OK<br>`Monaco` → `Монацо` MANG | OK | `Monaco` → `Монацо` MANG | `Monaco` →Cyr `Монацо` MANG | = |  |
| Podgorica | `Podgorica` → `Подгорица` OK | OK | `Podgorica` → `Подгорица` OK | `Podgorica` →Cyr `Подгорица` OK<br>`Подгорица` →Lat `Podgorica` OK | = |  |
| Amsterdam | `Amsterdam` → `Амстердам` OK | OK | `Amsterdam` → `Амстердам` OK | `Amsterdam` →Cyr `Амстердам` OK | = |  |
| Skopje | `Skoplje` → `Скопље` OK | OK | `Skopje` → `Скопје` EXO | `Скопје` →Lat `Skopje` EXO | = |  |
| Oslo | `Oslo` → `Осло` OK | OK | `Oslo` → `Осло` OK | `Oslo` →Cyr `Осло` OK | = |  |
| Warsaw | `Varšava` → `Варшава` OK | OK | `Warsaw` → `Warsaw` KEPT | `Warszawa` →Cyr `Warszawa` KEPT | = |  |
| Lisbon | `Lisabon` → `Лисабон` OK | OK | `Lisbon` → `Лисбон` EXO | `Lisboa` →Cyr `Лисбоа` EXO | = |  |
| Bucharest | `Bukurešt` → `Букурешт` OK | OK | `Bucharest` → `Bucharest` KEPT | `București` →Cyr `București` KEPT | = |  |
| Moscow | `Moskva` → `Москва` OK | OK | `Moscow` → `Moscow` KEPT | `Москва` →Lat `Moskva` OK | = |  |
| San Marino | `San Marino` → `Сан Марино` OK | OK | `San Marino` → `Сан Марино` OK | `Città di San Marino` →Cyr `Città ди Сан Марино` MIX | = |  |
| Belgrade | `Beograd` → `Београд` OK | OK | `Belgrade` → `Белграде` MANG | `Београд` →Lat `Beograd` OK<br>`Beograd` →Cyr `Београд` OK | = |  |
| Bratislava | `Bratislava` → `Братислава` OK | OK | `Bratislava` → `Братислава` OK | `Bratislava` →Cyr `Братислава` OK | = |  |
| Ljubljana | `Ljubljana` → `Љубљана` OK | OK | `Ljubljana` → `Љубљана` OK | `Ljubljana` →Cyr `Љубљана` OK | = |  |
| Madrid | `Madrid` → `Мадрид` OK | OK | `Madrid` → `Мадрид` OK | `Madrid` →Cyr `Мадрид` OK | = |  |
| Stockholm | `Stockholm` → `Stockholm` KEPT | KEPT-LATIN | `Stockholm` → `Stockholm` KEPT | `Stockholm` →Cyr `Stockholm` KEPT | = | kept: capitalised name with the digraph `ck` (name-pattern protection); Serbian form: Стокхолм |
| Bern | `Bern` → `Берн` OK | OK | `Bern` → `Берн` OK | `Bern` →Cyr `Берн` OK<br>`Berne` →Cyr `Берне` MANG<br>`Berna` →Cyr `Берна` EXO | = |  |
| Ankara | `Ankara` → `Анкара` OK | OK | `Ankara` → `Анкара` OK | `Ankara` →Cyr `Анкара` OK | = |  |
| Kyiv | `Kijev` → `Кијев` OK<br>`Kijiv` → `Кијив` EXO | OK | `Kyiv` → `Kyiv` KEPT | `Київ` →Lat `Kiїv` MIX | = |  |
| London | `London` → `Лондон` OK | OK | `London` → `Лондон` OK | `London` →Cyr `Лондон` OK | = |  |
| Vatican City | `Vatikan` → `Ватикан` OK | OK | `Vatican City` → `Vatican City` KEPT | `Città del Vaticano` →Cyr `Città дел Ватицано` MIX | = |  |

### North America (including Central America and the Caribbean)

#### Names

| Country | Capital (EN) | Native name (language) | Croatian: LZMK (hr.wikipedia if different) | Bosnian (bs.wikipedia) | Serbian Latin | Serbian Cyrillic (sr.wikipedia) |
|---|---|---|---|---|---|---|
| Antigua and Barbuda | St. John's | St. John's (en) | Saint John's (hr.wiki: St. John's) | St. John's | Sent Džons | Сент Џонс |
| Bahamas | Nassau | Nassau (en) | Nassau | Nassau | Nasau | Насау |
| Barbados | Bridgetown | Bridgetown (en) | Bridgetown | Bridgetown | Bridžtaun | Бриџтаун |
| Belize | Belmopan | Belmopan (en) | Belmopan | Belmopan | Belmopan | Белмопан |
| Canada | Ottawa | Ottawa (en) | Ottawa | Ottawa | Otava | Отава |
| Costa Rica | San José | San José (es) | San José | San José | San Hose | Сан Хосе |
| Cuba | Havana | La Habana (es) | Havana | Havana | Havana | Хавана |
| Dominica | Roseau | Roseau (en) | Roseau | Roseau | Rozo | Розо |
| Dominican Republic | Santo Domingo | Santo Domingo (es) | Santo Domingo | Santo Domingo | Santo Domingo | Санто Доминго |
| El Salvador | San Salvador | San Salvador (es) | San Salvador | San Salvador | San Salvador | Сан Салвадор |
| Grenada | St. George's | St. George's (en) | Saint Georgeʼs (hr.wiki: St. George's) | St. George's | Sent Džordžiz | Сент Џорџиз |
| Guatemala | Guatemala City | Ciudad de Guatemala (es) | Guatemala | Guatemala City | Grad Gvatemala | Град Гватемала (wiki: Гватемала) |
| Haiti | Port-au-Prince | Port-au-Prince (fr)<br>Pòtoprens (ht) | Port-au-Prince | Port-au-Prince | Port o Prens | Порт о Пренс |
| Honduras | Tegucigalpa | Tegucigalpa (es) | Tegucigalpa | Tegucigalpa | Tegusigalpa | Тегусигалпа |
| Jamaica | Kingston | Kingston (en) | Kingston | Kingston | Kingston | Кингстон |
| Mexico | Mexico City | Ciudad de México (es) | México / Ciudad de México | Ciudad de México | Meksiko Siti | Мексико Сити (wiki: Мексико) |
| Nicaragua | Managua | Managua (es) | Managua | Managua | Managua | Манагуа |
| Panama | Panama City | Ciudad de Panamá (es) | Panama (hr.wiki: Panamá) | Panama City | Panama | Панама |
| Saint Kitts and Nevis | Basseterre | Basseterre (en) | Basseterre | Basseterre | Baster | Бастер |
| Saint Lucia | Castries | Castries (en) | Castries | Castries | Kastri | Кастри (wiki: Кастриз) |
| Saint Vincent and the Grenadines | Kingstown | Kingstown (en) | Kingstown | Kingstown | Kingstaun | Кингстаун |
| Trinidad and Tobago | Port of Spain | Port of Spain (en) | Port of Spain (hr.wiki: Port-of-Spain) | Port of Spain | Port ov Spejn | Порт ов Спејн (wiki: Порт-ов-Спејн) |
| United States | Washington, D.C. | Washington, D.C. (en) | Washington | Washington | Vašington | Вашингтон |

Notes:

- **Washington, D.C. (United States)**: English official name is “Washington, D.C.”; all HR/BS/SR sources use plain “Washington”/“Вашингтон”. With the English form the dotted initials convert (`Washington, Д.Ц.`).
- **Mexico City (Mexico)**: es `Ciudad de México`. LZMK `México / Ciudad de México` (original given as `México, D. F.`); sr label `Мексико Сити`, sr.wiki article `Мексико (град)`.
- **Guatemala City (Guatemala)**: hr `Guatemala`, bs `Guatemala City`, sr label `Град Гватемала` (sr.wiki article `Гватемала (град)`).
- **Panama City (Panama)**: es `Panamá` / `Ciudad de Panamá`; hr.wiki `Panamá`, LZMK `Panama`, bs `Panama City`, sr `Панама` (wiki `Панама (град)`).
- **Managua (Nicaragua)**: Wikidata has no hr/bs/sr Wikipedia article link for Managua; forms are Wikidata labels.
- **St. John's (Antigua and Barbuda)**: LZMK `Saint John's`; hr.wiki/bs.wiki `St. John's`; sr `Сент Џонс`.
- **St. George's (Grenada)**: LZMK `Saint Georgeʼs` (U+02BC apostrophe); hr.wiki/bs.wiki `St. George's`; sr `Сент Џорџиз`.
- **Port of Spain (Trinidad and Tobago)**: LZMK `Port of Spain`; hr.wiki `Port-of-Spain`; bs.wiki `Port of Spain`; sr.wiki article `Порт-ов-Спејн`, label `Порт ов Спејн`.
- **Basseterre (Saint Kitts and Nevis)**: sr label `Бастер`; sr.wiki article `Бастер (град)`.
- **Castries (Saint Lucia)**: sr label `Кастри`; sr.wiki article title `Кастриз`.
- **Port-au-Prince (Haiti)**: fr `Port-au-Prince`; ht `Pòtoprens`.

#### Measurements

| Capital | Croatian form → Cyrillic | Flag | English → Cyrillic | Native → Cyrillic / Latin | Bosnian, if different from Croatian → Cyrillic | Note |
|---|---|---|---|---|---|---|
| St. John's | `Saint John's` → `Саинт Јохн'с` MANG<br>`St. John's` → `Ст. Јохн'с` MANG | LETTER-MANGLED | `St. John's` → `Ст. Јохн'с` MANG | `St. John's` →Cyr `Ст. Јохн'с` MANG | = | Serbian form: Сент Џонс |
| Nassau | `Nassau` → `Нассау` EXO | DIFFERENT-EXONYM | `Nassau` → `Нассау` EXO | `Nassau` →Cyr `Нассау` EXO | = | Serbian form: Насау |
| Bridgetown | `Bridgetown` → `Bridgetown` KEPT | KEPT-LATIN | `Bridgetown` → `Bridgetown` KEPT | `Bridgetown` →Cyr `Bridgetown` KEPT | = | kept: contains `w` (outside the BCMS alphabet); Serbian form: Бриџтаун |
| Belmopan | `Belmopan` → `Белмопан` OK | OK | `Belmopan` → `Белмопан` OK | `Belmopan` →Cyr `Белмопан` OK | = |  |
| Ottawa | `Ottawa` → `Ottawa` KEPT | KEPT-LATIN | `Ottawa` → `Ottawa` KEPT | `Ottawa` →Cyr `Ottawa` KEPT | = | kept: contains `w` (outside the BCMS alphabet); Serbian form: Отава |
| San José | `San José` → `Сан José` MIX | MIXED-SCRIPT | `San José` → `Сан José` MIX | `San José` →Cyr `Сан José` MIX | = | Serbian form: Сан Хосе |
| Havana | `Havana` → `Хавана` OK | OK | `Havana` → `Хавана` OK | `La Habana` →Cyr `Ла Хабана` EXO | = |  |
| Roseau | `Roseau` → `Росеау` MANG | LETTER-MANGLED | `Roseau` → `Росеау` MANG | `Roseau` →Cyr `Росеау` MANG | = | Serbian form: Розо |
| Santo Domingo | `Santo Domingo` → `Санто Доминго` OK | OK | `Santo Domingo` → `Санто Доминго` OK | `Santo Domingo` →Cyr `Санто Доминго` OK | = |  |
| San Salvador | `San Salvador` → `Сан Салвадор` OK | OK | `San Salvador` → `Сан Салвадор` OK | `San Salvador` →Cyr `Сан Салвадор` OK | = |  |
| St. George's | `Saint Georgeʼs` → `Саинт Георгеʼс` MANG<br>`St. George's` → `Ст. Георге'с` MANG | LETTER-MANGLED | `St. George's` → `Ст. Георге'с` MANG | `St. George's` →Cyr `Ст. Георге'с` MANG | = | Serbian form: Сент Џорџиз |
| Guatemala City | `Guatemala` → `Гуатемала` EXO | DIFFERENT-EXONYM | `Guatemala City` → `Guatemala City` KEPT | `Ciudad de Guatemala` →Cyr `Циудад де Гуатемала` MANG | `Guatemala City` → `Guatemala City` KEPT | Serbian form: Град Гватемала |
| Port-au-Prince | `Port-au-Prince` → `Порт-ау-Принце` MANG | LETTER-MANGLED | `Port-au-Prince` → `Порт-ау-Принце` MANG | `Port-au-Prince` →Cyr `Порт-ау-Принце` MANG<br>`Pòtoprens` →Cyr `Pòtoprens` KEPT | = | Serbian form: Порт о Пренс |
| Tegucigalpa | `Tegucigalpa` → `Тегуцигалпа` MANG | LETTER-MANGLED | `Tegucigalpa` → `Тегуцигалпа` MANG | `Tegucigalpa` →Cyr `Тегуцигалпа` MANG | = | Serbian form: Тегусигалпа |
| Kingston | `Kingston` → `Кингстон` OK | OK | `Kingston` → `Кингстон` OK | `Kingston` →Cyr `Кингстон` OK | = |  |
| Mexico City | `México` → `México` KEPT<br>`Ciudad de México` → `Циудад де México` MIX | KEPT-LATIN | `Mexico City` → `Mexico City` KEPT | `Ciudad de México` →Cyr `Циудад де México` MIX | = | kept: contains `é` `x` (outside the BCMS alphabet); Serbian form: Мексико Сити |
| Managua | `Managua` → `Манагуа` OK | OK | `Managua` → `Манагуа` OK | `Managua` →Cyr `Манагуа` OK | = |  |
| Panama City | `Panama` → `Панама` OK<br>`Panamá` → `Panamá` KEPT | OK | `Panama City` → `Panama City` KEPT | `Ciudad de Panamá` →Cyr `Циудад де Panamá` MIX | `Panama City` → `Panama City` KEPT |  |
| Basseterre | `Basseterre` → `Бассетерре` MANG | LETTER-MANGLED | `Basseterre` → `Бассетерре` MANG | `Basseterre` →Cyr `Бассетерре` MANG | = | Serbian form: Бастер |
| Castries | `Castries` → `Цастриес` MANG | LETTER-MANGLED | `Castries` → `Цастриес` MANG | `Castries` →Cyr `Цастриес` MANG | = | Serbian form: Кастри |
| Kingstown | `Kingstown` → `Kingstown` KEPT | KEPT-LATIN | `Kingstown` → `Kingstown` KEPT | `Kingstown` →Cyr `Kingstown` KEPT | = | kept: contains `w` (outside the BCMS alphabet); Serbian form: Кингстаун |
| Port of Spain | `Port of Spain` → `Порт оф Спаин` MANG<br>`Port-of-Spain` → `Порт-оф-Спаин` MANG | LETTER-MANGLED | `Port of Spain` → `Порт оф Спаин` MANG | `Port of Spain` →Cyr `Порт оф Спаин` MANG | = | Serbian form: Порт ов Спејн |
| Washington, D.C. | `Washington` → `Washington` KEPT | KEPT-LATIN | `Washington, D.C.` → `Washington, Д.Ц.` MIX | `Washington, D.C.` →Cyr `Washington, Д.Ц.` MIX | = | kept: contains `W` (outside the BCMS alphabet); Serbian form: Вашингтон |

### South America

#### Names

| Country | Capital (EN) | Native name (language) | Croatian: LZMK (hr.wikipedia if different) | Bosnian (bs.wikipedia) | Serbian Latin | Serbian Cyrillic (sr.wikipedia) |
|---|---|---|---|---|---|---|
| Argentina | Buenos Aires | Buenos Aires (es) | Buenos Aires | Buenos Aires | Buenos Ajres | Буенос Ајрес |
| Bolivia | La Paz | La Paz (es) | La Paz | La Paz | La Paz | Ла Паз |
| Bolivia | Sucre | Sucre (es) | Sucre | Sucre | Sukre | Сукре |
| Brazil | Brasília | Brasília (pt) | Brasília / Brazilija | Brasília | Brazilija | Бразилија |
| Chile | Santiago | Santiago de Chile (es) | Santiago / Santiago de Chile | Santiago de Chile | Santijago de Čile | Сантијаго де Чиле |
| Colombia | Bogotá | Bogotá (es) | Bogota (hr.wiki: Bogotá) | Bogotá | Bogota | Богота |
| Ecuador | Quito | Quito (es) | Quito | Quito | Kito | Кито |
| Guyana | Georgetown | Georgetown (en) | Georgetown | Georgetown | Džordžtaun | Џорџтаун |
| Paraguay | Asunción | Asunción (es) | Asunción | Asunción | Asunsion | Асунсион |
| Peru | Lima | Lima (es) | Lima | Lima | Lima | Лима |
| Suriname | Paramaribo | Paramaribo (nl) | Paramaribo | Paramaribo | Paramaribo | Парамарибо |
| Uruguay | Montevideo | Montevideo (es) | Montevideo | Montevideo | Montevideo | Монтевидео |
| Venezuela | Caracas | Caracas (es) | Caracas | Caracas | Karakas | Каракас |

Notes:

- **La Paz (Bolivia)**: Seat of government; Sucre is the constitutional capital (next row).
- **Sucre (Bolivia)**: Constitutional capital; La Paz is the seat of government (previous row).
- **Brasília (Brazil)**: LZMK `Brasília / Brazilija`; bs.wiki article `Brasília`, bs label `Brazilija`.
- **Bogotá (Colombia)**: LZMK `Bogota` (no accent); hr.wiki/bs.wiki `Bogotá`.
- **Santiago (Chile)**: LZMK `Santiago / Santiago de Chile`.
- **Buenos Aires (Argentina)**: es official `Ciudad Autónoma de Buenos Aires`; common name `Buenos Aires`.

#### Measurements

| Capital | Croatian form → Cyrillic | Flag | English → Cyrillic | Native → Cyrillic / Latin | Bosnian, if different from Croatian → Cyrillic | Note |
|---|---|---|---|---|---|---|
| Buenos Aires | `Buenos Aires` → `Буенос Аирес` MANG | LETTER-MANGLED | `Buenos Aires` → `Буенос Аирес` MANG | `Buenos Aires` →Cyr `Буенос Аирес` MANG | = | Serbian form: Буенос Ајрес |
| La Paz | `La Paz` → `Ла Паз` OK | OK | `La Paz` → `Ла Паз` OK | `La Paz` →Cyr `Ла Паз` OK | = |  |
| Sucre | `Sucre` → `Суцре` MANG | LETTER-MANGLED | `Sucre` → `Суцре` MANG | `Sucre` →Cyr `Суцре` MANG | = | Serbian form: Сукре |
| Brasília | `Brasília` → `Brasília` KEPT<br>`Brazilija` → `Бразилија` OK | KEPT-LATIN | `Brasília` → `Brasília` KEPT | `Brasília` →Cyr `Brasília` KEPT | = | kept: contains `í` (outside the BCMS alphabet); Serbian form: Бразилија |
| Santiago | `Santiago` → `Сантиаго` MANG<br>`Santiago de Chile` → `Сантиаго де Цхиле` MANG | LETTER-MANGLED | `Santiago` → `Сантиаго` MANG | `Santiago de Chile` →Cyr `Сантиаго де Цхиле` MANG | = | Serbian form: Сантијаго де Чиле |
| Bogotá | `Bogota` → `Богота` OK<br>`Bogotá` → `Bogotá` KEPT | OK | `Bogotá` → `Bogotá` KEPT | `Bogotá` →Cyr `Bogotá` KEPT | = |  |
| Quito | `Quito` → `Quito` KEPT | KEPT-LATIN | `Quito` → `Quito` KEPT | `Quito` →Cyr `Quito` KEPT | = | kept: contains `Q` (outside the BCMS alphabet); Serbian form: Кито |
| Georgetown | `Georgetown` → `Georgetown` KEPT | KEPT-LATIN | `Georgetown` → `Georgetown` KEPT | `Georgetown` →Cyr `Georgetown` KEPT | = | kept: contains `w` (outside the BCMS alphabet); Serbian form: Џорџтаун |
| Asunción | `Asunción` → `Asunción` KEPT | KEPT-LATIN | `Asunción` → `Asunción` KEPT | `Asunción` →Cyr `Asunción` KEPT | = | kept: contains `ó` (outside the BCMS alphabet); Serbian form: Асунсион |
| Lima | `Lima` → `Лима` OK | OK | `Lima` → `Лима` OK | `Lima` →Cyr `Лима` OK | = |  |
| Paramaribo | `Paramaribo` → `Парамарибо` OK | OK | `Paramaribo` → `Парамарибо` OK | `Paramaribo` →Cyr `Парамарибо` OK | = |  |
| Montevideo | `Montevideo` → `Монтевидео` OK | OK | `Montevideo` → `Монтевидео` OK | `Montevideo` →Cyr `Монтевидео` OK | = |  |
| Caracas | `Caracas` → `Царацас` MANG | LETTER-MANGLED | `Caracas` → `Царацас` MANG | `Caracas` →Cyr `Царацас` MANG | = | Serbian form: Каракас |

## Special cases: multiple capitals and official-language variants

| Case | Forms |
|---|---|
| Netherlands | Amsterdam is the constitutional capital; the government sits in The Hague (nl `Den Haag`, hr.wiki `Hag`, LZMK `Haag / Hag`, bs.wiki `Den Haag`, sr `Хаг`). Measured below. |
| Bolivia | Sucre is the constitutional capital; La Paz is the seat of government. Both are rows above. |
| Switzerland | Federal city Bern (de `Bern`, fr `Berne`, it `Berna`, rm `Berna`). Croatian, Bosnian, Serbian all use `Bern` / `Берн`. |
| Belgium | Bruxelles (fr) / Brussel (nl) / Brüssel (de); HR/BS keep the French spelling; Serbian `Брисел`. |
| Luxembourg | Lëtzebuerg (lb) / Luxembourg (fr) / Luxemburg (de); Serbian `Луксембург`. |
| Cyprus † | Λευκωσία (el) / Lefkoşa (tr); HR/BS/SR `Nikozija` / `Никозија`. |
| Ireland | Baile Átha Cliath (ga) / Dublin (en); HR `Dublin`, SR `Даблин`. |
| Finland | Helsinki (fi) / Helsingfors (sv). |
| Belarus | Мінск (be) / Минск (ru); Prepiši maps only the Russian one cleanly. |
| Montenegro | Podgorica is the capital (cnr Latin and Cyrillic); Cetinje is the historic capital, not measured. |

The Hague (Latin → Cyrillic):

| Input | → Cyrillic |
|---|---|
| `Haag` | `Хааг` |
| `Hag` | `Хаг` |
| `Den Haag` | `Ден Хааг` |
| `The Hague` | `Тхе Хагуе` |

The Serbian form is `Хаг`; Croatian `Hag` already converts to it, but LZMK's
first form `Haag` becomes `Хааг` and the Dutch/Bosnian `Den Haag` becomes
`Ден Хааг`.

## Options for the owner

These are possible policies only; none is chosen or implemented.

1. **Leave as is.** Capitals that share a spelling across standards (60% of the
   rows, all the high-traffic European ones) already work. No new data, no new
   rules, nothing to maintain.
   *Cost:* 15 Croatian rows are visibly wrong or mixed (14 letter-mangled, 1
   mixed-script); inflected kept-Latin forms leave Latin islands; the Cyrillic-
   source defects (`Київ`, `Мінск`, `София`) remain.

2. **Repair defects only; do not change which name is used.** Fix what is wrong
   regardless of the exonym question: (a) protect whole multi-word names and
   word-initial `Ch/Sh/Th` names so output is either entirely Cyrillic or
   entirely Latin; (b) add the 21 Cyrillic letters that Cyrillic→Latin does not
   know (`ї і є ґ ў ё ы э ъ щ ю я …`) so Ukrainian/Belarusian/Bulgarian/Russian names
   convert fully. Leaves Croatian `Washington`, `Bruxelles`, `Dublin`, `Atena` as they
   are (kept Latin, or converted literally).
   *Tradeoff:* small, deterministic and independent of capitals. Result is still
   inconsistent with Serbian practice, and the mangled names become Latin
   islands rather than wrong Cyrillic.

3. **Map Croatian, Bosnian and original forms to Serbian Cyrillic exonyms via a
   reviewed lexicon.** A static table such as `Washington` / `Washingtona` / … →
   `Вашингтон`, `Bruxelles` → `Брисел`, `Atena` → `Атина`, `Erevan` → `Јереван`,
   `Brasília` → `Бразилија`, `Caracas` → `Каракас`, `Tallinn` → `Талин`, `Dublin` → `Даблин`,
   `Ciudad de México` → `Мексико Сити`, built from the 35 differing rows plus
   inflection paradigms, in the same spirit as the existing reviewed jat and
   demonym seed lists. Fully local; no network use.
   *Tradeoff:* gives the output Serbian readers expect and removes all 35 failing
   rows, but it translates rather than transliterates: Croatian and Bosnian users
   reading converted Cyrillic would see exonyms their own standard does not use,
   and the table needs sources for each Serbian form (sr.wikipedia titles are not a normative source). Inflection coverage (`Bruxellesu`, `Washingtona`, `Brasíliji`) is the
   cost driver, and ambiguous entries (`Georgetown`, `Santiago`, `San José`, `Kingston`)
   need context.

4. **Keep originals Latin on purpose.** Extend protection to every capital whose
   Croatian form is not Serbian (and its inflections) so `Washington`, `Bruxelles`,
   `Caracas`, `Sucre`, `Chile` … are never touched, giving a deliberate “foreign
   names stay original” rule that matches what Croatian editors wrote.
   *Tradeoff:* lossless and conservative, but it makes Cyrillic output
   conspicuously unlike Serbian-Cyrillic writing, and, like option 2, it needs
   whole-name handling to avoid partially converted multi-word names.

Options 2 and 3 compose; option 4 is an alternative to 3 for the 35 differing
rows. All four are consistent with the privacy rule: static, local, reviewed
data only.

## Sources

- Wikidata: capital statements `P36`, labels and sitelinks, accessed 2026-12-02
  (SPARQL endpoint `https://query.wikidata.org/sparql`, API
  `https://www.wikidata.org/w/api.php`).
- LZMK, Hrvatski egzonimi: https://egzonimi.lzmk.hr/ (one lookup per capital; for
  example Moscow https://egzonimi.lzmk.hr/?p=3169 and Chișinău
  https://egzonimi.lzmk.hr/?p=1407).
- Hrvatska enciklopedija: https://www.enciklopedija.hr/clanak/moskva-grad
- hr.wikipedia, bs.wikipedia, sr.wikipedia article titles via Wikidata sitelinks.
- News URLs cited in the Moscow and “other capitals” tables above.
- Converter source: `src/converter.js` (`latinToCyrillic`, `findProtectedRanges`,
  `BSH_LATIN_WORD_RE`).

## Option 3 implementation: high-traffic exonyms

Date: 2026-12-02. This implements [Option 3](#options-for-the-owner) for a
deliberately small slice of the 35 differing capitals (Croatian LZMK form or Bosnian
form different from the Serbian form). Data: `src/capital-exonyms.js`
(`PrepisiCapitalExonyms.LATIN_TO_CYRILLIC`, `ENTRIES`). It is applied by the converter
only when `targetScript === "cyrillic"`: whole-token and whole-phrase matches (word
boundaries per `LETTER_OR_NUMBER_RE`, longest key first) of each key and of its ALL-CAPS
form are replaced with the mapped Serbian Cyrillic before structural protection, so
`Washington` is no longer kept Latin. Keys are case-sensitive on the casing written in
the file (plus ALL CAPS); lower-case or other mixed-case spellings are left to the normal
rules. The lexicon is static and local; nothing is requested at runtime.

The table is split in two. `LATIN_TO_CYRILLIC` / `ENTRIES` hold unconditional forms.
`CONTEXTUAL` holds forms that collide with another place or a person; the converter
applies them only when the same sentence (split on `.`, `!`, `?` followed by whitespace
or end, not inside `D.C.` or `St.`) contains a word whose lowercase form starts with one
of the entry's context stems (`grenad`, `bolivij`, `gvajan`, `kostarik` ...). Elsewhere
the form is left to the normal rules.

### Policy: it is a translation, not a transliteration

The rows below turn a Croatian or Bosnian name into the Serbian exonym (`Atena` →
`Атина`, `Tallinn` → `Талин`). This is the same trade-off noted under Option 3: Croatian
and Bosnian readers see names their own standard does not use. It is therefore limited
to the high-traffic rows below and only applies to Cyrillic output.

### Criterion for "high-traffic"

The first round implemented a row of the 35 when its country is

1. a European sovereign state (EU member, EEA/EFTA or microstate, or an EU-neighbour
   partner state; transcontinental states included when they are Council of Europe
   members and appear in Croatian EU/foreign-policy news): Belgium, Estonia, Greece,
   Ireland, Lithuania, Luxembourg, Malta, Sweden (EU members); Liechtenstein, Andorra
   (European microstates); Armenia (Council of Europe member and EU partner; HRT
   “Summit u Erevanu”, see the table of Croatian-media usage); or
2. one of the American states with the most frequent news traffic: United States,
   Canada, Mexico, Brazil, Argentina, Chile, Venezuela. The criterion as first drafted also named
   Cuba and Colombia; their capitals (`Havana`, `Bogota`) are **not** among the 35 (the
   Croatian LZMK form already equals the Serbian one and converts to `Хавана` and
   `Богота`), so there is nothing to implement. Accented `Bogotá` and `La Habana` stay
   Latin; that is an alphabet-guard defect outside this list.

The second round implemented the remaining 17 rows (Caribbean mini-states, Honduras,
Bolivia, Ecuador, Guyana, Paraguay, Costa Rica, Guatemala). They are low-volume in Croatian,
Bosnian and Montenegrin text; the data is cheap and the names that collide with other
places are gated by sentence context (`CONTEXTUAL`) instead of being left out.

### Surface forms

Each implemented capital maps the form a Croatian, Bosnian or Montenegrin page prints
(LZMK headword, plus genitive and locative as LZMK gives them; dative = locative; the
accusative of masculine nouns equals the nominative; instrumental is derived from the
same paradigm, `[INFERENCE]` where LZMK does not list it) to the matching Serbian case
form. Where a Bosnian form is different from the Croatian one and is already
correct (`Atina`, `Jerevan`, `Brazilija`), it is not repeated; forms that already convert
to the Serbian form at the commit measured (no row did) are never added. ASCII-folded
spellings are included for diacritic names (`Brasilia`, `Ciudad de Mexico`) because they
are mangled today (`Брасилиа`).

The Serbian forms were sr.wikipedia article titles when this round was implemented (all
verified to exist on 2026-12-02 through the sr.wikipedia API). They now follow the RGZ list
(see [Serbian authority](#serbian-authority-the-rgz-commission-list)); five rows changed
([table](#switched-to-rgz)) and are marked below. Croatian paradigms come from LZMK. Source
URLs are in each entry's `sources`.

### All 35 differing rows

Surface-form counts after the second round (before the RGZ switch and the later extension to
all capitals; current totals are in [Totals](#totals-before-and-after)): **35 capitals**
(all rows below), plus 16 Asian and Oceanian entries (see [Asia and Oceania](#asia-and-oceania)).
The module then held **294 unconditional keys in 48 entries** (212 for the 35 capitals above,
of which 24 are the `Washington, D.C.` spellings; 82 for Asia and Oceania) and **49 contextual
keys in 5 entries** (48 for the capitals, 1 for the Sydney nominative). Four or five forms per
declined capital; Mexico City 12; Brasília 10; Saint John's 36 (three prefixes × three
apostrophes × four cases).

| # | Country | Croatian / Bosnian form | Serbian Cyrillic | Status | Forms mapped, or what the implementation would be |
|---:|---|---|---|---|---|
| 1 | Andorra | `Andorra la Vella` | `Андора ла Веља` | IMPLEMENTED | 5: `Andorra la Vella/Velle/Velli/Vellu/Vellom` (LZMK declines only `Vella`, so the Serbian forms are `Андора ла Веља/Веље/Вељи/Вељу/Вељом`) |
| 2 | Armenia | `Erevan` (bs `Jerevan` is already Serbian) | `Јереван` | IMPLEMENTED | 4: `Erevan`, `Erevana`, `Erevanu`, `Erevanom` |
| 3 | Belgium | `Bruxelles` | `Брисел` | IMPLEMENTED | 4: `Bruxelles`, `Bruxellesa`, `Bruxellesu`, `Bruxellesom` |
| 4 | Estonia | `Tallinn` | `Талин` | IMPLEMENTED | 4: `Tallinn`, `Tallinna`, `Tallinnu`, `Tallinnom` |
| 5 | Greece | `Atena` (bs `Atina` is already Serbian) | `Атина` | IMPLEMENTED | 5: `Atena`, `Atene`, `Ateni`, `Atenu`, `Atenom` |
| 6 | Ireland | `Dublin` | `Даблин` | IMPLEMENTED | 4: `Dublin`, `Dublina`, `Dublinu`, `Dublinom` |
| 7 | Liechtenstein | `Vaduz` | `Вадуц` | IMPLEMENTED | 4: `Vaduz`, `Vaduza`, `Vaduzu`, `Vaduzom` |
| 8 | Lithuania | `Vilnius` | `Вилњус` | IMPLEMENTED | 4: `Vilnius`, `Vilniusa`, `Vilniusu`, `Vilniusom` |
| 9 | Luxembourg | `Luxembourg` | `Луксембург` | IMPLEMENTED | 4: `Luxembourg`, `Luxembourga`, `Luxembourgu`, `Luxembourgom` (de `Luxemburg` already converts correctly) |
| 10 | Malta | `Valletta` | `Валета` | IMPLEMENTED | 5: `Valletta`, `Vallette`, `Valletti`, `Vallettu`, `Vallettom` |
| 11 | Sweden | `Stockholm` | `Стокхолм` | IMPLEMENTED | 4: `Stockholm`, `Stockholma`, `Stockholmu`, `Stockholmom` |
| 12 | Antigua and Barbuda | `Saint John's` (hr.wiki, bs.wiki `St. John's`) | `Сент Џонс` | IMPLEMENTED | 36: `Saint John's`, `St. John's`, `St John's` × apostrophe `'`, `’`, `ʼ` × `-`, `-a`, `-u`, `-om` (LZMK `Saint John'sa`, `u Saint John'su`; `-om` derived). Serbian uses the same name for the Newfoundland capital, so no context word |
| 13 | Bahamas | `Nassau` | `Насау` | IMPLEMENTED | 4: `Nassau`, `Nassaua`, `Nassauu`, `Nassauom` (LZMK `Nassaua`, `u Nassauu`; `-om` derived). The same Serbian form serves Nassau County and the Nassau dynasty |
| 14 | Barbados | `Bridgetown` | `Бриџтаун` | IMPLEMENTED | 4: `Bridgetown`, `-a`, `-u`, `-om` (LZMK `Bridgetowna`, `u Bridgetownu`) |
| 15 | Canada | `Ottawa` | `Отава` | IMPLEMENTED | 5: `Ottawa`, `Ottawe`, `Ottawi`, `Ottawu`, `Ottawom` |
| 16 | Costa Rica | `San José` | `Сан Хосе` | IMPLEMENTED | Two parts. Unconditional, accented only: `San José`, `San Joséa`, `San Joséu`, `San Joséom` (LZMK `San Joséa`, `u San Joséu`); Serbian transcribes every Spanish `San José` as `Сан Хосе`, so the accent is a safe key. Contextual (`kostarik`): the unaccented `San Jose`, `San Josea`, `San Joseu`, `San Joseom`, because bare `San Jose` is California's `Сан Хозе` (the converter's test pins `San Jose Sharks` unchanged) |
| 17 | Dominica | `Roseau` | `Розо` | IMPLEMENTED | 4: `Roseau`, `Roseaua`, `Roseauu`, `Roseauom` (LZMK `Roseaua`, `u Roseauu`). **Declension resolved:** the sr.wikipedia article `Розо` itself declines the name `Розоа` / `Розоу`, so the Serbian oblique forms are `Розоа`, `Розоу`, `Розоом` (instrumental derived) |
| 18 | Grenada | `Saint Georgeʼs` (U+02BC; hr.wiki, bs.wiki `St. George's`) | `Сент Џорџиз` | IMPLEMENTED, contextual | 36 contextual keys (same grid as Saint John's, LZMK `Saint Georgeʼsa`, `u Saint Georgeʼsu`), context stem `grenad`; the `-a/-u/-om` Serbian forms are derived |
| 19 | Guatemala | `Guatemala` (hr), `Guatemala City` (bs) | `Гватемала` (RGZ; was `Град Гватемала`) | IMPLEMENTED, switched to RGZ | 10: `Guatemala City`, `Ciudad de Guatemala` → `Гватемала`; `Guatemala Cityja/Cityju/Cityjem` → `Гватемале/Гватемали/Гватемалом` (derived from the Serbian noun, unattested); and, since the capital and the country now share the name, the bare LZMK headword `Guatemala/e/i/u/om` → `Гватемала/е/и/у/ом` |
| 20 | Haiti | `Port-au-Prince` | `Порт-о-Пренс` (RGZ; was `Порт о Пренс`) | IMPLEMENTED, switched to RGZ | 4: `Port-au-Prince`, `-a`, `-u`, `-om` (LZMK `Port-au-Princea`, `u Port-au-Princeu`); matched as one hyphenated unit |
| 21 | Honduras | `Tegucigalpa` | `Тегусигалпа` | IMPLEMENTED | 5: `Tegucigalpa/e/i/u/om` (LZMK `Tegucigalpe`, `u Tegucigalpi`) |
| 22 | Mexico | `Ciudad de México` (LZMK `México / Ciudad de México`; bs `Ciudad de México`) | `Мексико Сити` (owner override of RGZ `Сијудад Мексико`; colloquial press form) | IMPLEMENTED, owner override | 12: `Ciudad de México/Méxica/Méxicu/Méxicom`, the same four with `Mexico`, and `Mexico City`, `Mexico Cityja/Cityju/Cityjem` → `Мексико Сити/Ситија/Ситију/Ситијем`. Bare `México`/`Méxica`/`Méxicu` excluded (see below) |
| 23 | Saint Kitts and Nevis | `Basseterre` | `Бастер` | IMPLEMENTED | 4: `Basseterre`, `-a`, `-u`, `-om` (LZMK `Basseterrea`, `u Basseterreu`) → `Бастер/Бастера/Бастеру/Бастером` |
| 24 | Saint Lucia | `Castries` | `Кастриз` | IMPLEMENTED | 4: `Castries`, `Castriesa`, `Castriesu`, `Castriesom` (LZMK `Castriesa`, `u Castriesu`). **Open question resolved:** the sr.wikipedia article title is [`Кастриз`](https://sr.wikipedia.org/wiki/Кастриз) (`Кастри` is only a redirect to it) and the article declines it `Кастриза`, `Кастризу`; the Wikidata `sr` label `Кастри` is not the title. So `Кастриз/Кастриза/Кастризу/Кастризом`. |
| 25 | Saint Vincent and the Grenadines | `Kingstown` | `Кингстаун` | IMPLEMENTED | 4: `Kingstown`, `-a`, `-u`, `-om` (LZMK `Kingstowna`, `u Kingstownu`) |
| 26 | Trinidad and Tobago | `Port of Spain` (hr.wiki `Port-of-Spain`) | `Порт-ов-Спејн` (RGZ; was `Порт ов Спејн`) | IMPLEMENTED, switched to RGZ | 8: `Port of Spain` and `Port-of-Spain`, each `-`, `-a`, `-u`, `-om` (LZMK `Port of Spaina`, `u Port of Spainu`). RGZ and the sr.wikipedia title are hyphenated |
| 27 | United States | `Washington` | `Вашингтон` | IMPLEMENTED | 28: `Washington`, `Washingtona`, `Washingtonu`, `Washingtonom`, plus each of the four followed by `, D.C.`, ` D.C.`, `, DC`, ` DC`, `, D. C.`, ` D. C.` (see [Washington, D.C.](#washington-dc)); applies to every `Washington` token, including person and organisation names (`George Washington`, `Washington Post`), where Serbian also writes `Вашингтон` |
| 28 | Argentina | `Buenos Aires` | `Буенос Ајрес` | IMPLEMENTED | 4: `Buenos Aires`, `Buenos Airesa`, `Buenos Airesu`, `Buenos Airesom` |
| 29 | Bolivia | `Sucre` | `Сукре` | IMPLEMENTED, contextual | 4 contextual keys `Sucre`, `Sucrea`, `Sucreu`, `Sucreom` (LZMK `Sucrea`, `u Sucreu`), context stem `bolivij`; the Serbian oblique forms are derived |
| 30 | Brazil | `Brasília` (LZMK `Brasília / Brazilija`) | `Бразилија` | IMPLEMENTED | 10: `Brasília/Brasílije/Brasíliji/Brasíliju/Brasílijom` and the ASCII-folded `Brasilia/Brasilije/Brasiliji/Brasiliju/Brasilijom`; `Brazilija` already converts correctly |
| 31 | Chile | `Santiago de Chile` (LZMK `Santiago / Santiago de Chile`) | `Сантјаго` (RGZ and Pravopis t. 285; was `Сантијаго де Чиле`) | IMPLEMENTED, switched to RGZ | 4: `Santiago de Chile`, `Santiago de Chilea`, `Santiago de Chileu`, `Santiago de Chileom` → `Сантјаго/Сантјага/Сантјагу/Сантјагом` (oblique forms derived). Bare `Santiago` excluded (see below) |
| 32 | Ecuador | `Quito` | `Кито` | IMPLEMENTED | 4: `Quito`, `Quita`, `Quitu`, `Quitom` (LZMK `Quita`, `u Quitu`) |
| 33 | Guyana | `Georgetown` | `Џорџтаун` | IMPLEMENTED, contextual | 4 contextual keys `Georgetown`, `-a`, `-u`, `-om`, context stems `gvajan`, `guyan`; `Georgetown University` and the Washington district stay as they are |
| 34 | Paraguay | `Asunción` | `Асунсион` | IMPLEMENTED | 8: `Asunción/Asuncióna/Asunciónu/Asunciónom` (LZMK) and the ASCII-folded `Asuncion…` (`Асунцион` today) |
| 35 | Venezuela | `Caracas` | `Каракас` | IMPLEMENTED | 4: `Caracas`, `Caracasa`, `Caracasu`, `Caracasom` |

Totals: all 35 rows IMPLEMENTED (18 in the first round, 17 in the second: 14 unconditional,
3 contextual (`Saint George's`, `Sucre`, `Georgetown`), with `San José` split across both tables).

### Excluded ambiguous keys

These are deliberately **not** unconditional keys, whether in the implemented rows or the others:

| Key | Treatment |
|---|---|
| `Santiago`, `Santiaga`, `Santiagu` (LZMK bare Chilean capital) | Also Santiago de Compostela, Santiago de Cuba, Santiago del Estero, a given name; only `Santiago de Chile` is mapped |
| `México`, `Méxica`, `Méxicu`, `Mexico` | The country (Serbian `Мексико`), not the capital `Мексико Сити` |
| `Guatemala` | Excluded in this round; **now mapped** (RGZ: capital and country are both `Гватемала`, so the bare name needs no gate) |
| `San Jose` (unaccented) | San Jose in California is `Сан Хозе`; mapped only with `kostarik*` in the sentence. Accented `San José` is unconditional |
| `Georgetown` | University, Washington, D.C. district, Penang, Cayman Islands; mapped only with `gvajan*` / `guyan*` in the sentence |
| `Kingston` | Already converts correctly (`Кингстон`); Jamaica, Ontario, New York |
| `Saint George's`, `St. George's` | Bermuda, hospitals, churches; mapped only with `grenad*` in the sentence |
| `Sucre` | A surname, currency, state and common word (`sucre` in French); mapped only with `bolivij*` |
| `Sydney` (bare) | Also a given name (`Sydney Sweeney`); the nominative/accusative is mapped only with `australi*`, `australsk*` or `australac` in the sentence. `Sydneya`, `Sydneyu`, `Sydneyju` ... are unconditional |
| `Beijing`, `Tokyo`, `Shanghai`, `Tehran`, `Kyiv`, `Moscow` | English spellings, not Croatian or Bosnian standard forms; left to the normal rules (`Beijing` → `Беијинг`, the others stay Latin because of `y`, `w`, `sh`) |
| `Delhi` | Already converts to `Делхи` |
| `Putrajaya` | Excluded in this round; **now mapped** to RGZ `Путраџаја` (second capital of Malaysia, [Further rows](#further-rows-europe-americas-asia)) |
| `Panama`, `Havana`, `Bogota` | Not among the 35 (already correct); accented `Bogotá` and `Panamá` are mapped later ([Further rows](#further-rows-europe-americas-asia)) |

Not covered by this section: adjectives and demonyms (`atenski`, `briselski`, `Dablinac`),
vocatives, and English or other-language forms (`Brussels`, `Athens`, `Yerevan`, `Mexico` alone).

### Washington, D.C.

Before: `Washington, D.C.` converted to `Вашингтон, Д.Ц.` (the first key `Washington` matched,
`D.C.` was read letter by letter), `Washington DC` to `Вашингтон ДЦ`. `Д.Ц.` is not a Serbian
abbreviation; `D.C.` is the English initialism of *District of Columbia*.

**Decision: every spelling maps to the bare city name `Вашингтон`.** Keys (28): `Washington`,
`Washingtona`, `Washingtonu`, `Washingtonom`, each alone and followed by `, D.C.`, ` D.C.`,
`, DC`, ` DC`, `, D. C.`, ` D. C.`, so the oblique forms `Washingtonu, D.C.` → `Вашингтону` are covered.
The converter consumes the whole phrase, `D.C.` included (`Sastanak u Washingtonu, D.C. je odgođen.`
→ `Састанак у Вашингтону је одгођен.`). `WASHINGTON, D.C.` → `ВАШИНГТОН`. With
`localizeCapitals: false` the phrase stays Latin.

Why the suffix is dropped:

| Source | What it prints |
|---|---|
| sr.wikipedia, [Вашингтон](https://sr.wikipedia.org/wiki/Вашингтон) | The page `Washington, D.C.` is a redirect to `Вашингтон` (MediaWiki API, 2026-12-02). The lead reads `Вашингтон, Округ Колумбија (енгл. Washington, D.C.)`, a descriptive name, not an abbreviation; the state is a separate page, [`Вашингтон (држава)`](https://sr.wikipedia.org/wiki/Вашингтон_(држава)), whose hat-note sends the capital to `Вашингтон` |
| Politika | [`Vašington izgubio glavni oslonac u Siriji…`](https://www.politika.rs/sr/clanak/781662/vasington-izgubio-glavni-oslonac-u-siriji-moskva-ostala-u-hmejmimu-i-tartusu), [`Knežević u Vašingtonu…`](https://www.politika.rs/sr/clanak/772857/knezevic-u-vasingtonu-prioriteti-ostaju-srpski-jezik-ocuvanje-spc-identiteta-i-tradicije) |
| Novosti | [`Vašington sprema neviđeni udarac Parizu`](https://www.novosti.rs/planeta/svet/1632672/rampa-trampa-makrona-diplomatski-skandal-pomolu-vasington-sprema-nevidjeni-udarac-parizu); tag page https://www.novosti.rs/tag/400/vasington |
| Danas, Euronews Srbija, MSP Srbije | [`Vašington: Republikanac i demokrata…`](https://www.danas.rs/vesti/politika/vasington-republikanac-i-demokrata-pojacavaju-pritisak-na-vucica-uoci-izbora-kazu-da-on-rizikuje-sankcije), [`Đurić: U Vašingtonu počinje strateški dijalog…`](https://www.euronews.rs/srbija/politika/233317/duric-u-vasingtonu-pocinje-strateski-dijalog-srbije-i-sad/vest), [MSP](https://www.mfa.gov.rs/lat/mediji/saopstenja/djuric-u-vasingtonu-na-ministarskoj-konferenciji-o-ponovnom-rastu-politickog-terorizma) |

No search turned up RTS, Politika or Novosti text with a `Д. К.` or `Д. Ц.` suffix; the news usage is the bare
name. Where Serbian sources do keep the district marker it is the Latin initialism or its
letter-for-letter copy, mostly in commercial or translated text: Flixbus Serbia `Vašington, D.C.`
(https://www.flixbus.rs/autobus/vasington-dc), Airbnb Serbia `Vašington D.C.`, Viceroy `Vašington DC`
(https://www.viceroyhotelsandresorts.com/sr-latn/washington-dc/offers), Flixbus Macedonia
`Вашингтон, Д.Ц.`, a Serbian-language ALLATRA release `у Вашингтону, Д.Ц.`. None of this is
newspaper or encyclopaedia practice. `Д. К.` appears nowhere.

Croatian input forms found (all attested): LZMK headword `Washington` whose original name field is
`Washington, D.C.` (https://egzonimi.lzmk.hr/?p=3245); washington.org/hr `u Washingtonu, DC`
(https://washington.org/hr/visit-dc/affordable-budget-friendly-cheap-dining-in-washington-dc); AmCham
Hrvatska `u Washingtonu DC` (https://www.amcham.hr/novosti/amcham-hrvatska-na-godisnjem-sastanku-u-washingtonu-dc);
Prometric hr `Washington D.C.`. The `Washington DC` + `-a/-om` oblique forms are derived
from the same paradigm.

Trade-off: dropping the suffix loses the disambiguation from Washington State in one sentence,
exactly as Serbian news prose does (sr.wikipedia disambiguates the state with `Вашингтон (држава)`). If the owner prefers
to keep a marker, change the value in `washingtonDistrict()` (`src/capital-exonyms.js`) to
`Вашингтон, ДЦ`; nothing else depends on it.

## Asia and Oceania

Date: 2026-12-02. Scope: the ten most populous Asian countries other than Russia and Turkey (China,
India, Indonesia, Pakistan, Bangladesh, Japan, Philippines, Vietnam, Iran, Thailand), plus Taiwan, Malaysia,
Singapore, South Korea, North Korea, Israel, Saudi Arabia, the United Arab Emirates, Qatar, Australia, New
Zealand, and the news cities Sydney, Melbourne, Mumbai, Shanghai, Hong Kong, Dubai. Sources as above:
Wikidata (labels and hr/bs/sr sitelinks, `wbgetentities`), LZMK (one lookup per name, full entry for the
paradigm), sr.wikipedia (titles and the declined forms inside each article), and Croatian news pages for
the spellings and oblique forms LZMK lacks. Serbian instrumental forms are derived (nouns in `-ј` take
`-ем`); other derived forms are named in the table. The “current” column is
`convertText(croatianForm, { targetScript: "cyrillic" })` on the working tree before these entries were added.

| Country | City (English) | Native | Croatian (LZMK; hr.wiki; news) | Bosnian (bs.wiki) | Serbian Cyrillic (sr.wiki) | Current output | Status |
|---|---|---|---|---|---|---|---|
| China | Beijing | 北京 Běijīng | `Peking` (LZMK, gen. `Pekinga`, loc. `u Pekingu`) | `Peking` | `Пекинг` | `Пекинг` | not needed; English `Beijing` is not Croatian standard (`Беијинг`) |
| India | New Delhi | नई दिल्ली | `New Delhi` (gen. `New Delhija`, loc. `u New Delhiju`; HRT `u New Delhiju`) | `New Delhi` | `Њу Делхи` (article: `Њу Делхија`) | `New Delhi` kept Latin (`w`) | IMPLEMENTED, 4 |
| Indonesia | Jakarta | Jakarta | `Džakarta` (LZMK, which notes `Jakarta` in newer sources); `Jakarta` (hr.wiki, Index, Varaždinski.hr `u Jakarti`) | label `Džakarta`, title `Jakarta` | `Џакарта` (`Џакарте`, `Џакарти`) | `Džakarta` → `Џакарта` OK; `Jakarta` → `Јакарта` | IMPLEMENTED, 5 (`Jakarta…`); `Džakarta` not needed |
| Pakistan | Islamabad | Islāmābād | `Islamabad` | `Islamabad` | `Исламабад` | `Исламабад` | not needed |
| Bangladesh | Dhaka | ঢাকা | `Dhaka / Daka` (gen. `Dhake / Dake`, loc. `u Dhaki / u Daki`; DW hr `Dhake`, Dnevnik.hr `u Dhaki`) | `Dhaka` | `Дака` (`Даке`, `Даки`, `Даку`, `Даком`) | `Dhaka` → `Дхака`; `Daka` → `Дака` OK | IMPLEMENTED, 5 (`Dhak…`) |
| Japan | Tokyo | 東京 Tōkyō | `Tokio` | `Tokio` | `Токио` | `Токио` | not needed; English `Tokyo` stays Latin (`y`) |
| Philippines | Manila | Maynila | `Manila` (gen. `Manile`) | `Manila` | `Манила` | `Манила` | not needed |
| Vietnam | Hanoi | Hà Nội | `Hanoi` (LZMK, no paradigm; Hrvatska enciklopedija `u Hanoiju`; HINA also prints `Hanoj`, which already converts) | `Hanoi` | `Ханој` (`Ханоју`) | `Ханои` (mangled) | IMPLEMENTED, 7 (`Hanoi/a/ija/u/iju/iom/ijem`; `-ia`, `-iu`, `-iom` derived) |
| Iran | Tehran | تهران | `Teheran` | `Teheran` | `Техеран` | `Техеран` | not needed; English `Tehran` → `Техран` is not Croatian |
| Thailand | Bangkok | Krung Thep | `Bangkok` | `Bangkok` | `Бангкок` | `Бангкок` | not needed |
| Taiwan | Taipei | 臺北 | `Taipei` (LZMK, no paradigm; DW hr `u Taipeiju`, Glas Istre `Taipei`) | `Taipei` | `Тајпеј` (`Тајпеја`, `Тајпеју`) | `Таипеи` (mangled) | IMPLEMENTED, 7 (`-ia/-ija/-iu/-iju` and `-iom/-ijem`; `-ia`, `-iu`, `-iom` derived) |
| Malaysia | Kuala Lumpur (Putrajaya: administrative seat) | Kuala Lumpur | `Kuala Lumpur` (gen. `Kuala Lumpura`) | `Kuala Lumpur` | `Куала Лумпур` | `Куала Лумпур` | not needed; `Putrajaya` (sr `Путраџаја`) stays Latin, see excluded keys |
| Singapore | Singapore | Singapura | `Singapur` (state); LZMK also lists the city headword `Singapore` (gen. `Singaporea`, loc. `u Singaporeu`) | `Singapur` | `Сингапур` | `Singapur` OK; `Singapore` → `Сингапоре` | IMPLEMENTED, 4 (English form `Singapore…`) |
| South Korea | Seoul | 서울 | `Seul` (LZMK, hr.wiki; Hrvatska enciklopedija `Seoul, Seul`); `Seoul` in news (HTZ, HZTK `u Seoulu`) | `Seoul` | `Сеул` (`Сеула`, `Сеулу`) | `Seul` OK; `Seoul` → `Сеоул` | IMPLEMENTED, 4 (`Seoul…`) |
| North Korea | Pyongyang | 평양 | `Pjongjang` | `Pjongjang` | `Пјонгјанг` | `Пјонгјанг` | not needed |
| Israel | Jerusalem | ירושלים / القدس | `Jeruzalem` (LZMK, gen. `Jeruzalema`, loc. `u Jeruzalemu`) | `Jerusalem` (Oslobođenje `u Jerusalemu`) | `Јерусалим` (`Јерусалима`, `Јерусалиму`, `Јерусалимом`) | `Jeruzalem` → `Јерузалем`; `Jerusalem` → `Јерусалем` | IMPLEMENTED, 8 (both spellings × 4 cases). City name only; LZMK itself files it as capital of Israel and Palestine, no status is expressed |
| Israel | Tel Aviv | תל אביב-יפו | `Tel Aviv` | `Tel Aviv` | `Тел Авив` (`Тел Авива`) | `Tel Aviv` OK; `Tel Aviva` → mixed script (protected company name `Aviva`) | IMPLEMENTED, 1 (`Tel Aviva`; the converter now lets the exonym outrank the company term) |
| Saudi Arabia | Riyadh | الرياض | `Rijad` | `Rijad` | `Ријад` | `Ријад` | not needed |
| United Arab Emirates | Abu Dhabi | أبوظبي | `Abu Dabi` (LZMK, gen. `Abu Dabija`, loc. `u Abu Dabiju`); `Abu Dhabi` (HE alt, HRT `u Abu Dhabiju`) | `Abu Dabi` (label), title `Abu Dhabi` | `Абу Даби` (`Абу Дабија`, `Абу Дабију`) | `Abu Dabi` OK; `Abu Dhabi` → `Абу Дхаби` | IMPLEMENTED, 4 (`Abu Dhabi/ja/ju/jem`) |
| UAE (not capital) | Dubai | دبي | `Dubai` (LZMK, no paradigm) | `Dubai` | `Дубаи` | `Дубаи` OK, `Дубаију` OK | not needed |
| Qatar | Doha | الدوحة | `Doha` | `Doha` | `Доха` | `Доха` | not needed |
| Australia | Canberra | Canberra | `Canberra` (gen. `Canberre`, loc. `u Canberri`; adj. `canberrski / kanberski`) | `Canberra` | `Канбера` (article: `Канбере`, `Канбери`, `Канберу`, `Канбером`) | `Цанберра` (mangled) | IMPLEMENTED, 5 |
| New Zealand | Wellington | Wellington, Te Whanganui-a-Tara | `Wellington` (gen. `Wellingtona`, loc. `u Wellingtonu`; adj. `velingtonski`) | `Wellington` | `Велингтон` (`Велингтона`, `Велингтону`) | `Wellington` kept Latin (`w`) | IMPLEMENTED, 4 |
| Australia (not capital) | Sydney | Sydney | `Sydney` (no LZMK entry; Jutarnji `u Sydneyju`, tportal `u Sydneyju`, Index, Dnevnik.hr `u Sydneyu`) | `Sydney` | `Сиднеј` (`Сиднеја`, `Сиднеју`) | `Sydney` kept Latin (`y`) | IMPLEMENTED, 6 unconditional oblique + 1 contextual nominative |
| Australia (not capital) | Melbourne | Melbourne | `Melbourne` (no LZMK entry; HRT Glas Hrvatske `u Melbournu`, `-eu` in the URL; Oslobođenje `u Melbourneu`; Telegram `iz Melbournea`) | `Melbourne` | `Мелбурн` (`Мелбурна`, `Мелбурну`) | `Мелбоурне` (mangled) | IMPLEMENTED, 7 (`Melbourne/a/u/om` and `Melbourna/u/om`; `-om`, `-a` derived) |
| India (not capital) | Mumbai | मुंबई | `Mumbai` (LZMK lists only the former name `Bombaj`; HRT `u Mumbaiju`, Kiwi.com `iz Mumbaija`) | `Mumbai` (DW bs `u Mumbaiju`) | `Мумбај` (`Мумбаја`) | `Мумбаи` (mangled) | IMPLEMENTED, 7 |
| China (not capital) | Shanghai | 上海 | `Šangaj` (LZMK, hr.wiki; LZMK notes `Shanghai` in newer sources) | `Šangaj` | `Шангај` | `Шангај` OK; English `Shanghai` stays Latin | not needed |
| China (SAR) | Hong Kong | 香港 | `Hong Kong` (HRT/tportal `u Hong Kongu`); LZMK has no entry | `Hong Kong` | `Хонгконг` (`Хонгконга`, `Хонгконгу`) | `Хонг Конг` (two words); `Hongkong` → `Хонгконг` OK | IMPLEMENTED, 4 |

Totals: 16 entries: 12 capitals (Canberra, Wellington, New Delhi, Jakarta, Dhaka, Hanoi, Taipei, Seoul,
Jerusalem, Tel Aviv, Abu Dhabi, Singapore) and 4 other news cities (Sydney, Melbourne, Mumbai, Hong Kong),
with **82 unconditional + 1 contextual keys**. Twelve rows need nothing (Beijing, Islamabad, Tokyo, Manila,
Tehran, Bangkok, Kuala Lumpur, Pyongyang, Riyadh, Dubai, Doha, Shanghai); the Croatian `Džakarta`, `Daka`,
`Seul`, `Abu Dabi`, `Singapur`, `Tel Aviv` forms inside implemented rows already convert. `Seoul` and `Jakarta`
do need data (Bosnian and Croatian news spell them `Seoul`, `Jakarta`), while Croatian `Seul`, `Džakarta`, `Šangaj`,
`Tokio`, `Peking` are already the Serbian form.

### Russia, Belarus, Ukraine, Moldova (re-check)

No data added. Measured against the working tree for Croatian Latin input: `Moskva/Moskve/Moskvi/Moskvu` →
`Москва/…` OK (Moscow case study above); `Minsk/Minska/Minsku` → `Минск/Минска/Минску` OK; `Kijev` →
`Кијев` OK (LZMK also lists `Kijiv`, which gives `Кијив`; Croatian news print `Kijev`, so it is not mapped);
`Kišinjev/Kišinjeva/Kišinjevu` → `Кишињев/Кишињева/Кишињеву` OK. The diacritic form `Chișinău` and the
ASCII-folded `Chisinau` are kept Latin (not mangled on the current tree), and the English `Kyiv`, `Moscow`
stay Latin; neither is a Croatian form, so nothing is mapped.


## Serbian authority: the RGZ Commission list

Date: 2026-12-02. **Decision (owner):** the Serbian target form of every capital is the one in
the Government commission list **«Имена држава на српском језику»** of the *Комисија за
стандардизацију географских имена Владе Републике Србије*, published by the Republic Geodetic
Authority (РГЗ) in 2025 ([PDF](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%98%D0%BC%D0%B5%D0%BD%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0%20%D0%BD%D0%B0%20%D1%81%D1%80%D0%BF%D1%81%D0%BA%D0%BE%D0%BC%20%D1%98%D0%B5%D0%B7%D0%B8%D0%BA%D1%83.pdf), 195 pages, one state per page, field «главни град»). It
is the official Serbian authority for state names and their capitals; the research behind the
choice, the 195-row capital table and the cross-check with the Ministry of Foreign Affairs pages are in
[`SERBIAN_EXONYM_AUTHORITIES.md`](SERBIAN_EXONYM_AUTHORITIES.md). Citation form used in
`src/capital-exonyms.js` (each entry's `sources`): `RGZ#page=N` (the PDF's page number equals
the printed one).

Rules applied:

1. For the 195 states the list covers, the Serbian form is the list's «главни град» value; where
   the list names two or three capitals each is its own entry (Pretoria, Cape Town, Bloemfontein;
   Abidjan, Yamoussoukro; Cotonou; Lobamba; Sejong; Putrajaya; Valparaíso; The Hague; Tel Aviv;
   Jerusalem; Kotte, Colombo).
2. **Exception: Kazakhstan.** The list still gives Нур-Султан (renamed back to Астана in 2022).
   The target is **Астана**; the converter already writes Astana as `Астана`, so there is no entry
   and no `Нур-Султан` key.
3. Entities outside the list use sr.wikipedia (article title; the case forms attested in its
   article text, else derived): Taiwan (Тајпеј), Kosovo (Приштина), Hong Kong (Хонгконг), the news
   cities (Сиднеј, Мелбурн, Мумбај, Казабланка, Јоханезбург, Абиџан ...), the Cook Islands
   (Аваруа), Niue (Алофи), Western Sahara (Ел Ајун), Somaliland (Харгејса); also
   capitals younger than the list (Ciudad de la Paz, Equatorial Guinea, since January 2026).
4. Case forms: Croatian paradigm from LZMK genitive/locative (accusative and instrumental
   derived); Serbian paradigm from the sr.wikipedia article text where it attests the RGZ
   nominative, otherwise derived from the regular declension. Every entry says in its source
   comment which is which.
5. Every Croatian (LZMK headword and alternates, hr.wikipedia title) and Bosnian (bs.wikipedia
   title) surface form, nominative and oblique cases, was measured with
   `convertText(form, { targetScript: "cyrillic" })`, with `localizeCapitals` true and false, bare
   and inside the sentence `Sastanak je održan u <form> danas.`. A key is added **only** where the
   output differs from the Serbian case form. Unmapped forms behave identically in both
   settings; a mapped form is replaced when `localizeCapitals` is true and kept as written when it is false.
   Accented spellings also get an ASCII-folded key where that output differs (`Yaoundé` and `Yaounde`).

### Switched to RGZ

Serbian forms that the module held before this round (from sr.wikipedia) and that differ from
the list; case forms adjusted.

| Country | Before | RGZ (now) | RGZ page | Case forms now |
|---|---|---|---:|---|
| Mexico | `Мексико Сити` | **`Сијудад Мексико`**, but **owner override: `Мексико Сити` kept** | 185 | `Мексико Сити/Ситија/Ситију/Ситијем` (last word declined) |
| Chile | `Сантијаго де Чиле` | **`Сантјаго`** (second capital `Валпараисо`) | 158 | `Сантјаго/Сантјага/Сантјагу/Сантјагом` |
| Guatemala | `Град Гватемала` | **`Гватемала`** | 177 | `Гватемала/Гватемале/Гватемали/Гватемалу/Гватемалом` |
| Haiti | `Порт о Пренс` | **`Порт-о-Пренс`** | 194 | `-а`, `-у`, `-ом` after the hyphenated name |
| Trinidad and Tobago | `Порт ов Спејн` | **`Порт-ов-Спејн`** | 193 | `-а`, `-у`, `-ом` after the hyphenated name |

**Mexico: owner override of RGZ, `Мексико Сити` kept (colloquial form).** The RGZ list and the
*Pravopis* (t. 287) have `Сијудад Мексико`, while sr.wikipedia, the Ministry of Foreign Affairs
page, the Pravopis index ("према енгл.") and Serbian press use `Мексико Сити`. The owner chose the
colloquial form because it is what readers write and expect; the entry in `src/capital-exonyms.js`
(`Mexico City`) carries `Мексико Сити`, `Мексико Ситија`, `Мексико Ситију`, `Мексико Ситијем`, and
nothing else depends on it. Switching to the RGZ form later means replacing those four values with
`Сијудад Мексико/Мексика/Мексику/Мексиком`. The test `Serbian RGZ forms replace the earlier
sr.wikipedia forms` pins the Mexico override alongside the real RGZ switches.

Rows that were checked and are **unchanged**: `Вадуц` (the MFA page has Вадуз), `Вилњус` (MFA Виљнус),
`Сукре`, `Кастриз`, `Бастер`, `Розо`, `Сент Џонс`, `Сент Џорџиз`, `Брисел`, `Атина`, `Јереван`, `Даблин`,
`Талин`, `Валета`, `Стокхолм`, `Луксембург`, `Андора ла Веља` and every other existing entry
agree with the list. **Nicaragua** (`Манагва`, the sr.wikipedia article title; Wikidata's label and the
converter give `Манагуа`) is new rather than a switch.

### Africa

All African states, plus Western Sahara and Somaliland and the major cities of
`research/generated/capitals-africa.json` (68 rows: Croatian LZMK forms with declension, Bosnian,
Serbian, ambiguity notes; Benin, Burundi, Eswatini, South Africa, Equatorial Guinea and others have
several rows). **46 rows need entries (44 unconditional, 2 contextual), 22 need none.** Current
output is the converter before these entries.

| Country | Capital | Croatian (LZMK; hr.wikipedia and LZMK alternates) | Bosnian (bs.wikipedia) | Serbian target | Current output (Croatian form; localizeCapitals true and false) | Status |
|---|---|---|---|---|---|---|
| Algeria | Algiers | `Alžir` | = | **Алжир** (RGZ p. 49) | `Alžir` → `Алжир` OK | not needed; `Alžir` is also the country; already right |
| Angola | Luanda | `Luanda` | = | **Луанда** (RGZ p. 50) | `Luanda` → `Луанда` OK | not needed; every form already converts to the Serbian one |
| Benin | Porto-Novo | `Porto-Novo` | = | **Порто-Ново** (RGZ p. 51) | `Porto-Novo` → `Порто-Ново` OK | not needed; every form already converts to the Serbian one |
| Benin | Cotonou | `Cotonou` | = | **Котону** (RGZ p. 51) | `Cotonou` → `Цотоноу` | IMPLEMENTED, 4 keys |
| Botswana | Gaborone | `Gaborone` | = | **Габороне** (RGZ p. 52) | `Gaborone` → `Габороне` OK | not needed; every form already converts to the Serbian one |
| Burkina Faso | Ouagadougou | `Ouagadougou` | = | **Вагадугу** (RGZ p. 53) | `Ouagadougou` → `Оуагадоугоу` | IMPLEMENTED, 4 keys |
| Burundi | Gitega | `Gitega` | = | **Гитега** (RGZ p. 54) | `Gitega` → `Гитега` OK | IMPLEMENTED, 1 key; only the dative/locative `Gitegi` (Serbian sibilarisation Гитези) |
| Burundi | Bujumbura | `Bujumbura` | = | **Буџумбура** (sr.wikipedia; not in RGZ) | `Bujumbura` → `Бујумбура` | IMPLEMENTED, 5 keys |
| Cameroon | Yaoundé | `Yaoundé`, `Jaunde` | = | **Јаунде** (RGZ p. 71) | `Yaoundé` → `Yaoundé` (kept Latin)<br>`Jaunde` → `Јаунде` OK | IMPLEMENTED, 8 keys |
| Cape Verde | Praia | `Praia` | = | **Праја** (RGZ p. 70) | `Praia` → `Праиа` | IMPLEMENTED, 5 keys; `Praia` is also the Portuguese noun for beach, but Serbian transliterates it Праја too, so it is unconditional |
| Central African Republic | Bangui | `Bangui` | = | **Банги** (RGZ p. 100) | `Bangui` → `Бангуи` | IMPLEMENTED, 4 keys |
| Chad | N'Djamena | `NʼDjamena` | `N'Djamena` | **Н'Џамена** (RGZ p. 101) | `N'Djamena` → `N'Djamena` (kept Latin) | IMPLEMENTED, 5 keys |
| Comoros | Moroni | `Moroni` | = | **Морони** (RGZ p. 73) | `Moroni` → `Морони` OK | not needed; every form already converts to the Serbian one |
| Democratic Republic of the Congo | Kinshasa | `Kinshasa` | = | **Киншаса** (RGZ p. 60) | `Kinshasa` → `Kinshasa` (kept Latin) | IMPLEMENTED, 5 keys |
| Republic of the Congo | Brazzaville | `Brazzaville` | = | **Бразавил** (RGZ p. 88) | `Brazzaville` → `Браззавилле` | IMPLEMENTED, 4 keys |
| Djibouti | Djibouti | `Džibuti` | `Djibouti` | **Џибути** (RGZ p. 102) | `Džibuti` → `Џибути` OK<br>`Djibouti` → `Дјибоути` | IMPLEMENTED, 4 keys; `Džibuti` (country and city) already right; the hr.wikipedia `Djibouti` is mapped |
| Egypt | Cairo | `Kairo` | = | **Каиро** (RGZ p. 61) | `Kairo` → `Каиро` OK | not needed; every form already converts to the Serbian one |
| Egypt | Alexandria | `Aleksandrija` | = | **Александрија** (sr.wikipedia; not in RGZ) | `Aleksandrija` → `Александрија` OK | not needed; every form already converts to the Serbian one |
| Equatorial Guinea | Ciudad de la Paz | `Ciudad de la Paz` | = | **Сијудад де ла Паз** (sr.wikipedia; not in RGZ) | `Ciudad de la Paz` → `Циудад де ла Паз` | IMPLEMENTED, 4 keys; capital since January 2026, younger than the RGZ list (which has Малабо); sr.wikipedia |
| Equatorial Guinea | Malabo | `Malabo` | = | **Малабо** (RGZ p. 62) | `Malabo` → `Малабо` OK | not needed; RGZ Малабо, already right; now the former capital and largest city |
| Eritrea | Asmara | `Asmara`, `Asmera` | = | **Асмара** (RGZ p. 63) | `Asmara` → `Асмара` OK<br>`Asmera` → `Асмера` | IMPLEMENTED, 5 keys |
| Eswatini | Mbabane | `Mbabane` | = | **Мбабане** (RGZ p. 64) | `Mbabane` → `Мбабане` OK | not needed; every form already converts to the Serbian one |
| Eswatini | Lobamba | `Lobamba` | = | **Лобамба** (RGZ p. 64) | `Lobamba` → `Лобамба` OK | not needed; every form already converts to the Serbian one |
| Ethiopia | Addis Ababa | `Addis Abeba` | `Adis Abeba` | **Адис Абеба** (RGZ p. 65) | `Addis Abeba` → `Аддис Абеба`<br>`Adis Abeba` → `Адис Абеба` OK | IMPLEMENTED, 5 keys |
| Gabon | Libreville | `Libreville` | = | **Либрвил** (RGZ p. 55) | `Libreville` → `Либревилле` | IMPLEMENTED, 4 keys |
| The Gambia | Banjul | `Banjul` | = | **Банџул** (RGZ p. 56) | `Banjul` → `Бањул` | IMPLEMENTED, 4 keys |
| Ghana | Accra | `Accra`, `Akra` | = | **Акра** (RGZ p. 57) | `Accra` → `Аццра`<br>`Akra` → `Акра` OK | IMPLEMENTED, 5 keys |
| Guinea | Conakry | `Conakry` | = | **Конакри** (RGZ p. 58) | `Conakry` → `Conakry` (kept Latin) | IMPLEMENTED, 4 keys |
| Guinea-Bissau | Bissau | `Bissau` | = | **Бисау** (RGZ p. 59) | `Bissau` → `Биссау` | IMPLEMENTED, 4 keys; also the second half of `Guinea-Bissau`; the Serbian country name is Гвинеја Бисау, so the key does no harm |
| Ivory Coast | Yamoussoukro | `Yamoussoukro` | = | **Јамусукро** (RGZ p. 74) | `Yamoussoukro` → `Yamoussoukro` (kept Latin) | IMPLEMENTED, 4 keys |
| Ivory Coast | Abidjan | `Abidjan` | = | **Абиџан** (RGZ p. 74) | `Abidjan` → `Абидјан` | IMPLEMENTED, 4 keys |
| Kenya | Nairobi | `Nairobi` | = | **Најроби** (RGZ p. 72) | `Nairobi` → `Наироби` | IMPLEMENTED, 4 keys |
| Lesotho | Maseru | `Maseru` | = | **Масеру** (RGZ p. 75) | `Maseru` → `Масеру` OK | IMPLEMENTED, 3 keys |
| Liberia | Monrovia | `Monrovia` | = | **Монровија** (RGZ p. 76) | `Monrovia` → `Монровиа` | IMPLEMENTED, 1 key |
| Libya | Tripoli | `Tripoli` | = | **Триполи** (RGZ p. 77) | `Tripoli` → `Триполи` OK | not needed; every form already converts to the Serbian one |
| Madagascar | Antananarivo | `Antananarivo` | = | **Антананариво** (RGZ p. 78) | `Antananarivo` → `Антананариво` OK | not needed; every form already converts to the Serbian one |
| Malawi | Lilongwe | `Lilongwe` | = | **Лилонгве** (RGZ p. 79) | `Lilongwe` → `Lilongwe` (kept Latin) | IMPLEMENTED, 4 keys |
| Mali | Bamako | `Bamako` | = | **Бамако** (RGZ p. 80) | `Bamako` → `Бамако` OK | not needed; every form already converts to the Serbian one |
| Mauritania | Nouakchott | `Nouakchott` | = | **Нуакшот** (RGZ p. 82) | `Nouakchott` → `Nouakchott` (kept Latin) | IMPLEMENTED, 4 keys |
| Mauritius | Port Louis | `Port Louis` | = | **Порт Луис** (RGZ p. 83) | `Port Louis` → `Порт Лоуис` | IMPLEMENTED, 4 keys |
| Morocco | Rabat | `Rabat` | = | **Рабат** (RGZ p. 81) | `Rabat` → `Рабат` OK | not needed; key would collide with the common noun `rabat` (discount) only if it changed; it does not |
| Morocco | Casablanca | `Casablanca` | = | **Казабланка** (sr.wikipedia; not in RGZ) | `Casablanca` → `Цасабланца` | IMPLEMENTED, 5 keys |
| Mozambique | Maputo | `Maputo` | = | **Мапуто** (RGZ p. 84) | `Maputo` → `Мапуто` OK | not needed; every form already converts to the Serbian one |
| Namibia | Windhoek | `Windhoek` | = | **Виндхук** (RGZ p. 85) | `Windhoek` → `Windhoek` (kept Latin) | IMPLEMENTED, 4 keys |
| Niger | Niamey | `Niamey` | = | **Нијамеј** (RGZ p. 86) | `Niamey` → `Niamey` (kept Latin) | IMPLEMENTED, 4 keys |
| Nigeria | Abuja | `Abuja` | = | **Абуџа** (RGZ p. 87) | `Abuja` → `Абуја` | IMPLEMENTED, 5 keys |
| Nigeria | Lagos | `Lagos` | = | **Лагос** (sr.wikipedia; not in RGZ) | `Lagos` → `Лагос` OK | not needed; every form already converts to the Serbian one |
| Rwanda | Kigali | `Kigali` | = | **Кигали** (RGZ p. 89) | `Kigali` → `Кигали` OK | not needed; every form already converts to the Serbian one |
| São Tomé and Príncipe | São Tomé | `São Tomé` | = | **Сао Томе** (RGZ p. 90) | `São Tomé` → `São Tomé` (kept Latin) | IMPLEMENTED, 4 keys |
| Senegal | Dakar | `Dakar` | = | **Дакар** (RGZ p. 92) | `Dakar` → `Дакар` OK | IMPLEMENTED, 3 keys |
| Seychelles | Victoria | `Victoria` | = | **Викторија** (RGZ p. 91) | `Victoria` → `Вицториа` | IMPLEMENTED, 5 contextual keys (`sejšel*`, `seychel*`) |
| Sierra Leone | Freetown | `Freetown` | = | **Фритаун** (RGZ p. 93) | `Freetown` → `Freetown` (kept Latin) | IMPLEMENTED, 4 keys |
| Somalia | Mogadishu | `Mogadiš` | = | **Могадиш** (RGZ p. 94) | `Mogadiš` → `Могадиш` OK | not needed; every form already converts to the Serbian one |
| South Africa | Pretoria | `Pretoria` | = | **Преторија** (RGZ p. 68) | `Pretoria` → `Преториа` | IMPLEMENTED, 1 key |
| South Africa | Cape Town | `Cape Town`, `Kap`, `Kaapstad` | = | **Кејптаун** (RGZ p. 68) | `Cape Town` → `Cape Town` (kept Latin)<br>`Kaapstad` → `Каапстад` | IMPLEMENTED, 8 keys; LZMK short form `Kap` excluded (common word `kap`, drop); hr.wikipedia `Kaapstad` mapped |
| South Africa | Bloemfontein | `Bloemfontein` | = | **Блумфонтејн** (RGZ p. 68) | `Bloemfontein` → `Блоемфонтеин` | IMPLEMENTED, 4 keys |
| South Africa | Johannesburg | `Johannesburg` | = | **Јоханезбург** (sr.wikipedia; not in RGZ) | `Johannesburg` → `Јоханнесбург` | IMPLEMENTED, 4 keys |
| South Sudan | Juba | `Džuba` | `Juba` | **Џуба** (RGZ p. 69) | `Džuba` → `Џуба` OK<br>`Juba` → `Јуба` | IMPLEMENTED, 5 contextual keys (`sudan*`) |
| Sudan | Khartoum | `Kartum`, `Khartoum` | = | **Картум** (RGZ p. 95) | `Kartum` → `Картум` OK<br>`Khartoum` → `Кхартоум` | IMPLEMENTED, 4 keys |
| Tanzania | Dodoma | `Dodoma` | = | **Додома** (RGZ p. 96) | `Dodoma` → `Додома` OK | not needed; every form already converts to the Serbian one |
| Tanzania | Dar es Salaam | `Dar es Salaam`, `Dar-es-Salaam` | = | **Дар ес Салам** (sr.wikipedia; not in RGZ) | `Dar es Salaam` → `Дар ес Салаам`<br>`Dar-es-Salaam` → `Дар-ес-Салаам` | IMPLEMENTED, 8 keys; not an RGZ capital (the RGZ row lists Dodoma only); sr.wikipedia |
| Togo | Lomé | `Lomé` | = | **Ломе** (RGZ p. 97) | `Lomé` → `Lomé` (kept Latin) | IMPLEMENTED, 4 keys |
| Tunisia | Tunis | `Tunis` | = | **Тунис** (RGZ p. 98) | `Tunis` → `Тунис` OK | not needed; `Tunis` is also the country; already right |
| Uganda | Kampala | `Kampala` | = | **Кампала** (RGZ p. 99) | `Kampala` → `Кампала` OK | not needed; every form already converts to the Serbian one |
| Zambia | Lusaka | `Lusaka` | = | **Лусака** (RGZ p. 66) | `Lusaka` → `Лусака` OK | IMPLEMENTED, 1 key; only the dative/locative `Lusaki` (Serbian sibilarisation Лусаци) |
| Zimbabwe | Harare | `Harare` | = | **Хараре** (RGZ p. 67) | `Harare` → `Хараре` OK | not needed; every form already converts to the Serbian one |
| Western Sahara | Laayoune | `Aaiún`, `El Aaiún` | no article | **Ел Ајун** (sr.wikipedia; not in RGZ) | `Aaiún` → `Aaiún` (kept Latin)<br>`El Aaiún` → `El Aaiún` (kept Latin) | IMPLEMENTED, 16 keys |
| Somaliland | Hargeisa | `Hargeisa` | no article | **Харгејса** (sr.wikipedia; not in RGZ) | `Hargeisa` → `Харгеиса` | IMPLEMENTED, 5 keys |

### Asia and Oceania, remaining capitals

The 41 rows of `research/generated/capitals-asia-oceania-rest.json` (the Asian and Oceanian states
and non-UN rows not covered by [Asia and Oceania](#asia-and-oceania) above; Palestine, Yemen and
Sri Lanka have two rows each). **22 rows need entries, 17 need none, 2 are deliberately not mapped.**

| Country | Capital | Croatian (LZMK; hr.wikipedia and LZMK alternates) | Bosnian (bs.wikipedia) | Serbian target | Current output (Croatian form; localizeCapitals true and false) | Status |
|---|---|---|---|---|---|---|
| Afghanistan | Kabul | `Kabul` | = | **Кабул** (RGZ p. 1) | `Kabul` → `Кабул` OK | not needed; every form already converts to the Serbian one |
| Bahrain | Manama | `Manama` | = | **Манама** (RGZ p. 4) | `Manama` → `Манама` OK | not needed; every form already converts to the Serbian one |
| Bhutan | Thimphu | `Thimphu` | = | **Тимпу** (RGZ p. 6) | `Thimphu` → `Thimphu` (kept Latin) | IMPLEMENTED, 4 keys |
| Brunei | Bandar Seri Begawan | `Bandar Seri Begawan` | = | **Бандар Сери Бегаван** (RGZ p. 5) | `Bandar Seri Begawan` → `Bandar Seri Begawan` (kept Latin) | IMPLEMENTED, 4 keys |
| Cambodia | Phnom Penh | `Phnom Penh`, `Pnom Pen` | = | **Пном Пен** (RGZ p. 21) | `Phnom Penh` → `Phnom Penh` (kept Latin)<br>`Pnom Pen` → `Пном Пен` OK | IMPLEMENTED, 4 keys |
| East Timor | Dili | `Dili` | = | **Дили** (RGZ p. 15) | `Dili` → `Дили` OK | not needed; every form already converts to the Serbian one |
| Iraq | Baghdad | `Bagdad` | = | **Багдад** (RGZ p. 13) | `Bagdad` → `Багдад` OK | not needed; every form already converts to the Serbian one |
| Jordan | Amman | `Aman` | `Amman` | **Аман** (RGZ p. 19) | `Aman` → `Аман` OK<br>`Amman` → `Амман` | IMPLEMENTED, 4 keys |
| Kuwait | Kuwait City | `Kuvajt`, `Kuwait` | = | **Кувајт** (RGZ p. 26) | `Kuvajt` → `Кувајт` OK<br>`Kuwait` → `Kuwait` (kept Latin) | IMPLEMENTED, 4 keys; `Kuvajt` (country and city) already right; the hr.wikipedia `Kuwait` is mapped |
| Kyrgyzstan | Bishkek | `Biškek` | = | **Бишкек** (RGZ p. 25) | `Biškek` → `Бишкек` OK | not needed; every form already converts to the Serbian one |
| Laos | Vientiane | `Vientiane` | = | **Вијентијан** (RGZ p. 27) | `Vientiane` → `Виентиане` | IMPLEMENTED, 4 keys |
| Lebanon | Beirut | `Bejrut`, `Beirut` | = | **Бејрут** (RGZ p. 28) | `Bejrut` → `Бејрут` OK<br>`Beirut` → `Беирут` | IMPLEMENTED, 4 keys |
| Maldives | Malé | `Malé` | = | **Мале** (RGZ p. 29) | `Malé` → `Malé` (kept Latin) | IMPLEMENTED, 4 keys; accented form only; unaccented `Male` already converts and is the plural of `mali`, so it is never a key |
| Mongolia | Ulaanbaatar | `Ulan Bator`, `Ulaanbaatar` | = | **Улан Батор** (RGZ p. 32) | `Ulan Bator` → `Улан Батор` OK<br>`Ulaanbaatar` → `Улаанбаатар` | IMPLEMENTED, 4 keys |
| Myanmar | Naypyidaw | `Naypyidaw` | = | **Нејпјидо** (RGZ p. 31) | `Naypyidaw` → `Naypyidaw` (kept Latin) | IMPLEMENTED, 4 keys |
| Nepal | Kathmandu | `Katmandu`, `Kathmandu` | = | **Катманду** (RGZ p. 33) | `Katmandu` → `Катманду` OK<br>`Kathmandu` → `Kathmandu` (kept Latin) | IMPLEMENTED, 4 keys |
| Oman | Muscat | `Maskat`, `Muskat` | = | **Маскат** (RGZ p. 34) | `Maskat` → `Маскат` OK<br>`Muskat` → `Мускат` | IMPLEMENTED, 4 keys |
| Sri Lanka | Sri Jayawardenepura Kotte | `Sri Jayawardenepura Kotte` | = | **Сри Џајаварденепура Коте** (RGZ p. 48) | `Sri Jayawardenepura Kotte` → `Sri Jayawardenepura Kotte` (kept Latin) | IMPLEMENTED, 4 keys |
| Sri Lanka | Colombo | `Kolamba` | `Colombo` | **Коломбо** (RGZ p. 48) | `Kolamba` → `Коламба`<br>`Colombo` → `Цоломбо` | IMPLEMENTED, 9 keys; LZMK `Kolamba` and hr.wikipedia `Colombo`; the Italian surname Colombo is Коломбо in Serbian too |
| Syria | Damascus | `Damask` | = | **Дамаск** (RGZ p. 40) | `Damask` → `Дамаск` OK | not needed; every form already converts to the Serbian one |
| Tajikistan | Dushanbe | `Dušanbe` | = | **Душанбе** (RGZ p. 42) | `Dušanbe` → `Душанбе` OK | not needed; every form already converts to the Serbian one |
| Turkmenistan | Ashgabat | `Ašgabat`, `Ašhabad` | `Aşgabat` | **Ашхабад** (RGZ p. 43) | `Ašgabat` → `Ашгабат`<br>`Ašhabad` → `Ашхабад` OK<br>`Aşgabat` → `Aşgabat` (kept Latin) | IMPLEMENTED, 12 keys |
| Uzbekistan | Tashkent | `Taškent` | = | **Ташкент** (RGZ p. 45) | `Taškent` → `Ташкент` OK | not needed; every form already converts to the Serbian one |
| Yemen | Sanaa | `Sana` | `Sana'a` | **Сана** (RGZ p. 17) | `Sana` → `Сана` OK<br>`Sana'a` → `Sana'a` (kept Latin) | IMPLEMENTED, 5 keys; `Sana` already converts (also a river and a given name: not a key); only the bs.wikipedia `Sana'a` is mapped |
| Yemen | Aden | `Aden` | no article | **Аден** (sr.wikipedia; not in RGZ) | `Aden` → `Аден` OK | not needed; every form already converts to the Serbian one |
| Palestine | Ramallah | `Ramala` | no article | **Рамала** (RGZ p. 36) | `Ramala` → `Рамала` OK | not needed; every form already converts to the Serbian one |
| Palestine | East Jerusalem | `Istočni Jeruzalem` | `Istočni Jerusalem` | **Источни Јерусалим** (sr.wikipedia; not in RGZ) |  | **not mapped**: covered by the Jeruzalem/Jerusalem keys; only the orthographic variant -oga/-og of the adjective differs |
| Fiji | Suva | `Suva` | = | **Сува** (RGZ p. 172) | `Suva` → `Сува` OK | not needed; output already right; the form is the feminine of the adjective `suh`, so it must never become a key |
| Kiribati | South Tarawa | `Tarawa`, `Bairiki` | `Južna Tarawa` | **Јужна Тарава** (sr.wikipedia; not in RGZ) |  | **not mapped**: Bairiki already converts to the RGZ form Баирики; Tarawa and Južna Tarawa name the atoll and its urban council, not the RGZ capital settlement |
| Marshall Islands | Majuro | `Majuro`, `Dalap-Uliga-Darrit` | = | **Маџуро** (RGZ p. 162) | `Majuro` → `Мајуро` | IMPLEMENTED, 4 keys; LZMK alternate `Dalap-Uliga-Darrit` (the islets sharing the capital function) is not mapped |
| Micronesia | Palikir | `Palikir` | = | **Паликир** (RGZ p. 163) | `Palikir` → `Паликир` OK | not needed; every form already converts to the Serbian one |
| Nauru | Yaren | `Yaren` | = | **Јарен** (RGZ p. 164) | `Yaren` → `Yaren` (kept Latin) | IMPLEMENTED, 4 keys |
| Palau | Ngerulmud | `Ngerulmud`, `Melekeok` | = | **Нгерулмуд** (RGZ p. 166) | `Ngerulmud` → `Нгерулмуд` OK | not needed; LZMK alternate `Melekeok` (previous seat) is not mapped |
| Papua New Guinea | Port Moresby | `Port Moresby` | = | **Порт Морсби** (RGZ p. 167) | `Port Moresby` → `Port Moresby` (kept Latin) | IMPLEMENTED, 4 keys |
| Samoa | Apia | `Apia` | = | **Апија** (RGZ p. 168) | `Apia` → `Апиа` | IMPLEMENTED, 1 key |
| Solomon Islands | Honiara | `Honiara` | = | **Хонијара** (RGZ p. 169) | `Honiara` → `Хониара` | IMPLEMENTED, 5 keys |
| Tonga | Nukuʻalofa | `Nukuʻalofa`, `Nuku'alofa` | = | **Нукуалофа** (RGZ p. 170) | `Nukuʻalofa` → `Нукуʻалофа`<br>`Nuku'alofa` → `Nuku'alofa` (kept Latin) | IMPLEMENTED, 10 keys |
| Tuvalu | Funafuti | `Funafuti`, `Vaiaku`, `Fongafale` | = | **Фунафути** (RGZ p. 171) | `Funafuti` → `Фунафути` OK | not needed; LZMK alternates `Vaiaku`, `Fongafale` name the islet/village, not the capital: not mapped |
| Vanuatu | Port Vila | `Port Vila` | = | **Порт Вила** (RGZ p. 160) | `Port Vila` → `Порт Вила` OK | not needed; every form already converts to the Serbian one |
| Cook Islands | Avarua | `Avarua` | = | **Аваруа** (sr.wikipedia; not in RGZ) | `Avarua` → `Аваруа` OK | not needed; every form already converts to the Serbian one |
| Niue | Alofi | `Alofi` | = | **Алофи** (sr.wikipedia; not in RGZ) | `Alofi` → `Алофи` OK | not needed; every form already converts to the Serbian one |

### Further rows: Europe, Americas, Asia

Rows outside the generated files where the RGZ form differs from sr.wikipedia, or where an
hr.wikipedia, LZMK or bs.wikipedia spelling is not converted. Current output measured before the
entry was added.

| Country | Capital | Croatian / Bosnian forms and current output | Serbian target | Status |
|---|---|---|---|---|
| Nicaragua | Managua | `Managua` → `Манагуа` (the sr.wikipedia label, not RGZ) | **Манагва** (RGZ p. 186; also the sr.wikipedia article title) | IMPLEMENTED, 5 keys (`Managua/e/i/u/om`; feminine -ua stem, paradigm derived) |
| Iceland | Reykjavík | LZMK `Rejkjavik` → `Рејкјавик` OK; hr.wikipedia `Reykjavik` and bs.wikipedia `Reykjavík` stay Latin (`y`, `í`) | **Рејкјавик** (RGZ p. 114) | IMPLEMENTED, 8 keys (both spellings × nominative and `-a/-u/-om`) |
| Monaco | Monaco | LZMK `Monako` → `Монако` OK; `Monaco` → `Монацо` | **Монако** (RGZ p. 123) | IMPLEMENTED, 1 key |
| Ukraine | Kyiv | `Kijev` → `Кијев` OK; LZMK second form `Kijiv` → `Кијив` | **Кијев** (RGZ p. 137) | IMPLEMENTED, 4 keys (`Kijiv/a/u/om`); English `Kyiv` not mapped |
| Netherlands | The Hague | `Hag` → `Хаг` OK; LZMK `Haag` → `Хааг`; bs `Den Haag` → `Ден Хааг` | **Хаг** (RGZ p. 140, next to Амстердам) | IMPLEMENTED: `Den Haag/a/u/om` unconditional (4 keys); `Haag/a/u/om` contextual (`nizozem*`, `holand*`, `nederland*`; Haag is also a surname) |
| Panama | Panama City | LZMK `Panama` → `Панама` OK; hr.wikipedia `Panamá` stays Latin; bs `Panama City` stays Latin | **Панама** (RGZ p. 187) | IMPLEMENTED, 1 key (`Panamá`); `Panama City` not mapped (also Florida's city, English form) |
| Colombia | Bogotá | LZMK `Bogota` → `Богота` OK; hr/bs.wikipedia `Bogotá` stays Latin | **Богота** (RGZ p. 153) | IMPLEMENTED, 1 key (`Bogotá`) |
| Chile | Valparaíso | `Valparaíso` stays Latin; unaccented `Valparaiso` → `Валпараисо` OK | **Валпараисо** (RGZ p. 158, second capital) | IMPLEMENTED, 4 keys (`Valparaíso/a/u/om`) |
| South Korea | Sejong | `Sejong` → `Сејонг` | **Сеџонг** (RGZ p. 37, second capital) | IMPLEMENTED, 4 keys (`Sejong/a/u/om`); the Latin spelling is the standard romanisation, no LZMK or hr/bs/sr.wikipedia article found `[INFERENCE]`; also the name of King Sejong |
| Malaysia | Putrajaya | `Putrajaya` stays Latin (`y`) | **Путраџаја** (RGZ p. 30, second capital) | IMPLEMENTED, 5 keys (`Putrajaya/e/i/u/om`; derived) |
| Kazakhstan | Astana | `Astana` → `Астана` OK | **Астана** (exception to RGZ `Нур-Султан`) | not needed; no `Nur-Sultan` key |

All other capitals of the RGZ list in Europe, the Americas and the older Asian rows already
convert to the Serbian form (Croatian or Bosnian standard spelling) and need nothing; see the
measurement tables above (`Cetinje` → `Цетиње`, `Havana` → `Хавана`, `Kingston`, `Santo Domingo`,
`San Salvador`, `Belmopan`, `Peking`, `Tokio`, `Teheran`, `Rijad`, `Pjongjang`, `Kopenhagen`,
`Helsinki`, `Skoplje`, `Beč`, `Praha`/`Prag`, `Kišinjev` ...).

### Where RGZ differs from sr.wikipedia in the new rows

| Capital | RGZ | sr.wikipedia / MFA | Handling |
|---|---|---|---|
| Ouagadougou | `Вагадугу` | `Уагадугу` (MFA too) | RGZ; indeclinable |
| Bissau | `Бисау` | `Бисао` | RGZ; indeclinable |
| Port Louis | `Порт Луис` | `Порт Луј` | RGZ; -s stem derived |
| N'Djamena | `Н'Џамена` | `Нџамена` | RGZ; apostrophe in every spelling |
| Thimphu | `Тимпу` | `Тимбу` | RGZ; hiatus forms `Тимпуа/Тимпуу/Тимпуом` follow the attested `Тимбуа/Тимбуу` |
| Sri Jayawardenepura Kotte | `Сри Џајаварденепура Коте` | `Шри Џајаварденепура Коте` | RGZ spelling kept as printed; the state name stays `Шри Ланка` |
| South Tarawa | `Баирики` | `Јужна Тарава` | `Bairiki` already converts to `Баирики`; `Tarawa`/`Južna Tarawa` not mapped |
| Porto-Novo | `Порто-Ново` | `Порто Ново` | the plain conversion of `Porto-Novo` already gives the RGZ hyphen |

### Exclusions

| Key or row | Reason |
|---|---|
| `Kap` (LZMK short form of Cape Town) | common noun (`кап`, drop); `Cape Town` and hr.wikipedia `Kaapstad` are mapped |
| `Suva`, `Male`, `Sana`, `Rabat`, `Tunis`, `Alžir`, `Džibuti`, `Kuvajt`, `Kairo`, `Lagos`, `Dakar`, `Moroni`, `Aden` | output already right; the first four are common words or names (`suva`, `male`, river and given name `Sana`, `rabat` = discount), the next three are also the country, so none may become a key. Forms inside these rows that do differ are mapped only where unambiguous (`Dakra/Dakru/Dakrom`, `Sana'a`, `Kuwait`, `Djibouti`) |
| `Victoria`, `Juba`, `Haag` | contextual only: Victoria is also British Columbia, an Australian state, Hong Kong, Gozo and a given name (`sejšel*`, `seychel*`); Juba is also a Numidian king and a Somali river (`sudan*`); Haag is a surname |
| `Tarawa`, `Južna Tarawa` | the atoll and its urban council, not the RGZ capital settlement `Баирики` |
| `Bairiki` | already converts to the RGZ form |
| `Vaiaku`, `Fongafale`, `Dalap-Uliga-Darrit`, `Melekeok` | LZMK alternates naming villages, islets or the previous seat, not the capital |
| East Jerusalem (`Istočni Jeruzalem`) | the `Jeruzalem` / `Jerusalem` keys already apply; only the adjective's `-oga` / `-og` spelling differs, which is orthography, not an exonym |
| `Panama City`, `Alexandria`, `Kyiv`, `Beijing`, `Tokyo`, `Tehran`, `Kuwait City` | English spellings that Croatian and Bosnian pages do not print as standard forms (`Panama City` is also Florida's city); the Croatian/Bosnian forms are handled instead |
| `La Habana`, `Chișinău`, `Chisinau`, `Prishtinë`, `Lisboa`, `Wien` ... | native-language spellings, not Croatian or Bosnian forms |
| `Нур-Султан` / `Nur-Sultan` | outdated RGZ value for Kazakhstan; the target is `Астана` |

Sibilarisation-only differences are kept where the Serbian dative is attested: the `Gitega` and
`Lusaka` rows hold just `Gitegi` → `Гитези` and `Lusaki` → `Лусаци` (the Croatian locative keeps
`g`/`k`); `Casablanci` → `Казабланци` is part of the full Casablanca row.

### Totals, before and after

| | Before (Washington, D.C. and Asia rounds) | After (all capitals, RGZ) |
|---|---:|---:|
| Unconditional keys (`LATIN_TO_CYRILLIC`) | 294 | **668** |
| Unconditional entries (`ENTRIES`) | 48 | **124** |
| Contextual keys | 49 | **63** |
| Contextual entries (`CONTEXTUAL`) | 5 | **8** |

New: 44 Africa entries (206 keys), 22 Asian/Oceanian entries (126 keys), 10 Europe/Americas/Asia
rows (37 keys), 5 Guatemala keys; contextual: `Victoria` (5 keys), `Juba` (5), `Haag` (4). The
5 RGZ switches change values only (Guatemala adds its 5 bare-name keys). Of the 68 Africa and 41
Asia/Oceania generated rows, 46 + 22 got entries, 22 + 17 needed none and 2 are not mapped.
Matching cost: the converter takes about 0.65 s for 300 KB of text with 294 keys and with 668 keys alike
(Node, 3 runs each).

### Sources added

- Commission «Имена држава на српском језику», РГЗ, 2025: https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%98%D0%BC%D0%B5%D0%BD%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0%20%D0%BD%D0%B0%20%D1%81%D1%80%D0%BF%D1%81%D0%BA%D0%BE%D0%BC%20%D1%98%D0%B5%D0%B7%D0%B8%D0%BA%D1%83.pdf
- `research/generated/capitals-africa.json`, `research/generated/capitals-asia-oceania-rest.json`
  (LZMK, bs.wikipedia, sr.wikipedia per row; basis flags for derived versus attested case forms).
