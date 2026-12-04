# Serbian authorities for foreign geographic names and world capitals

Question: Croatia has an official exonym registry (LZMK, *Hrvatski egzonimi*,
`egzonimi.lzmk.hr`). Is there an equivalent authoritative Serbian list of
foreign geographic names / world capitals, and which source should Prepiši use
as the Serbian authority for capital names instead of sr.wikipedia?

Review date: **2026-12-02**. Everything below was fetched and read on that day
(PDF text extracted with `pdftotext -layout`; scanned pages read as images; no
OCR). No code or data in the repository was changed by this research.

## Verdict

1. **Yes, there is an official Serbian equivalent for states and their
   capitals, and it is online, free to download and machine-readable.** It is the
   PDF **«Имена држава на српском језику»** of the *Комисија за стандардизацију
   географских имена Владе Републике Србије* (Government of Serbia Commission
   for the Standardization of Geographical Names), published by the Republic
   Geodetic Authority (РГЗ) at
   [rgz.gov.rs → Стандардизација географских имена](https://www.rgz.gov.rs/standardizacija-geografskih-imena).
   195 pages, one per state (apparently the 193 UN members plus the Holy See and
   Palestine), each with a
   standardised short and full name, genitive, locative, adjective, demonyms and a
   **«главни град»** block that gives the Serbian capital name, the capital's
   forms in the state's official languages and in the six UN languages. File
   created 2025-04-14 (PDF metadata). Capitals extracted in
   [the table below](#world-capitals-in-the-rgz-list-195-rows).
2. **It is a list of states and their capitals only.** I found **no**
   published Serbian-language exonym registry of other cities, regions, rivers
   etc. comparable to LZMK's thousands of entries. Beyond the capitals, the
   authority is the orthography (*Pravopis srpskoga jezika*, Matica srpska
   2010, transcription rules roughly §§ 195–228 plus the index), which gives rules
   and a handful of individual names, not a gazetteer.
3. **The list is not flawless.** It still carries **Нур-Султан** for
   Kazakhstan (the capital has been Astana again since 2022), lists several
   states with two or three capitals, and was not covered by any review that I
   could find. The Ministry of Foreign Affairs pages, the second government
   source, agree with it on 161 of 192 comparable capitals and give **Астана**.
4. **Recommendation:** make the РГЗ/Commission list the Serbian authority for
   capital names of the 195 states it covers, cross-check against the 2019
   Government *Zaključak* and the *Pravopis*, and keep sr.wikipedia only as a
   fallback for entities outside the list (Taipei, Pristina, Hong Kong, news
   cities, capitals changed since April 2025) and for recent changes. Details and
   the rows where today's `src/capital-exonyms.js` and sr.wikipedia disagree with
   the list are in [Cross-check](#cross-check-against-srwikipedia-and-srccapital-exonymsjs)
   and [Recommendation](#recommendation).
5. **UNGEGN has nothing Serbian of this kind.** Serbia is absent from the
   UNGEGN toponymic-guidelines index, from the 2025 session's document list, and
   its national-authority contact entry is a 2009-era record (see
   [UNGEGN](#7-ungegn-and-the-east-central-and-south-east-europe-division)).

## Candidate sources at a glance

| # | Source | Issuer | Covers world capitals? | Online / format | Terms | Verdict |
|---|---|---|---|---|---|---|
| 1 | **Имена држава на српском језику** (2025 PDF) | Комисија за стандардизацију географских имена Владе РС, hosted by РГЗ | **Yes**, 195 states, per-state «главни град» block | PDF, 195 pp., text layer, free download | no licence stated; site footer «Сва права задржана» | **Primary** |
| 2 | **Закључак о коришћењу званичних пуних и скраћених назива страних држава…** (05 бр. 93-2522/2019, 14 Mar 2019) | Влада РС, on proposal of the MFA | **Yes**, «Главни град» column; UN members, Holy See, Palestine, plus Cook Islands, Niue, Order of Malta | PDF, 19 pp., **scan only** (no text layer) | binding on state administration (point 1); official act | **Binding legal anchor**, older |
| 3 | **MFA country pages** (mfa.gov.rs, «Билатерална сарадња») | Министарство спољних послова | **Yes**, field «Главни град» on 192 of 194 country pages | 195 HTML pages | © MFA; no licence | Cross-check only; inconsistent spellings |
| 4 | **Правопис српскога језика** (Matica srpska, 2010) | Матица српска; Одбор за стандардизацију српског језика | Partial: rules + index entries | Scanned PDF on archive.org (unauthorised copy); printed book sold by Matica | © Матица српска, reproduction forbidden | **Normative rules**; no capital list |
| 5 | Одбор за стандардизацију српског језика (ossj.rs) | Committee for the Standardization of the Serbian Language | No (decisions on personal names, terms, Expo etc.) | WordPress site | n/a | no list |
| 6 | **Регистар географских имена** («Геоименик») and **Топонимијске смернице Републике Србије** (2023) | РГЗ / Commission | No: domestic features only | Access/TXT/Shapefile (register); PDF (guidelines) | official register | not relevant to exonyms |
| 7 | UNGEGN (unstats.un.org) | United Nations | No Serbian list | HTML / PDF | UN terms | nothing to use |
| 8 | Zavod za udžbenike school atlases, Narodna biblioteka / COBISS authority files, Institut za srpski jezik SANU lexica | various | not found online | print / restricted | © | not usable |
| 9 | sr.wikipedia / Wikidata (current Prepiši source) | community | Yes, all capitals | wiki, CC BY-SA | CC BY-SA 4.0 | fallback only |

## 1. Commission «Имена држава на српском језику» (primary)

- **Issuer:** Комисија за стандардизацију географских имена Владе Републике Србије.
  The Commission is set up by Government decision (consolidated latest decision
  2022-03-10); chair Раде Гољовић (РГЗ); members from the Statistical Office, the Ministry
  of Defence, Ministry of Foreign Affairs, the Serbian Academy's **Institute for the
  Serbian Language (SANU)** and **Geographical Institute «Јован Цвијић»**, the
  University of Belgrade Faculty of Geography, and others. Its mandate (points 2 and 8 of the
  scope on the RGZ page) includes opinions on the spelling, pronunciation and
  use of geographic names in the Serbian language and script.
- **Page:** [rgz.gov.rs/standardizacија-географских-имена](https://www.rgz.gov.rs/standardizacija-geografskih-imena)
  (Cyrillic URL on the same host). Contact on the page: `komisijagi@rgz.gov.rs`.
- **File:** [Имена држава на српском језику.pdf](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%98%D0%BC%D0%B5%D0%BD%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0%20%D0%BD%D0%B0%20%D1%81%D1%80%D0%BF%D1%81%D0%BA%D0%BE%D0%BC%20%D1%98%D0%B5%D0%B7%D0%B8%D0%BA%D1%83.pdf),
  7.1 MB, 195 pages, created in Word 2016 on 2025-04-14, header «Имена држава на
  српском језику / Комисија за стандардизацију географских имена». Printed page numbers equal PDF
  page numbers.
- **Format (one page per state):** country name; ISO 3166-1 alpha-2/alpha-3/numeric and
  internet domain; standardised full and short name; unstandardised alternative and
  former names; genitive and locative of the short name; adjective («ктетик»);
  demonyms (m/f, singular/plural, genitive); names in the state's official
  languages and the six UN languages; year of UN admission; etymology (empty on all
  pages checked); **«главни град»**: the Serbian name, the capital in each official
  language, and in the six UN languages (en, fr, ar, zh, ru, es).
- **Sample entries** (all from the PDF):

  | State (page) | Serbian capital | official-language / UN forms listed on the page |
  |---|---|---|
  | САД (192) | **Вашингтон** | `Washington, D.C.` (en); ru `Вашингтон` |
  | Белгија (106) | **Брисел** | nl `Brussel`, de `Stadt Brüssel`, fr `Bruxelles`, en `Brussels` |
  | Аустралија (159) | **Канбера** | `Canberra`; ru `Канберра` |
  | Боливија (148) | **Сукре, Ла Паз** | es `Sucre, La Paz` |
  | Мексико (185) | **Сијудад Мексико** | es `Ciudad de México`, en `Mexico City` |
  | Чиле (158) | **Сантјаго, Валпараисо** | |
  | Тајван | **not covered** | Taiwan is not a UN member or UN observer; the list has no row |

- **Coverage:** exactly 195 rows (UN members, Holy See, Palestine). No Kosovo, no Taiwan, no territories (Hong Kong, Greenland…).
  12 rows give two or three capitals: Израел (Тел Авив, Јерусалим), Малезија,
  Република Кореја, Шри Ланка, Бенин, Есватини, Јужна Африка, Кот д' Ивоар,
  Холандија, Црна Гора, Боливија, Чиле. Some entries are long or unfamiliar transcriptions (Мјанмар → **Нејпјидо**,
  Шри Ланка → **Сри Џајаварденепура Коте**, Брунеј → **Бандар Сери Бегаван**).
- **Staleness / defects found:**
  - **Казахстан → «Нур-Султан»** (p. 20; English column `Nur-Sultan`). The
    capital was renamed back to Astana in 2022 [INFERENCE from public record, not
    from the list]; the PDF predates or ignores that.
  - Israel is given two capitals («Тел Авив, Јерусалим»), whereas the 2019
    *Закључак* gave only «Јерусалим»; Palestine is given «Рамала»; the Holy See's
    capital is «Ватикан».
  - Qatar's ISO alpha-2 did not extract from the PDF text layer (layout quirk;
    the capital extracted fine).
  - Hyphenation is the Commission's own: `Порт-о-Пренс`, `Порт-ов-Спејн`,
    `Н'Џамена`, `Андора ла Веља`.
- **Accessibility:** direct download with a plain GET, no login. The text layer is good (extracted into 195 clean page blocks
  in one pass). Arabic cells are right-to-left and extract reversed; irrelevant
  to the Serbian column.
- **Licence / terms:** the page and the PDF state no open licence; the site
  footer reads «© 2023. Републички геодетски завод. Сва права задржана.» The list
  is an act of a Government commission. [INFERENCE, not legal advice] Under
  Art. 6 st. 2 of the Serbian Law on Copyright and Related Rights («Службени
  гласник РС» 104/2009 … 66/2019), «службени материјали државних органа и
  органа који обављају јавну функцију» are not copyright works, and single names
  are facts. Prepiši should store only the names (not layout or text), attribute
  the Commission, and not claim endorsement.
- **Binding force:** by the Commission's methodological instruction (Art. 4),
  a standardised geographic name is **mandatory** in official correspondence, school
  textbooks, scientific texts, print and electronic media, maps and signage
  ([Методолошко упутство, 2020, draft](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%9C%D0%B5%D1%82%D0%BE%D0%B4%D0%BE%D0%BB%D0%BE%D1%88%D0%BA%D0%BE%20%D1%83%D0%BF%D1%83%D1%82%D1%81%D1%82%D0%B2%D0%BE%20%D0%B7%D0%B0%20%D1%81%D1%82%D0%B0%D0%BD%D0%B4%D0%B0%D1%80%D0%B4%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%98%D1%83%20%D0%B3%D0%B5%D0%BE%D0%B3%D1%80%D0%B0%D1%84%D1%81%D0%BA%D0%B8%D1%85%20%D0%B8%D0%BC%D0%B5%D0%BD%D0%B0%20%5B%D0%BD%D0%B0%D1%86%D1%80%D1%82%5D.pdf)). That instruction speaks of
  names standardised by the Government decision process; the state-name list is
  the Commission's companion publication and rests on the 2019 Government
  conclusion below. [INFERENCE] Whether the 2025 PDF itself was adopted by a
  Government decision is not stated on the page.

## 2. Government «Закључак» of 14 March 2019

- **Document:** Влада Републике Србије, 05 Број 93-2522/2019, 14. март 2019,
  «Закључак о коришћењу званичних пуних и скраћених назива страних држава на
  српском и енглеском језику», adopted on the proposal of the Ministry of Foreign
  Affairs, forwarded to all ministries (cover note signed by the Secretary General).
  [PDF, 19 pages](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%97%D0%B0%D0%BA%D1%99%D1%83%D1%87%D0%B0%D0%BA%20%D0%BE%20%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%87%D0%BD%D0%B8%D0%BC%20%D0%B8%D0%BC%D0%B5%D0%BD%D0%B8%D0%BC%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0.pdf) on the same RGZ page. Accessibility: free, but a
  **scan with no text layer** (landscape tables). I read pages 1–3, 9, 18 and 19 as images.
- **Operative text:** point 1 obliges all state-administration bodies to use these
  names in mutual and international communication; point 2 *recommends* them
  to other state bodies and organisations. Table columns: English short name,
  English full name, Serbian short name, Serbian full name, ethnic (demonym),
  adjective, **«Главни град»**. Sections: UN member states; non-member
  observers (Holy See, Palestine); «Остали ентитети»: Niue, Cook Islands
  (capital **Аваруа**), Order of Malta (seat in Rome).
- **Rows I verified visually:** Afghanistan **Кабул**; Albania **Тирана**; Algeria
  **Алжир**; Andorra **Андора ла Веља**; Angola **Луанда**; Antigua and Barbuda
  **Сент Џонс**; Argentina **Буенос Ајрес**; Armenia **Јереван**; Australia
  **Канбера**; Guinea-Bissau **Бисау**; Haiti **Порт-о-Пренс**; Honduras
  **Тегусигалпа**; Hungary **Будимпешта**; Iceland **Рејкјавик**; India **Њу Делхи**;
  Iran **Техеран**; Iraq **Багдад**; Ireland **Даблин**; Israel **Јерусалим**
  (the 2025 PDF has «Тел Авив, Јерусалим»); Italy **Рим**; Jamaica **Кингстон**;
  Uruguay **Монтевидео**; Uzbekistan **Ташкент**; Vanuatu **Порт Вила**;
  Venezuela **Каракас**; Viet Nam **Ханој**; Yemen **Сана**; Zambia **Лусака**;
  Zimbabwe **Хараре**. The Holy See and Palestine rows have an **empty** capital cell.
  The rows I looked at agree with the 2025 PDF (apart from the Israel difference).
- **Role:** it is the legal anchor (it binds the administration) but the 2025
  Commission PDF is the richer and later document. Not machine-readable without OCR.
- **Licence:** same reasoning as above (official act of the Government).

## 3. Ministry of Foreign Affairs of Serbia (mfa.gov.rs)

- **Where:** `https://www.mfa.gov.rs/spoljna-politika/bilateralna-saradnja` lists
  195 country pages (194 states and entities incl. Holy See and Palestine, Serbia excluded, plus the Sovereign Order of Malta); each page has
  «Званичан назив» and «Главни град», for example
  [Тајланд](https://www.mfa.gov.rs/spoljna-politika/bilateralna-saradnja/tajland)
  (`Главни град: Бангкок`). There is no downloadable list of countries with
  capitals. I fetched the 195 pages once at 1–2.5 s intervals (robots.txt allows
  it) and parsed the two fields.
- **Coverage:** capital given for 192 of 194 states; absent for **Израел** and
  **Палестина**; the Order of Malta has none; Serbia itself is not on the list.
- **Agreement with the Commission list:** 161 of 192 comparable capitals are identical
  (ignoring case, spaces and hyphens), 31 differ. Of those 31:
  - *Additional qualifiers only:* Вијетнам `Ханој ( Ha Noi)`, Венецуела, Гвајана,
    Колумбија, Суринам (Latin original in brackets), Кирибати (`атол Тарава`),
    Јемен (`Сана, de jure … / Аден, de facto`), Есватини, Јужна Африка.
  - *Fewer capitals:* Малезија, Република Кореја, Шри Ланка (Коломбо),
    Кот д' Ивоар, Холандија, Црна Гора, Боливија (Ла Паз), Чиле, Бенин
    (`Порто Ново`).
  - *True spelling differences:* Оман **Мускат** (list: Маскат); Буркина Фасо
    **Уагадугу** (Вагадугу); Габон **Либревил** (Либрвил); Гвинеја Бисау **Бисао**
    (Бисау); Либерија **Монровиа** (Монровија); Малави **Лилионгве** (Лилонгве);
    Нигер **Ниамеј** (Нијамеј); Чад **Нџамена** (Н'Џамена); Литванија **Виљнус**
    (Вилњус); Лихтенштајн **Вадуз** (Вадуц); Казахстан
    **Астана** (list: Нур-Султан); Гватемала **Гватемала Сити** (Гватемала);
    Мексико **Мексико Сити** (Сијудад Мексико).
  The MFA pages are written by country desk officers and are visibly less normalised
  than the Commission list. Where they agree with it on a capital, that is a useful
  independent check; where they differ the Commission list should win.
- **Licence:** site footer «© Министарство спољних послова Републике Србије»;
  no open licence. Same Art. 6 st. 2 reasoning as above [INFERENCE].
- The MFA also publishes embassy and consulate pages («Амбасаде и конзулати»,
  «Представништва Србије у свету»), which carry the host city but not a separate
  capital list.

## 4. «Правопис српскога језика» (Matica srpska, 2010) and the Committee

- **Issuer:** Матица српска, Нови Сад; text by М. Пешикан, Ј. Јерковић, М. Пижурица;
  the 1993 edition (the one the RGZ guidelines cite) and the revised 2010
  *екавско издање*. The standardisation Committee (**Одбор за стандардизацију
  српског језика**, ossj.rs, founded 1997) is the normative body; the 2010
  text (carried over from 1993) says the Committee, then attached to the SANU
  Institute for the Serbian Language, gives expert help on name transcription.
- **What it contains:** transcription rules for names from English, French,
  Spanish, Japanese, Chinese etc. (§§ 195–228 in the 2010 numbering) and an
  alphabetical index in which place names are flagged «геогр.». It is **not** a
  list of capitals: a plain-text search of my copy found only 65 of the 208
  capital-name strings of the Commission list (multi-capital rows counted
  separately) anywhere in the text, some of them incidentally.
- **Relevant statements found** (scan page numbers of the archive.org PDF):
  - p. 187, § 208: the capital of the USA «остаје с укорењеним обликом
    **Вашингтон**» (George Washington and the city), while the actor Denzel
    Washington should be *Вошингтон*.
  - p. 199, § 218: **Токио** kept «због сувише укорењене навике».
  - p. 202, § 228: **Пекинг** (not «Бејђинг»), Нанкинг, Шангај, Хонгконг kept as rooted.
  - p. 273 (index): «**Брисел**, Брисела (Bruxelles), геогр., т. 506».
  - p. 443 (index): «**Сантјаго**, ближе шпан. изг. него Сантијаго (шп. Santiago), т. 285».
  - p. 448 (index): «**Сијудад Мексико** (шп. Ciudad de México), т. 287»; p. 368:
    «Мексико Сити (према енгл. Mexico City — Град Мексико)».
  These three Spanish forms agree with the Commission list and **disagree with
  sr.wikipedia and with today's `src/capital-exonyms.js`**.
- **Accessibility:** printed book sold by Matica
  ([тврд повез](https://www.maticasrpska.org.rs/pravopis-srpskoga-jezika));
  scans circulate on archive.org and school sites (e.g.
  `archive.org/details/pravopismaticesrpske2010`, 37 MB, OCR-quality text with
  Cyrillic errors). **Licence:** «© Матица српска, Нови Сад, 2010»,
  «прештампавање и умножавање забрањено и у деловима и у целини». Use it as a
  citation and cross-check, not as a bulk data source.
- **Институт за српски језик САНУ** (isj.sanu.ac.rs): lexicographic institution
  (Речник САНУ etc.); I found no published exonym list. Its representative sits on
  the Commission (see source 1). The Matica **Речник српскога језика** (2011,
  1,561 pp.) is a general dictionary, commercial, no geographic name list.

## 5. Odbor za standardizaciju srpskog jezika (ossj.rs)

Publishes decisions and statements («Одлуке и саопштења»), for example on Expo
2027 spelling, the surname *Magyar* and gender-sensitive language. A site
search and the decision index show no list of foreign place names. It could be
asked (via the site) for a ruling on a specific disputed capital, but it is not a
data source.

## 6. РГЗ «Регистар географских имена» («Геоименик») and the toponymic guidelines

- **Register of Geographical Names**
  ([rgz.gov.rs/register-of-geographical-names](https://www.rgz.gov.rs/register-of-geographical-names)):
  «основни и јавни регистар» of toponyms **in use in the Republic of Serbia**
  (settlements, administrative units, buildings, hydrography, relief etc.),
  stored in MS Access, downloadable as `*.txt` and Shapefile. All users in Serbia
  are obliged to use its names. It holds **no foreign exonyms**; it is the
  right source for places in Serbia only. I did not download the register itself
  (Access/TXT/Shapefile); the 2015 ECSEED report says it includes settlements in
  Kosovo and Metohija, which is where a Serbian form of «Приштина» would be
  recorded, if anywhere.
- **Топонимијске смернице Републике Србије**
  ([PDF, 37 pp., 2023](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%A2%D0%BE%D0%BF%D0%BE%D0%BD%D0%B8%D0%BC%D0%B8%D1%98%D1%81%D0%BA%D0%B5%20%D1%81%D0%BC%D0%B5%D1%80%D0%BD%D0%B8%D1%86%D0%B5%20%D0%A0%D0%B5%D0%BF%D1%83%D0%B1%D0%BB%D0%B8%D0%BA%D0%B5%20%D0%A1%D1%80%D0%B1%D0%B8%D1%98%D0%B5.pdf)): the UNGEGN-template guidelines. On foreign
  names it only says that spelling of geographic names «наших и страних» is
  governed by the Pravopis and its handbooks (same document, section on
  orthography), and that existing exonym rules apply at borders. It contains
  no list.
- **Методолошко упутство за стандардизацију географских имена [нацрт]** (2020, 4 pp.,
  [PDF](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%9C%D0%B5%D1%82%D0%BE%D0%B4%D0%BE%D0%BB%D0%BE%D1%88%D0%BA%D0%BE%20%D1%83%D0%BF%D1%83%D1%82%D1%81%D1%82%D0%B2%D0%BE%20%D0%B7%D0%B0%20%D1%81%D1%82%D0%B0%D0%BD%D0%B4%D0%B0%D1%80%D0%B4%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%98%D1%83%20%D0%B3%D0%B5%D0%BE%D0%B3%D1%80%D0%B0%D1%84%D1%81%D0%BA%D0%B8%D1%85%20%D0%B8%D0%BC%D0%B5%D0%BD%D0%B0%20%5B%D0%BD%D0%B0%D1%86%D1%80%D1%82%5D.pdf)): process rules (Art. 4: standardised names are mandatory in
  administration, textbooks, media, maps).
- **data.gov.rs:** the РГЗ organisation page lists 5 datasets (housing
  communities, gender-split property data, address register, licences). None is the
  geographic names register or the state-names list.

## 7. UNGEGN and the East Central and South-East Europe Division

- UNGEGN's **toponymic guidelines index**
  (`unstats.un.org/unsd/ungegn/nna/toponymic`) mentions Croatia and Slovenia but
  has no text match for «Serbia» or «Yugoslavia». The RGZ guidelines PDF is
  Serbian-language only (the 2015 ECSEED report called the draft «approximately
  80% complete», Serbian version only; the PDF on the RGZ site was created in
  May 2023).
- **2025 session** (document list `GEGN.2/2025/INF/2`): reports of Croatia,
  Slovenia, Hungary, Czechia, Slovakia, Romania, Poland, Ukraine and others, but
  **no report of Serbia**.
- **Names authority contact record:** `Contacts_Names _authorities_partial_update-July2026.pdf`
  still shows Serbia with «Founded: 2009», a `@kc.gov.yu` e-mail and 2009 data.
- **East Central and South-East Europe Division (ECSEED) report of Serbia, 2015**
  ([PDF](https://ecseed.zrc-sazu.si/Portals/22/21%20session/Country%20report%20Serbia.pdf)):
  describes the Commission and the register (101,826 toponyms collected), and
  planned the toponymic guidelines; **no exonym list**.
- **UNGEGN Working Group on Exonyms** (`ungegn.zrc-sazu.si`): collects exonym lists
  from members; I found no Serbian submission and no Yugoslav one.

## 8. Items that exist in print or in restricted systems

- **Zavod za udžbenike** school atlases and world atlases (Нови Сад / Београд):
  they print Serbian names per the Pravopis, but no free online list or
  licence. Not usable for bulk extraction.
- **Narodna biblioteka Srbije / COBISS.SR authority files:** COBISS «нормативне
  базе» cover authors, corporate names, titles and subject headings (MARC
  authority records, UNIMARC); access is for member libraries and OPAC. I found
  no public geographic-names authority export. Not usable.
- **Institut za srpski jezik SANU:** no published exonym register found.

## World capitals in the RGZ list (195 rows)

Source: [Имена држава на српском језику](https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%98%D0%BC%D0%B5%D0%BD%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0%20%D0%BD%D0%B0%20%D1%81%D1%80%D0%BF%D1%81%D0%BA%D0%BE%D0%BC%20%D1%98%D0%B5%D0%B7%D0%B8%D0%BA%D1%83.pdf), «главни град → службени
језик Србије → српски». Page = PDF page = printed page number (one state per page).
«English (UN)» is the capital's English form on the same page (UN-language row);
`Nur-Sultan` is the list's own value for Kazakhstan. ISO alpha-2 is from the page
header (Qatar: not extracted, `QA` supplied by hand). «MFA» is the capital on
the state's mfa.gov.rs country page: `=` identical after case, spaces and hyphens
are ignored; otherwise the MFA text verbatim. Two or three capitals are given
exactly as printed.

| # | Country (short name in list) | ISO | Capital, Serbian (Cyrillic) | English (UN) | Page | MFA page capital |
|---:|---|---|---|---|---:|---|
| 1 | Авганистан | AF | Кабул | Kabul | 1 | = |
| 2 | Азербејџан | AZ | Баку | Baku | 2 | = |
| 3 | Бангладеш | BD | Дака | Dhaka | 3 | = |
| 4 | Бахреин | BH | Манама | Manama | 4 | = |
| 5 | Брунеј | BN | Бандар Сери Бегаван | Bandar Seri Begawan | 5 | = |
| 6 | Бутан | BT | Тимпу | Thimphu | 6 | = |
| 7 | Вијетнам | VN | Ханој | Hanoi | 7 | Ханој ( Ha Noi) |
| 8 | Грузија | GE | Тбилиси | Tbilisi | 8 | = |
| 9 | ДНР Кореја | KP | Пјонгјанг | Pyongyang | 9 | = |
| 10 | Израел | IL | Тел Авив, Јерусалим | Tel Aviv, Jerusalem | 10 | — (page gives no capital) |
| 11 | Индија | IN | Њу Делхи | New Delhi | 11 | = |
| 12 | Индонезија | ID | Џакарта | Jakarta | 12 | = |
| 13 | Ирак | IQ | Багдад | Baghdad | 13 | = |
| 14 | Иран | IR | Техеран | Tehran | 14 | = |
| 15 | Источни Тимор | TL | Дили | Dili | 15 | = |
| 16 | Јапан | JP | Токио | Tokyo | 16 | = |
| 17 | Јемен | YE | Сана | Sanaa | 17 | Сана, de jure (под опсадом Хута)/Аден, de facto |
| 18 | Јерменија | AM | Јереван | Yerevan | 18 | = |
| 19 | Јордан | JO | Аман | Amman | 19 | = |
| 20 | Казахстан | KZ | Нур-Султан | Nur-Sultan | 20 | Астана |
| 21 | Камбоџа | KH | Пном Пен | Phnom Penh | 21 | = |
| 22 | Катар | QA | Доха | Doha | 22 | = |
| 23 | Кина | CN | Пекинг | Beijing | 23 | = |
| 24 | Кипар | CY | Никозија | Nicosia | 24 | = |
| 25 | Киргистан | KG | Бишкек | Bishkek | 25 | = |
| 26 | Кувајт | KW | Кувајт | Kuwait | 26 | = |
| 27 | Лаос | LA | Вијентијан | Vientiane | 27 | = |
| 28 | Либан | LB | Бејрут | Beirut | 28 | = |
| 29 | Малдиви | MV | Мале | Male | 29 | = |
| 30 | Малезија | MY | Куала Лумпур, Путраџаја | Kuala Lumpur, Putrajaya | 30 | Куала Лумпур |
| 31 | Мјанмар | MM | Нејпјидо | Naypyidaw | 31 | = |
| 32 | Монголија | MN | Улан Батор | Ulaanbaatar | 32 | = |
| 33 | Непал | NP | Катманду | Kathmandu | 33 | = |
| 34 | Оман | OM | Маскат | Muscat | 34 | Мускат |
| 35 | Пакистан | PK | Исламабад | Islamabad | 35 | = |
| 36 | Палестина | PS | Рамала | Ramallah | 36 | — (page gives no capital) |
| 37 | Република Кореја | KR | Сеул, Сеџонг | Seoul, Sejong | 37 | Сеул |
| 38 | Саудијска Арабија | SA | Ријад | Riyadh | 38 | = |
| 39 | Сингапур | SG | Сингапур | Singapore | 39 | = |
| 40 | Сирија | SY | Дамаск | Damascus | 40 | = |
| 41 | Тајланд | TH | Бангкок | Bangkok | 41 | = |
| 42 | Таџикистан | TJ | Душанбе | Dushanbe | 42 | = |
| 43 | Туркменистан | TM | Ашхабад | Ashgabat | 43 | = |
| 44 | Турска | TR | Анкара | Ankara | 44 | = |
| 45 | Узбекистан | UZ | Ташкент | Tashkent | 45 | = |
| 46 | Уједињени Арапски Емирати | AE | Абу Даби | Abu Dhabi | 46 | = |
| 47 | Филипини | PH | Манила | Manila | 47 | = |
| 48 | Шри Ланка | LK | Сри Џајаварденепура Коте, Коломбо | Sri Jayawardenepura Kotte, Colombo | 48 | Коломбо |
| 49 | Алжир | DZ | Алжир | Algiers | 49 | = |
| 50 | Ангола | AO | Луанда | Luanda | 50 | = |
| 51 | Бенин | BJ | Порто-Ново, Котону | Porto-Novo, Cotonou | 51 | Порто Ново |
| 52 | Боцвана | BW | Габороне | Gaborone | 52 | = |
| 53 | Буркина Фасо | BF | Вагадугу | Ouagadougou | 53 | Уагадугу |
| 54 | Бурунди | BI | Гитега | Gitega | 54 | = |
| 55 | Габон | GA | Либрвил | Libreville | 55 | Либревил |
| 56 | Гамбија | GM | Банџул | Banjul | 56 | = |
| 57 | Гана | GH | Акра | Accra | 57 | = |
| 58 | Гвинеја | GN | Конакри | Conakry | 58 | = |
| 59 | Гвинеја Бисау | GW | Бисау | Bissau | 59 | Бисао |
| 60 | ДР Конго | CD | Киншаса | Kinshasa | 60 | = |
| 61 | Египат | EG | Каиро | Cairo | 61 | = |
| 62 | Екваторијална Гвинеја | GQ | Малабо | Malabo | 62 | = |
| 63 | Еритреја | ER | Асмара | Asmara | 63 | = |
| 64 | Есватини | SZ | Мбабане, Лобамба | Mbabane, Lobamba | 64 | Мбабане (административни центар), Лобамба (законодавно и краљево седиште) |
| 65 | Етиопија | ET | Адис Абеба | Addis Ababa | 65 | = |
| 66 | Замбија | ZM | Лусака | Lusaka | 66 | = |
| 67 | Зимбабве | ZW | Хараре | Harare | 67 | = |
| 68 | Јужна Африка | ZA | Преторија, Блумфонтејн, Кејптаун | Pretoria, Bloemfontein, Cape Town | 68 | Преторија (седиште извршне власти), Кејптаун (седиште законодавне власти), Блоемфонтеин (седиште судске власти) |
| 69 | Јужни Судан | SS | Џуба | Juba | 69 | = |
| 70 | Кабо Верде | CV | Праја | Praia | 70 | = |
| 71 | Камерун | CM | Јаунде | Yaounde | 71 | = |
| 72 | Кенија | KE | Најроби | Nairobi | 72 | = |
| 73 | Комори | KM | Морони | Moroni | 73 | = |
| 74 | Кот д' Ивоар | CI | Јамусукро, Абиџан | Yamoussoukro, Abidjan | 74 | Јамусукро |
| 75 | Лесото | LS | Масеру | Maseru | 75 | = |
| 76 | Либерија | LR | Монровија | Monrovia | 76 | Монровиа |
| 77 | Либија | LY | Триполи | Tripoli | 77 | = |
| 78 | Мадагаскар | MG | Антананариво | Antananarivo | 78 | = |
| 79 | Малави | MW | Лилонгве | Lilongwe | 79 | Лилионгве |
| 80 | Мали | ML | Бамако | Bamako | 80 | = |
| 81 | Мароко | MA | Рабат | Rabat | 81 | = |
| 82 | Мауританија | MR | Нуакшот | Nouakchott | 82 | = |
| 83 | Маурицијус | MU | Порт Луис | Port Louis | 83 | = |
| 84 | Мозамбик | MZ | Мапуто | Maputo | 84 | = |
| 85 | Намибија | NA | Виндхук | Windhoek | 85 | = |
| 86 | Нигер | NE | Нијамеј | Niamey | 86 | Ниамеј |
| 87 | Нигерија | NG | Абуџа | Abuja | 87 | = |
| 88 | Република Конго | CG | Бразавил | Brazzaville | 88 | = |
| 89 | Руанда | RW | Кигали | Kigali | 89 | = |
| 90 | Сао Томе и Принсипе | ST | Сао Томе | Sao Tome | 90 | = |
| 91 | Сејшели | SC | Викторија | Victoria | 91 | = |
| 92 | Сенегал | SN | Дакар | Dakar | 92 | = |
| 93 | Сијера Леоне | SL | Фритаун | Freetown | 93 | = |
| 94 | Сомалија | SO | Могадиш | Mogadishu | 94 | = |
| 95 | Судан | SD | Картум | Khartoum | 95 | = |
| 96 | Танзанија | TZ | Додома | Dodoma, Dar es Salaam | 96 | = |
| 97 | Того | TG | Ломе | Lome | 97 | = |
| 98 | Тунис | TN | Тунис | Tunis | 98 | = |
| 99 | Уганда | UG | Кампала | Kampala | 99 | = |
| 100 | Централноафричка Република | CF | Банги | Bangui | 100 | = |
| 101 | Чад | TD | Н'Џамена | Ndjamena | 101 | Нџамена |
| 102 | Џибути | DJ | Џибути | Djibouti | 102 | = |
| 103 | Албанија | AL | Тирана | Tirana | 103 | = |
| 104 | Андора | AD | Андора ла Веља | Andorra | 104 | = |
| 105 | Аустрија | AT | Беч | Vienna | 105 | = |
| 106 | Белгија | BE | Брисел | Brussels | 106 | = |
| 107 | Белорусија | BY | Минск | Minsk | 107 | = |
| 108 | Босна и Херцеговина | BA | Сарајево | Sarajevo | 108 | = |
| 109 | Бугарска | BG | Софија | Sofia | 109 | = |
| 110 | Грчка | GR | Атина | Athens | 110 | = |
| 111 | Данска | DK | Копенхаген | Kobenhavn | 111 | = |
| 112 | Естонија | EE | Талин | Tallinn | 112 | = |
| 113 | Ирска | IE | Даблин | Dublin | 113 | = |
| 114 | Исланд | IS | Рејкјавик | Reykjavik | 114 | = |
| 115 | Италија | IT | Рим | Rome | 115 | = |
| 116 | Летонија | LV | Рига | Riga | 116 | = |
| 117 | Литванија | LT | Вилњус | Vilnius | 117 | Виљнус |
| 118 | Лихтенштајн | LI | Вадуц | Vaduz | 118 | Вадуз |
| 119 | Луксембург | LU | Луксембург | Luxembourg | 119 | = |
| 120 | Мађарска | HU | Будимпешта | Budapest | 120 | = |
| 121 | Малта | MT | Валета | Valletta | 121 | = |
| 122 | Молдавија | MD | Кишињев | Chisinau | 122 | = |
| 123 | Монако | MC | Монако | Monaco | 123 | = |
| 124 | Немачка | DE | Берлин | Berlin | 124 | = |
| 125 | Норвешка | NO | Осло | Oslo | 125 | = |
| 126 | Пољска | PL | Варшава | Warsaw | 126 | = |
| 127 | Португалија | PT | Лисабон | Lisbon | 127 | = |
| 128 | Румунија | RO | Букурешт | Bucharest | 128 | = |
| 129 | Русија | RU | Москва | Moscow | 129 | = |
| 130 | Сан Марино | SM | Сан Марино | San Marino | 130 | = |
| 131 | Света Столица | VA | Ватикан | Vatican City | 131 | = |
| 132 | Северна Македонија | MK | Скопље | Skopje | 132 | = |
| 133 | Словачка | SK | Братислава | Bratislava | 133 | = |
| 134 | Словенија | SI | Љубљана | Ljubljana | 134 | = |
| 135 | Србија | RS | Београд | Belgrade | 135 | — (not on the MFA list) |
| 136 | Уједињено Краљевство | GB | Лондон | London | 136 | = |
| 137 | Украјина | UA | Кијев | Kiev | 137 | = |
| 138 | Финска | FI | Хелсинки | Helsinki | 138 | = |
| 139 | Француска | FR | Париз | Paris | 139 | = |
| 140 | Холандија | NL | Амстердам, Хаг | Amsterdam, The Hague | 140 | Амстердам |
| 141 | Хрватска | HR | Загреб | Zagreb | 141 | = |
| 142 | Црна Гора | ME | Подгорица, Цетиње | Podgorica, Cetinje | 142 | Подгорица |
| 143 | Чешка | CZ | Праг | Prague | 143 | = |
| 144 | Швајцарска | CH | Берн | Bern | 144 | = |
| 145 | Шведска | SE | Стокхолм | Stockholm | 145 | = |
| 146 | Шпанија | ES | Мадрид | Madrid | 146 | = |
| 147 | Аргентина | AR | Буенос Ајрес | Buenos Aires | 147 | = |
| 148 | Боливија | BO | Сукре, Ла Паз | Sucre, La Paz | 148 | Ла Паз |
| 149 | Бразил | BR | Бразилија | Brasilia | 149 | = |
| 150 | Венецуела | VE | Каракас | Caracas | 150 | Каракас (Caracas) |
| 151 | Гвајана | GY | Џорџтаун | Georgetown | 151 | Џорџтаун (Georgetown) |
| 152 | Еквадор | EC | Кито | Quito | 152 | = |
| 153 | Колумбија | CO | Богота | Bogota | 153 | Богота (Bogotá) |
| 154 | Парагвај | PY | Асунсион | Asuncion | 154 | = |
| 155 | Перу | PE | Лима | Lima | 155 | = |
| 156 | Суринам | SR | Парамарибо | Paramaribo | 156 | Парамарибо (Paramaribo) |
| 157 | Уругвај | UY | Монтевидео | Montevideo | 157 | = |
| 158 | Чиле | CL | Сантјаго, Валпараисо | Santiago, Valparaíso | 158 | Сантјаго |
| 159 | Аустралија | AU | Канбера | Canberra | 159 | = |
| 160 | Вануату | VU | Порт Вила | Port Vila | 160 | = |
| 161 | Кирибати | KI | Баирики | South Tarawa | 161 | Баирики (атол Тарава) |
| 162 | Маршалова Острва | MH | Маџуро | Majuro | 162 | = |
| 163 | Микронезија | FM | Паликир | Palikir | 163 | = |
| 164 | Науру | NR | Јарен | Yaren | 164 | = |
| 165 | Нови Зеланд | NZ | Велингтон | Wellington | 165 | = |
| 166 | Палау | PW | Нгерулмуд | Ngerulmud | 166 | = |
| 167 | Папуа Нова Гвинеја | PG | Порт Морсби | Port Moresby | 167 | = |
| 168 | Самоа | WS | Апија | Apia | 168 | = |
| 169 | Соломонова Острва | SB | Хонијара | Honiara | 169 | = |
| 170 | Тонга | TO | Нукуалофа | Nukualofa | 170 | = |
| 171 | Тувалу | TV | Фунафути | Funafuti | 171 | = |
| 172 | Фиџи | FJ | Сува | Suva | 172 | = |
| 173 | Антигва и Барбуда | AG | Сент Џонс | Saint John's | 173 | = |
| 174 | Барбадос | BB | Бриџтаун | Bridgetown | 174 | = |
| 175 | Бахаме | BS | Насау | Nassau | 175 | = |
| 176 | Белизе | BZ | Белмопан | Belmopan | 176 | = |
| 177 | Гватемала | GT | Гватемала | Guatemala | 177 | Гватемала Сити |
| 178 | Гренада | GD | Сент Џорџиз | Saint George's | 178 | = |
| 179 | Доминика | DM | Розо | Roseau | 179 | = |
| 180 | Доминиканска Република | DO | Санто Доминго | Santo Domingo | 180 | = |
| 181 | Јамајка | JM | Кингстон | Kingston | 181 | = |
| 182 | Канада | CA | Отава | Ottawa | 182 | = |
| 183 | Костарика | CR | Сан Хосе | San Jose | 183 | = |
| 184 | Куба | CU | Хавана | Havana | 184 | = |
| 185 | Мексико | MX | Сијудад Мексико | Mexico City | 185 | Мексико Сити |
| 186 | Никарагва | NI | Манагва | Managua | 186 | = |
| 187 | Панама | PA | Панама | Panama City | 187 | = |
| 188 | Салвадор | SV | Сан Салвадор | San Salvador | 188 | = |
| 189 | Света Луција | LC | Кастриз | Castries | 189 | = |
| 190 | Свети Винсент и Гренадини | VC | Кингстаун | Kingstown | 190 | = |
| 191 | Сент Китс и Невис | KN | Бастер | Basseterre | 191 | = |
| 192 | Сједињене Америчке Државе | US | Вашингтон | Washington, D.C. | 192 | = |
| 193 | Тринидад и Тобаго | TT | Порт-ов-Спејн | Port-of-Spain | 193 | = |
| 194 | Хаити | HT | Порт-о-Пренс | Port-au-Prince | 194 | = |
| 195 | Хондурас | HN | Тегусигалпа | Tegucigalpa | 195 | = |

## Cross-check against sr.wikipedia and `src/capital-exonyms.js`

Compared on 2026-12-02: the 87 Europe and Americas capitals in
`research/CAPITAL_NAMES.md` (sr.wikipedia column, Wikidata `sr` labels) and the
`ENTRIES` in `src/capital-exonyms.js` against the Commission list. They
agree for the great majority (Вашингтон, Брисел, Канбера, Атина, Јереван,
Даблин, Талин, Вилњус, Стокхолм, Валета, Вадуц, Отава, Бразилија,
Буенос Ајрес, Каракас, Кито, Велингтон, Њу Делхи, Џакарта, Дака, Ханој, Сеул,
Абу Даби, Сингапур, Тегусигалпа, Асунсион, Розо, Насау, Бриџтаун, Бастер,
Кастриз, Кингстаун, Сент Џонс, Сан Хосе, …). Differences:

| Country | Commission list (and MFA) | sr.wikipedia (CAPITAL_NAMES.md) | Prepiši `ENTRIES` today | Pravopis 2010 |
|---|---|---|---|---|
| Мексико | **Сијудад Мексико** (MFA: Мексико Сити) | Мексико Сити (article `Мексико`) | Мексико Сити | Сијудад Мексико (т. 287); *Мексико Сити (према енгл.) — Град Мексико* in index |
| Чиле | **Сантјаго**, Валпараисо (MFA: Сантјаго) | Сантијаго де Чиле | Сантијаго де Чиле | Сантјаго (т. 285) |
| Гватемала | **Гватемала** (MFA: Гватемала Сити) | Град Гватемала (article `Гватемала`) | Град Гватемала | n/a |
| Хаити | **Порт-о-Пренс** (also 2019 Закључак) | Порт о Пренс | Порт о Пренс | n/a |
| Тринидад и Тобаго | **Порт-ов-Спејн** | Порт ов Спејн (article: Порт-ов-Спејн) | Порт ов Спејн | n/a |
| Никарагва | **Манагва** | Манагуа | not in `ENTRIES` | n/a |
| Казахстан | **Нур-Султан** (MFA: Астана) | Астана | not in `ENTRIES` | n/a |
| Холандија | Амстердам, **Хаг** | Амстердам | not in `ENTRIES` | n/a |
| Црна Гора | Подгорица, **Цетиње** | Подгорица | not in `ENTRIES` | n/a |
| Боливија | **Сукре, Ла Паз** | Сукре | not in `ENTRIES` | n/a |

(Света Луција: the sr.wikipedia Wikidata label is `Кастри`, the article `Кастриз`;
`ENTRIES` has `Кастриз`, as the list does. Kingstown, Basseterre and Saint John's
agree.) Non-capitals in `ENTRIES` (Сиднеј, Мелбурн, Мумбај, Хонгконг) and **Тајпеј**
(Taiwan) are outside the list. Taipei has no Serbian authority entry anywhere I
searched (not in the Commission list, the 2019 Закључак or the Pravopis); sr.wikipedia
(`Тајпеј`) remains the only source.

## Recommendation

1. **Use the Commission list as the Serbian authority for capitals**, with the
   2019 Government *Закључак* as its legal anchor and the *Pravopis* as the
   normative cross-reference for transcription disputes. Cite the page as
   «Комисија за стандардизацију географских имена, *Имена држава на српском
   језику*, РГЗ, 2025, стр. N».
2. **Data handling:** store the list's names as reviewed static data (never fetch at
   runtime, per the project's privacy rule). Keep the `Page` column as the source
   field; keep multi-capital rows as separate entries; normalise the Commission's
   hyphenation only if the project decides on an orthographic policy (its own
   forms are `Порт-о-Пренс`, `Порт-ов-Спејн`, `Андора ла Веља`).
3. **Override for known defects:** Kazakhstan: use **Астана** (MFA and sr.wikipedia
   agree); the list's «Нур-Султан» is outdated. Re-check the list against the
   MFA pages and the UN member list before each release.
4. **Keep sr.wikipedia as fallback** only for what the list cannot supply: Taipei,
   Pristina, Hong Kong and other news cities, capitals changed after April 2025, and
   non-capital exonyms such as Sydney or Mumbai. Mark those rows as
   «non-authoritative» in the data.
5. **Resolve the six spelling disagreements** in the table above (Мексико, Чиле,
   Гватемала, Хаити, Тринидад и Тобаго, Никарагва) if the owner agrees that the Commission
   list outranks Wikipedia. Mexico and Chile also have Pravopis backing.
   The Pravopis index itself lists **Мексико Сити** next to **Сијудад Мексико**,
   so a policy decision (accept both? prefer the Commission form?) is needed for
   Mexico.
6. **Open questions for the Commission** (`komisijagi@rgz.gov.rs`, 011/7152766 per
   the page): whether the 2025 PDF is adopted by a Government decision,
   whether Astana will replace Нур-Султан, and whether a table (CSV) can be
   supplied. Per the repository's third-party-contact rule, any message needs the
   owner's approval and should ask only for the standard publication terms.

## Method and reproducibility

- Downloaded from the РГЗ page: the 2025 PDF, the 2019 *Закључак*, the guidelines,
  the methodological instruction (`curl`, ordinary GET). The 2025 PDF was parsed
  by page: title = first non-header line; capital = text after `српски` on the
  «службени језик Србије» line, or the line above it when the cell is empty or
  split; English capital = last `енглески … француски … арапски` triple on the
  page. 195 pages gave 195 rows; every row returned a non-empty capital.
- MFA: one `GET` of each of the 195 country pages from the bilateral-cooperation
  index with a 1–2.5 s pause (`robots.txt` has no relevant disallow), fields
  «Званичан назив» and «Главни град» read from the HTML.
- Pravopis: archive.org scan → `pdftotext -layout`; the OCR text has Cyrillic/Latin
  confusions (e.g. `ВашинГШон`); quoted forms were checked in context.
- Not verified: the 2019 *Закључак* beyond the rows named above (scan only, no OCR);
  the licence terms beyond the site footer; whether COBISS.SR exposes geographic
  authority records to the public; whether a newer PDF than 2025-04-14 exists.

## Sources

- РГЗ, Стандардизација географских имена (documents): <https://www.rgz.gov.rs/standardizacija-geografskih-imena>
- РГЗ, Register of Geographical Names: <https://www.rgz.gov.rs/register-of-geographical-names>
- Имена држава на српском језику (2025): https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%98%D0%BC%D0%B5%D0%BD%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0%20%D0%BD%D0%B0%20%D1%81%D1%80%D0%BF%D1%81%D0%BA%D0%BE%D0%BC%20%D1%98%D0%B5%D0%B7%D0%B8%D0%BA%D1%83.pdf
- Закључак о званичним именима држава (2019): https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%97%D0%B0%D0%BA%D1%99%D1%83%D1%87%D0%B0%D0%BA%20%D0%BE%20%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%87%D0%BD%D0%B8%D0%BC%20%D0%B8%D0%BC%D0%B5%D0%BD%D0%B8%D0%BC%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0.pdf
- Топонимијске смернице Републике Србије: https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%A2%D0%BE%D0%BF%D0%BE%D0%BD%D0%B8%D0%BC%D0%B8%D1%98%D1%81%D0%BA%D0%B5%20%D1%81%D0%BC%D0%B5%D1%80%D0%BD%D0%B8%D1%86%D0%B5%20%D0%A0%D0%B5%D0%BF%D1%83%D0%B1%D0%BB%D0%B8%D0%BA%D0%B5%20%D0%A1%D1%80%D0%B1%D0%B8%D1%98%D0%B5.pdf
- Методолошко упутство за стандардизацију географских имена [нацрт], 2020: https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/%D0%9C%D0%B5%D1%82%D0%BE%D0%B4%D0%BE%D0%BB%D0%BE%D1%88%D0%BA%D0%BE%20%D1%83%D0%BF%D1%83%D1%82%D1%81%D1%82%D0%B2%D0%BE%20%D0%B7%D0%B0%20%D1%81%D1%82%D0%B0%D0%BD%D0%B4%D0%B0%D1%80%D0%B4%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%98%D1%83%20%D0%B3%D0%B5%D0%BE%D0%B3%D1%80%D0%B0%D1%84%D1%81%D0%BA%D0%B8%D1%85%20%D0%B8%D0%BC%D0%B5%D0%BD%D0%B0%20%5B%D0%BD%D0%B0%D1%86%D1%80%D1%82%5D.pdf
- MFA bilateral cooperation index: <https://www.mfa.gov.rs/spoljna-politika/bilateralna-saradnja>
- Матица српска, Правопис српскога језика: <https://www.maticasrpska.org.rs/pravopis-srpskoga-jezika>
- Scan used for quotations: <https://dn760003.eu.archive.org/0/items/pravopismaticesrpske2010/Pravopis_Matice_srpske_2010.pdf>
- Одбор за стандардизацију српског језика: <https://www.ossj.rs/>
- UNGEGN toponymic guidelines index: <https://unstats.un.org/unsd/ungegn/nna/toponymic>
- UNGEGN 2025 documents list: <https://unstats.un.org/unsd/ungegn/sessions/4th_session_2025/documents/GEGN.2_2025_INF2_List_of_documents.pdf>
- UNGEGN names-authority contacts (July 2026): <https://unstats.un.org/unsd/ungegn/nna/documents/Contacts_Names%20_authorities_partial_update-July2026.pdf>
- ECSEED report of Serbia (2015): <https://ecseed.zrc-sazu.si/Portals/22/21%20session/Country%20report%20Serbia.pdf>
- Закон о ауторском и сродним правима (чл. 6): <https://pravno-informacioni-sistem.rs/SlGlasnikPortal/eli/rep/sgrs/skupstina/zakon/2009/104/30/reg>
- LZMK Hrvatski egzonimi (the Croatian counterpart): <https://egzonimi.lzmk.hr/>
