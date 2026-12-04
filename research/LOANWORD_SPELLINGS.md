# Loanword spellings (Croatian original spelling -> Serbian Cyrillic)

Croatian (and some Bosnian) text keeps the original English, French or Italian
spelling of many loanwords that Serbian adapts. Converting the Latin letters one
by one gives non-words (`summit` -> суммит, `jazz` -> јазз, `online` -> онлине)
where Serbian prints самит, џез, онлајн. `src/loanword-spellings.js`
(`PrepisiLoanwords`) is a reviewed lookup table the converter applies, as whole
words, when converting Latin to Cyrillic; the original casing is re-applied
(Summit -> Самит, SUMMIT -> САМИТ).

Data: 127 lemmas, 663 surface forms (every entry lists its
lemma and Croatian case forms; `LATIN_TO_CYRILLIC` is their union). Only words
whose converter output was wrong when measured are included. All spellings,
sources and counts are compiled into the extension; nothing is fetched at
runtime. The Rečnik srpskoga jezika check below (first run on archive.org OCR,
re-run on the original PDF) changed 2 lemmas and 5 paradigms and removed none; the
PDF re-run changed no lemma or form.

## Method and evidence

- **Candidates** came from high-frequency Croatian original-spelling loanwords in
  sports, technology, business, music, lifestyle and food. The bundled hrLex data
  (`src/generated/lexicon-pairs.js`) holds only reviewed jat/ijekavian pairs, not
  Croatian loanword forms or frequencies, so it could not be used for ranking;
  Croatian frequency is therefore a judgement, supported by hr.wikipedia
  full-text hit counts gathered during review (not stored here).
- **Serbian form** evidence, in this order: the Serbian Wikipedia (sr.wikipedia.org,
  CC BY-SA 4.0) full-text search for the Cyrillic lemma, whose page count is given
  in the table (a lower bound of use; some counts include homonyms such as
  `рок` or `кеш`); the English Wiktionary Serbo-Croatian entry of the Latin
  spelling where one exists; for фриленсер, the Serbian Tax Administration's
  own portal "Фриленсери"; and the Matica srpska Rečnik srpskoga jezika (2011),
  which has no per-lemma online query but is available as a PDF with a text
  layer and was checked locally (see "RSJ verification"). Pravopis Matice srpske was **not**
  consulted. RSJ is a confirmation and correction source, not a gate: a lemma
  stays whether or not the RSJ attests it, on its earlier evidence (a Wiktionary
  entry, an official page or sr.wikipedia usage); RSJ spellings override the
  earlier forms.
  [INFERENCE] The remaining forms follow regular Serbian paradigms; individual
  declined forms were not looked up one by one.
- **Case forms** use the Croatian endings written after the original spelling
  (`summita`, `summitu`, `summitom`, `summiti`, `summite`, `summitima`;
  `-ovi/-ove/-ova/-ovima` plurals for `chat`, `e-mail`, `show`, ...; feminine
  `pizza/pizze/pizzi/pizzu/pizzom/pizzama`) mapped to the Serbian endings of the
  Serbian lemma. Indeclinable words (online, selfie, ...) have one form; the
  `-ija` paradigm (`rugby`, `derby`, `rally`, `taxi`, `hobby`) adds the `-ja`
  genitive forms RSJ gives (рагби, -ија).
- **Current output** is `convertText(word, {targetScript: "cyrillic"})` before the
  loanword table existed. For words with `w`, `x`, `y` or `q` it is the unchanged
  Latin word. After the change all 663 forms convert to the table value.

## Entries

RSJ = Matica srpska, Rečnik srpskoga jezika (2011), checked with the local PDF index
(see "RSJ verification"); "p." is the printed page of the book. Verdicts: ATTESTED
(headword found), VARIANT (RSJ spells the word differently from the earlier
evidence; the entry follows RSJ and RSJ has exactly this form), "kept: not in RSJ
2011; evidence: ..." (headword not in the dictionary; kept on the earlier evidence
named: Wiktionary entry for the Latin spelling, official Serbian page, at least
1000 sr.wikipedia pages, or sr.wikipedia usage with the page count given).

