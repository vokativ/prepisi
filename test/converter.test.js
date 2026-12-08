"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const converter = require("../src/converter.js");

const script = (targetScript) => ({ targetScript, targetDialect: "original" });
const dialect = (targetDialect, targetScript = "original") => ({ targetScript, targetDialect });

test("converts Serbian Latin text to Cyrillic, including digraphs", () => {
  assert.equal(
    converter.convertText("Njegoš voli džez u Ljubljani.", script("cyrillic")),
    "Његош воли џез у Љубљани."
  );
});

test("normalizes decomposed letters before converting or separating digraphs", () => {
  assert.equal(
    converter.convertText("Dz\u030cem i nadz\u030civeti.", script("cyrillic")),
    "Џем и надживети."
  );
});

test("converts Cyrillic to Latin with title-case and all-caps digraphs", () => {
  assert.equal(converter.convertText("Љубљана и Његош", script("latin")), "Ljubljana i Njegoš");
  assert.equal(converter.convertText("ЉУБЉАНА И ЊЕГОШ", script("latin")), "LJUBLJANA I NJEGOŠ");
});

test("converts the additional Montenegrin letters in both scripts", () => {
  const latin = "Śekira i źenica. ŚEKIRA.";
  const cyrillic = "С́екира и з́еница. С́ЕКИРА.";
  assert.equal(converter.convertText(latin, script("cyrillic")), cyrillic);
  assert.equal(converter.convertText(cyrillic, script("latin")), latin);
});

test("keeps morphological non-digraphs separate in Latin-to-Cyrillic conversion", () => {
  assert.equal(
    converter.convertText("injekcija konjugacija nadživeti podžanr", script("cyrillic")),
    "инјекција конјугација надживети поджанр"
  );
});

test("keeps attested n+j stems separate in all letter cases", () => {
  const cases = [
    ["vanjezični izvanjezički", "ванјезични изванјезички"],
    ["Tanjug Tanjugov", "Танјуг Танјугов"],
    ["TANJUG", "ТАНЈУГ"],
    ["anjon Anjonski", "анјон Анјонски"],
    ["injunkcija Injunkcija", "инјункција Инјункција"],
    ["konjuktivitis konjunktivitis konjukcija", "конјуктивитис конјунктивитис конјукција"],
    ["konjektura Konjektura", "конјектура Конјектура"],
    ["Šenjang ŠENJANG Šenjanga", "Шенјанг ШЕНЈАНГ Шенјанга"],
    ["INJEKCIJA KONJUGACIJA", "ИНЈЕКЦИЈА КОНЈУГАЦИЈА"]
  ];
  for (const [latin, cyrillic] of cases) {
    assert.equal(converter.convertText(latin, script("cyrillic")), cyrillic);
  }
});

test("keeps attested d+ž stems separate in all letter cases", () => {
  const cases = [
    ["odžaliti Odžaliti ODŽALITI odžaljeti", "оджалити Оджалити ОДЖАЛИТИ оджаљети"],
    ["odžvaliti odželeti odživeti", "оджвалити оджелети одживети"],
    ["nadživjeti nadžnjeti nadžanjem nadžeti", "надживјети наджњети наджањем наджети"],
    ["nadžupnik Nadžupnik NADŽUPNIK", "наджупник Наджупник НАДЖУПНИК"],
    ["nadždrelni podždrelni", "надждрелни подждрелни"],
    ["podžupan Podžupan PODŽUPANIJA", "поджупан Поджупан ПОДЖУПАНИЈА"],
    ["podžariti podžigati podžigač podželudnjača", "поджарити поджигати поджигач поджелудњача"],
    ["predželudac predželudnik", "преджелудац преджелудник"],
    ["Andžej Andžeja ANDŽEJ", "Анджеј Анджеја АНДЖЕЈ"]
  ];
  for (const [latin, cyrillic] of cases) {
    assert.equal(converter.convertText(latin, script("cyrillic")), cyrillic);
  }
});

test("keeps the nj and dž digraphs where the letters are not separate", () => {
  const cases = [
    ["kanjon KANJON", "кањон КАЊОН"],
    ["hodža hodžalija", "хоџа хоџалија"],
    ["nadžak nadžekati", "наџак наџекати"],
    ["menadžer menadžment", "менаџер менаџмент"],
    ["budžak džak", "буџак џак"],
    ["odžak odžakčija", "оџак оџакчија"],
    ["poddžarnuti predžonjati", "подџарнути преџоњати"],
    ["Andžela", "Анџела"],
    ["konj njegov", "коњ његов"]
  ];
  for (const [latin, cyrillic] of cases) {
    assert.equal(converter.convertText(latin, script("cyrillic")), cyrillic);
  }
});

test("keeps d+j separate from the letters đ and dž", () => {
  assert.equal(converter.convertText("ovdje, đe i džem", script("cyrillic")), "овдје, ђе и џем");
  assert.equal(converter.convertText("овдје, ђе и џем", script("latin")), "ovdje, đe i džem");
});

test("does not create mixed-script words for unsupported Latin letters", () => {
  assert.equal(
    converter.convertText("Washington qwerty", { ...script("cyrillic"), localizeCapitals: false }),
    "Washington qwerty"
  );
});

test("converts non-Serbian Cyrillic letters to Latin without leaving mixed script", () => {
  const cyrillicLetter = /\p{Script=Cyrillic}/u;
  const cases = [
    ["Київ", "Kijev"], ["Мінск", "Minsk"], ["София", "Sofija"],
    ["Кишинёв", "Kišinjev"], ["Скопје", "Skopje"], ["Щука", "Ščuka"],
    ["ЩУКА", "ŠČUKA"], ["Ѓорѓи Ќосе Ѕвезда", "Đorđi Ćose Dzvezda"],
    ["Қазақстан", "Kazakstan"]
  ];
  for (const [source, expected] of cases) {
    const converted = converter.convertText(source, script("latin"));
    assert.equal(converted, expected);
    assert.equal(cyrillicLetter.test(converted), false);
  }
});

test("transcribes the Russian hard and soft signs and ё like Serbian and Croatian orthography", () => {
  // Pravopis srpskoga jezika (Matica srpska 2010), "Transkripcija: ruski";
  // Croatian practice: Hrvatski pravopis 6.2 (Anatoljevič), Hrvatska enciklopedija (Jeljcin).
  const cases = [
    ["Объект", "Objekt"], ["подъезд", "podjezd"], ["Объём", "Objom"],
    ["Захарьин", "Zaharjin"], ["Подъячев", "Podjačev"], ["Марья", "Marja"],
    ["Прокофьев", "Prokofjev"], ["Муравьёв", "Muravjov"], ["Дьяконов", "Djakonov"],
    ["Гоголь", "Gogolj"], ["Казань", "Kazanj"], ["Тюмень", "Tjumenj"],
    ["Арсеньев", "Arsenjev"], ["Ильич", "Iljič"], ["Ильюшин", "Iljušin"],
    ["Ольга", "Olga"], ["Ольгой", "Olgoj"],
    ["Ельцин", "Jeljcin"], ["ЕЛЬЦИН", "JELJCIN"], ["Евгений", "Jevgenij"],
    ["Лихачёв", "Lihačov"], ["Хрущёв", "Hruščov"], ["Фёдор", "Fjodor"],
    ["Тюмень, Казань и Гоголь.", "Tjumenj, Kazanj i Gogolj."]
  ];
  for (const [source, expected] of cases) {
    assert.equal(converter.convertText(source, script("latin")), expected, source);
  }
  assert.equal(converter.convertText("Объект Ельцин Казань Хрущёв", script("cyrillic")), "Објект Јељцин Казањ Хрушчов");
});

test("Russian-only Cyrillic rules leave Serbian and Ukrainian text unchanged", () => {
  assert.equal(
    converter.convertText("Елена једе еклер. Европа, електрична енергија, Ђорђе и Његош.", script("latin")),
    "Elena jede ekler. Evropa, električna energija, Đorđe i Njegoš."
  );
  assert.equal(
    converter.convertText("Елена једе еклер. Европа, електрична енергија.", script("cyrillic")),
    "Елена једе еклер. Европа, електрична енергија."
  );
  // Words with Ukrainian-only letters keep their plain е; Russian-like words
  // without any marker letter are unchanged too, except surnames whose
  // vowel+ев ending the Pravopis lists (Андрејев).
  assert.equal(converter.convertText("Мелітополь Одеса Київ", script("latin")), "Melitopolj Odesa Kijev");
  assert.equal(converter.convertText("Андреев", script("latin")), "Andrejev");
});

test("keeps Latin names with initial or inner foreign digraphs whole in Cyrillic output", () => {
  for (const name of ["Chisinau", "Chicago", "Shanghai", "Chile", "Thailand", "Philadelphia"]) {
    assert.equal(converter.convertText(`Idem u ${name} sutra.`, script("cyrillic")), `Идем у ${name} сутра.`);
  }
  assert.equal(converter.convertText("Pariz je lep.", script("cyrillic")), "Париз је леп.");
});

