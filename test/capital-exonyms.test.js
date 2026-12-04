"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const exonyms = require("../src/capital-exonyms.js");
const converter = require("../src/converter.js");

const cyrillic = (text, extra = {}) =>
  converter.convertText(text, { targetScript: "cyrillic", targetDialect: "original", ...extra });
const allEntries = [...exonyms.ENTRIES, ...exonyms.CONTEXTUAL];

test("exposes frozen unconditional and contextual tables", () => {
  assert.ok(Object.isFrozen(exonyms.LATIN_TO_CYRILLIC));
  assert.ok(Object.isFrozen(exonyms.ENTRIES));
  assert.ok(Object.isFrozen(exonyms.CONTEXTUAL));
  assert.ok(exonyms.ENTRIES.length > 0);
  assert.ok(exonyms.CONTEXTUAL.length > 0);
  for (const entry of allEntries) {
    assert.ok(entry.capital && entry.country && entry.serbianCyrillic, entry.capital);
    assert.ok(entry.sources.length > 0 && entry.sources.every((url) => /^https?:\/\//.test(url)), entry.capital);
    assert.ok(entry.forms.length > 0, entry.capital);
  }
});

test("LATIN_TO_CYRILLIC is exactly the union of the ENTRIES forms", () => {
  const fromEntries = new Map(exonyms.ENTRIES.flatMap((entry) => entry.forms));
  assert.deepEqual(
    Object.entries(exonyms.LATIN_TO_CYRILLIC).sort(),
    Array.from(fromEntries).sort()
  );
});

test("no Latin key appears twice, within or across the two tables", () => {
  const seen = new Map();
  for (const entry of allEntries) {
    for (const [latin] of entry.forms) {
      assert.ok(!seen.has(latin), `${latin} is in both ${seen.get(latin)} and ${entry.capital}`);
      seen.set(latin, entry.capital);
    }
  }
});

test("every Cyrillic value is non-empty and contains no Latin letters", () => {
  for (const entry of allEntries) {
    assert.doesNotMatch(entry.serbianCyrillic, /\p{Script=Latin}/u, entry.capital);
    for (const [latin, cyr] of entry.forms) {
      assert.ok(cyr.length > 0, latin);
      assert.doesNotMatch(cyr, /\p{Script=Latin}/u, `${latin} -> ${cyr}`);
      assert.match(latin, /\p{Script=Latin}/u, latin);
    }
  }
});

test("contextual entries carry lowercase single-word Latin stems", () => {
  for (const entry of exonyms.CONTEXTUAL) {
    assert.ok(entry.context.length > 0, entry.capital);
    for (const stem of entry.context) assert.match(stem, /^[a-zčćđšž]+$/, `${entry.capital}: ${stem}`);
  }
});

test("Saint/St. possessives are keyed in every apostrophe spelling", () => {
  for (const mark of ["'", "\u2019", "\u02BC"]) {
    for (const prefix of ["Saint", "St."]) {
      assert.equal(exonyms.LATIN_TO_CYRILLIC[`${prefix} John${mark}s`], "Сент Џонс");
      assert.equal(exonyms.LATIN_TO_CYRILLIC[`${prefix} John${mark}su`], "Сент Џонсу");
    }
  }
});

test("Asian and Oceanian capitals become the Serbian form", () => {
  assert.equal(cyrillic("Canberra je glavni grad."), "Канбера је главни град.");
  assert.equal(cyrillic("Sastanak u Canberri."), "Састанак у Канбери.");
  assert.equal(cyrillic("Taipei je glavni grad."), "Тајпеј је главни град.");
  assert.equal(cyrillic("Vijesti iz Taipeija."), "Вијести из Тајпеја.");
  assert.equal(cyrillic("Sastanak u Hanoiju."), "Састанак у Ханоју.");
  assert.equal(cyrillic("Pregovori u Abu Dhabiju."), "Преговори у Абу Дабију.");
  assert.equal(cyrillic("U New Delhiju je vruće."), "У Њу Делхију је вруће.");
  assert.equal(cyrillic("Hong Kong i Hong Konga."), "Хонгконг и Хонгконга.");
  assert.equal(cyrillic("U Seoulu i Jeruzalemu."), "У Сеулу и Јерусалиму.");
});

test("Washington, D.C. collapses to the bare Serbian city name", () => {
  assert.equal(cyrillic("Sastanak u Washingtonu, D.C. je odgođen."), "Састанак у Вашингтону је одгођен.");
  assert.equal(cyrillic("Washington, D.C. je glavni grad."), "Вашингтон је главни град.");
  assert.equal(cyrillic("Iz Washingtona DC stiže vijest."), "Из Вашингтона стиже вијест.");
  assert.equal(cyrillic("WASHINGTON, D.C."), "ВАШИНГТОН");
  assert.equal(cyrillic("Washington je velik."), "Вашингтон је велик.");
});

test("hyphenated and multi-word names match as one unit", () => {
  assert.equal(cyrillic("Port-au-Prince je glavni grad."), "Порт-о-Пренс је главни град.");
  assert.equal(cyrillic("U Port-au-Princeu."), "У Порт-о-Пренсу.");
  assert.equal(cyrillic("Port of Spain je glavni grad."), "Порт-ов-Спејн је главни град.");
  assert.equal(cyrillic("Iz Port-of-Spaina."), "Из Порт-ов-Спејна.");
});

test("Saint George's is Grenada's capital only in a sentence about Grenada", () => {
  assert.equal(cyrillic("Saint George\u2019s je glavni grad Grenade."), "Сент Џорџиз је главни град Гренаде.");
  assert.doesNotMatch(cyrillic("Operirali su u St. George\u2019s bolnici."), /Џорџиз/);
  assert.doesNotMatch(cyrillic("Grenada je lijepa. Operirali su u St. George\u2019s bolnici."), /Сент Џорџиз|Ст\. Џорџиз/);
});

test("Sucre, Georgetown and unaccented San Jose need their country in the sentence", () => {
  assert.equal(cyrillic("Sucre je glavni grad Bolivije."), "Сукре је главни град Боливије.");
  assert.doesNotMatch(cyrillic("Sucre je pjevač."), /Сукре/);
  assert.equal(cyrillic("Georgetown je glavni grad Gvajane."), "Џорџтаун је главни град Гвајане.");
  assert.doesNotMatch(cyrillic("Georgetown University."), /Џорџтаун/);
  assert.equal(cyrillic("San Jose je glavni grad Kostarike."), "Сан Хосе је главни град Костарике.");
  assert.doesNotMatch(cyrillic("San Jose Sharks."), /Сан Хосе/);
  assert.equal(cyrillic("U San Joséu."), "У Сан Хосеу.");
});

test("Sydney: oblique forms always, nominative only with Australia in the sentence", () => {
  assert.equal(cyrillic("Požar u Sydneyu."), "Пожар у Сиднеју.");
  assert.equal(cyrillic("Sydney je najveći grad Australije."), "Сиднеј је највећи град Аустралије.");
  assert.doesNotMatch(cyrillic("Sydney Sweeney je glumica."), /Сиднеј/);
});

test("a protected company name inside a key does not block the exonym", () => {
  assert.equal(cyrillic("Iz Tel Aviva je stigao."), "Из Тел Авива је стигао.");
});

test("Guatemala: the capital and the country share the RGZ form Гватемала", () => {
  assert.equal(cyrillic("Guatemala City je glavni grad."), "Гватемала је главни град.");
  assert.equal(cyrillic("Ciudad de Guatemala je velik."), "Гватемала је велик.");
  assert.equal(cyrillic("U Guatemali je toplo."), "У Гватемали је топло.");
});

test("localizeCapitals: false keeps the names as written, and Latin output is untouched", () => {
  assert.equal(cyrillic("Canberra je glavni grad.", { localizeCapitals: false }), "Canberra је главни град.");
  assert.equal(
    converter.convertText("Canberra je glavni grad.", { targetScript: "latin", targetDialect: "original" }),
    "Canberra je glavni grad."
  );
});

test("every unconditional form maps to its value in a sentence and stays as written when kept", () => {
  for (const [latin, cyr] of Object.entries(exonyms.LATIN_TO_CYRILLIC)) {
    assert.equal(cyrillic(`Sastanak je održan u ${latin} danas.`), `Састанак је одржан у ${cyr} данас.`, latin);
    assert.equal(
      cyrillic(`Sastanak je održan u ${latin} danas.`, { localizeCapitals: false }),
      `Састанак је одржан у ${latin} данас.`,
      latin
    );
  }
});

test("bare common words and ambiguous names are never unconditional keys", () => {
  for (const word of ["Suva", "Suve", "Male", "Sana", "Rabat", "Kap", "Victoria", "Juba", "Haag", "Santiago", "México"]) {
    assert.ok(!(word in exonyms.LATIN_TO_CYRILLIC), word);
  }
  assert.equal(cyrillic("Suva je zemlja."), "Сува је земља.");
  assert.equal(cyrillic("Male su kuće."), "Мале су куће.");
  assert.equal(cyrillic("Rabat je popust."), "Рабат је попуст.");
});

test("Serbian RGZ forms replace the earlier sr.wikipedia forms", () => {
  assert.equal(cyrillic("Potres u Ciudad de México je jak."), "Потрес у Мексико Сити је јак.");
  assert.equal(cyrillic("Vijesti iz Ciudad de Méxica."), "Вијести из Мексико Ситија.");
  assert.equal(cyrillic("Mexico City je velik."), "Мексико Сити је велик.");
  assert.equal(
    cyrillic("Potres u Ciudad de México i Mexico Cityju."),
    "Потрес у Мексико Сити и Мексико Ситију."
  );
  assert.equal(cyrillic("Putovanje s Mexico Cityjem."), "Путовање с Мексико Ситијем.");
  assert.equal(cyrillic("Santiago de Chile je glavni grad."), "Сантјаго је главни град.");
  assert.equal(cyrillic("Dolazim iz Santiago de Chilea."), "Долазим из Сантјага.");
  assert.equal(cyrillic("Managua je glavni grad."), "Манагва је главни град.");
  assert.equal(cyrillic("U Managui je toplo."), "У Манагви је топло.");
  assert.equal(cyrillic("Iz Reykjavika."), "Из Рејкјавика.");
  assert.equal(cyrillic("Monaco je kneževina."), "Монако је кнежевина.");
  assert.equal(cyrillic("Astana je glavni grad."), "Астана је главни град.");
  assert.doesNotMatch(cyrillic("Astana je glavni grad."), /Нур/);
});

test("African capitals become the RGZ or Serbian form in every case", () => {
  assert.equal(cyrillic("Sastanak u Kinshasi."), "Састанак у Киншаси.");
  assert.equal(cyrillic("Addis Abeba je glavni grad Etiopije."), "Адис Абеба је главни град Етиопије.");
  assert.equal(cyrillic("Iz Ouagadougoua stiže vijest."), "Из Вагадугу стиже вијест.");
  assert.equal(cyrillic("Bissau je glavni grad."), "Бисау је главни град.");
  assert.equal(cyrillic("Sastanak u Cotonouu."), "Састанак у Котону.");
  assert.equal(cyrillic("U Windhoeku je hladno."), "У Виндхуку је хладно.");
  assert.equal(cyrillic("U Freetownu."), "У Фритауну.");
  assert.equal(cyrillic("Cape Town je velik."), "Кејптаун је велик.");
  assert.equal(cyrillic("U Casablanci."), "У Казабланци.");
  assert.equal(cyrillic("U Dakru nije bilo."), "У Дакару није било.");
  assert.equal(cyrillic("Iz Nairobija."), "Из Најробија.");
  assert.equal(cyrillic("Sastanak u Ciudad de la Pazu."), "Састанак у Сијудад де ла Пазу.");
});

test("N'Djamena is keyed in every apostrophe spelling", () => {
  assert.equal(
    cyrillic("N\u02BCDjamena, N'Djamena i N\u2019Djamena."),
    "Н'Џамена, Н'Џамена и Н'Џамена."
  );
});

test("Asian and Oceanian capitals of the RGZ list", () => {
  assert.equal(cyrillic("U Phnom Penhu je vruće."), "У Пном Пену је вруће.");
  assert.equal(cyrillic("Sastanak u Port Moresbyju."), "Састанак у Порт Морсбију.");
  assert.equal(cyrillic("Sastanak u Bandar Seri Begawanu."), "Састанак у Бандар Сери Бегавану.");
  assert.equal(cyrillic("U Maléu je toplo."), "У Малеу је топло.");
  assert.equal(cyrillic("Kuwait je velik."), "Кувајт је велик.");
  assert.equal(cyrillic("Iz Ulaanbaatara."), "Из Улан Батора.");
  assert.equal(cyrillic("Sastanak u Thimphuu."), "Састанак у Тимпуу.");
  assert.equal(cyrillic("U Putrajayi i Sejongu."), "У Путраџаји и Сеџонгу.");
});

test("Victoria is the Seychelles capital only in a sentence about the Seychelles", () => {
  assert.equal(cyrillic("Victoria je glavni grad Sejšela."), "Викторија је главни град Сејшела.");
  assert.doesNotMatch(cyrillic("Victoria je pjevačica."), /Викторија/);
});

test("Juba and Haag need their country in the sentence", () => {
  assert.equal(cyrillic("Juba je glavni grad Južnog Sudana."), "Џуба је главни град Јужног Судана.");
  assert.doesNotMatch(cyrillic("Juba je kralj."), /Џуба/);
  assert.match(cyrillic("Haag je u Nizozemskoj."), /^Хаг је у /);
  assert.doesNotMatch(cyrillic("Jörg Haag je rekao."), /Хаг/);
  assert.equal(cyrillic("U Den Haagu."), "У Хагу.");
});