| Lemma | Croatian form | Current output | Serbian form | RSJ headword as found | RSJ verdict | Source | Forms |
|---|---|---|---|---|---|---|---|
| summit | summit | суммит | самит | not found | kept: not in RSJ 2011; evidence: Wiktionary entry, ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B0%D0%BC%D0%B8%D1%82%22) 3192 pages; [Wiktionary](https://en.wiktionary.org/wiki/samit) | 7 |
| business | business | бусинесс | бизнис | бизнис м (p. 81) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D0%B8%D0%B7%D0%BD%D0%B8%D1%81%22) 1001 pages | 4 |
| management | management | манагемент | менаџмент | not found | kept: not in RSJ 2011; evidence: ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%B5%D0%BD%D0%B0%D1%9F%D0%BC%D0%B5%D0%BD%D1%82%22) 1416 pages | 4 |
| manager | manager | манагер | менаџер | менаџер, -ера и менаџер, -а м (p. 682) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%B5%D0%BD%D0%B0%D1%9F%D0%B5%D1%80%22) 2763 pages; [Wiktionary](https://en.wiktionary.org/wiki/menad%C5%BEer) | 7 |
| rating | rating | ратинг | рејтинг | рејтинг м (p. 1131) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%B5%D1%98%D1%82%D0%B8%D0%BD%D0%B3%22) 991 pages; [Wiktionary](https://en.wiktionary.org/wiki/rejting) | 4 |
| brand | brand | бранд | бренд | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D1%80%D0%B5%D0%BD%D0%B4%22) 899 pages; [Wiktionary](https://en.wiktionary.org/wiki/brend) | 8 |
| cash | cash | цасх | кеш | not found as a headword; cross-reference `уп. кеш` in готовина, p. 205 | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B5%D1%88%22) 615 pages; [Wiktionary](https://en.wiktionary.org/wiki/ke%C5%A1) | 4 |
| briefing | briefing | бриефинг | брифинг | брифинг м (p. 107) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D1%80%D0%B8%D1%84%D0%B8%D0%BD%D0%B3%22) 50 pages | 4 |
| dealer | dealer | деалер | дилер | дилер м (p. 266) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B4%D0%B8%D0%BB%D0%B5%D1%80%22) 200 pages; [Wiktionary](https://en.wiktionary.org/wiki/diler) | 7 |
| voucher | voucher | воуцхер | ваучер | ваучер и ваучер м (p. 125) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B2%D0%B0%D1%83%D1%87%D0%B5%D1%80%22) 218 pages | 7 |
| charter | charter | цхартер | чартер | чартер м (p. 1473) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%87%D0%B0%D1%80%D1%82%D0%B5%D1%80%22) 419 pages; [Wiktionary](https://en.wiktionary.org/wiki/%C4%8Darter) | 7 |
| express | express | express | експрес | експрес¹ м; експрес² прил.; експрес³ прид. непром. (p. 331) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B5%D0%BA%D1%81%D0%BF%D1%80%D0%B5%D1%81%22) 958 pages; [Wiktionary](https://en.wiktionary.org/wiki/ekspres) | 4 |
| expert | expert | expert | експерт | експерт м (p. 330) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B5%D0%BA%D1%81%D0%BF%D0%B5%D1%80%D1%82%22) 309 pages; [Wiktionary](https://en.wiktionary.org/wiki/ekspert) | 7 |
| export | export | export | експорт | експорт м (p. 331) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B5%D0%BA%D1%81%D0%BF%D0%BE%D1%80%D1%82%22) 167 pages; [Wiktionary](https://en.wiktionary.org/wiki/eksport) | 4 |
| extra | extra | extra | екстра | екстра лат. прид. непром. (p. 332) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B5%D0%BA%D1%81%D1%82%D1%80%D0%B0%22) 369 pages | 1 |
| leasing | leasing | леасинг | лизинг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BB%D0%B8%D0%B7%D0%B8%D0%BD%D0%B3%22) 257 pages | 4 |
| outsourcing | outsourcing | оутсоурцинг | аутсорсинг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B0%D1%83%D1%82%D1%81%D0%BE%D1%80%D1%81%D0%B8%D0%BD%D0%B3%22) 255 pages | 4 |
| feedback | feedback | феедбацк | фидбек | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D0%B8%D0%B4%D0%B1%D0%B5%D0%BA%22) 53 pages | 4 |
| deadline | deadline | деадлине | дедлајн | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B4%D0%B5%D0%B4%D0%BB%D0%B0%D1%98%D0%BD%22) 17 pages | 4 |
| coach | coach | цоацх | коуч | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%BE%D1%83%D1%87%22) 57 pages | 4 |
| coaching | coaching | цоацхинг | коучинг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%BE%D1%83%D1%87%D0%B8%D0%BD%D0%B3%22) 25 pages | 4 |
| catering | catering | цатеринг | кетеринг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B5%D1%82%D0%B5%D1%80%D0%B8%D0%BD%D0%B3%22) 378 pages | 4 |
| banner | banner | баннер | банер | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D0%B0%D0%BD%D0%B5%D1%80%22) 779 pages | 7 |
| casting | casting | цастинг | кастинг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B0%D1%81%D1%82%D0%B8%D0%BD%D0%B3%22) 396 pages | 4 |
| mobbing | mobbing | моббинг | мобинг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%BE%D0%B1%D0%B8%D0%BD%D0%B3%22) 398 pages | 4 |
| online | online | онлине | онлајн | not found | kept: not in RSJ 2011; evidence: ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BE%D0%BD%D0%BB%D0%B0%D1%98%D0%BD%22) 3635 pages | 1 |
| e-mail | e-mail | е-маил | имејл | имејл м (мн. -ови) (p. 453) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B8%D0%BC%D0%B5%D1%98%D0%BB%22) 151 pages; [Wiktionary](https://en.wiktionary.org/wiki/imejl) | 8 |
| email | email | емаил | имејл | имејл м (мн. -ови) (p. 453) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B8%D0%BC%D0%B5%D1%98%D0%BB%22) 151 pages; [Wiktionary](https://en.wiktionary.org/wiki/imejl) | 8 |
| mail | mail | маил | мејл | мејл м (мн. -ови) (p. 680) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%B5%D1%98%D0%BB%22) 159 pages | 8 |
| hardware | hardware | hardware | хардвер | хардвер и хардвер м (мн. 0) (p. 1425) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%85%D0%B0%D1%80%D0%B4%D0%B2%D0%B5%D1%80%22) 442 pages; [Wiktionary](https://en.wiktionary.org/wiki/hardver) | 4 |
| software | software | software | софтвер | софтвер и софтвер м (мн. 0) (p. 1229) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%BE%D1%84%D1%82%D0%B2%D0%B5%D1%80%22) 2229 pages; [Wiktionary](https://en.wiktionary.org/wiki/softver) | 4 |
| freelancer | freelancer | фрееланцер | фриленсер | not found | kept: not in RSJ 2011; evidence: official Serbian page | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D1%80%D0%B8%D0%BB%D0%B5%D0%BD%D1%81%D0%B5%D1%80%22) 18 pages; [frilenseri.purs.gov.rs](https://frilenseri.purs.gov.rs/korisne-informacije/o-projektu.html) | 7 |
| hacker | hacker | хацкер | хакер | хакер м (p. 1423) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%85%D0%B0%D0%BA%D0%B5%D1%80%22) 109 pages; [Wiktionary](https://en.wiktionary.org/wiki/haker) | 7 |
| browser | browser | browser | браузер | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D1%80%D0%B0%D1%83%D0%B7%D0%B5%D1%80%22) 27 pages; [Wiktionary](https://en.wiktionary.org/wiki/brauzer) | 7 |
| provider | provider | провидер | провајдер | провајдер м (p. 1039) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D1%80%D0%BE%D0%B2%D0%B0%D1%98%D0%B4%D0%B5%D1%80%22) 92 pages | 7 |
| router | router | роутер | рутер | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D1%83%D1%82%D0%B5%D1%80%22) 92 pages; [Wiktionary](https://en.wiktionary.org/wiki/ruter) | 7 |
| scanner | scanner | сцаннер | скенер | скенер м (p. 1205) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%BA%D0%B5%D0%BD%D0%B5%D1%80%22) 110 pages; [Wiktionary](https://en.wiktionary.org/wiki/skener) | 7 |
| joystick | joystick | joystick | џојстик | џојстик м (p. 1495) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%9F%D0%BE%D1%98%D1%81%D1%82%D0%B8%D0%BA%22) 75 pages; [Wiktionary](https://en.wiktionary.org/wiki/d%C5%BEojstik) | 7 |
| gamer | gamer | гамер | гејмер | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B3%D0%B5%D1%98%D0%BC%D0%B5%D1%80%22) 39 pages; [Wiktionary](https://en.wiktionary.org/wiki/gejmer) | 7 |
| design | design | десигн | дизајн | дизајн м (p. 263) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B4%D0%B8%D0%B7%D0%B0%D1%98%D0%BD%22) 5268 pages; [Wiktionary](https://en.wiktionary.org/wiki/dizajn) | 7 |
| designer | designer | десигнер | дизајнер | дизајнер м (p. 264) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B4%D0%B8%D0%B7%D0%B0%D1%98%D0%BD%D0%B5%D1%80%22) 1747 pages; [Wiktionary](https://en.wiktionary.org/wiki/dizajner) | 7 |
| pixel | pixel | pixel | пиксел | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%B8%D0%BA%D1%81%D0%B5%D0%BB%22) 107 pages; [Wiktionary](https://en.wiktionary.org/wiki/piksel) | 7 |
| flash | flash | фласх | флеш | флеш¹ м; флеш² м (p. 1410) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D0%BB%D0%B5%D1%88%22) 668 pages | 4 |
| fax | fax | fax | факс | факс¹ м (жарг. ‘факултет’); факс² м (в. телефакс) (p. 1400) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D0%B0%D0%BA%D1%81%22) 122 pages; [Wiktionary](https://en.wiktionary.org/wiki/faks) | 8 |
| web | web | web | веб | not found | kept: not in RSJ 2011; evidence: ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B2%D0%B5%D0%B1%22) 398218 pages | 4 |
| offline | offline | оффлине | офлајн | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BE%D1%84%D0%BB%D0%B0%D1%98%D0%BD%22) 90 pages | 1 |
| chat | chat | цхат | чет | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%87%D0%B5%D1%82%22) 843 pages | 8 |
| smartphone | smartphone | смартпхоне | смартфон | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%BC%D0%B0%D1%80%D1%82%D1%84%D0%BE%D0%BD%22) 19 pages | 7 |
| startup | startup | стартуп | стартап | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D1%82%D0%B0%D1%80%D1%82%D0%B0%D0%BF%22) 60 pages | 11 |
| bitcoin | bitcoin | битцоин | биткоин | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D0%B8%D1%82%D0%BA%D0%BE%D0%B8%D0%BD%22) 42 pages | 4 |
| phishing | phishing | пхисхинг | фишинг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D0%B8%D1%88%D0%B8%D0%BD%D0%B3%22) 25 pages | 4 |
| hashtag | hashtag | хасхтаг | хештег | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%85%D0%B5%D1%88%D1%82%D0%B5%D0%B3%22) 32 pages | 8 |
| podcast | podcast | подцаст | подкаст | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%BE%D0%B4%D0%BA%D0%B0%D1%81%D1%82%22) 229 pages | 7 |
| streaming | streaming | стреаминг | стриминг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D1%82%D1%80%D0%B8%D0%BC%D0%B8%D0%BD%D0%B3%22) 903 pages | 4 |
| influencer | influencer | инфлуенцер | инфлуенсер | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B8%D0%BD%D1%84%D0%BB%D1%83%D0%B5%D0%BD%D1%81%D0%B5%D1%80%22) 37 pages | 7 |
| blogger | blogger | блоггер | блогер | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D0%BB%D0%BE%D0%B3%D0%B5%D1%80%22) 83 pages | 7 |
| gaming | gaming | гаминг | гејминг | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B3%D0%B5%D1%98%D0%BC%D0%B8%D0%BD%D0%B3%22) 78 pages | 4 |
| cyber | cyber | cyber | сајбер | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B0%D1%98%D0%B1%D0%B5%D1%80%22) 671 pages | 1 |
| website | website | website | вебсајт | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B2%D0%B5%D0%B1%D1%81%D0%B0%D1%98%D1%82%22) 962 pages | 7 |
| jazz | jazz | јазз | џез | џез м (мн. 0) (p. 1493) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%9F%D0%B5%D0%B7%22) 1895 pages; [Wiktionary](https://en.wiktionary.org/wiki/d%C5%BEez) | 4 |
| rock | rock | роцк | рок | рок м (енгл., музика; уз хомоним рок, рока м ‘термин’) (p. 1148) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%BE%D0%BA%22) 12733 pages; [Wiktionary](https://en.wiktionary.org/wiki/rok) | 4 |
| rocker | rocker | роцкер | рокер | рокер м (p. 1148) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%BE%D0%BA%D0%B5%D1%80%22) 250 pages | 7 |
| blues | blues | блуес | блуз | блуз м (мн. 0) (p. 91) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D0%BB%D1%83%D0%B7%22) 1216 pages; [Wiktionary](https://en.wiktionary.org/wiki/bluz) | 4 |
| single | single | сингле | сингл | сингл м (p. 1197) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B8%D0%BD%D0%B3%D0%BB%22) 3026 pages; [Wiktionary](https://en.wiktionary.org/wiki/singl) | 1 |
| musical | musical | мусицал | мјузикл | мјузикл м (p. 703) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D1%98%D1%83%D0%B7%D0%B8%D0%BA%D0%BB%22) 983 pages; [Wiktionary](https://en.wiktionary.org/wiki/mjuzikl) | 7 |
| thriller | thriller | тхриллер | трилер | трилер и трилер м (p. 1313) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%82%D1%80%D0%B8%D0%BB%D0%B5%D1%80%22) 1383 pages; [Wiktionary](https://en.wiktionary.org/wiki/triler) | 7 |
| show | show | show | шоу | шоу, шоуа м (p. 1517) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%88%D0%BE%D1%83%22) 1995 pages; [Wiktionary](https://en.wiktionary.org/wiki/%C5%A1ou) | 8 |
| live | live | ливе | лајв | not found | kept: not in RSJ 2011; evidence: ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BB%D0%B0%D1%98%D0%B2%22) 2455 pages | 1 |
| selfie | selfie | селфие | селфи | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B5%D0%BB%D1%84%D0%B8%22) 44 pages; [Wiktionary](https://en.wiktionary.org/wiki/selfi) | 1 |
| quiz | quiz | quiz | квиз | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B2%D0%B8%D0%B7%22) 190 pages; [Wiktionary](https://en.wiktionary.org/wiki/kviz) | 8 |
| jackpot | jackpot | јацкпот | џекпот | џекпот м (p. 1493) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%9F%D0%B5%D0%BA%D0%BF%D0%BE%D1%82%22) 23 pages | 8 |
| gay | gay | gay | геј | геј м (p. 178) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B3%D0%B5%D1%98%22) 1858 pages; [Wiktionary](https://en.wiktionary.org/wiki/gej) | 1 |
| sex | sex | sex | секс | секс м (мн. 0) (p. 1188) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B5%D0%BA%D1%81%22) 1913 pages; [Wiktionary](https://en.wiktionary.org/wiki/seks) | 4 |
| sexy | sexy | sexy | секси | not found as a headword; `секси` in a definition, p. 166 | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B5%D0%BA%D1%81%D0%B8%22) 262 pages; [Wiktionary](https://en.wiktionary.org/wiki/seksi) | 1 |
| reggae | reggae | реггае | реге | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%B5%D0%B3%D0%B5%22) 274 pages | 1 |
| remix | remix | remix | ремикс | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%B5%D0%BC%D0%B8%D0%BA%D1%81%22) 495 pages | 4 |
| trailer | trailer | траилер | трејлер | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%82%D1%80%D0%B5%D1%98%D0%BB%D0%B5%D1%80%22) 297 pages | 7 |
| reality | reality | reality | реалити | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%B5%D0%B0%D0%BB%D0%B8%D1%82%D0%B8%22) 10 pages | 1 |
| talk-show | talk-show | талк-show | ток-шоу | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%82%D0%BE%D0%BA-%D1%88%D0%BE%D1%83%22) 181 pages | 8 |
| fitness | fitness | фитнесс | фитнес | фитнес м (p. 1409) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D0%B8%D1%82%D0%BD%D0%B5%D1%81%22) 295 pages | 4 |
| yoga | yoga | yoga | јога | јога ж (p. 495) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%98%D0%BE%D0%B3%D0%B0%22) 664 pages; [Wiktionary](https://en.wiktionary.org/wiki/joga) | 6 |
| jogging | jogging | јоггинг | џогинг | џогинг м (p. 1495) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%9F%D0%BE%D0%B3%D0%B8%D0%BD%D0%B3%22) 24 pages; [Wiktionary](https://en.wiktionary.org/wiki/d%C5%BEoging) | 4 |
| bodybuilding | bodybuilding | bodybuilding | боди-билдинг | боди-билдинг м (p. 94) | VARIANT (was бодибилдинг) | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D0%BE%D0%B4%D0%B8-%D0%B1%D0%B8%D0%BB%D0%B4%D0%B8%D0%BD%D0%B3%22) (бодибилдинг: 53 pages) | 4 |
| rugby | rugby | rugby | рагби | рагби, -ија м (p. 1082) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%B0%D0%B3%D0%B1%D0%B8%22) 3054 pages; [Wiktionary](https://en.wiktionary.org/wiki/ragbi) | 7 |
| squash | squash | squash | сквош | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%BA%D0%B2%D0%BE%D1%88%22) 98 pages; [Wiktionary](https://en.wiktionary.org/wiki/skvo%C5%A1) | 4 |
| derby | derby | derby | дерби | дерби, -ија м (p. 255) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B4%D0%B5%D1%80%D0%B1%D0%B8%22) 965 pages; [Wiktionary](https://en.wiktionary.org/wiki/derbi) | 7 |
| rally | rally | rally | рели | рели, -ија м (p. 1133) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%80%D0%B5%D0%BB%D0%B8%22) 219 pages | 7 |
| playoff | playoff | playoff | плеј-оф | плеј-оф м (p. 919) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%BB%D0%B5%D1%98-%D0%BE%D1%84%22) 1636 pages | 7 |
| play-off | play-off | play-офф | плеј-оф | плеј-оф м (p. 919) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%BB%D0%B5%D1%98-%D0%BE%D1%84%22) 1636 pages | 7 |
| hobby | hobby | hobby | хоби | хоби, -ија м (инстр. -ијем) (p. 1437) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%85%D0%BE%D0%B1%D0%B8%22) 310 pages; [Wiktionary](https://en.wiktionary.org/wiki/hobi) | 7 |
| weekend | weekend | weekend | викенд | викенд м (p. 140) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B2%D0%B8%D0%BA%D0%B5%D0%BD%D0%B4%22) 1028 pages; [Wiktionary](https://en.wiktionary.org/wiki/vikend) | 7 |
| outfit | outfit | оутфит | аутфит | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B0%D1%83%D1%82%D1%84%D0%B8%D1%82%22) 3 pages; [Wiktionary](https://en.wiktionary.org/wiki/autfit) | 8 |
| shopping | shopping | схоппинг | шопинг | шопинг м (p. 1516) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%88%D0%BE%D0%BF%D0%B8%D0%BD%D0%B3%22) 124 pages; [Wiktionary](https://en.wiktionary.org/wiki/%C5%A1oping) | 4 |
| shop | shop | схоп | шоп | шоп¹ м; шоп² оном. (p. 1516) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%88%D0%BE%D0%BF%22) 128 pages | 8 |
| puzzle | puzzle | пуззле | пазл | not found | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%B0%D0%B7%D0%BB%22) 10 pages; [Wiktionary](https://en.wiktionary.org/wiki/pazl) | 4 |
| jeans | jeans | јеанс | џинс | џинс м (мн. 0) (p. 1495) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%9F%D0%B8%D0%BD%D1%81%22) 77 pages; [Wiktionary](https://en.wiktionary.org/wiki/d%C5%BEins) | 4 |
| taxi | taxi | taxi | такси | такси и такси, -ија м (инстр. -ијем) (p. 1275) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%82%D0%B0%D0%BA%D1%81%D0%B8%22) 775 pages; [Wiktionary](https://en.wiktionary.org/wiki/taksi) | 7 |
| mix | mix | mix | микс | not found | kept: not in RSJ 2011; evidence: ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%B8%D0%BA%D1%81%22) 1547 pages | 4 |
| yen | yen | yen | јен | јен и јен м (p. 494) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%98%D0%B5%D0%BD%22) 646 pages; [Wiktionary](https://en.wiktionary.org/wiki/jen) | 4 |
| wellness | wellness | wellness | велнес | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B2%D0%B5%D0%BB%D0%BD%D0%B5%D1%81%22) 64 pages | 4 |
| detox | detox | detox | детокс | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B4%D0%B5%D1%82%D0%BE%D0%BA%D1%81%22) 11 pages | 4 |
| timeout | timeout | тимеоут | тајм-аут | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%82%D0%B0%D1%98%D0%BC-%D0%B0%D1%83%D1%82%22) 37 pages | 7 |
| time-out | time-out | тиме-оут | тајм-аут | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%82%D0%B0%D1%98%D0%BC-%D0%B0%D1%83%D1%82%22) 37 pages | 7 |
| hat-trick | hat-trick | хат-трицк | хет-трик | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%85%D0%B5%D1%82-%D1%82%D1%80%D0%B8%D0%BA%22) 439 pages | 8 |
| party | party | party | парти | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%B0%D1%80%D1%82%D0%B8%22) 135 pages | 1 |
| lifestyle | lifestyle | lifestyle | лајфстајл | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BB%D0%B0%D1%98%D1%84%D1%81%D1%82%D0%B0%D1%98%D0%BB%22) 26 pages | 4 |
| fashion | fashion | фасхион | фешн | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%84%D0%B5%D1%88%D0%BD%22) 27 pages | 4 |
| yuan | yuan | yuan | јуан | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%98%D1%83%D0%B0%D0%BD%22) 573 pages | 4 |
| pizza | pizza | пизза | пица | пица ж (p. 916) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%B8%D1%86%D0%B0%22) 207 pages | 6 |
| pizzeria | pizzeria | пиззериа | пицерија | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%B8%D1%86%D0%B5%D1%80%D0%B8%D1%98%D0%B0%22) 44 pages | 1 |
| pizzerija | pizzerija | пиззерија | пицерија | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BF%D0%B8%D1%86%D0%B5%D1%80%D0%B8%D1%98%D0%B0%22) 44 pages | 6 |
| mozzarella | mozzarella | моззарелла | моцарела | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%BE%D1%86%D0%B0%D1%80%D0%B5%D0%BB%D0%B0%22) 67 pages | 6 |
| carbonara | carbonara | царбонара | карбонара | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B0%D1%80%D0%B1%D0%BE%D0%BD%D0%B0%D1%80%D0%B0%22) 994 pages | 6 |
| latte | latte | латте | лате | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BB%D0%B0%D1%82%D0%B5%22) 57 pages | 1 |
| muffin | muffin | муффин | мафин | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BC%D0%B0%D1%84%D0%B8%D0%BD%22) 16 pages | 7 |
| steak | steak | стеак | стејк | not found | kept: not in RSJ 2011; evidence: sr.wikipedia usage | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D1%82%D0%B5%D1%98%D0%BA%22) 10 pages | 7 |
| cappuccino | cappuccino | цаппуццино | капућино | капућино м (p. 508) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B0%D0%BF%D1%83%D1%9B%D0%B8%D0%BD%D0%BE%22) 34 pages | 1 |
| espresso | espresso | еспрессо | еспресо | еспресо м (p. 343) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B5%D1%81%D0%BF%D1%80%D0%B5%D1%81%D0%BE%22) 101 pages | 1 |
| spaghetti | spaghetti | спагхетти | шпагети | шпагети, -ета м мн. (p. 1517) | VARIANT (was шпагете) | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%88%D0%BF%D0%B0%D0%B3%D0%B5%D1%82%D0%B8%22) (шпагете: 21 pages) | 1 |
| cocktail | cocktail | цоцктаил | коктел | коктел м (p. 536) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%BE%D0%BA%D1%82%D0%B5%D0%BB%22) 343 pages; [Wiktionary](https://en.wiktionary.org/wiki/koktel) | 7 |
| ketchup | ketchup | кетцхуп | кечап | not found as a headword; `(кечап)` in an example, p. 476 | kept: not in RSJ 2011; evidence: Wiktionary entry | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%BA%D0%B5%D1%87%D0%B0%D0%BF%22) 29 pages; [Wiktionary](https://en.wiktionary.org/wiki/ke%C4%8Dap) | 4 |
| grill | grill | грилл | грил | грил м (p. 213) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B3%D1%80%D0%B8%D0%BB%22) 171 pages | 4 |
| brunch | brunch | брунцх | бранч | not found | kept: not in RSJ 2011; evidence: ≥1000 sr.wikipedia pages | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D0%B1%D1%80%D0%B0%D0%BD%D1%87%22) 1418 pages | 4 |
| sandwich | sandwich | sandwich | сендвич | сендвич и сендвич м (p. 1190) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%81%D0%B5%D0%BD%D0%B4%D0%B2%D0%B8%D1%87%22) 286 pages; [Wiktionary](https://en.wiktionary.org/wiki/sendvi%C4%8D) | 7 |
| chef | chef | цхеф | шеф | шеф, -а и шефа м (мн. шефови) (p. 1505) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%88%D0%B5%D1%84%22) 5510 pages; [Wiktionary](https://en.wiktionary.org/wiki/%C5%A1ef) | 8 |
| yoghurt | yoghurt | yoghurt | јогурт | јогурт м (p. 495) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%98%D0%BE%D0%B3%D1%83%D1%80%D1%82%22) 181 pages; [Wiktionary](https://en.wiktionary.org/wiki/jogurt) | 7 |
| yogurt | yogurt | yogurt | јогурт | јогурт м (p. 495) | ATTESTED | [sr.wikipedia](https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=%22%D1%98%D0%BE%D0%B3%D1%83%D1%80%D1%82%22) 181 pages; [Wiktionary](https://en.wiktionary.org/wiki/jogurt) | 7 |

## RSJ verification

Source: Matica srpska, *Rečnik srpskoga jezika* (ed. Miroslav Nikolić, 2011), the
PDF (1530 pages, Adobe ClearScan text layer) copied once to
`research/cache/rsj2011/rsj2011.pdf` (git-ignored, not committed, not shipped) and
indexed with `scripts/rsj-index.py` (`build`, then
`query <word> [--prefix] [--fulltext] [--raw]`). The script contains no dictionary
data; the extension contains only spelling facts (headwords, gender, genitive), no
dictionary text. An earlier run of this check used the archive.org OCR (EPUB and
DjVu text, about 19% accurate); this table replaces it. `build --source djvu|epub`
still builds the old OCR index for comparison.

The PDF text layer is much better than the OCR. Roman-font text (headwords,
`-а, -о`, gender and language tags) is read almost exactly; the only systematic
errors in headwords are Latin `m` for `ш` (`mеф` = шеф, `mопинг` = шопинг, in the
whole ш section) and stray `:` from stress marks, both repaired in the index. The
italic text (definitions) uses a broken glyph mapping (т and ш both arrive as
ш, п as й, д as g, г as `"i`, ј/љ/њ as ЈЬ/НJ, Latin look-alikes for н, о, и, у) that
the index repairs only best-effort into a separate column (`text_fixed`, raw text
kept); no verdict below rests on repaired italic text. Entries are split by the
dictionary's own layout (columns re-assembled from the line boxes, an entry starts
at a line indented against its column): **76,864 rows** in the final index (headwords plus `и`-variants and parenthesised
variants; 71,014 distinct normalised headwords), pages 2-1528, with an FTS5 table.
An exact normalised headword hit is strong evidence. A miss is now also strong
evidence of absence, because headwords are read exactly; every absent lemma was
double-checked three ways: the raw pdftotext text was searched for the word as a
standalone token (no hit for 62 of the 66; the four with hits are not headwords:
`кеш` is cross-referenced as `уп. кеш` in готовина, p. 205; `кечап` appears in an
example, p. 476; `секси` in a definition, p. 166; the 10 `чет` hits are the
glyph-garbled genitive `чега`), the alphabetical neighbours of each absent
headword were listed, and a close-match search (difflib 0.8) over all headwords
was run without finding a variant spelling.

Spot checks (printed pages): `инјекција ж лат. мед.` (p. 457), `џез м (мн. 0) енгл.
муз.` (p. 1493), `менаџер, -ера и менаџер, -а м енгл.` (p. 682), `поджупан, -а и
поджупан, -ана м` (p. 934), `хоби, -ија м (инстр. -ијем) енгл.` (p. 1437) are exact;
`шпагети, -ета м мн.` (p. 1517), `шеф, -а и шефа м` (p. 1505) and `шоп¹ м`
(p. 1516) are in the ш section, where the headword needs the `m` -> `ш` fix.
Absent in every spelling:
`самит` (neighbours самирати, самица, самичар, no gap), `оджалити` (neighbours
одживети, одзвањати), `Танјуг` (neighbours тап, тапа-тапа) and `чет` (neighbours
честоћа, чета; the RSJ has no чет/чат headword). Note: `самит`, `Танјуг` and
`оджалити` were absent in the OCR run as well; nothing changed for them.

**Verdicts over the 127 rows:** 59 ATTESTED, 2 VARIANT (шпагети, боди-билдинг:
the earlier evidence had `шпагете` and `бодибилдинг`; RSJ has exactly the current
forms), 66 ABSENT (OCR run: 56, 2, 69). All 127 lemmas are kept (663 surface
forms), the 66 ABSENT ones on their earlier evidence.

**Verdict changes against the OCR run:** three ABSENT rows are now ATTESTED:
`шоу, шоуа м енгл.` (p. 1517), `геј м енгл. хомосексуалац` (p. 178) and
`џогинг м енгл.` (p. 1495). No row moved from ATTESTED to ABSENT. The OCR headword
annotations (`џбз`, `хдби`, `шодп`) disappeared; `менаџер, -евра` in the OCR run
was `менаџер, -ера`. No lemma or form changed: RSJ confirms every spelling,
gender and genitive already in `src/loanword-spellings.js` (the re-check of the
paradigms compared each attested row with the table: `-ови` plurals `имејл`,
`мејл`, `шеф`; no plural for `џез`, `блуз`, `секс`, `џинс`, `хардвер`,
`софтвер`; `-ија` genitive for `рагби`, `дерби`, `рели`, `такси`, `хоби`;
`шоу, шоуа`; `шпагети, -ета м мн.`).

**Changed lemmas** (made on the OCR run, unchanged by the PDF run)

- spaghetti: `шпагете` -> `шпагети` (RSJ: `шпагети, -ета м мн.`).
- bodybuilding: `бодибилдинг` -> `боди-билдинг` (RSJ: `боди-билдинг м`).
- Paradigm: RSJ gives the genitive `-ија` for `рагби`, `дерби`, `рели`, `такси`
  and `хоби`; these five were indeclinable rows, they now use paradigm `ija`
  (`rugbyja, rugbyju, rugbyjem, rugbyji, rugbyje, rugbyjima` -> `рагбија, ...`;
  30 new forms). The other attested lemmas already agree with RSJ on gender and
  plural (`имејл`, `мејл`, `шеф`: plural -ови; `хардвер`, `софтвер`, `блуз`, `секс`,
  `џинс`, `џез`: no plural). `сингл`, `капућино` and `еспресо` are declinable
  in RSJ but stay indeclinable rows: the Croatian text prints the original spelling
  without Croatian case endings, and the adapted forms already convert correctly.

**RSJ is a confirmation and correction source, not a gate.** A lemma absent from
RSJ 2011 is not removed: the dictionary predates many of these words (онлајн,
хештег, подкаст, стриминг, смартфон, ...), and the dictionary has no entry for
them. ABSENT therefore only means "no
dictionary confirmation"; the lemma stays on the earlier evidence (sr.wikipedia
usage, a Wiktionary Serbo-Croatian entry for the Latin spelling, or an official
Serbian page). RSJ is applied where it does speak: ATTESTED rows confirm the
form, VARIANT rows correct it (шпагети, боди-билдинг, the `-ија` paradigm).