test("keeps whole multi-word names Latin when one part needs foreign letters", () => {
  // Capital exonyms are covered separately; this checks the Latin-phrase guard alone.
  const latinNames = { ...script("cyrillic"), localizeCapitals: false };
  assert.equal(converter.convertText("Potres u Ciudad de México je jak.", latinNames), "Потрес у Ciudad de México је јак.");
  assert.equal(converter.convertText("Živi u San José danas.", latinNames), "Живи у San José данас.");
  assert.equal(converter.convertText("Turisti u Città del Vaticano stoje.", latinNames), "Туристи у Città del Vaticano стоје.");
  assert.equal(converter.convertText("Santiago de Chile je lep.", latinNames), "Santiago de Chile је леп.");
  // Serbian words that look like particles must not drag a plain name along.
  assert.equal(converter.convertText("Od Beograda do Chicaga.", script("cyrillic")), "Од Београда до Chicaga.");
});

test("capital exonyms are localized or kept per localizeCapitals", (t) => {
  let exonyms;
  try {
    exonyms = require("../src/capital-exonyms.js");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    t.skip("src/capital-exonyms.js is not present");
    return;
  }
  const forms = exonyms.LATIN_TO_CYRILLIC;
  for (const latin of ["Washington", "Washingtona", "Bruxelles", "Ciudad de México"]) {
    assert.ok(forms[latin], `${latin} is in the exonym data`);
  }
  const localized = converter.convertText("Iz Washingtona u Bruxelles. WASHINGTON.", script("cyrillic"));
  assert.equal(localized, `Из ${forms.Washingtona} у ${forms.Bruxelles}. ${forms.Washington.toLocaleUpperCase("sr")}.`);
  assert.equal(
    converter.convertText("Potres u Ciudad de México je jak.", script("cyrillic")),
    `Потрес у ${forms["Ciudad de México"]} је јак.`
  );
  const kept = { ...script("cyrillic"), localizeCapitals: false };
  assert.equal(converter.convertText("Iz Washingtona u Bruxelles. WASHINGTON.", kept), "Из Washingtona у Bruxelles. WASHINGTON.");
  assert.equal(converter.convertText("Washington", script("latin")), "Washington");
  assert.equal(converter.convertText("Washington", { ...script("latin"), localizeCapitals: true }), "Washington");
  assert.equal(converter.normaliseOptions({}).localizeCapitals, true);
  assert.equal(converter.normaliseOptions({ localizeCapitals: false }).localizeCapitals, false);
});

function loadConverterWithExonyms(exonymData) {
  const modulePath = require.resolve("../src/converter.js");
  const savedConverter = globalThis.PrepisiConverter;
  const savedExonyms = globalThis.PrepisiCapitalExonyms;
  const savedModule = require.cache[modulePath];
  delete globalThis.PrepisiConverter;
  delete require.cache[modulePath];
  globalThis.PrepisiCapitalExonyms = exonymData;
  try {
    return require(modulePath);
  } finally {
    globalThis.PrepisiConverter = savedConverter;
    if (savedExonyms === undefined) delete globalThis.PrepisiCapitalExonyms;
    else globalThis.PrepisiCapitalExonyms = savedExonyms;
    require.cache[modulePath] = savedModule;
  }
}

test("exonym keys with punctuation match as whole units and context-gated forms need their sentence context", () => {
  const exonyms = {
    LATIN_TO_CYRILLIC: {
      "Washington": "Вашингтон", "Washington, D.C.": "Вашингтон", "St. John's": "Сент Џонс",
      "Port-au-Prince": "Порт о Пренс"
    },
    CONTEXTUAL: [{
      capital: "Saint George's", country: "Grenada", serbianCyrillic: "Сент Џорџес", sources: [],
      forms: [["Saint George", "Сент Џорџ"], ["Georgetown", "Џорџтаун"]],
      context: ["grenad", "kostarik"]
    }]
  };
  const mock = loadConverterWithExonyms(exonyms);
  const cyr = (text, options = {}) => mock.convertText(text, { targetScript: "cyrillic", targetDialect: "original", ...options });
  // Punctuation inside a key; the abbreviation dots are not sentence ends.
  assert.equal(cyr("Iz Washington, D.C. stiže. Sutra St. John’s i Port-au-Prince."),
    "Из Вашингтон стиже. Сутра Сент Џонс и Порт о Пренс.");
  assert.equal(cyr("Iz Washington, D.C. i ST. JOHN'S."), "Из Вашингтон и СЕНТ ЏОНС.");
  assert.equal(cyr("Washington, D.C.", { localizeCapitals: false }), "Washington, D.C.");
  // Context in the same sentence (also across "St."), but not in a neighbouring one.
  assert.equal(cyr("U Grenadi je Georgetown lep."), "У Гренади је Џорџтаун леп.");
  assert.equal(cyr("Georgetown je lep, kaže St. Grenadin."), "Џорџтаун је леп, каже Ст. Гренадин.");
  assert.equal(cyr("GRENADA I GEORGETOWN."), "ГРЕНАДА И ЏОРЏТАУН.");
  assert.equal(cyr("Grenada: Saint George!", { localizeCapitals: false }), "Гренада: Saint George!");
  assert.equal(cyr("Georgetown je u Gvajani. U Grenadi je lepo."), "Georgetown је у Гвајани. У Гренади је лепо.");
});

test("real exonym data: Washington, D.C. and context-gated forms", (t) => {
  let exonyms;
  try {
    exonyms = require("../src/capital-exonyms.js");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    t.skip("src/capital-exonyms.js is not present");
    return;
  }
  const cyr = (text, options = {}) => converter.convertText(text, { ...script("cyrillic"), ...options });
  if (exonyms.LATIN_TO_CYRILLIC["Washington, D.C."]) {
    const expected = exonyms.LATIN_TO_CYRILLIC["Washington, D.C."];
    assert.equal(cyr("Iz Washington, D.C. stiže."), `Из ${expected} стиже.`);
    assert.equal(cyr("Iz Washington, D.C. stiže.", { localizeCapitals: false }), "Из Washington, D.C. стиже.");
  } else {
    t.diagnostic('no "Washington, D.C." key in LATIN_TO_CYRILLIC');
  }
  if (!Array.isArray(exonyms.CONTEXTUAL) || exonyms.CONTEXTUAL.length === 0) {
    t.diagnostic("no CONTEXTUAL entries");
    return;
  }
  for (const entry of exonyms.CONTEXTUAL) {
    const [form, cyrillic] = entry.forms[0];
    const word = `${entry.context[0]}a`;
    const plain = converter.convertText(word, script("cyrillic"));
    assert.equal(cyr(`Vidim ${form} ${word}.`), `Видим ${cyrillic} ${plain}.`, form);
    assert.equal(cyr(`Vidim ${form} ${word}.`, { localizeCapitals: false }), `Видим ${form} ${plain}.`, form);
    assert.equal(
      cyr(`Vidim ${form}. ${word} je lepa.`),
      `${cyr(`Vidim ${form}.`)} ${cyr(`${word} je lepa.`)}`,
      form
    );
  }
});

test("converts common Ekavian forms to Ijekavian", () => {
  assert.equal(
    converter.convertText("Mleko, dete i lepo vreme. Sledeće mesto.", dialect("ijekavian")),
    "Mlijeko, dijete i lijepo vrijeme. Sljedeće mjesto."
  );
});

test("converts the reported N1 wind headline in both dialect directions", () => {
  const ekavian = "Zamenik načelnika kaže da će u Deliblatskoj peščari najveći problem biti vetar promenljivog pravca.";
  const ijekavian = "Zamjenik načelnika kaže da će u Deliblatskoj pješčari najveći problem biti vjetar promjenljivog pravca.";
  assert.equal(converter.convertText(ekavian, dialect("ijekavian")), ijekavian);
  assert.equal(converter.convertText(ijekavian, dialect("ekavian")), ekavian);
});

test("converts corpus-audited Germany and German demonym forms in both directions", () => {
  const ekavian = "Nemačka, nemački mediji, Nemac, Nemci, Nemcu i Nemcima.";
  const ijekavian = "Njemačka, njemački mediji, Nijemac, Nijemci, Nijemcu i Nijemcima.";
  assert.equal(converter.convertText(ekavian, dialect("ijekavian")), ijekavian);
  assert.equal(converter.convertText(ijekavian, dialect("ekavian")), ekavian);
  assert.equal(converter.convertText("putuje u Njemačku", dialect("ekavian")), "putuje u Nemačku");
  assert.equal(
    converter.convertText("Nemica, Nemice, Nemici i Nemicom.", dialect("ijekavian")),
    "Njemica, Njemice, Njemici i Njemicom."
  );
  assert.equal(
    converter.convertText("njemačkoga autora i njemačkome čitaocu", dialect("ekavian")),
    "nemačkoga autora i nemačkome čitaocu"
  );
});

test("converts audited geographic north and Belarusian adjective forms", () => {
  assert.equal(
    converter.convertText("Severna Makedonija i beloruski mediji", dialect("ijekavian")),
    "Sjeverna Makedonija i bjeloruski mediji"
  );
  assert.equal(
    converter.convertText("Sjeverna Koreja i bjeloruske vlasti", dialect("ekavian")),
    "Severna Koreja i beloruske vlasti"
  );
});

test("converts the CLDR-identified North Korean and Virgin Islands families", () => {
  assert.equal(
    converter.convertText("Severnokorejac i severnokorejski mediji", dialect("ijekavian")),
    "Sjevernokorejac i sjevernokorejski mediji"
  );
  assert.equal(
    converter.convertText("Britanska Devičanska Ostrva", dialect("ijekavian")),
    "Britanska Djevičanska Ostrva"
  );
  assert.equal(
    converter.convertText("Američka Djevičanska ostrva", dialect("ekavian")),
    "Američka Devičanska ostrva"
  );
});

test("changes reviewed jat forms without changing unrelated e in reći", () => {
  assert.equal(
    converter.convertText("Teško je reći: vetar duva.", dialect("ijekavian")),
    "Teško je reći: vjetar duva."
  );
});

test("uses embedded corpus forms in both directions", () => {
  const ekavian = "Bela boja, maloletnika izbegne i obezbeđen je.";
  const ijekavian = "Bijela boja, maloljetnika izbjegne i obezbijeđen je.";
  assert.equal(converter.convertText(ekavian, dialect("ijekavian")), ijekavian);
  assert.equal(converter.convertText(ijekavian, dialect("ekavian")), ekavian);
});

test("uses a lexicon-expanded form absent from the aligned corpus rows", () => {
  assert.equal(converter.convertText("nedeljna emisija", dialect("ijekavian")), "nedjeljna emisija");
  assert.equal(converter.convertText("nedjeljna emisija", dialect("ekavian")), "nedeljna emisija");
});

test("uses strict frequency-ranked families while withholding semantic lookalikes", () => {
  const ekavian = "Sudelovati, devojčica i potpredsednica predsedaju.";
  const ijekavian = "Sudjelovati, djevojčica i potpredsjednica predsjedaju.";
  assert.equal(converter.convertText(ekavian, dialect("ijekavian")), ijekavian);
  assert.equal(converter.convertText(ijekavian, dialect("ekavian")), ekavian);
  assert.equal(converter.convertText("preko i premijera", dialect("ijekavian")), "preko i premijera");
  assert.equal(converter.convertText("prijeko i premijera", dialect("ekavian")), "prijeko i premijera");
});

test("uses the migrated human-reviewed noun relation in both directions", () => {
  assert.equal(converter.convertText("Sudelovanje i sudelovanja", dialect("ijekavian")),
    "Sudjelovanje i sudjelovanja");
  assert.equal(converter.convertText("Sudjelovanje i sudjelovanja", dialect("ekavian")),
    "Sudelovanje i sudelovanja");
});

test("withholds ambiguous Ekavian forms while keeping safe reverse mappings", () => {
  assert.equal(converter.convertText("dela zahteva", dialect("ijekavian")), "dela zahteva");
  assert.equal(converter.convertText("dijela i djela", dialect("ekavian")), "dela i dela");
  assert.equal(converter.convertText("zahtjeva i zahtijeva", dialect("ekavian")), "zahteva i zahteva");
});

test("converts Ijekavian Cyrillic to Ekavian Latin in one pass", () => {
  assert.equal(
    converter.convertText("Млијеко и дијете, ријека и снијег.", dialect("ekavian", "latin")),
    "Mleko i dete, reka i sneg."
  );
});

test("converts Ijekavian forms to experimental Ikavian forms", () => {
  assert.equal(
    converter.convertText("Vrijeme, mlijeko i lijepo mjesto.", dialect("ikavian")),
    "Vrime, mliko i lipo misto."
  );
});

test("uses corpus-attested Ikavian forms across inflections in both directions", () => {
  assert.equal(
    converter.convertText(
      "Mjeseca, tijela, vrijednosti, djela, ljepota, zvijezde, svjetlost, cijevi i zvijeri.",
      dialect("ikavian")
    ),
    "Miseca, tila, vridnosti, dila, lipota, zvizde, svitlost, civi i zviri."
  );
  assert.equal(
    converter.convertText("Miseca, tila, vridnosti, dila i zviri.", dialect("ijekavian")),
    "Mjeseca, tijela, vrijednosti, djela i zvijeri."
  );
  assert.equal(converter.convertText("briga, bilo, plin i umiren", dialect("ijekavian")),
    "briga, bilo, plin i umiren");
});

test("dialect conversion preserves capitalization", () => {
  assert.equal(converter.convertText("MLIJEKO Mlijeko mlijeko", dialect("ekavian")), "MLEKO Mleko mleko");
});

test("preserves built-in brands, URLs, email addresses and handles", () => {
  const source = "Google čita vesti na https://primer.rs/mesto; piši a@primer.rs ili @moj_nalog.";
  assert.equal(
    converter.convertText(source, script("cyrillic")),
    "Google чита вести на https://primer.rs/mesto; пиши a@primer.rs или @moj_nalog."
  );
});

test("preserves custom names as whole terms", () => {
  assert.equal(
    converter.convertText("Moja Firma čita tekst, ali FirmaX nije isto.", {
      ...script("cyrillic"),
      customProtectedTerms: ["Moja Firma"]
    }),
    "Moja Firma чита текст, али FirmaX није исто."
  );
});

test("protected terms follow in-place edits even when the lists join to the same string", () => {
  const customProtectedTerms = ["mesto\u0000grad", " VETAR "];
  const options = { ...script("cyrillic"), customProtectedTerms };
  const source = "mesto i vetar";
  assert.equal(converter.convertText(source, options), "место и vetar");

  customProtectedTerms.splice(0, 2, "mesto", "grad\u0000VETAR");
  assert.equal(converter.convertText(source, options), "mesto и ветар");

  customProtectedTerms.length = 0;
  assert.equal(converter.convertText(source, options), "место и ветар");
});

test("preserves stylized and foreign multiword names without freezing local names", () => {
  const source = "OpenAI i N1 prate Harry Kanea u Luštica Bay, a Crna Gora čita vesti.";
  assert.equal(
    converter.convertText(source, script("cyrillic")),
    "OpenAI и N1 прате Harry Kanea у Luštica Bay, а Црна Гора чита вести."
  );
});

test("preserves foreign-name spelling as a separate concern from dialect conversion", () => {
  assert.equal(
    converter.convertText("Richterova skala i vetar", dialect("ijekavian")),
    "Richterova skala i vjetar"
  );
  assert.equal(
    converter.convertText("Richterova skala", script("cyrillic")),
    "Richterova скала"
  );
  assert.equal(
    converter.convertText("Rihterova skala", script("cyrillic")),
    "Рихтерова скала"
  );
});

test("preserves letter-number and camel-case brands discovered in live headlines", () => {
  assert.equal(
    converter.convertText("Boom93, HRT1 i TikToker koriste OpenAI.", script("cyrillic")),
    "Boom93, HRT1 и TikToker користе OpenAI."
  );
});

test("Unicode structural protection keeps exact UTF-16 offsets for later dialect changes", () => {
  const { text, dialectRanges } = converter.convertTextDetailed(
    "🌊 mesto٢, čĆar, WWW.primer.rs; vetar.", dialect("ijekavian", "cyrillic")
  );
  assert.equal(text, "🌊 mesto٢, čĆar, WWW.primer.rs; вјетар.");
  assert.deepEqual(dialectRanges, [{ start: 32, end: 38 }]);
});

test("preserves case-sensitive brands without freezing their lowercase homonyms", () => {
  assert.equal(
    converter.convertText("Meta ima metu, a Luštica Bay-u slijedi popust.", script("cyrillic")),
    "Meta има мету, а Luštica Bay-у слиједи попуст."
  );
});

test("protects the bundled company lists only in official capitalization", () => {
  assert.equal(converter.DEFAULT_CASE_SENSITIVE_TERMS.includes("Orange"), true);
  assert.equal(converter.DEFAULT_CASE_SENSITIVE_TERMS.includes("Volkswagen Group"), true);
  assert.equal(
    converter.convertText("Orange i Target, ali orange i target.", script("cyrillic")),
    "Orange и Target, али оранге и таргет."
  );
});

test("curated full names absorb overlapping structural ranges", () => {
  assert.equal(
    converter.convertText("OpenJS Foundation i MariaDB Foundation", script("cyrillic")),
    "OpenJS Foundation и MariaDB Foundation"
  );
  assert.equal(converter.convertText("WordPress Apache", script("cyrillic")), "WordPress Apache");
});

test("reports exact output ranges for dialect changes only", () => {
  const converted = converter.convertTextDetailed("Vetar i lepo mesto.", {
    targetScript: "cyrillic", targetDialect: "ijekavian"
  });
  assert.equal(converted.text, "Вјетар и лијепо мјесто.");
  assert.deepEqual(
    converted.dialectRanges.map((range) => converted.text.slice(range.start, range.end)),
    ["Вјетар", "лијепо", "мјесто"]
  );
  assert.deepEqual(converter.convertTextDetailed("Lepo mesto", script("cyrillic")).dialectRanges, []);
});

test("original mode is an exact no-op", () => {
  const source = "Latinica, ћирилица, Google & riječ — isto.";
  assert.equal(converter.convertText(source), source);
});

test("script conversion round-trips representative unambiguous text", () => {
  const source = "Njegoš čita pažljivo i sluša džez.";
  const cyrillic = converter.convertText(source, script("cyrillic"));
  assert.equal(converter.convertText(cyrillic, script("latin")), source);
});

test("matches the paired RTS Latin and Cyrillic article text", () => {
  const latin = "Prva grupa potrošača nema vodu od do 18 časova, a druga grupa potrošača večeras od 18.00 do 06.00 narednog dana. Kako su najavili iz Opštinske uprave, tamo gde budu uvedene restrikcije trebalo bi da budu obezbeđene i mobilne i stacionarne cisterne sa pijaćom vodom.";
  const cyrillic = "Прва група потрошача нема воду од до 18 часова, а друга група потрошача вечерас од 18.00 до 06.00 наредног дана. Како су најавили из Општинске управе, тамо где буду уведене рестрикције требало би да буду обезбеђене и мобилне и стационарне цистерне са пијаћом водом.";
  assert.equal(converter.convertText(latin, script("cyrillic")), cyrillic);
  assert.equal(converter.convertText(cyrillic, script("latin")), latin);
});