A first version of this check dropped 45 ABSENT lemmas that had only sr.wikipedia
usage (10 to 994 pages each): leasing, outsourcing, feedback, deadline, coach,
coaching, catering, banner, casting, mobbing, offline, chat, smartphone, startup,
bitcoin, phishing, hashtag, podcast, streaming, influencer, blogger, gaming,
cyber, website, reggae, remix, trailer, reality, talk-show, wellness, detox,
timeout, time-out, hat-trick, party, lifestyle, fashion, yuan, pizzeria,
pizzerija, mozzarella, carbonara, latte, muffin, steak. Absence from RSJ was the
wrong criterion: dropping them made the output worse again (`chat` -> цхат,
`leasing` -> леасинг). All 45 are restored with their full paradigms and appear
in the table above with the same "kept" verdict and their sr.wikipedia page
counts; none has a Wiktionary entry or official page recorded.

**Source quality.** The earlier run's caveat (OCR at about 19% accuracy, so
"not found" was weak evidence) no longer applies: the PDF text layer gives exact
headwords, so "not found" is real absence from RSJ 2011. RSJ is still used only to
confirm and correct, never to remove: absence reflects the 2011 date of the
dictionary and Serbian usage afterwards, not an error in the lemma.

## Rejected candidates

| Candidate | Reason |
|---|---|
| cashback, branding, rebranding, dumping, outlet, know-how, newsletter, teambuilding, check-in | Serbian forms (кешбек, брендинг, ребрендинг, дампинг, аутлет, ноу-хау, њузлетер, тимбилдинг, чек-ин) are plausible but had fewer than 10 Serbian Wikipedia pages and no Wiktionary or official page, so they are not verified. |
| chip, chips | Croatian standard spelling is already adapted (`čip`, `čips`); the original spelling is rare. |
| cup, league, team | Part of proper names (Davis Cup, Premier League, Team Croatia); a lookup would change names. |
| country, disco, image | Ordinary English words in Croatian text or ambiguous senses (country music vs. country, English "image" = slika). |
| index | Site and brand name (index.hr). |
| look | Serbian `лук` is the ordinary word for onion. |
| meeting | Serbian `митинг` means a political rally; the business sense is `састанак`. |
| penalty | Serbian uses `пенал` / `једанаестерац`, not an adapted spelling of the English word. |
| match | Croatian already writes `meč`; the original spelling is a rare quotation. |
| playlist | Grammatical gender differs by writer (playlist m. / playlista f.), so no single Serbian paradigm. |
| workshop, wi-fi, twitter, tweet, download, upload, update | No settled single Serbian Cyrillic form (радионица, ажурирање, ...) or brand names (Twitter, Wi-Fi). |
| boutique, hooligan, sheriff, scooter, offside, handicap, yacht, airbag, cheesecake, pancake, smoothie, macchiato, make-up, stand-up, dribbling, boom, trader, gadget | The Croatian text normally uses the adapted spelling (butik, huligan, šerif, skuter, ofsajd, hendikep, jahta, ...) or the Serbian form is not settled; left for a later review. |
| laptop, marketing, holding, hit, fan, trend, blog, vlog, tablet, internet, event, sprint, sponsor, hamburger, hip-hop, pop, punk, metal, soul, rap, folk, spa, pilates, monitor, printer, server, link, spam, burger, sushi, tiramisu | Already convert to the established Serbian Cyrillic form; nothing to add. |
| New York | A place name (Њујорк), not a loanword; belongs with the place-name data. |

## RSJ check of digraph exceptions

`separatedDigraphIndexes` in `src/converter.js` keeps n+j and d+ž apart (instead of
њ and џ) in prefix + stem words. Re-run on the PDF index: every headword (and,
separately, every purely Cyrillic token of the whole text layer) was transliterated
to Latin and tested against each pattern; a "merged" hit would be a word where RSJ
prints њ/џ at the position the converter keeps separate. **There are no
mismatches in either list: RSJ never writes the merged letter where an exception
separates.** Patterns RSJ attests (separate н+ј / д+ж), with the words found and
their printed pages:

| Pattern | RSJ attests |
|---|---|
| injek | инјекција, инјекцијски (p. 457) |
| konjug | конјугација, конјугацијски, конјугациони, конјугирати (p. 548) |
| konjunk | конјункција, конјунктура, конјунктив, конјунктивитис, конјунктуран (p. 548) |
| konjuk | конјуктивитис (p. 548, variant spelling of конјунктивитис) |
| ^anjon | анјон, -она м физ. (p. 34) |
| vanjezi | ванјезичким (in the entry прагматика, p. 980) |
| nadživ | надживети, надживјети, надживљавати (p. 746) |
| odživ | одживети, одживјети (p. 843) |
| podžanr | поджанр (p. 934) |
| predživot | предживот (p. 991) |
| ^nadž(nj\|anj\|e[tol]\|up\|dr) | наджњети, наджњевати, наджети, наджупник (p. 746) |
| ^podž(up\|dr\|...) | поджупан, -а и поджупан, -ана м (p. 934) |
| ^predž(el\|etv) | преджетвени (p. 991) |

`анјон` is new against the OCR run (the OCR scan had neither анјон nor анион; the
PDF has анјон and still no анион), so `^anjon` now has RSJ evidence.

Patterns with no RSJ evidence either way (the word is not in the dictionary in
either spelling, so the exception rests on its other cited sources):
**injunk** (инјункција), **konjekt** (конјектура), **^tanjug** (Танјуг, a proper
name), **šenjang** (Шенјанг), **^andžej** (name), **^odž(al\|el\|vali)** (оджалити
and the whole оджал-/оджел- family: RSJ has no such word), the **^podž** stems
поджарити and подждрелни, and **^predž** преджелудац (RSJ has желудац but no
преджелудац). These are not contradicted by RSJ; if the owner wants only
RSJ-attested exceptions the candidates to drop are the patterns and stems listed
there. Anchoring in the code is consistent with RSJ for the protected digraph
words: RSJ prints `наџак` (nadžak, p. 791) with the merged letter; no RSJ word was
found that the anchored prefixes wrongly split.