test("every embedded form converts in every unambiguous supported direction", () => {
  const dialects = ["ekavian", "ijekavian", "ikavian"];
  const ambiguous = {
    ekavian: new Set(converter.DIALECT_SOURCES.ambiguities.ekavian),
    ijekavian: new Set(converter.DIALECT_SOURCES.ambiguities.ijekavian),
    ikavian: new Set(converter.DIALECT_SOURCES.ambiguities.ikavian)
  };
  for (const forms of converter.DIALECT_GROUPS) {
    for (const [sourceIndex, source] of forms.entries()) {
      if (!source) continue;
      dialects.forEach((targetDialect, targetIndex) => {
        const sourceDialect = dialects[sourceIndex];
        const expected = ambiguous[sourceDialect].has(source)
          ? source
          : (forms[targetIndex] || source);
        assert.equal(
          converter.convertDialectLatin(source, targetDialect),
          expected,
          `${source} → ${targetDialect}`
        );
      });
    }
  }
});

test("dialect data is organised as auditable word families", () => {
  const wind = converter.DIALECT_FAMILIES.find((entry) => entry.id === "wind");
  assert.ok(wind);
  assert.deepEqual(Array.from(wind.forms[0]), ["vetar", "vjetar", "vitar"]);
  assert.equal(converter.DIALECT_SOURCES.comtext.distinctPairs, 745);
  assert.equal(converter.DIALECT_SOURCES.comtext.tokenCount, 105470);
  assert.equal(converter.DIALECT_SOURCES.lexicons.sourceRows.srLex, 6905941);
  assert.equal(converter.DIALECT_SOURCES.lexicons.sourceRows.hrLex, 6427709);
  assert.equal(converter.DIALECT_SOURCES.lexicons.relationVocabularyExhaustive, false);
  assert.equal(converter.DIALECT_SOURCES.lexicons.lemmaPairsConsidered, 3631);
  assert.equal(converter.DIALECT_SOURCES.lexicons.distinctPairs, 29508);
  assert.equal(converter.DIALECT_SOURCES.lexicons.ikavianPairs, 104);
  const human = converter.DIALECT_SOURCES.lexicons.relationSources
    .find((source) => source.status === "reviewed" && source.role === "primary-human-review");
  assert.equal(human.suppliedPairs, 342);
  const generated = converter.DIALECT_SOURCES.lexicons.relationSources
    .find((source) => source.status === "generated-strict");
  assert.equal(generated.suppliedPairs, 59);
  assert.equal(generated.releaseAuditPassed, true);
  const ikavian = converter.DIALECT_SOURCES.lexicons.relationSources
    .find((source) => source.status === "corpus-attested-reviewed");
  assert.equal(ikavian.suppliedPairs, 15);
  assert.equal(ikavian.license, "CC BY-SA 4.0");
  assert.equal(ikavian.source, "https://hdl.handle.net/11356/1765");
  const rsj = converter.DIALECT_SOURCES.lexicons.relationSources.find((source) => source.name === "rsj-2011");
  assert.equal(rsj.status, "reference-confirmed");
  assert.equal(rsj.suppliedPairs, 3453);
  assert.equal(
    converter.DIALECT_SOURCES.lexicons.relationSources.find((source) => source.status === "corpus-observed").role,
    "secondary"
  );
  assert.ok(converter.DIALECT_SOURCES.lexicons.addedPairs > 0);
});

test("foreign name phrases absorb English name abbreviations but not Serbian ones", () => {
  const cyr = script("cyrillic");
  assert.equal(converter.convertText("St. George’s Hospital u Londonu.", cyr), "St. George’s Hospital у Лондону.");
  assert.equal(converter.convertText("Ft. Lauderdale je lep.", cyr), "Ft. Lauderdale је леп.");
  assert.equal(converter.convertText("Sv. Juraj je zaštitnik.", cyr), "Св. Јурај је заштитник.");
  assert.equal(converter.convertText("U Grenadi, St. George’s je mali.", cyr), "У Гренади, Сент Џорџиз је мали.");
});

test("Russian names follow the Pravopis word-by-word and adjectival rules", () => {
  // Pravopis srpskoga jezika (2010), "Transkripcija: ruski", as listed at
  // sr.wikipedia.org "Википедија:Транскрипција са руског језика".
  const cases = [
    // -нин -> -њин, ль/нь before е/и in listed words, -лев/-нев -> -љев/-њев.
    ["Ленин", "Lenjin"], ["Калинин", "Kalinjin"], ["Калининград", "Kalinjingrad"],
    ["Сусанин", "Susanjin"], ["Рахманинов", "Rahmanjinov"], ["Карениной", "Karenjinoj"],
    ["Нижний Новгород", "Nižnji Novgorod"], ["Нижнего Новгорода", "Nižnjeg Novgoroda"],
    ["Менделеев", "Mendeljejev"], ["Тургенев", "Turgenjev"], ["Брежнев", "Brežnjev"],
    ["Яковлев", "Jakovljev"], ["Королев", "Koroljev"], ["Ковалевская", "Kovaljevska"],
    ["Рублев", "Rubljov"], ["Плетнев", "Pletnjov"], ["Кишинев", "Kišinjev"],
    ["Лермонтов", "Ljermontov"], ["Некрасов", "Nekrasov"], ["Деникин", "Denjikin"],
    ["Алехин", "Aljehin"], ["Немен", "Njemen"], ["Онега", "Onjega"],
    ["Днепр", "Dnjepar"], ["Днестра", "Dnjestra"],
    ["Черненко", "Černjenko"], ["Иваненко", "Ivanjenko"], ["Москаленко", "Moskaljenko"],
    ["Екатеринбург", "Jekaterinburg"], ["Екатеринбурга", "Jekaterinburga"], ["Воронеж", "Voronjež"],
    ["Воронежа", "Voronježa"], ["Воронеже", "Voronježe"],
    ["Новокузнецк", "Novokuznjeck"], ["Сталинград", "Staljingrad"],
    ["Казань", "Kazanj"], ["Тюмень", "Tjumenj"], ["Ярославль", "Jaroslavlj"], ["Рязань", "Rjazanj"],
    ["Астрахань", "Astrahan"], ["Архангельск", "Arhangeljsk"], ["Севастополь", "Sevastopolj"],
    ["Грозный", "Grozni"], ["Калининград", "Kalinjingrad"], ["Челябинск", "Čeljabinsk"],
    ["Екатерина II", "Jekaterina II"], ["Пётр Великий", "Petar Veliki"], ["Иван Грозный", "Ivan Grozni"],
    ["Фёдор Достоевский", "Fjodor Dostojevski"], ["Николай II", "Nikolaj II"], ["Хрущёв", "Hruščov"],
    ["Сталин", "Staljin"], ["Сталина", "Staljina"], ["Бунин", "Bunjin"], ["Есенин", "Jesenjin"],
    ["Есенина", "Jesenjina"], ["Солженицын", "Solženjicin"], ["Грибоедов", "Gribojedov"],
    ["Навальный", "Navaljni"], ["Навального", "Navaljnog"], ["Ельцин", "Jeljcin"], ["Гоголь", "Gogolj"],
    ["Мандельштам", "Mandeljštam"], ["Прокофьев", "Prokofjev"], ["Нуреев", "Nurejev"],
    ["Горбачёв", "Gorbačov"], ["Королёв", "Koroljov"], ["Скрябин", "Skrjabin"],
    // Adjectival and feminine surname endings.
    ["Достоевский", "Dostojevski"], ["Достоевского", "Dostojevskog"], ["Чайковский", "Čajkovski"],
    ["Горький", "Gorki"], ["Чёрный", "Čorni"], ["Чёрного", "Čornog"], ["Чёрная", "Čorna"],
    ["Жуковская", "Žukovska"], ["Крупская", "Krupska"], ["ДОСТОЕВСКИЙ", "DOSTOJEVSKI"],
    ["Толстой", "Tolstoj"], ["Толстого", "Tolstoja"], ["Корчной", "Korčnoj"],
    ["Трубецкой", "Trubecki"], ["Шаховской", "Šahovski"],
    ["Мережковский", "Mereškovski"], ["Витебск", "Vitepsk"], ["Образцов", "Obrascov"],
    ["Юрий", "Jurij"], ["Анатолий", "Anatolij"], ["Евгений", "Jevgenij"],
    // Adjective + noun names: adapted and deliberately unadapted forms.
    ["Царское Село", "Carsko Selo"], ["Кривой Рог", "Krivi Rog"], ["Московская правда", "Moskovska pravda"],
    ["Большой театр", "Boljšoj teatr"], ["Большого театра", "Boljšog teatra"],
    ["Видное", "Vidnoje"],
    // е after a vowel, patronymics, soft д/т, individual traditional forms.
    ["Андреев", "Andrejev"], ["Нечаев", "Nečajev"], ["Николаевич", "Nikolajevič"], ["Тимофеич", "Timofejič"],
    ["Репин", "Rjepin"], ["Белинский", "Bjelinski"],
    ["Распутин", "Raspućin"], ["Будённый", "Buđoni"], ["Рудин", "Ruđin"],
    ["Орёл", "Orel"], ["Потёмкин", "Potemkin"], ["Соловьёв", "Solovjev"], ["Хрущев", "Hruščov"],
    ["Пётр", "Petar"], ["Александр Григорьевич", "Aleksandar Grigorjevič"], ["Лев Толстой", "Lav Tolstoj"], ["Льва", "Lava"],
    // German names in Russian, Ukrainian and Belarusian traditional forms.
    ["Эйзенштейн", "Ajzenštajn"], ["Рубинштейн", "Rubinštajn"], ["Кронштадт", "Kronštat"],
    ["Київ", "Kijev"], ["Харків", "Harkov"], ["Львів", "Lavov"], ["Дніпро", "Dnjepar"],
    ["Щербицький", "Ščerbicki"], ["Стоўбцы", "Stovpci"], ["Рєпін", "Rjepin"],
    // Unchanged by the lexical rules: -янин, the plain letter rules and the Olga exception.
    ["Северянин", "Severjanin"], ["Невский", "Nevski"], ["Леонид", "Leonid"], ["Тюмень", "Tjumenj"],
    ["Ольга", "Olga"], ["Москва", "Moskva"], ["Петербург", "Peterburg"], ["Васильенко", "Vasiljenko"]
  ];
  for (const [source, expected] of cases) {
    assert.equal(converter.convertText(source, script("latin")), expected, source);
  }
  // The Serbian Cyrillic output of the same names.
  assert.equal(converter.convertText("Достоевский и Нижний Новгород", script("cyrillic")), "Достојевски и Нижњи Новгород");
  assert.equal(converter.convertText("Ленин, Менделеев, Рублев", script("cyrillic")), "Лењин, Мендељејев, Рубљов");
});

test("Russian cities and figures follow the sr.wikipedia titles", () => {
  const latin = script("latin");
  // Surname part of the sr.wikipedia article title, or the city title.
  const cases = [
    ["Воронеж", "Voronjež"], ["Тольятти", "Toljati"], ["Астрахань", "Astrahan"], ["Тверь", "Tver"],
    ["Пермь", "Perm"], ["Чебоксары", "Čeboksari"], ["Норильск", "Noriljsk"], ["Брянск", "Brjansk"],
    ["Красноярск", "Krasnojarsk"], ["Ульяновск", "Uljanovsk"], ["Махачкала", "Mahačkala"],
    ["Хрущёв", "Hruščov"], ["Брежнев", "Brežnjev"], ["Черненко", "Černjenko"], ["Ельцин", "Jeljcin"],
    ["Навальный", "Navaljni"], ["Лесков", "Ljeskov"], ["Малевич", "Maljevič"], ["Малевича", "Maljeviča"],
    ["Барышников", "Barišnjikov"], ["Барышникова", "Barišnjikova"], ["Плисецкая", "Plisecka"],
    ["Чайковский", "Čajkovski"], ["Мусоргский", "Musorgski"], ["Рахманинов", "Rahmanjinov"],
    ["Скрябин", "Skrjabin"], ["Прокофьев", "Prokofjev"], ["Хачатурян", "Hačaturjan"],
    ["Рублёв", "Rubljov"], ["Репин", "Rjepin"], ["Шишкин", "Šiškin"], ["Левитан", "Levitan"],
    ["Айвазовский", "Ajvazovski"], ["Кандинский", "Kandinski"], ["Эйзенштейн", "Ajzenštajn"],
    ["Тарковский", "Tarkovski"], ["Станиславский", "Stanislavski"], ["Нуреев", "Nurejev"],
    ["Менделеев", "Mendeljejev"], ["Циолковский", "Ciolkovski"], ["Терешкова", "Tereškova"],
    ["Курчатов", "Kurčatov"], ["Лобачевский", "Lobačevski"], ["Маяковский", "Majakovski"],
    ["Бродский", "Brodski"], ["Цветаева", "Cvetajeva"], ["Крылов", "Krilov"], ["Гончаров", "Gončarov"]
  ];
  for (const [source, expected] of cases) {
    assert.equal(converter.convertText(source, latin), expected, source);
  }
  // Multi-word and hyphenated names are matched as units (sr.wikipedia: Санкт Петербург,
  // Ростов на Дону, Набережније Челни, Нижњи Новгород).
  const phrases = [
    ["Санкт-Петербург", "Sankt Peterburg"], ["Санкт-Петербурга", "Sankt Peterburga"],
    ["Санкт-Петербурге", "Sankt Peterburge"], ["Санкт Петербург", "Sankt Peterburg"],
    ["САНКТ-ПЕТЕРБУРГ", "SANKT PETERBURG"], ["Санкт‑Петербургом", "Sankt Peterburgom"],
    ["Ростов-на-Дону", "Rostov na Donu"], ["Ростова-на-Дону", "Rostova na Donu"],
    ["Ростове-на-Дону", "Rostove na Donu"], ["Набережные Челны", "Naberežnije Čelni"],
    ["Нижний Новгород", "Nižnji Novgorod"],
    ["Из Санкт-Петербурга в Ростов-на-Дону, а затем в Набережные Челны.",
      "Iz Sankt Peterburga v Rostov na Donu, a zatem v Naberežnije Čelni."]
  ];
  for (const [source, expected] of phrases) {
    assert.equal(converter.convertText(source, latin), expected, source);
  }
  assert.equal(
    converter.convertText("Ростов-на-Дону и Санкт-Петербург, Набережные Челны", script("cyrillic")),
    "Ростов на Дону и Санкт Петербург, Набережније Челни"
  );
  // Serbian Cyrillic is unchanged, whether or not a phrase matches.
  assert.equal(converter.convertText("Санкт Петербург и Ростов на Дону", script("cyrillic")), "Санкт Петербург и Ростов на Дону");
  assert.equal(converter.convertText("Ростов је град.", latin), "Rostov je grad.");
});

test("Russian lexical rules only fire on Russian forms, never on Serbian Cyrillic", () => {
  const controls = [
    ["Милена и Миленко једу поетски европски ручак.", "Milena i Milenko jedu poetski evropski ručak."],
    ["Грађанин Лав воли двоје и кое-шта.", "Građanin Lav voli dvoje i koe-šta."],
    ["Нови Сад, Београд и Крушевац.", "Novi Sad, Beograd i Kruševac."],
    ["Конфликт, лев, нижи и ленији.", "Konflikt, lev, niži i leniji."]
  ];
  for (const [source, latin] of controls) {
    assert.equal(converter.convertText(source, script("latin")), latin, source);
    assert.equal(converter.convertText(source, script("cyrillic")), source, source);
  }
  // Common words in lowercase keep the plain letter rules; only names adapt.
  assert.equal(converter.convertText("красный чёрный лев", script("latin")), "krasnij čornij lev");
  assert.equal(converter.convertText("Какая погода", script("latin")), "Kakaja pogoda");
});

function loadConverterWithGlobals(globals, { hideLoanwordModule = false } = {}) {
  const modulePath = require.resolve("../src/converter.js");
  const Module = require("node:module");
  const savedConverter = globalThis.PrepisiConverter;
  const savedModule = require.cache[modulePath];
  const saved = {};
  for (const name of Object.keys(globals)) saved[name] = globalThis[name];
  const originalLoad = Module._load;
  delete globalThis.PrepisiConverter;
  delete require.cache[modulePath];
  Object.assign(globalThis, globals);
  for (const name of Object.keys(globals)) if (globals[name] === undefined) delete globalThis[name];
  if (hideLoanwordModule) {
    Module._load = function load(request, ...rest) {
      if (request === "./loanword-spellings.js") {
        throw Object.assign(new Error("Cannot find module"), { code: "MODULE_NOT_FOUND" });
      }
      return originalLoad.call(this, request, ...rest);
    };
  }
  try {
    return require(modulePath);
  } finally {
    Module._load = originalLoad;
    globalThis.PrepisiConverter = savedConverter;
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
    require.cache[modulePath] = savedModule;
  }
}

test("loanword spellings are replaced whole-word with the source casing", () => {
  const mock = loadConverterWithGlobals({
    PrepisiLoanwords: {
      LATIN_TO_CYRILLIC: {
        "summit": "самит", "summita": "самита", "e-mail": "имејл", "jazz": "џез"
      }
    }
  });
  const cyr = (text, options = {}) => mock.convertText(text, { targetScript: "cyrillic", targetDialect: "original", ...options });
  assert.equal(cyr("Summit u Briselu."), "Самит у Бриселу.");
  assert.equal(cyr("summit SUMMIT Summita"), "самит САМИТ Самита");
  assert.equal(cyr("E-mail, e-mail i E-MAIL."), "Имејл, имејл и ИМЕЈЛ.");
  // Always on: not tied to localizeCapitals.
  assert.equal(cyr("Summit", { localizeCapitals: false }), "Самит");
  // Whole words only: a longer word that is not a key is converted letter by letter.
  assert.equal(cyr("Summiti i summit2 i jazzu"), "Суммити и summit2 и јаззу");
  // Structural protection wins: URLs and emails stay untouched.
  assert.equal(
    cyr("Summit: https://summit.example/summit ili ana@summit.hr."),
    "Самит: https://summit.example/summit или ana@summit.hr."
  );
  // Protected terms keep the user's spelling.
  assert.equal(cyr("Summit i jazz", { customProtectedTerms: ["Summit"] }), "Summit и џез");
  // Other target scripts leave the Latin spelling alone.
  assert.equal(mock.convertText("Summit u Briselu.", { targetScript: "latin", targetDialect: "original" }), "Summit u Briselu.");
});

test("capital exonyms win over overlapping loanword spellings", () => {
  const mock = loadConverterWithGlobals({
    PrepisiCapitalExonyms: { LATIN_TO_CYRILLIC: { "Summit City": "Самит Сити" } },
    PrepisiLoanwords: { LATIN_TO_CYRILLIC: { "summit": "самит" } }
  });
  const cyr = (text, options = {}) => mock.convertText(text, { targetScript: "cyrillic", targetDialect: "original", ...options });
  assert.equal(cyr("U Summit City je summit."), "У Самит Сити је самит.");
  assert.equal(cyr("U Summit City je summit.", { localizeCapitals: false }), "У Summit City је самит.");
});

test("missing loanword data is a no-op", () => {
  const mock = loadConverterWithGlobals({ PrepisiLoanwords: undefined }, { hideLoanwordModule: true });
  assert.equal(
    mock.convertText("Summit u Briselu.", { targetScript: "cyrillic", targetDialect: "original", localizeCapitals: false }),
    "Суммит у Бриселу."
  );
});

test("capitalized loanwords inside foreign names keep the whole name Latin, standalone ones convert", () => {
  const cyr = (text) => converter.convertText(text, script("cyrillic"));
  for (const name of ["Chris Rock", "The Rock", "Daily Express", "Windows Live", "Sky Shop"]) {
    assert.equal(cyr(name), name);
  }
  assert.equal(cyr("Summit u Briselu."), "Самит у Бриселу.");
  assert.equal(cyr("Jazz festival"), "Џез фестивал");
  assert.equal(cyr("SUMMIT"), "САМИТ");
});

function loadDialectDataWith(lexiconData) {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  const source = fs.readFileSync(path.join(__dirname, "..", "src", "dialect-data.js"), "utf8");
  const sandbox = { PrepisiComtextData: { pairs: [], ambiguousEkavian: [] }, PrepisiLexiconData: lexiconData };
  vm.runInNewContext(source, sandbox);
  return sandbox.PrepisiDialectData;
}

test("an input alias resolves to its group and is not a form of any group", () => {
  const data = loadDialectDataWith({
    pairs: [["probnel", "probnilj", null, 1], ["drugel", "drugilj", null, 1]],
    inputAliases: [["probnjelj", "probnilj"]]
  });
  assert.equal(data.INPUT_ALIASES.length, 1);
  const [alias, groupIndex] = data.INPUT_ALIASES[0];
  assert.equal(alias, "probnjelj");
  assert.deepEqual(Array.from(data.GROUPS[groupIndex]), ["probnel", "probnilj", null]);
  assert.deepEqual(Array.from(data.SOURCES.inputAliases.unresolved), []);
  assert.equal(data.GROUPS.some((forms) => forms.includes("probnjelj")), false);
});

test("an input alias equal to a form of any group is rejected when the merged data is built", () => {
  const pairs = [["probnel", "probnilj", null, 1]];
  // Another group's Ijekavian, Ekavian or Ikavian form, as well as the group's own canonical form.
  for (const alias of ["vjetar", "vetar", "vitar", "probnilj", "probnel"]) {
    assert.throws(
      () => loadDialectDataWith({ pairs, inputAliases: [[alias, "probnilj"]] }).INPUT_ALIASES,
      /equals a form of a dialect group/u,
      alias
    );
  }
});

test("an input alias with an unknown or shared canonical form stays unresolved, never guessed", () => {
  const data = loadDialectDataWith({
    pairs: [["aael", "xxil", null, 1], ["bbel", "xxil", null, 1]],
    inputAliases: [["nijegrupe", "nepostoji"], ["zajednicki", "xxil"]]
  });
  assert.equal(data.INPUT_ALIASES.length, 0);
  assert.deepEqual(Array.from(data.SOURCES.inputAliases.unresolved), ["nijegrupe", "zajednicki"]);
});

test("an input alias may not point at two groups", () => {
  assert.throws(() => loadDialectDataWith({
    pairs: [["aael", "aaij", null, 1], ["bbel", "bbij", null, 1]],
    inputAliases: [["dvojni", "aaij"], ["dvojni", "bbij"]]
  }).INPUT_ALIASES, /two dialect groups/u);
});

test("the merged dialect data is built on first use, not when the scripts load", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  let reads = 0;
  const lexicon = {
    get pairs() { reads += 1; return [["probnel", "probnilj", null, 1]]; },
    inputAliases: []
  };
  const sandbox = { PrepisiComtextData: { pairs: [], ambiguousEkavian: [] }, PrepisiLexiconData: lexicon };
  for (const file of ["dialect-data.js", "capital-exonyms.js", "loanword-spellings.js", "converter.js"]) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "src", file), "utf8"), sandbox);
  }
  const sandboxed = sandbox.PrepisiConverter;
  assert.equal(sandboxed.convertText("Ђак је дошао.", { targetScript: "latin" }), "Đak je došao.");
  assert.equal(reads, 0);
  // The shared index serves both the dialect conversion and the exported groups.
  assert.equal(sandboxed.convertText("probnel", { targetDialect: "ijekavian" }), "probnilj");
  assert.ok(reads > 0);
  assert.ok(sandboxed.DIALECT_GROUPS.some((forms) => forms[0] === "probnel"));
});

test("input aliases read as Ekavian or Ikavian but are never emitted and never make a form ambiguous", () => {
  const data = require("../src/dialect-data.js");
  assert.ok(data.INPUT_ALIASES.length >= 30);
  assert.deepEqual(Array.from(data.SOURCES.inputAliases.unresolved), []);
  const allForms = new Set(data.GROUPS.flatMap((forms) => forms.filter(Boolean)));
  const ambiguousEkavian = new Set(data.SOURCES.ambiguities.ekavian);
  for (const [alias, groupIndex] of data.INPUT_ALIASES) {
    const [ekavian, , ikavian] = data.GROUPS[groupIndex];
    assert.equal(allForms.has(alias), false, `${alias} must not be a group form`);
    assert.equal(ambiguousEkavian.has(ekavian), false, `${alias} points at ambiguous Ekavian ${ekavian}`);
    assert.equal(converter.convertDialectLatin(alias, "ekavian"), ekavian, `${alias} -> ekavian`);
    assert.equal(converter.convertDialectLatin(alias, "ikavian"), ikavian || alias, `${alias} -> ikavian`);
    assert.equal(converter.convertDialectLatin(alias, "ijekavian"), alias, `${alias} is not rewritten`);
    // The aliased group's Ijekavian output is its canonical form, never the alias.
    assert.notEqual(converter.convertDialectLatin(ekavian, "ijekavian"), alias);
  }
});

test("input aliases keep the source casing, work from Cyrillic and are not touched when targeting Ijekavian", () => {
  assert.equal(converter.convertText("Sjedjela je, SJEDJELI su.", dialect("ekavian")), "Sedela je, SEDELI su.");
  assert.equal(converter.convertText("Сједјела је.", dialect("ekavian", "latin")), "Sedela je.");
  assert.equal(converter.convertText("Сједјела је.", dialect("ijekavian")), "Сједјела је.");
  assert.equal(converter.convertText("Sjedjela je.", dialect("ijekavian")), "Sjedjela je.");
  assert.equal(converter.convertText("Sedela je.", dialect("ijekavian")), "Sjedila je.");
});

test("Ekavian video converts to vidio only as the verb, never as the noun", () => {
  const ije = (text) => converter.convertText(text, dialect("ijekavian"));
  const verb = [
    ["Video sam ga juče.", "Vidio sam ga juče."],
    ["Nisam video ništa.", "Nisam vidio ništa."],
    ["On je video.", "On je vidio."],
    ["Ko je video?", "Ko je vidio?"],
    ["Da li je to video Marko?", "Da li je to vidio Marko?"],
    ["Marko je ga video.", "Marko je ga vidio."],
    ["Video ga je na ulici.", "Vidio ga je na ulici."],
    ["Bih video više.", "Bih vidio više."],
    ["Mi smo video sve.", "Mi smo vidio sve."],
    ["Video je kako pada kiša.", "Vidio je kako pada kiša."],
    ["Видео сам га јуче.", "Vidio sam ga juče."],
    ["Није видео ништа.", "Nije vidio ništa."]
  ];
  for (const [input, expected] of verb) {
    const target = /\p{Script=Cyrillic}/u.test(input) ? dialect("ijekavian", "latin") : dialect("ijekavian");
    assert.equal(converter.convertText(input, target), expected, input);
  }
  const noun = [
    "Pogledajte video.",
    "Video igra je zanimljiva.",
    "Video snimak je objavljen.",
    "Novi video je objavljen.",
    "Taj video je gledan milion puta.",
    "Kratki video je viralan.",
    "Video konferencija je sutra.",
    "Imamo video nadzor u zgradi.",
    "Video"
  ];
  for (const input of noun) assert.equal(ije(input), input, input);
  assert.equal(converter.convertText("Pogledaj video", dialect("ijekavian", "cyrillic")), "Погледај видео");
  assert.equal(converter.convertText("Видео снимак", dialect("ijekavian", "latin")), "Video snimak");
  assert.equal(converter.convertText("Video sam novi video.", dialect("ikavian")), "Vidija sam novi video.");
  assert.equal(converter.convertText("Pogledajte video. Video sam ga.", dialect("ijekavian")), "Pogledajte video. Vidio sam ga.");
});

test("Ijekavian vidio stays the verb in every direction", () => {
  assert.equal(converter.convertText("Vidio sam novi video.", dialect("ekavian")), "Video sam novi video.");
  assert.equal(converter.convertText("Vidio sam", dialect("ikavian")), "Vidija sam");
});

function assertContextRows(rows, options) {
  for (const [input, expected] of rows) {
    const target = options ?? (/\p{Script=Cyrillic}/u.test(input) ? dialect("ijekavian", "cyrillic") : dialect("ijekavian"));
    assert.equal(converter.convertText(input, target), expected, input);
  }
}

test("Ekavian leti becomes ljeti only as the adverb 'in summer'", () => {
  assertContextRows([
    ["Ove godine leti 2025.", "Ove godine ljeti 2025."],
    ["Ovog leti idemo na more.", "Ovog ljeti idemo na more."],
    ["Prošlog leti smo bili u Grčkoj.", "Prošlog ljeti smo bili u Grčkoj."],
    ["Sledećeg leti putujemo.", "Sljedećeg ljeti putujemo."],
    ["Zimi i leti radimo isto.", "Zimi i ljeti radimo isto."],
    ["Leti i zimi je gužva.", "Ljeti i zimi je gužva."],
    ["Leti 2025. godine sam bio tamo.", "Ljeti 2025. godine sam bio tamo."],
    ["Svakog leti dolazimo.", "Svakog ljeti dolazimo."],
    ["Ових година лети 2025.", "Ових година љети 2025."],
    ["Прошлог лети смо били тамо.", "Прошлог љети смо били тамо."]
  ]);
  const verb = [
    "Avion leti.",
    "Ptica leti na jug.",
    "Leti na Mars.",
    "Leti brzo.",
    "Avion leti 900 km/h.",
    "Avion leti 2000 metara iznad zemlje.",
    "Leti je toplo.",
    "Ова птица лети високо.",
    "Zimi ptica leti na jug."
  ];
  for (const input of verb) {
    assert.equal(converter.convertText(input, dialect("ijekavian")), input, input);
  }
  assert.equal(converter.convertText("Avion leti.", dialect("ijekavian", "cyrillic")), "Авион лети.");
  assert.equal(converter.convertText("Ljeti je toplo.", dialect("ekavian")), "Leti je toplo.");
  assert.equal(converter.convertText("Avion leti.", dialect("ekavian")), "Avion leti.");
});

test("Ekavian leta/letu/letom become ljeta/ljetu/ljetom by default, except for flights", () => {
  assertContextRows([
    ["Ovog leta idemo na more.", "Ovog ljeta idemo na more."],
    ["Prošlog leta smo bili u Grčkoj.", "Prošlog ljeta smo bili u Grčkoj."],
    ["Tokom leta 2025. bilo je vruće.", "Tokom ljeta 2025. bilo je vruće."],
    ["Zime i leta su različiti.", "Zime i ljeta su različiti."],
    ["Do leta ćemo završiti.", "Do ljeta ćemo završiti."],
    ["Od leta radim ovde.", "Od ljeta radim ovdje."],
    ["Tokom leta je bilo toplo.", "Tokom ljeta je bilo toplo."],
    ["U toku leta smo putovali.", "U toku ljeta smo putovali."],
    ["Početkom leta je počelo.", "Početkom ljeta je počelo."],
    ["Sredinom leta smo otišli.", "Sredinom ljeta smo otišli."],
    ["Krajem leta se vraćamo.", "Krajem ljeta se vraćamo."],
    ["Kraj leta je blizu.", "Kraj ljeta je blizu."],
    ["Preko leta radim.", "Preko ljeta radim."],
    ["Za vreme leta je vruće.", "Za vrijeme ljeta je vruće."],
    ["Leta su prolazila.", "Ljeta su prolazila."],
    ["Prošla su tri leta.", "Prošla su tri ljeta."],
    ["Sva leta su bila topla.", "Sva ljeta su bila topla."],
    ["Mnogo leta je prošlo.", "Mnogo ljeta je prošlo."],
    ["Letom je bilo toplo.", "Ljetom je bilo toplo."],
    ["Ovim letom idemo na more.", "Ovim ljetom idemo na more."],
    ["Tim letom smo se upoznali.", "Tim ljetom smo se upoznali."],
    ["Ovom letom sam srećan.", "Ovom ljetom sam srećan."],
    ["Tom letu se radujem.", "Tom ljetu se radujem."],
    ["Ovom letu se radujem.", "Ovom ljetu se radujem."],
    ["Radujem se letu na moru.", "Radujem se ljetu na moru."],
    ["Tog letu se radujem.", "Tog ljetu se radujem."],
    ["Прошлог лета смо путовали.", "Прошлог љета смо путовали."],
    ["Лета су пролазила.", "Љета су пролазила."],
    ["Током лета је било топло.", "Током љета је било топло."],
    ["Лета 2025. је било топло.", "Љета 2025. је било топло."],
    ["Почетком лета идемо.", "Почетком љета идемо."],
    ["Радујем се лету на мору.", "Радујем се љету на мору."]
  ]);
  for (const input of [
    "Otkazivanje leta je skupo.",
    "Kašnjenje leta je dugo.",
    "Broj leta je poznat.",
    "Cijena leta je visoka.",
    "Karta za let leta.",
    "Putnici leta su stigli.",
    "Posada leta je spremna.",
    "Tokom leta aviona bilo je mirno.",
    "Tokom leta avion je pao.",
    "Povratnog leta nema.",
    "Direktnog leta nema.",
    "Aerodrom leta nije pronašao.",
    "Čarter leta je otkazan.",
    "Putnici u letu su mirni.",
    "Ptica u letu.",
    "Bio sam na letu za Beč.",
    "Leta Gospodnjeg 1389.",
    "Број лета је велик.",
    "Отказивање лета је скупо.",
    "Путници у лету су мирни.",
    "Лета Господњег 1389."
  ]) {
    assert.equal(converter.convertText(input, dialect("ijekavian")), input, input);
  }
  assert.equal(converter.convertText("Ljeta su duga.", dialect("ekavian")), "Leta su duga.");
  assert.equal(converter.convertText("Cena leta je visoka.", dialect("ijekavian")), "Cijena leta je visoka.");
  assert.equal(converter.convertText("Po ljetu i ljetom.", dialect("ekavian")), "Po letu i letom.");
  assert.equal(converter.convertText("Radujem se ljetu na moru.", dialect("ekavian")), "Radujem se letu na moru.");
  assert.equal(converter.convertText("Љета су дуга.", dialect("ekavian", "cyrillic")), "Лета су дуга.");
  assert.equal(converter.convertText("Радујем се љету на мору.", dialect("ekavian", "cyrillic")), "Радујем се лету на мору.");
});

test("Ekavian sveta/svetu become svijeta/svijetu as 'world', not the holy feminine", () => {
  assertContextRows([
    ["Širom sveta se priča o tome.", "Širom svijeta se priča o tome."],
    ["Prvenstvo sveta počinje.", "Prvenstvo svijeta počinje."],
    ["Živi u svetu bez mira.", "Živi u svijetu bez mira."],
    ["Kraj sveta je blizu.", "Kraj svijeta je blizu."],
    ["Najbolji u svetu.", "Najbolji u svijetu."],
    ["Sveta je velika i lepa.", "Svijeta je velika i lijepa."],
    ["Широм света се прича.", "Широм свијета се прича."],
    ["Живи у свету без мира.", "Живи у свијету без мира."]
  ]);
  for (const input of [
    "Otišli su na Svetu Goru.",
    "Bila je Sveta Gora.",
    "To je sveta tajna.",
    "Poškropi svetu vodicu.",
    "Slavimo Svetu Petku.",
    "Pomoli se svetu Anu.",
    "Dođoše u svetu zemlju.",
    "Pročitaj svetu knjigu.",
    "Prisustvuj svetu misu.",
    "Na Svetu Trojicu idemo.",
    "Служили су свету литургију."
  ]) {
    assert.equal(converter.convertText(input, dialect("ijekavian")), input, input);
  }
});

test("Ekavian svetom becomes svijetom only as 'world', never as the saint's title", () => {
  assertContextRows([
    ["Pred svetom je dug put.", "Pred svijetom je dug put."],
    ["Sa celim svetom se družimo.", "Sa cijelim svijetom se družimo."],
    ["S čitavim svetom ne možeš ratovati.", "S čitavim svijetom ne možeš ratovati."],
    ["Trče za svetom.", "Trče za svijetom."],
    ["Nad svetom lebdi pesma.", "Nad svijetom lebdi pjesma."],
    ["Među svetom nema mira.", "Među svijetom nema mira."],
    ["Putuje svetom već godinama.", "Putuje svijetom već godinama."],
    ["Пред светом је дуг пут.", "Пред свијетом је дуг пут."],
    ["Са целим светом се дружимо.", "Са цијелим свијетом се дружимо."]
  ]);
  const saint = [
    "Sa svetom Savom.",
    "Pred svetom Petrom.",
    "Sa Svetom Petrom smo bili.",
    "Sa svetom pismom.",
    "Pred svetom vodom.",
    "Svetom ratu su se protivili.",
    "Sa svetom liturgijom.",
    "Svetom Savi se mole.",
    "Са светом Савом."
  ];
  for (const input of saint) {
    assert.equal(converter.convertText(input, dialect("ijekavian")), input, input);
  }
  assert.equal(converter.convertText("Pred svijetom.", dialect("ekavian")), "Pred svetom.");
});

test("Ekavian veće/veća/veću/većem become vijeće forms only as the noun 'council'", () => {
  assertContextRows([
    ["Gradsko veće je odlučilo.", "Gradsko vijeće je odlučilo."],
    ["Odluka opštinskog veća.", "Odluka opštinskog vijeća."],
    ["Sednica sudskog veća.", "Sjednica sudskog vijeća."],
    ["Radi u gradskom veću.", "Radi u gradskom vijeću."],
    ["Sa nadzornim većem se sastao.", "Sa nadzornim vijećem se sastao."],
    ["Izvršno veće je zasedalo.", "Izvršno vijeće je zasjedalo."],
    ["Predstavnici su ušli u Veće.", "Predstavnici su ušli u Vijeće."],
    ["Veće je odlučilo da usvoji budžet.", "Vijeće je odlučilo da usvoji budžet."],
    ["Član veća je odstupio.", "Član vijeća je odstupio."],
    ["Nastavna veća zasedaju.", "Nastavna vijeća zasjedaju."],
    ["Градско веће је одлучило.", "Градско вијеће је одлучило."],
    ["Одлука општинског већа.", "Одлука општинског вијећа."]
  ]);
  const comparative = [
    "Veće iskustvo je prednost.",
    "Sve veće gužve.",
    "Što veće, to bolje.",
    "Imamo veću kuću.",
    "Razgovarao je sa većem brojem ljudi.",
    "Mi smo veća porodica.",
    "Ovo je veće od juče.",
    "Postoji veća šansa.",
    "Веће искуство је предност.",
    "Имамо већу кућу."
  ];
  for (const input of comparative) {
    assert.equal(converter.convertText(input, dialect("ijekavian")), input, input);
  }
  assert.equal(converter.convertText("Veće iskustvo.", dialect("ijekavian", "cyrillic")), "Веће искуство.");
});

test("Ijekavian vijeće, ljeti and svijetom still convert to the Ekavian forms", () => {
  assertContextRows([
    ["Gradsko vijeće je odlučilo.", "Gradsko veće je odlučilo."],
    ["Vijeće je odlučilo.", "Veće je odlučilo."],
    ["Odluka vijeća.", "Odluka veća."],
    ["U vijeću.", "U veću."],
    ["Sa vijećem.", "Sa većem."],
    ["Ljeti je toplo.", "Leti je toplo."],
    ["Pred svijetom.", "Pred svetom."],
    ["Вијеће је одлучило.", "Веће је одлучило."]
  ], dialect("ekavian"));
  assert.equal(converter.convertText("Veće iskustvo je veće od vijeća.", dialect("ekavian")), "Veće iskustvo je veće od veća.");
});

test("Ekavian Vera, Levi and Bela stay as names; the common words still convert", () => {
  assertContextRows([
    ["Vera Jovanović je došla.", "Vera Jovanović je došla."],
    ["Primo Levi je pisac.", "Primo Levi je pisac."],
    ["Levi Strauss je osnovao firmu.", "Levi Strauss je osnovao firmu."],
    ["Bela Bartok je komponovao.", "Bela Bartok je komponovao."],
    ["Bela Lugosi je glumio Drakulu.", "Bela Lugosi je glumio Drakulu."],
    ["Bela Tarr je režirao film.", "Bela Tarr je režirao film."],
    ["Juče sam sreo Veru Jovanović.", "Juče sam sreo Veru Jovanović."],
    ["Marija i Vera su došle.", "Marija i Vera su došle."],
    ["Pričao sam sa Verom.", "Pričao sam sa Verom."],
    ["Koncert Bele Bartoka.", "Koncert Bele Bartoka."],
    ["Vera je velika.", "Vjera je velika."],
    ["Moja vera u Boga.", "Moja vjera u Boga."],
    ["Vera, nada i ljubav.", "Vjera, nada i ljubav."],
    ["Daj mi veru.", "Daj mi vjeru."],
    ["Levi bok me boli.", "Lijevi bok me boli."],
    ["Skrenuo je levi.", "Skrenuo je lijevi."],
    ["Bela boja i beli luk.", "Bijela boja i bijeli luk."],
    ["Bela kuća je saopštila.", "Bijela kuća je saopštila."],
    ["Izjavila je Bela kuća.", "Izjavila je Bijela kuća."],
    ["Pila je belu kafu.", "Pila je bijelu kafu."],
    ["Вера Јовановић је дошла.", "Вера Јовановић је дошла."],
    ["Примо Леви је писац.", "Примо Леви је писац."],
    ["Бела Барток је компоновао.", "Бела Барток је компоновао."],
    ["Моја вера и леви бок.", "Моја вјера и лијеви бок."],
    ["Бела боја.", "Бијела боја."]
  ]);
  // Place names written with capitals stay as written.
  assertContextRows([
    ["Bela Crkva je grad.", "Bela Crkva je grad."],
    ["Beli Manastir.", "Beli Manastir."]
  ]);
});

test("Vjera, lijevi and bijela convert to the Ekavian forms regardless of the name rule", () => {
  assertContextRows([
    ["Vjera Jovanović je došla.", "Vera Jovanović je došla."],
    ["Moja vjera.", "Moja vera."],
    ["Lijevi bok.", "Levi bok."],
    ["Bijela boja.", "Bela boja."],
    ["Primo Levi i lijevi bok.", "Primo Levi i levi bok."],
    ["Вјера и лијеви.", "Вера и леви."]
  ], dialect("ekavian"));
});

test("Ekavian mesni/mesna stays 'of meat' and becomes mjesni only for local administration", () => {
  assertContextRows([
    ["Mesna zajednica Zvezdara.", "Mjesna zajednica Zvjezdara."],
    ["Predsednik mesnog odbora.", "Predsjednik mjesnog odbora."],
    ["Mesni narodni odbor je zasedao.", "Mjesni narodni odbor je zasjedao."],
    ["Mesni i opštinski odbori.", "Mjesni i opštinski odbori."],
    ["Mesna samouprava i mesna kancelarija.", "Mjesna samouprava i mjesna kancelarija."],
    ["Pokopan je na mesnom groblju.", "Pokopan je na mjesnom groblju."],
    ["U mesnim zajednicama.", "U mjesnim zajednicama."],
    ["Mesna vlast.", "Mjesna vlast."],
    ["Месна заједница.", "Мјесна заједница."],
    ["Мјесни одбор.", "Мјесни одбор."],
    ["Mesne prerađevine su skupe.", "Mesne prerađevine su skupe."],
    ["Mesni narezak i mesna industrija.", "Mesni narezak i mesna industrija."],
    ["Radi u mesnoj industriji.", "Radi u mesnoj industriji."],
    ["Ne jede mesno jelo.", "Ne jede mesno jelo."],
    ["Mesnih proizvoda nema.", "Mesnih proizvoda nema."],
    ["Месне прерађевине.", "Месне прерађевине."]
  ]);
  assertContextRows([
    ["Mjesna zajednica i mjesni odbor.", "Mesna zajednica i mesni odbor."],
    ["Мјесни одбор.", "Месни одбор."]
  ], dialect("ekavian"));
});

test("keeps bare domain names Latin while converting surrounding words", () => {
  const cyr = script("cyrillic");
  assert.equal(
    converter.convertText("Postavi Nova.rs za omiljeni Google izvor", cyr),
    "Постави Nova.rs за омиљени Google извор"
  );
  assert.equal(
    converter.convertText("Čitaj N1info.rs, Index.hr, Klix.ba i b92.net.", cyr),
    "Читај N1info.rs, Index.hr, Klix.ba и b92.net."
  );
  assert.equal(
    converter.convertText("Vidi danas.rs/vesti/tekst. Dobro", cyr),
    "Види danas.rs/vesti/tekst. Добро"
  );
  assert.equal(
    converter.convertText("example.com i sub.domain.co.uk", cyr),
    "example.com и sub.domain.co.uk"
  );
  assert.equal(
    converter.convertText("Foto: Vesna Lalić/Nova.rs", cyr),
    "Фото: Весна Лалић/Nova.rs"
  );
  assert.equal(
    converter.convertText("Mleko na Vijesti.me i dete", dialect("ijekavian", "cyrillic")),
    "Млијеко на Vijesti.me и дијете"
  );
});

test("bare domain protection leaves dialect ranges aligned", () => {
  const { text, dialectRanges } = converter.convertTextDetailed(
    "Mleko na Nova.rs i dete",
    dialect("ijekavian", "cyrillic")
  );
  assert.deepEqual(
    dialectRanges.map((range) => text.slice(range.start, range.end)),
    ["Млијеко", "дијете"]
  );
});

test("bare domain protection does not touch numbers, dates, abbreviations or initials", () => {
  assert.equal(
    converter.convertText("Cena je 1.250,00 din, 12.5.2024. dr. Ivić, tj. dobro, St. Louis, J.K. Rowling", script("cyrillic")),
    "Цена је 1.250,00 дин, 12.5.2024. др. Ивић, тј. добро, Ст. Лоуис, Ј.К. Rowling"
  );
});
