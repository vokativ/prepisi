(function initialisePrepisiConverter(root) {
  "use strict";

  if (root.PrepisiConverter) return;

  // Serbian and Macedonian letters first, then the letters of the other
  // Cyrillic languages written in the same BCMS Latin style so that Ukrainian,
  // Belarusian, Russian, Bulgarian and Kazakh names never come out in mixed
  // script. ъ and ь are context-dependent and handled in cyrillicToLatin
  // (Pravopis srpskoga jezika, Matica srpska 2010, "Transkripcija: ruski", pp.
  // 216-222, as summarised at sr.wikipedia.org "Википедија:Транскрипција са
  // руског језика"); the table entries below are the context-free fallbacks.
  const CYRILLIC_TO_LATIN = Object.freeze({
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "ђ": "đ",
    "е": "e", "ж": "ž", "з": "z", "и": "i", "ј": "j", "к": "k",
    "л": "l", "љ": "lj", "м": "m", "н": "n", "њ": "nj", "о": "o",
    "п": "p", "р": "r", "с": "s", "т": "t", "ћ": "ć", "у": "u",
    "ф": "f", "х": "h", "ц": "c", "ч": "č", "џ": "dž", "ш": "š",
    "ѓ": "đ", "ќ": "ć", "ѕ": "dz", "ѐ": "e", "ѝ": "i",
    "ё": "jo", "ы": "i", "э": "e", "ъ": "", "ь": "", "щ": "šč",
    "ю": "ju", "я": "ja", "й": "j", "є": "je", "ї": "ji", "і": "i",
    "ґ": "g", "ў": "v", "ә": "a", "ғ": "g", "қ": "k", "ң": "n",
    "ө": "o", "ұ": "u", "ү": "u", "һ": "h"
  });

  const LATIN_TO_CYRILLIC = Object.freeze({
    "a": "а", "b": "б", "c": "ц", "č": "ч", "ć": "ћ", "d": "д",
    "dž": "џ", "đ": "ђ", "e": "е", "f": "ф", "g": "г", "h": "х",
    "i": "и", "j": "ј", "k": "к", "l": "л", "lj": "љ", "m": "м",
    "n": "н", "nj": "њ", "o": "о", "p": "п", "r": "р", "s": "с", "ś": "с́",
    "š": "ш", "t": "т", "u": "у", "v": "в", "z": "з", "ź": "з́", "ž": "ж"
  });
  const LATIN_TO_CYRILLIC_UPPER = Object.freeze(Object.fromEntries(
    Object.entries(LATIN_TO_CYRILLIC).map(([latin, cyrillic]) => [latin, cyrillic.toUpperCase()])
  ));

  // Resolved at use time, not load time: script-only tabs do not load the
  // dialect files, and the popup may inject them after this file ran.
  let dialectData = null;
  function resolveDialectData() {
    if (dialectData) return dialectData;
    dialectData = root.PrepisiDialectData || null;
    if (!dialectData && typeof module !== "undefined" && module.exports) {
      // Node-based checks load the same browser data file without bundling.
      dialectData = require("./dialect-data.js");
    }
    return dialectData;
  }

  let companyData = root.PrepisiCompanyNames;
  if (!companyData && typeof module !== "undefined" && module.exports) {
    companyData = require("./generated/company-names.js");
  }

  // Optional: absent data simply disables the capital-city exonym feature.
  let capitalExonyms = root.PrepisiCapitalExonyms;
  if (!capitalExonyms && typeof module !== "undefined" && module.exports) {
    try {
      capitalExonyms = require("./capital-exonyms.js");
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") throw error;
    }
  }

  // Optional: loanwords that Croatian prints in the source-language spelling
  // (summit) while Serbian has an adapted Cyrillic form (самит). Absent data
  // disables the feature.
  let loanwordData = root.PrepisiLoanwords;
  if (!loanwordData && typeof module !== "undefined" && module.exports) {
    try {
      loanwordData = require("./loanword-spellings.js");
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") throw error;
    }
  }

  const EXONYM_APOSTROPHES = /['\u2019\u02bc]/gu;
  // A key containing an apostrophe also matches the typographic variants.
  function apostropheVariants(latin) {
    if (!latin.includes("'") && !latin.includes("\u2019") && !latin.includes("\u02bc")) return [latin];
    return Array.from(new Set(["'", "\u2019", "\u02bc"].map((mark) => latin.replace(EXONYM_APOSTROPHES, mark))));
  }

  // Kept as a compact fallback for one-file embeds. The extension itself loads
  // the reviewed, family-based data file before this converter.
  const LEGACY_DIALECT_GROUPS = Object.freeze([
    ["mleko", "mlijeko", "mliko"], ["mleka", "mlijeka", "mlika"],
    ["mleku", "mlijeku", "mliku"], ["mlekom", "mlijekom", "mlikom"],
    ["mlečni", "mliječni", "mlični"], ["mlečna", "mliječna", "mlična"],
    ["mlečno", "mliječno", "mlično"],
    ["vreme", "vrijeme", "vrime"], ["vremena", "vremena", "vrimena"],
    ["vremenu", "vremenu", "vrimenu"], ["vremenom", "vremenom", "vrimenom"],
    ["reč", "riječ", "rič"], ["reči", "riječi", "riči"],
    ["rečima", "riječima", "ričima"], ["rečnik", "rječnik", "ričnik"],
    ["reka", "rijeka", "rika"], ["reke", "rijeke", "rike"],
    ["reku", "rijeku", "riku"], ["rekom", "rijekom", "rikom"],
    ["mesto", "mjesto", "misto"], ["mesta", "mjesta", "mista"],
    ["mestu", "mjestu", "mistu"], ["mestom", "mjestom", "mistom"],
    ["mesni", "mjesni", "misni"],
    ["uvek", "uvijek", "uvik"], ["zauvek", "zauvijek", "zauvik"],
    ["gde", "gdje", "di"], ["ovde", "ovdje", "ovdi"],
    ["negde", "negdje", "negdi"], ["nigde", "nigdje", "nigdi"],
    ["svugde", "svugdje", "svugdi"],
    ["cvet", "cvijet", "cvit"], ["cveta", "cvijeta", "cvita"],
    ["cvetu", "cvijetu", "cvitu"], ["cvetovi", "cvjetovi", "cvitovi"],
    ["cveće", "cvijeće", "cviće"],
    ["sneg", "snijeg", "snig"], ["snega", "snijega", "sniga"],
    ["snegu", "snijegu", "snigu"],
    ["greh", "grijeh", "grih"], ["greha", "grijeha", "griha"],
    ["grešni", "grješni", "grišni"],
    ["smeh", "smijeh", "smih"], ["smeha", "smijeha", "smiha"],
    ["smešan", "smiješan", "smišan"], ["smešno", "smiješno", "smišno"],
    ["lep", "lijep", "lip"], ["lepa", "lijepa", "lipa"],
    ["lepo", "lijepo", "lipo"], ["lepi", "lijepi", "lipi"],
    ["lepog", "lijepog", "lipog"], ["lepše", "ljepše", "lipše"],
    ["dete", "dijete", "dite"], ["deteta", "djeteta", "diteta"],
    ["detetu", "djetetu", "ditetu"], ["detetom", "djetetom", "ditetom"],
    ["deca", "djeca", "dica"], ["dece", "djece", "dice"],
    ["deci", "djeci", "dici"], ["dečji", "dječji", "dičji"],
    ["čovek", "čovjek", "čovik"], ["čoveka", "čovjeka", "čovika"],
    ["čoveku", "čovjeku", "čoviku"], ["čovekom", "čovjekom", "čovikom"],
    ["čovečji", "čovječji", "čovičji"],
    ["dve", "dvije", "dvi"], ["dvema", "dvjema", "dvima"],
    ["posle", "poslije", "posli"],
    ["nedelja", "nedjelja", "nedilja"], ["nedelje", "nedjelje", "nedilje"],
    ["nedelju", "nedjelju", "nedilju"],
    ["ponedeljak", "ponedjeljak", "ponediljak"],
    ["ponedeljka", "ponedjeljka", "ponediljka"],
    ["sreda", "srijeda", "srida"], ["srede", "srijede", "sride"],
    ["sredu", "srijedu", "sridu"],
    ["levo", "lijevo", "livo"], ["levi", "lijevi", "livi"],
    ["leva", "lijeva", "liva"],
    ["sledeći", "sljedeći", "sljedeći"], ["sledeća", "sljedeća", "sljedeća"],
    ["sledeće", "sljedeće", "sljedeće"],
    ["promena", "promjena", "promina"], ["promene", "promjene", "promine"],
    ["promeniti", "promijeniti", "prominit"],
    ["rešenje", "rješenje", "rišenje"], ["rešenja", "rješenja", "rišenja"],
    ["uspeh", "uspjeh", "uspih"], ["uspeha", "uspjeha", "uspiha"],
    ["vest", "vijest", "vist"], ["vesti", "vijesti", "visti"],
    ["obavest", "obavijest", "obavist"], ["obavesti", "obavijesti", "obavisti"],
    ["izveštaj", "izvještaj", "izvištaj"], ["izveštaja", "izvještaja", "izvištaja"],
    ["razumeti", "razumjeti", "razumit"], ["razumeo", "razumio", "razumija"],
    ["živeti", "živjeti", "živit"], ["živeo", "živio", "živija"],
    ["voleti", "voljeti", "volit"], ["voleo", "volio", "volija"],
    ["videti", "vidjeti", "vidit"], ["video", "vidio", "vidija"],
    ["sedeti", "sjediti", "sidit"], ["sedeo", "sjedio", "sidija"],
    ["sesti", "sjesti", "sist"],
    ["pevati", "pjevati", "pivat"], ["pevao", "pjevao", "piva"],
    ["pesma", "pjesma", "pisma"], ["pesme", "pjesme", "pisme"]
  ]);

  const DIALECTS = Object.freeze(["ekavian", "ijekavian", "ikavian"]);

  // The reviewed data file (dialect-data.js) resolves the word in its own,
  // lazily built table: script-only use never pays for it. Its input aliases
  // read like Ijekavian forms but are never emitted. Only the legacy fallback
  // (no data file) builds an index here.
  let legacyIndex = null;
  function lookupDialectForm(lower, dialectIndex) {
    const data = resolveDialectData();
    if (data) return data.lookup(lower, dialectIndex);
    if (!legacyIndex) {
      legacyIndex = Object.fromEntries(DIALECTS.map((dialect) => [dialect, new Map()]));
      LEGACY_DIALECT_GROUPS.forEach((forms, groupIndex) => {
        forms.forEach((form, column) => {
          if (!form) return;
          const map = legacyIndex[DIALECTS[column]];
          const current = map.get(form);
          if (current === undefined || current === groupIndex) map.set(form, groupIndex);
          else map.set(form, null);
        });
      });
    }
    for (const dialect of DIALECTS) {
      const candidate = legacyIndex[dialect].get(lower);
      if (candidate !== undefined && candidate !== null) return LEGACY_DIALECT_GROUPS[candidate][dialectIndex] || null;
    }
    return null;
  }

  const DEFAULT_PROTECTED_TERMS = Object.freeze([
    "Google", "YouTube", "Facebook", "Instagram", "WhatsApp", "Microsoft",
    "Apple", "Amazon", "Netflix", "Spotify", "Samsung", "Sony", "PlayStation",
    "Xbox", "Nintendo", "Adobe", "Intel", "NVIDIA", "Android", "Chrome",
    "Firefox", "GitHub", "LinkedIn", "TikTok", "Telegram", "Viber", "Zoom",
    "OpenAI", "Coca-Cola", "Pepsi", "IKEA", "Lidl", "Nike", "Adidas", "Rimac",
    "Glovo", "Forbes", "Klix", "N1", "RTS", "HRT", "BBC", "FAZ", "Wwin",
    "Luštica Bay", "City kvart", "Lake Fest"
  ]);
  // These collide with ordinary lowercase words, so only their official casing
  // is protected automatically. Users can still add any casing in settings.
  const DEFAULT_CASE_SENSITIVE_TERMS = Object.freeze(Array.from(new Set([
    "Meta", "X", ...(companyData?.EXACT_CASE_NAMES || [])
  ])).sort((left, right) => right.length - left.length || left.localeCompare(right, "en")));

  const CYRILLIC_RE = /\p{Script=Cyrillic}/u;
  const LATIN_RE = /\p{Script=Latin}/u;
  // Match the whole alphabetic token before deciding whether it belongs to the
  // supported alphabet. Otherwise `quiz` would be seen as `uiz`, producing a
  // broken mixed-script word.
  const WORD_RE = /[\p{Script=Latin}\p{Script=Cyrillic}\p{M}]+/gu;
  const BSH_LATIN_WORD_RE = /^[A-PR-VZČĆŽŠĐŚŹa-pr-vzčćžšđśź]+$/u;
  const LETTER_OR_NUMBER_RE = /[\p{L}\p{N}]/u;
  const CASE_SENSITIVE_TERM_RE = DEFAULT_CASE_SENSITIVE_TERMS.length
    ? new RegExp(DEFAULT_CASE_SENSITIVE_TERMS
      .map((term) => term.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
      .join("|"), "gu")
    : null;

  // Latin surface form -> Serbian Cyrillic, plus the ALL-CAPS form of each key.
  // Keys may contain spaces, hyphens, periods, commas and apostrophes
  // ("Washington, D.C."); the regex below matches them as whole units.
  const EXONYM_LOOKUP = new Map();
  for (const [latin, cyrillic] of Object.entries(capitalExonyms?.LATIN_TO_CYRILLIC || {})) {
    for (const variant of apostropheVariants(latin)) EXONYM_LOOKUP.set(variant, cyrillic);
  }
  for (const [latin, cyrillic] of Array.from(EXONYM_LOOKUP)) {
    const upperLatin = latin.toLocaleUpperCase("sr");
    if (!EXONYM_LOOKUP.has(upperLatin)) EXONYM_LOOKUP.set(upperLatin, cyrillic.toLocaleUpperCase("sr"));
  }
  // Context-gated forms (e.g. the capital of Grenada, which is also a common
  // Latin name elsewhere): form -> [{ cyrillic, context }]. A form that is also
  // unconditional stays unconditional.
  const CONTEXTUAL_LOOKUP = new Map();
  for (const entry of capitalExonyms?.CONTEXTUAL || []) {
    for (const [latin, cyrillic] of entry.forms) {
      for (const variant of apostropheVariants(latin)) {
        if (EXONYM_LOOKUP.has(variant)) continue;
        if (!CONTEXTUAL_LOOKUP.has(variant)) CONTEXTUAL_LOOKUP.set(variant, []);
        CONTEXTUAL_LOOKUP.get(variant).push({ cyrillic, context: entry.context });
      }
    }
  }
  for (const [latin, candidates] of Array.from(CONTEXTUAL_LOOKUP)) {
    const upperLatin = latin.toLocaleUpperCase("sr");
    if (EXONYM_LOOKUP.has(upperLatin) || CONTEXTUAL_LOOKUP.has(upperLatin)) continue;
    CONTEXTUAL_LOOKUP.set(upperLatin, candidates.map(({ cyrillic, context }) => ({
      cyrillic: cyrillic.toLocaleUpperCase("sr"), context
    })));
  }
  // Longest first: JS alternation takes the first alternative that matches.
  function exonymPattern(keys, flags = "gu") {
    return keys.length
      ? new RegExp("(?<![\\p{L}\\p{N}])(?:" + keys
        .sort((left, right) => right.length - left.length || left.localeCompare(right, "en"))
        .map((term) => term.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
        .join("|") + ")(?![\\p{L}\\p{N}])", flags)
      : null;
  }
  const EXONYM_RE = exonymPattern(Array.from(EXONYM_LOOKUP.keys()));
  const CONTEXTUAL_RE = exonymPattern(Array.from(CONTEXTUAL_LOOKUP.keys()));

  // Loanword spelling -> Serbian Cyrillic form, both lowercase. Matching is
  // case-insensitive; the source casing is re-applied to the Cyrillic form.
  const LOANWORD_LOOKUP = new Map(Object.entries(loanwordData?.LATIN_TO_CYRILLIC || {}));
  const LOANWORD_RE = exonymPattern(Array.from(LOANWORD_LOOKUP.keys()), "giu");

  // Sentence ends for the context check: [.!?]+ before whitespace or the end,
  // except after a one-letter abbreviation part ("D.C.") or St/Mt/Ft/Sv.
  const SENTENCE_END_RE = /[.!?]+(?=\s|$)/gu;
  const ABBREVIATION_BEFORE_RE = /(?<![\p{L}\p{N}])(?:St|Mt|Ft|Sv)$/u;
  function sentenceEnds(text) {
    const ends = [];
    for (const match of text.matchAll(SENTENCE_END_RE)) {
      const start = match.index;
      if (match[0] === ".") {
        const previous = start > 0 ? text[start - 1] : "";
        const beforePrevious = start > 1 ? text[start - 2] : "";
        if (/\p{L}/u.test(previous) && (beforePrevious === "" || beforePrevious === "." || /\s/u.test(beforePrevious))) continue;
        if (ABBREVIATION_BEFORE_RE.test(text.slice(Math.max(0, start - 3), start))) continue;
      }
      ends.push(start + match[0].length);
    }
    return ends;
  }

  // Lowercase words that link the parts of a Latin name ("Ciudad de México").
  // `da`, `do`, `di` and `van` are also ordinary Serbian words, so they only
  // bridge when the name part on their left is itself kept Latin.
  const NAME_PARTICLES = new Set([
    "de", "del", "della", "dei", "degli", "des", "di", "da", "do", "dos", "das",
    "du", "la", "le", "el", "van", "von", "der", "den", "of", "and"
  ]);
  const AMBIGUOUS_NAME_PARTICLES = new Set(["da", "do", "di", "van"]);
  const LATIN_NAME_TOKEN_RE = /[\p{Script=Latin}\p{M}'’]+/gu;
  const FOREIGN_SEQUENCE_RE = /^[CSTP]h|ch|sh|th|ph|ck|tz|sz|cz|gy/u;

  function isAllCaps(value) {
    const letters = Array.from(value).filter((character) => LATIN_RE.test(character) || CYRILLIC_RE.test(character)).join("");
    return letters.length > 0 && letters === letters.toLocaleUpperCase("sr");
  }

  function applyCase(source, target) {
    if (isAllCaps(source)) return target.toLocaleUpperCase("sr");
    const lower = source.toLocaleLowerCase("sr");
    if (source === lower) return target;
    const title = lower.charAt(0).toLocaleUpperCase("sr") + lower.slice(1);
    if (source === title) return target.charAt(0).toLocaleUpperCase("sr") + target.slice(1);
    return target;
  }

  // Context rules for the letters that are not Serbian or Macedonian. Source:
  // Pravopis srpskoga jezika (Matica srpska, 2010), "Transkripcija: ruski",
  // pp. 216-222, summarised at sr.wikipedia.org/wiki/Википедија:Транскрипција_са_руског_језика;
  // Croatian practice agrees (Hrvatski pravopis 6.2: Anatoljevič, Dnjepar,
  // Aksjonov; Hrvatska enciklopedija: Jeljcin).
  //   ъ before е -> j (Objekt); otherwise dropped.
  //   ь before е, и, о -> j (Arsenjev, Zaharjin, Iljič); before я ю ё є ї the
  //     letter already carries its own j, so ь adds nothing; otherwise after
  //     л/н -> j (Gogolj, Kazanj, Jeljcin), after any other consonant dropped.
  //     The one attested exception is Ольга -> Olga.
  //   ё after ж ч ш щ -> o (Lihačov, Hruščov), otherwise jo.
  //   Word-initial е or е after a vowel -> je (Jeljcin, Jevgenij). Serbian е
  //     must stay e, so this only fires in words that contain a letter absent
  //     from Serbian Cyrillic (ъ ь ё ы э я ю й) and none of the Ukrainian-only
  //     letters і ї є ґ, where е is not iotated.
  const RUSSIAN_MARKER_RE = /[ъьёыэяюй]/u;
  const UKRAINIAN_ONLY_RE = /[іїєґ]/u;
  const OLGA_RE = /^ольг(?:а|и|е|у|ой)$/u;
  const COMBINING_MARK_RE = /^\p{M}$/u;

  // Russian (and traditional Ukrainian/Belarusian) forms that the letter rules
  // above cannot reach: Pravopis srpskoga jezika (2010), "Transkripcija: ruski",
  // pp. 216-222 and "Transkripcija: slovenski jezici", pp. 175-179, as listed at
  // sr.wikipedia.org "Википедија:Транскрипција са руског језика" and
  // "Википедија:Транскрипција са словенских језика". Serbian Cyrillic must stay
  // untouched, so every entry is a whole word (stem + listed case ending), and
  // matches only in Title Case or ALL CAPS (a name) unless marked `anyCase`
  // because the stem itself contains a Russian-only letter.
  const RUSSIAN_SURNAME_ENDINGS = Object.freeze([
    ["", ""], ["а", "a"], ["у", "u"], ["ом", "om"], ["ым", "im"], ["е", "e"],
    ["ы", "i"], ["ой", "oj"], ["ых", "ih"], ["ыми", "imi"]
  ]);
  // Толстой is felt as a noun: Толстој - Толстоја - Толстоју - Толстојем.
  const RUSSIAN_NOUN_OJ_ENDINGS = Object.freeze([
    ["ой", "oj"], ["ого", "oja"], ["ому", "oju"], ["ым", "ojem"], ["ом", "oju"]
  ]);
  // Adjectival surnames take adjective endings: Чорни - Чорног(а).
  const RUSSIAN_ADJECTIVE_ENDINGS = Object.freeze([
    ["ий", "i"], ["ый", "i"], ["ая", "a"], ["ое", "o"], ["ого", "og"],
    ["ому", "om"], ["ым", "im"], ["им", "im"], ["ом", "om"], ["ую", "u"], ["ой", "oj"]
  ]);
  const RUSSIAN_FEMININE_ENDINGS = Object.freeze([
    ["а", "a"], ["и", "i"], ["е", "e"], ["у", "u"], ["ой", "oj"]
  ]);
  const RUSSIAN_NO_ENDING = Object.freeze([["", ""]]);
  const RUSSIAN_CASE_ENDINGS = Object.freeze([["", ""], ["а", "a"], ["у", "u"], ["ом", "om"], ["е", "e"]]);
  const RUSSIAN_OBLIQUE_ENDINGS = Object.freeze([["а", "a"], ["у", "u"], ["ом", "om"], ["е", "e"]]);
  const RUSSIAN_BOLSHOJ_ENDINGS = Object.freeze([
    ["ой", "oj"], ["ого", "og"], ["ому", "om"], ["ым", "im"], ["ом", "om"]
  ]);

  const RUSSIAN_LEXICON = new Map();
  function addRussianForms(entries, endings, anyCase = false) {
    for (const [stem, latin] of entries) {
      for (const [cyrillicEnding, latinEnding] of endings) {
        RUSSIAN_LEXICON.set(stem + cyrillicEnding, { latin: latin + latinEnding, anyCase });
      }
    }
  }
  // -нин -> -њин (Лењин, Мињин, Сусањин, Карењин, Бакуњин, Вороњин,
  // Калињинград, Рахмањинов); -лев/-нев -> -љев/-њев (Васиљев, Јаковљев,
  // Корољев, Тупољев, Брежњев, Коњев, Тургењев, Коваљевска); Рублёв/Плетнёв
  // also when written с е; simplified Хрущев and Лихачев.
  addRussianForms([
    ["ленин", "lenjin"], ["минин", "minjin"], ["сусанин", "susanjin"],
    ["каренин", "karenjin"], ["бакунин", "bakunjin"], ["воронин", "voronjin"],
    ["калинин", "kalinjin"], ["рахманинов", "rahmanjinov"],
    ["ленинград", "lenjingrad"], ["калининград", "kalinjingrad"],
    ["василев", "vasiljev"], ["королев", "koroljev"],
    ["туполев", "tupoljev"], ["брежнев", "brežnjev"], ["конев", "konjev"],
    ["тургенев", "turgenjev"], ["ковалев", "kovaljev"],
    ["менделеев", "mendeljejev"], ["рублев", "rubljov"], ["плетнев", "pletnjov"],
    ["хрущев", "hruščov"], ["лихачев", "lihačov"],
    ["соловьёв", "solovjev"], ["потёмкин", "potemkin"],
    // Individual exceptions with љ/њ (Оњега, Дњепар, Мендељејев, Љермонтов,
    // Дењикин, Аљехин, Кишињев, Њемен).
    ["лермонтов", "ljermontov"], ["деникин", "denjikin"],
    ["алехин", "aljehin"], ["алёхин", "aljehin"], ["кишинев", "kišinjev"],
    ["кишинёв", "kišinjev"], ["немен", "njemen"], ["неман", "njemen"],
    ["нёман", "njemen"], ["онега", "onjega"], ["онего", "onjega"],
    // Soft д/т/н before е kept in a few traditional names (Рјепин, Бјелински,
    // Распућин, Руђин).
    ["репин", "rjepin"], ["распутин", "raspućin"], ["рудин", "ruđin"],
    ["герцен", "hercen"], ["образцов", "obrascov"]
  ], RUSSIAN_SURNAME_ENDINGS);
  // -(н)енко -> -(њ)енко (Черњенко, Ивањенко, Москаљенко, Корољенко). Listed
  // rather than a suffix rule because Serbian Миленко must stay Milenko.
  addRussianForms([
    ["черненко", "černjenko"], ["иваненко", "ivanjenko"], ["іваненко", "ivanjenko"],
    ["москаленко", "moskaljenko"], ["короленко", "koroljenko"], ["коваленко", "kovaljenko"],
    ["симоненко", "simonjenko"], ["степаненко", "stepanjenko"], ["леоненко", "leonjenko"],
    ["василенко", "vasiljenko"]
  ], RUSSIAN_NO_ENDING);
  addRussianForms([
    ["ленинск", "lenjinsk"], ["калининск", "kalinjinsk"], ["ленинградск", "lenjingradsk"],
    ["ковалевск", "kovaljevsk"], ["белинск", "bjelinsk"], ["мережковск", "mereškovsk"],
    ["достоевск", "dostojevsk"],
    ["будённ", "buđon"], ["буденн", "buđon"], ["чёрн", "čorn"], ["черн", "čorn"],
    ["горьк", "gork"]
  ], RUSSIAN_ADJECTIVE_ENDINGS);
  addRussianForms([["нижн", "nižnj"]], [["ий", "i"], ["его", "eg"], ["ему", "em"], ["им", "im"], ["ем", "em"]]);
  addRussianForms([["орёл", "orel"], ["стоўбцы", "stovpci"],
    ["александр", "aleksandar"], ["петр", "petar"], ["лев", "lav"],
    ["київ", "kijev"], ["харків", "harkov"], ["львів", "lavov"], ["львова", "lavova"],
    ["дніпро", "dnjepar"], ["дністер", "dnjestar"], ["магілёў", "mogiljov"],
    ["віцебск", "vitepsk"], ["полацк", "polock"], ["маладзечна", "molodečno"],
    ["бярэзіна", "berezina"]], RUSSIAN_NO_ENDING);
  // Cities and major figures whose established Serbian form differs from what
  // the letter rules give (sr.wikipedia titles, e.g. Јекатеринбург, Вороњеж,
  // Стаљин, Јесењин, Солжењицин, Грибоједов, Наваљни).
  addRussianForms([["екатеринбург", "jekaterinburg"], ["новокузнецк", "novokuznjeck"]], RUSSIAN_CASE_ENDINGS);
  addRussianForms([["воронеж", "voronjež"]], [["", ""], ["а", "a"], ["у", "u"], ["ем", "em"], ["е", "e"]]);
  addRussianForms([["екатерин", "jekaterin"]], RUSSIAN_FEMININE_ENDINGS);
  addRussianForms([["сталин", "staljin"], ["бунин", "bunjin"], ["есенин", "jesenjin"],
    ["солженицын", "solženjicin"], ["грибоедов", "gribojedov"]], RUSSIAN_SURNAME_ENDINGS);
  addRussianForms([["сталинград", "staljingrad"]], RUSSIAN_CASE_ENDINGS);
  addRussianForms([["навальн", "navaljn"]], RUSSIAN_ADJECTIVE_ENDINGS);
  // Sr.wikipedia: Љесков, Маљевич, Баришњиков, Тољати, Астрахан.
  addRussianForms([["лесков", "ljeskov"], ["барышников", "barišnjikov"]], RUSSIAN_SURNAME_ENDINGS);
  addRussianForms([["малевич", "maljevič"]], [["", ""], ["а", "a"], ["у", "u"], ["ем", "em"], ["е", "e"], ["и", "i"]]);
  addRussianForms([["тольятти", "toljati"], ["астрахань", "astrahan"]], RUSSIAN_NO_ENDING);
  addRussianForms([["пётр", "petar"]], RUSSIAN_NO_ENDING, true);
  addRussianForms([["трубецк", "trubeck"], ["шаховск", "šahovsk"]], [["ой", "i"], ["ого", "og"], ["ому", "om"]]);
  addRussianForms([["крив", "krivi"]], [["ой", ""]]);
  addRussianForms([["крив", "kriv"]], RUSSIAN_BOLSHOJ_ENDINGS.filter(([ending]) => ending !== "ой"));
  addRussianForms([["больш", "boljš"]], RUSSIAN_BOLSHOJ_ENDINGS);
  addRussianForms([["толст", "tolst"], ["корчн", "korčn"], ["кошев", "košev"]], RUSSIAN_NOUN_OJ_ENDINGS);
  addRussianForms([["днепр", "dnjepar"], ["днестр", "dnjestar"]], RUSSIAN_NO_ENDING);
  addRussianForms([["днепр", "dnjepr"], ["днестр", "dnjestr"], ["дніпр", "dnjepr"], ["дністр", "dnjestr"]],
    RUSSIAN_OBLIQUE_ENDINGS);
  addRussianForms([["льв", "lav"]], RUSSIAN_OBLIQUE_ENDINGS);
  addRussianForms([["витебск", "vitepsk"]], RUSSIAN_CASE_ENDINGS);
  // Multi-word and hyphenated place names are matched as units, before the
  // per-word conversion: sr.wikipedia writes Санкт Петербург, Ростов на Дону,
  // Набережније Челни without hyphens. A match needs Title Case (the particle
  // "на" lowercase) or ALL CAPS, so ordinary lowercase text is untouched.
  const RUSSIAN_PHRASE_SEPARATOR = "[ \\u00a0\\u2010\\u2011\\u2013-]";
  const RUSSIAN_PHRASE_ENDINGS = new Map(RUSSIAN_CASE_ENDINGS);
  const russianPhraseEnding = (ending) => RUSSIAN_PHRASE_ENDINGS.get(ending?.toLocaleLowerCase("sr") ?? "");
  const RUSSIAN_PHRASES = Object.freeze([
    [new RegExp("Санкт" + RUSSIAN_PHRASE_SEPARATOR + "Петербург(а|у|ом|е)?(?![\\p{L}\\p{M}])", "iuy"),
      (match) => "Sankt Peterburg" + russianPhraseEnding(match[1])],
    [new RegExp("Ростов(а|у|ом|е)?" + RUSSIAN_PHRASE_SEPARATOR + "на" + RUSSIAN_PHRASE_SEPARATOR + "Дону(?![\\p{L}\\p{M}])", "iuy"),
      (match) => "Rostov" + russianPhraseEnding(match[1]) + " na Donu"],
    [new RegExp("Набережные" + RUSSIAN_PHRASE_SEPARATOR + "Челны(?![\\p{L}\\p{M}])", "iuy"),
      () => "Naberežnije Čelni"]
  ]);
  const RUSSIAN_PHRASE_PARTS_RE = /[\s\u00a0\u2010\u2011\u2013-]+/u;
  // Returns the Latin form of a phrase starting at `index`, or null.
  function matchRussianPhrase(text, index) {
    for (const [pattern, build] of RUSSIAN_PHRASES) {
      pattern.lastIndex = index;
      const match = pattern.exec(text);
      if (match === null) continue;
      const parts = match[0].split(RUSSIAN_PHRASE_PARTS_RE);
      const titled = parts.every((part) => part.toLocaleLowerCase("sr") === "на"
        || part === part.charAt(0).toLocaleUpperCase("sr") + part.slice(1).toLocaleLowerCase("sr"));
      if (!titled && !isAllCaps(match[0])) continue;
      const latin = build(match);
      return { length: match[0].length, latin: isAllCaps(match[0]) ? latin.toLocaleUpperCase("sr") : latin };
    }
    return null;
  }
  const RUSSIAN_CONSONANTS = "бвгджзклмнпрстфхцчшщ";
  const RUSSIAN_CASE_TAIL = "(?:а|у|ым|ом|ыми|е|ой|ых|ы)?$";
  const RUSSIAN_SK_ADJECTIVE_RE = /(?<=.)[сц]ь?к(?:ий|ая|ое|ого|ому|ую)$/u;
  const RUSSIAN_K_ADJECTIVE_RE = /[кгхжчшщ]ий$/u;
  const RUSSIAN_SOFT_NI_RE = new RegExp("(?<=[" + RUSSIAN_CONSONANTS + "ь])ний$", "u");
  const RUSSIAN_SOFT_NEGO_RE = new RegExp("(?<=[" + RUSSIAN_CONSONANTS + "ь])н(?:его|ему)$", "u");
  const RUSSIAN_FEMININE_AJA_RE = new RegExp("(?<=[" + RUSSIAN_CONSONANTS + "])ая$", "u");
  const RUSSIAN_NEUTER_OE_RE = new RegExp("(?<=[" + RUSSIAN_CONSONANTS + "])ое$", "u");
  const RUSSIAN_EV_RE = new RegExp("[аеёиоуыэюя]ев(?=(?:ич|на)|" + RUSSIAN_CASE_TAIL + ")", "u");
  const RUSSIAN_EV_SK_RE = /[аеёиоуыэюя]ев(?=[сц]к)/u;
  const RUSSIAN_LEV_NEV_RE = new RegExp("(?<=..)[лн](?=ев(?:ск|цк|ич|на|" + RUSSIAN_CASE_TAIL + "))", "u");
  // Pronominal adjectives are not names: Какая, Самый, Который stay unadapted.
  const RUSSIAN_PRONOMINAL_RE = /^(?:как|так|друг|сам|кажд|котор|ваш|наш)(?:ая|ый|ое)$/u;

  // Suffix and stem rules for words outside the lexicon: plain-string index ->
  // lowercase Latin replacement. `named` = Title Case or ALL CAPS, i.e. likely
  // a surname or place, which is where the adjectival adaptation applies.
  //   -ский/-цкий, -ская, -ское, -ского ... -> -ски, -ска, -ско, -ског
  //     (Достоевски, Чајковски, Жуковска, Московска, Царско Село); the
  //     adjectival -ый/-ий/-ая of names likewise (Чорни, Горки, Чорна);
  //     Нижњи; other -ое/-ее stay unadapted (Видноје, Рабочеје).
  //   vowel+ев: е -> је (Нечајев, Андрејев, Николајевич); -лев/-нев in words
  //     with a Russian-only letter -> -љев/-њев (Јаковљев, Коваљевска);
  //     -еич -> -ејич (Тимофејич).
  //   German names in Russian: эй- -> ај-, -штейн -> -штајн, -штадт -> -штат.
  function russianSuffixOverrides(plain, named) {
    let overrides;
    const put = (index, latin) => {
      overrides ??= new Map();
      overrides.set(index, latin);
    };
    const last = plain.length - 1;
    const skAdjective = RUSSIAN_SK_ADJECTIVE_RE.test(plain);
    if (skAdjective) put(last, "");
    if (named && !skAdjective && !RUSSIAN_PRONOMINAL_RE.test(plain)) {
      if (plain.length > 4 && RUSSIAN_K_ADJECTIVE_RE.test(plain) && !/ргий$/u.test(plain)) put(last, "");
      else if (RUSSIAN_SOFT_NI_RE.test(plain)) {
        put(last - 2, "nj");
        put(last, "");
      } else if (plain.length > 3 && plain.endsWith("ый")) put(last, "");
      else if (plain.length > 3 && RUSSIAN_FEMININE_AJA_RE.test(plain)) put(last, "");
      else if (plain.length > 4 && RUSSIAN_NEUTER_OE_RE.test(plain)) put(last, "je");
      else if (/[жчшщ]ее$/u.test(plain)) put(last, "je");
      else if (RUSSIAN_SOFT_NEGO_RE.test(plain)) {
        put(last - 3, "nj");
        put(last, "");
      }
    }
    const marker = RUSSIAN_MARKER_RE.test(plain);
    const ev = RUSSIAN_EV_RE.exec(plain) || (marker ? RUSSIAN_EV_SK_RE.exec(plain) : null);
    if (ev) put(ev.index + 1, "je");
    if (marker) {
      const soft = RUSSIAN_LEV_NEV_RE.exec(plain);
      if (soft) put(soft.index, plain[soft.index] === "л" ? "lj" : "nj");
    }
    const eich = /(?<=.)е(?=ич(?:а|у|ем)?$)/u.exec(plain);
    if (eich) put(eich.index, "ej");
    if (plain.startsWith("эй")) put(0, "a");
    const shtein = plain.indexOf("штейн");
    if (shtein >= 0) put(shtein + 2, "a");
    const shtadt = plain.indexOf("штадт");
    if (shtadt >= 0) put(shtadt + 3, "");
    return overrides;
  }

  function cyrillicToLatin(value) {
    const allCaps = isAllCaps(value);
    const normalized = value.normalize("NFC");
    const characters = Array.from(normalized);
    const lowers = characters.map((character) => character.toLocaleLowerCase("sr"));
    const plainIndexes = [];
    let plain = "";
    lowers.forEach((lower, index) => {
      if (COMBINING_MARK_RE.test(characters[index])) return;
      plain += lower;
      plainIndexes.push(index);
    });
    const lowerJoined = lowers.join("");
    const named = allCaps || normalized === lowerJoined.charAt(0).toLocaleUpperCase("sr") + lowerJoined.slice(1);
    const lexical = RUSSIAN_LEXICON.get(plain);
    if (lexical !== undefined && (named || lexical.anyCase)) return applyCase(normalized, lexical.latin).normalize("NFC");
    let overrides;
    if (plain.length > 2) {
      const found = russianSuffixOverrides(plain, named);
      if (found) overrides = new Map(Array.from(found, ([plainIndex, latin]) => [plainIndexes[plainIndex], latin]));
    }
    // Nearest letter to the left (-1) or right (1), ignoring combining marks.
    function neighbour(index, step) {
      let position = index + step;
      while (position >= 0 && position < characters.length && COMBINING_MARK_RE.test(characters[position])) position += step;
      return position >= 0 && position < characters.length ? lowers[position] : "";
    }
    let wordFlags;
    function flags() {
      if (!wordFlags) {
        const lowerWord = lowers.join("");
        wordFlags = {
          iotateE: RUSSIAN_MARKER_RE.test(lowerWord) && !UKRAINIAN_ONLY_RE.test(lowerWord),
          olga: OLGA_RE.test(lowerWord.replace(/\p{M}/gu, ""))
        };
      }
      return wordFlags;
    }
    let output = "";
    for (let index = 0; index < characters.length; index += 1) {
      const character = characters[index];
      const lower = lowers[index];
      const isMontenegrinAcute = characters[index + 1] === "\u0301" && (lower === "с" || lower === "з");
      let mapped;
      if (isMontenegrinAcute) {
        mapped = lower === "с" ? "ś" : "ź";
      } else if (lower === "ъ") {
        mapped = neighbour(index, 1) === "е" ? "j" : "";
      } else if (lower === "ь") {
        const next = neighbour(index, 1);
        const previous = neighbour(index, -1);
        if (next !== "" && "еио".includes(next)) mapped = "j";
        else if (next !== "" && "яюёєї".includes(next)) mapped = "";
        else mapped = (previous === "л" || previous === "н") && !flags().olga ? "j" : "";
      } else if (lower === "ё") {
        const previous = neighbour(index, -1);
        mapped = previous !== "" && "жчшщ".includes(previous) ? "o" : "jo";
      } else if (lower === "е") {
        const previous = neighbour(index, -1);
        mapped = (previous === "" || "аеёиоуыэюя".includes(previous)) && flags().iotateE ? "je" : "e";
      } else {
        mapped = CYRILLIC_TO_LATIN[lower];
      }
      if (overrides !== undefined && overrides.has(index)) mapped = overrides.get(index);
      if (mapped === undefined) {
        output += character;
        continue;
      }
      if (character === lower) output += mapped;
      else output += allCaps ? mapped.toLocaleUpperCase("sr") : mapped.charAt(0).toLocaleUpperCase("sr") + mapped.slice(1);
      if (isMontenegrinAcute) index += 1;
    }
    return output.normalize("NFC");
  }

  // Etymologically separate n+j and d+ž (prefix + stem). Each stem is attested
  // in Rečnik Matice srpske / Pravopis or sr.wikipedia. Short prefixes are
  // anchored so that legitimate џ/њ words (nadžak, hodža, menadžer, kanjon,
  // odžak, podžaveljati) keep their digraphs.
  const SEPARATED_DIGRAPH_PATTERNS = [
    [/injek/g, 1], [/injunk/g, 1], [/konjug/g, 2], [/konjuk/g, 2], [/konjunk/g, 2],
    [/konjekt/g, 2], [/^anjon/g, 1], [/^tanjug/g, 2], [/vanjezi/g, 2], [/šenjang/g, 2],
    [/nadživ/g, 2], [/odživ/g, 1], [/podžanr/g, 2], [/predživot/g, 3],
    [/^nadž(?:nj|anj|e[tol]|up|dr)/g, 2],
    [/^podž(?:up|dr|ar|ig|iz|il|el|et|eć|nj)/g, 2],
    [/^odž(?:al|el|vali)/g, 1],
    [/^predž(?:el|etv)/g, 3],
    [/^andžej/g, 2]
  ];

  function separatedDigraphIndexes(lowerWord) {
    if (!lowerWord.includes("nj") && !lowerWord.includes("dž")) return;
    let indexes;
    for (const [pattern, offset] of SEPARATED_DIGRAPH_PATTERNS) {
      for (const match of lowerWord.matchAll(pattern)) (indexes ??= new Set()).add(match.index + offset);
    }
    return indexes;
  }

  function latinToCyrillic(value) {
    const normalized = value.normalize("NFC");
    if (!BSH_LATIN_WORD_RE.test(normalized)) return value;
    // Serbian uses default casing, and every supported letter maps one-to-one
    // when lowercased. The first letter determines the case of a whole digraph.
    const lowerWord = normalized.toLowerCase();
    const separated = separatedDigraphIndexes(lowerWord);
    let output = "";

    for (let index = 0; index < normalized.length; index += 1) {
      const first = lowerWord[index];
      let key = first;
      if (first === "l" && lowerWord[index + 1] === "j") key = "lj";
      else if (first === "n" && lowerWord[index + 1] === "j" && !separated?.has(index)) key = "nj";
      else if (first === "d" && lowerWord[index + 1] === "ž" && !separated?.has(index)) key = "dž";
      output += (normalized[index] === first ? LATIN_TO_CYRILLIC : LATIN_TO_CYRILLIC_UPPER)[key];
      if (key !== first) index += 1;
    }
    return output;
  }

  function convertDialectLatin(word, targetDialect) {
    const dialectIndex = DIALECTS.indexOf(targetDialect);
    if (dialectIndex < 0) return word;
    const target = lookupDialectForm(word.toLowerCase(), dialectIndex);
    return target ? applyCase(word, target) : word;
  }

  function renderLatin(latin, sourceScript, options) {
    const dialectLatin = convertDialectLatin(latin, options.targetDialect);
    const outputScript = options.targetScript === "original" ? sourceScript : options.targetScript;
    return {
      text: outputScript === "cyrillic" ? dialectLatin.split(" ").map(latinToCyrillic).join(" ") : dialectLatin,
      dialectChanged: dialectLatin !== latin
    };
  }

  function convertWordDetailed(word, options) {
    const hasCyrillic = CYRILLIC_RE.test(word);
    const hasLatin = LATIN_RE.test(word);
    if (hasCyrillic === hasLatin) return { text: word, dialectChanged: false };
    return renderLatin(hasCyrillic ? cyrillicToLatin(word) : word, hasCyrillic ? "cyrillic" : "latin", options);
  }

  function convertWord(word, options) {
    return convertWordDetailed(word, options).text;
  }

  function rangeOverlaps(ranges, start, end) {
    return ranges.some((range) => start < range.end && end > range.start);
  }

  // Exonym ranges outrank name heuristics and protected terms: a later range
  // overlapping one is dropped rather than merged, so its replacement survives.
  function addMergedRange(ranges, start, end) {
    if (ranges.some((range) => range.exonym && start < range.end && end > range.start)) return;
    let mergedStart = start;
    let mergedEnd = end;
    for (let i = ranges.length - 1; i >= 0; i--) {
      const range = ranges[i];
      if (start < range.end && end > range.start) {
        mergedStart = Math.min(mergedStart, range.start);
        mergedEnd = Math.max(mergedEnd, range.end);
        ranges.splice(i, 1);
      }
    }
    ranges.push({ start: mergedStart, end: mergedEnd });
  }

  function isForeignNameToken(token) {
    return !BSH_LATIN_WORD_RE.test(token.normalize("NFC")) || FOREIGN_SEQUENCE_RE.test(token);
  }

  // A capitalized word that stays Latin (accented/foreign letters, or ch/sh/th/
  // ph/... sequences) pulls up to two adjacent capitalized name parts, and the
  // lowercase particles between them, into the same Latin range, so a name is
  // never half Latin and half Cyrillic. Punctuation and other words stop it.
  function findForeignNamePhrases(text, exonymRanges, ranges) {
    let chain = [];
    let particles = [];
    let previousEnd = -1;
    function flush() {
      chain.forEach((token, index) => {
        if (!token.foreign) return;
        let start = chain[Math.max(0, index - 2)].start;
        let end = chain[Math.min(chain.length - 1, index + 2)].end;
        if (rangeOverlaps(exonymRanges, start, end)) return;
        const before = /(?<![\p{L}\p{N}])(?:St|Ste|Mt|Ft|Dr)\.[^\S\r\n]$/u.exec(text.slice(Math.max(0, start - 5), start));
        if (before) start -= before[0].length;
        const after = /^[^\S\r\n](?:Jr|Sr)\.(?![\p{L}\p{N}])/u.exec(text.slice(end, end + 6));
        if (after) end += after[0].length;
        addMergedRange(ranges, start, end);
      });
      chain = [];
      particles = [];
    }
    for (const match of text.matchAll(LATIN_NAME_TOKEN_RE)) {
      const word = match[0];
      const start = match.index;
      if (previousEnd < 0 || !/^[^\S\r\n]+$/u.test(text.slice(previousEnd, start))) flush();
      previousEnd = start + word.length;
      if (/^\p{Lu}/u.test(word)) {
        const blocked = chain.length > 0 && !chain[chain.length - 1].foreign
          && particles.some((particle) => AMBIGUOUS_NAME_PARTICLES.has(particle));
        if (blocked) flush();
        const saint = /(?<![\p{L}\p{N}])(?:Mt|Ft)\.[^\S\r\n]$/u.test(text.slice(Math.max(0, start - 5), start));
        chain.push({ start, end: previousEnd, foreign: saint || isForeignNameToken(word) });
        particles = [];
      } else if (chain.length > 0 && particles.length < 2 && NAME_PARTICLES.has(word)) {
        particles.push(word);
      } else {
        flush();
      }
    }
    flush();
  }

  // Capital-city exonyms. With `localizeCapitals` the match is replaced by its
  // Serbian Cyrillic form; otherwise it is protected so it stays as written.
  function findExonymRanges(text, localizeCapitals) {
    const candidates = [];
    if (EXONYM_RE) {
      for (const match of text.matchAll(EXONYM_RE)) {
        candidates.push({
          start: match.index,
          end: match.index + match[0].length,
          replacement: localizeCapitals ? EXONYM_LOOKUP.get(match[0]) : undefined,
          exonym: true
        });
      }
    }
    if (CONTEXTUAL_RE) {
      let ends;
      const sentenceWords = new Map();
      for (const match of text.matchAll(CONTEXTUAL_RE)) {
        ends ??= sentenceEnds(text);
        const sentenceStart = ends.reduce((last, end) => (end <= match.index ? end : last), 0);
        const sentenceEnd = ends.find((end) => end > match.index) ?? text.length;
        if (!sentenceWords.has(sentenceStart)) {
          const words = [];
          for (const word of text.slice(sentenceStart, sentenceEnd).matchAll(WORD_RE)) {
            const lowerWord = word[0].toLocaleLowerCase("sr");
            words.push(CYRILLIC_RE.test(lowerWord) ? cyrillicToLatin(lowerWord) : lowerWord);
          }
          sentenceWords.set(sentenceStart, words);
        }
        const words = sentenceWords.get(sentenceStart);
        const hit = CONTEXTUAL_LOOKUP.get(match[0]).find(({ context }) =>
          context.some((stem) => words.some((word) => word.startsWith(stem))));
        if (!hit) continue;
        candidates.push({
          start: match.index,
          end: match.index + match[0].length,
          replacement: localizeCapitals ? hit.cyrillic : undefined,
          exonym: true
        });
      }
    }
    // Earliest, then longest, wins; later overlapping candidates are dropped.
    candidates.sort((left, right) => left.start - right.start || right.end - left.end);
    const found = [];
    for (const candidate of candidates) {
      if (found.length === 0 || candidate.start >= found[found.length - 1].end) found.push(candidate);
    }
    return found;
  }

  // Whole-word loanword matches replaced by their Serbian Cyrillic form, in the
  // source casing. Independent of `localizeCapitals`.
  function findLoanwordRanges(text) {
    const found = [];
    if (!LOANWORD_RE) return found;
    for (const match of text.matchAll(LOANWORD_RE)) {
      const cyrillic = LOANWORD_LOOKUP.get(match[0].toLocaleLowerCase("sr"));
      if (cyrillic === undefined) continue;
      found.push({
        start: match.index,
        end: match.index + match[0].length,
        replacement: applyCase(match[0], cyrillic),
        exonym: true
      });
    }
    return found;
  }

  function compileProtectedTerms(customTerms) {
    const terms = new Set(DEFAULT_PROTECTED_TERMS);
    for (const term of customTerms) terms.add(term);
    return Array.from(terms).sort((a, b) => b.length - a.length).map((term) => term.toLowerCase());
  }

  const LOWER_DEFAULT_PROTECTED_TERMS = compileProtectedTerms([]);
  let cachedProtectedTerms;
  function lowerProtectedTerms(customTerms) {
    if (customTerms.length === 0) return LOWER_DEFAULT_PROTECTED_TERMS;
    if (cachedProtectedTerms?.customTerms.length === customTerms.length
        && customTerms.every((term, index) => term === cachedProtectedTerms.customTerms[index])) {
      return cachedProtectedTerms.lowerTerms;
    }

    const lowerTerms = compileProtectedTerms(customTerms);
    // Keep one bounded settings snapshot, never input text. Compare exact
    // normalised values (including order), so reused or edited options are safe.
    if (customTerms.length <= 256
        && customTerms.reduce((length, term) => length + term.length, 0) <= 16 * 1024) {
      cachedProtectedTerms = { customTerms, lowerTerms };
    }
    return lowerTerms;
  }

  // Occurrences of the built-in case-sensitive names and of the protected
  // terms (default plus the user's), whole words only.
  function protectedTermRanges(text, customTerms) {
    const found = [];
    const wholeWord = (start, end) => (start === 0 || !LETTER_OR_NUMBER_RE.test(text[start - 1]))
      && (end === text.length || !LETTER_OR_NUMBER_RE.test(text[end]));
    if (CASE_SENSITIVE_TERM_RE) {
      for (const match of text.matchAll(CASE_SENSITIVE_TERM_RE)) {
        const start = match.index;
        const end = start + match[0].length;
        if (wholeWord(start, end)) found.push({ start, end });
      }
    }
    const lowerText = text.toLowerCase();
    for (const lowerTerm of lowerProtectedTerms(customTerms)) {
      let from = 0;
      while (from < lowerText.length) {
        const start = lowerText.indexOf(lowerTerm, from);
        if (start < 0) break;
        const end = start + lowerTerm.length;
        if (wholeWord(start, end)) found.push({ start, end });
        from = Math.max(end, start + 1);
      }
    }
    return found;
  }

  // Each first regexp is a necessary condition for the matching regexp.
  // matchAll clones the global regexps, so it leaves their lastIndex alone.
  const EARLY_STRUCTURAL_PATTERNS = [
    [/:\/\/|www\.|@/iu,
      /https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|@[A-Za-z0-9_]+/giu],
    // Bare host names (Nova.rs, b92.net, danas.rs/pogledi) ending in a real TLD.
    [/\.(?:rs|hr|ba|me|si|mk|al|bg|ro|hu|at|de|ch|it|fr|es|uk|eu|ru|ua|com|net|org|info|io|tv|co|app|dev|news)(?![\p{L}\p{N}])/iu,
      /(?<![\p{L}\p{N}.@-])[\p{L}\p{N}][\p{L}\p{N}-]+(?:\.[\p{L}\p{N}][\p{L}\p{N}-]*)*\.(?:rs|hr|ba|me|si|mk|al|bg|ro|hu|at|de|ch|it|fr|es|uk|eu|ru|ua|com|net|org|info|io|tv|co|app|dev|news)(?![\p{L}\p{N}])(?:\/[^\s<>"']*[\p{L}\p{N}\/_-])?/giu],
    // Product and channel names such as N1, HRT1, A2, and Boom93.
    [/\p{N}/u, /(?=[\p{L}\p{N}-]*\p{L})(?=[\p{L}\p{N}-]*\p{N})[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu]
  ];
  const LATE_STRUCTURAL_PATTERNS = [
    // Deliberately stylized casing: OpenAI, YouTube, TikToker, iPhone.
    [/\p{Ll}\p{Lu}/u, /[\p{L}]*\p{Ll}\p{Lu}[\p{L}\p{N}]*/gu],
    // Keep capitalized names like Harry Kane together instead of producing Harry Кане.
    [/[QWXYqwxy]/u,
      /(?:\p{Lu}[\p{L}'’]*\s+){0,2}\p{Lu}[\p{L}'’]*[QWXYqwxy][\p{L}'’]*(?:\s+\p{Lu}[\p{L}'’]*){0,2}/gu],
    // Common non-BCMS sequences in capitalized names, also at the start.
    // Preserve Richter as written; phonetic Rihter/Рихтер belongs to a separate layer.
    [/ch|sh|th|ph|ck|tz|sz|cz|gy|[CSTP]h/u,
      /(?:\p{Lu}[\p{L}'’]*\s+){0,2}(?:\p{Lu}[\p{L}'’]*(?:ch|sch|sh|th|ph|ck|tz|sz|cz|gy)|(?<![\p{L}'’])[CSTP]h)[\p{L}'’]*(?:\s+\p{Lu}[\p{L}'’]*){0,2}/gu]
  ];

  function addStructuralRanges(text, ranges, patterns) {
    for (const [guard, pattern] of patterns) {
      if (!guard.test(text)) continue;
      for (const match of text.matchAll(pattern)) {
        const start = match.index;
        const end = start + match[0].length;
        if (!rangeOverlaps(ranges, start, end)) ranges.push({ start, end });
      }
    }
  }

  function findProtectedRanges(text, options) {
    const ranges = [];
    addStructuralRanges(text, ranges, EARLY_STRUCTURAL_PATTERNS);

    // Exonyms outrank the name heuristics below, so `Washington` is localized
    // (or deliberately kept) instead of being swallowed as a foreign name.
    // Loanword spellings share this stage; capital exonyms, URLs, emails and
    // protected terms win any overlap.
    const termRanges = protectedTermRanges(text, options.customProtectedTerms);
    const exonymRanges = options.targetScript === "cyrillic"
      ? findExonymRanges(text, options.localizeCapitals)
      : [];
    const capitalizedLoanwords = [];
    if (options.targetScript === "cyrillic") {
      const taken = [...ranges, ...exonymRanges, ...termRanges];
      for (const loanword of findLoanwordRanges(text)) {
        if (rangeOverlaps(taken, loanword.start, loanword.end)) continue;
        const word = text.slice(loanword.start, loanword.end);
        // Title/ALL-CAPS matches yield to the structural name heuristics.
        if (word !== word.toLocaleLowerCase("sr")) capitalizedLoanwords.push(loanword);
        else exonymRanges.push(loanword);
      }
    }
    for (const range of exonymRanges) {
      if (!rangeOverlaps(ranges, range.start, range.end)) ranges.push(range);
    }

    addStructuralRanges(text, ranges, LATE_STRUCTURAL_PATTERNS);
    findForeignNamePhrases(text, exonymRanges, ranges);
    for (const loanword of capitalizedLoanwords) {
      if (rangeOverlaps(ranges, loanword.start, loanword.end)) continue;
      ranges.push(loanword);
    }

    for (const range of termRanges) addMergedRange(ranges, range.start, range.end);
    return ranges.sort((a, b) => a.start - b.start);
  }

  // Ekavian forms that are also another word and convert only in their
  // converting reading. Keyed by lowercase Latin Ekavian form. A rule either
  // lists `triggers` or supplies `decide(context)`; a form with no marking
  // context stays unchanged.
  //
  // `triggers` rule: the form converts when, in the same clause (no punctuation
  // between the words), an adjacent word, or one past a single intervening
  // clitic, is in `triggers`, unless an adjacent word in `blockersBefore` or
  // `blockersAfter` marks the other reading.
  //
  // `decide` rule: receives { word, before, after, rawBefore, rawAfter,
  // sentenceStart, beforeText, afterText }. before/after are the lowercase Latin
  // words of the same clause (nearest first; rawBefore/rawAfter keep the
  // original spelling); beforeText/afterText are the lowercase Latin text on
  // either side, across punctuation; sentenceStart says the word opens a
  // sentence. It returns true when the context marks the converting reading.
  const AUXILIARY_BITI = [
    "sam", "si", "je", "smo", "ste", "su", "nisam", "nisi", "nije", "nismo", "niste",
    "nisu", "bih", "bi", "bismo", "biste"
  ];
  const HOMOGRAPH_CONTEXT_RULES = new Map([
    // video: l-participle of videti (vidio, vidija) or the noun (video snimak).
    ["video", Object.freeze({
      triggers: new Set(AUXILIARY_BITI),
      clitics: new Set([
        "ga", "je", "ih", "ju", "se", "mu", "im", "joj", "nas", "vas", "me", "te", "nam",
        "vam", "mi", "ti", "li", "to"
      ]),
      blockersBefore: new Set([
        "novi", "ovaj", "taj", "onaj", "jedan", "kratki", "dugi", "kratak", "dugačak",
        "moj", "tvoj", "njegov", "njen", "naš", "vaš", "njihov", "prvi", "drugi", "treći",
        "poslednji", "sledeći", "isti", "svaki", "koji", "neki", "bilo", "ovakav", "takav",
        "viralni", "viralan", "omiljeni", "dobar", "loš", "zanimljiv", "popularan", "ceo",
        "ovaj", "ovom", "tom", "onom", "originalni", "službeni", "zvanični", "javni", "živi",
        "snimljeni", "dodatni", "kompletan", "kompletni", "cijeli", "ovogodišnji", "poznati"
      ]),
      blockersAfter: new Set([
        "snimak", "igra", "zapis", "poziv", "kamera", "nadzor", "klip", "link", "materijal",
        "sadržaj", "prenos", "konferencija", "spot", "format", "streaming", "stream",
        "platforma", "uređaj", "kartica", "tutorijal", "lekcija", "reklama", "poruka",
        "razgovor", "chat", "čet", "produkcija", "umetnost", "art", "montaža", "editor",
        "plejer", "player", "tehnika", "signal", "mreža", "adapter", "izlaz", "ulaz", "projektor"
      ])
    })],
    // leti -> ljeti only as the adverb "in summer"; "avion leti" stays the verb.
    ["leti", Object.freeze({ decide: decideSummerLeti })],
    // leta/letu/letom -> ljeta/ljetu/ljetom by default (summer); a flight cue
    // next to the word ("otkazivanje leta", "u letu") keeps the flight reading.
    ["leta", Object.freeze({ decide: decideSummerLeta })],
    ["letu", Object.freeze({ decide: decideSummerLeta })],
    ["letom", Object.freeze({ decide: decideSummerLeta })],
    // svetom -> svijetom only as the noun "world"; "svetom Savom" stays the saint.
    ["svetom", Object.freeze({ decide: decideWorldSvetom })],
    // sveta/svetu -> svijeta/svijetu as "world" by default; the holy feminine
    // (Sveta Gora, sveta tajna) stays.
    ["sveta", Object.freeze({ decide: decideWorldSveta })],
    ["svetu", Object.freeze({ decide: decideWorldSveta })],
    // veće/veća/veću/većem -> vijeće/... only as the noun "council"; the
    // comparative "veće iskustvo" is spelled the same in every dialect.
    ["veće", Object.freeze({ decide: decideCouncil })],
    ["veća", Object.freeze({ decide: decideCouncil })],
    ["veću", Object.freeze({ decide: decideCouncil })],
    ["većem", Object.freeze({ decide: decideCouncil })]
  ]);

  function toLatinLower(text) {
    return (CYRILLIC_RE.test(text) ? cyrillicToLatin(text) : text).toLocaleLowerCase("sr");
  }

  const SUMMER_DETERMINERS = new Set([
    "ovog", "ovoga", "prošlog", "prošloga", "sledećeg", "sledećega", "sljedećeg", "sljedećega",
    "idućeg", "idućega", "narednog", "narednoga", "tog", "toga", "svakog", "svakoga",
    "celog", "celoga", "cijelog", "cijeloga", "čitavog", "čitavoga", "minulog", "minuloga",
    "proteklog", "protekloga", "istog", "istoga", "lane"
  ]);
  const SEASON = "(?:zimi|zimu|zime|prole[ćc]e|prolje[ćc]e|jeseni|jesen|jesenas)";
  const SEASON_BEFORE_RE = new RegExp(`(?:^|[^\\p{L}])${SEASON}\\s*,?\\s*(?:i|ili|a|pa|te|kao i)\\s+$`, "u");
  const SEASON_AFTER_RE = new RegExp(`^\\s*,?\\s*(?:i|ili|a|pa|te|kao i)\\s+${SEASON}(?![\\p{L}])`, "u");
  // A year directly after, unless it is really a measure ("leti 2000 metara").
  const YEAR_AFTER_RE =
    /^\s+(?:1[5-9]\d\d|20\d\d)(?![\d.,]*\d)(?!\s*(?:m|km|km\/h|mph|metara|metra|kilometara|kilometra|stopa|milja|kg)(?![\p{L}]))/u;

  function decideSummerLeti(context) {
    return SUMMER_DETERMINERS.has(context.before[0])
      || YEAR_AFTER_RE.test(context.afterText)
      || SEASON_BEFORE_RE.test(context.beforeText)
      || SEASON_AFTER_RE.test(context.afterText);
  }

  // Words that, within two words of leta/letu/letom, mark a flight ("let").
  const FLIGHT_CUE_RE = new RegExp(
    "^(?:broj|kašnjenj\\p{L}*|otkaz\\p{L}*|cen[aeiu]|cenom|cijen\\p{L}*|kart\\p{L}*|putnic\\p{L}*|putnik\\p{L}*|"
    + "posad\\p{L}*|avion\\p{L}*|avio|čarter\\p{L}*|direktn\\p{L}*|povratn\\p{L}*|let|letov\\p{L}*|"
    + "aerodrom\\p{L}*|sletanj\\p{L}*|poletanj\\p{L}*)$", "u");

  function decideSummerLeta(context) {
    const { word, before, after } = context;
    // "Leta Gospodnjeg" (anno Domini) is spelled the same in every dialect.
    if (/^gospodnj/u.test(after[0] ?? "")) return false;
    // "u letu" (in flight) and "na letu" (on the flight).
    if (toLatinLower(word) === "letu" && (before[0] === "u" || before[0] === "na")) return false;
    return !before.slice(0, 2).concat(after.slice(0, 2)).some((neighbour) => FLIGHT_CUE_RE.test(neighbour));
  }

  const WORLD_PREPOSITIONS = new Set(["s", "sa", "pred", "nad", "za", "među", "medju"]);
  const WORLD_MODIFIERS = new Set([
    "celim", "cijelim", "čitavim", "svim", "ostalim", "ovim", "tim", "onim", "ostatkom"
  ]);
  const WORLD_VERBS = new Set([
    "putuje", "putuju", "putuješ", "putovao", "putovala", "putovali", "putovati", "putujući",
    "luta", "lutao", "lutala", "lutali", "lutati", "gospodari"
  ]);
  const SAINT_NOUNS = new Set([
    "pismu", "pismom", "pisma", "ratu", "ratom", "mestu", "mestom", "mjestu", "mjestom",
    "vodom", "pričešćem", "pričešću", "liturgijom", "tajnom", "zemljom", "gorom", "trojicom",
    "ocem", "duhom", "knjigom", "večerom", "rimskim", "stolicom", "sinodom", "stolom"
  ]);

  function decideWorldSvetom(context) {
    const nextRaw = context.rawAfter[0];
    if (nextRaw !== undefined && /^\p{Lu}/u.test(nextRaw)) return false;
    if (SAINT_NOUNS.has(context.after[0])) return false;
    // A capitalised "Svetom" in mid-sentence is the saint's title.
    if (!context.sentenceStart && /^\p{Lu}/u.test(context.word)) return false;
    const previous = context.before[0];
    return WORLD_PREPOSITIONS.has(previous)
      || WORLD_VERBS.has(previous)
      || (WORLD_MODIFIERS.has(previous) && WORLD_PREPOSITIONS.has(context.before[1]));
  }

  const HOLY_NOUNS = new Set([
    "gora", "goru", "tajna", "tajnu", "vodica", "vodicu", "voda", "vodu", "stolica", "stolicu",
    "liturgija", "liturgiju", "misa", "misu", "pričest", "zemlja", "zemlju", "knjiga", "knjigu",
    "porodica", "porodicu", "petka", "petku", "trojica", "trojicu", "ana", "anu", "jelena", "jelenu"
  ]);

  function decideWorldSveta(context) {
    if (!context.sentenceStart && /^\p{Lu}\p{Ll}/u.test(context.word)) return false;
    return !HOLY_NOUNS.has(context.after[0]);
  }

  // Adjective stems that mark the noun veće as a council (gradsko veće, ...),
  // in any case ending of the neuter or plural adjective.
  const COUNCIL_ADJECTIVE_RE = new RegExp(
    "^(?:gradsk|opštinsk|općinsk|sudsk|nadzorn|izvršn|upravn|savetodavn|savjetodavn|"
    + "naučn|nastavn|nacionaln|mesn|mjesn|školsk|fakultetsk|ministarsk|državn|republičk|"
    + "pokrajinsk|oblasn|županijsk|studentsk|sindikaln|nastavničk|stručn|regionaln|okružn|"
    + "ratn|vojn|revizorsk|disciplinsk|etičk|izborn|ustavn|bezbednosn|sigurnosn|akademsk|"
    + "univerzitetsk|evropsk|medijsk|programsk|roditeljsk|kraljevsk|regentsk)"
    + "(?:o|a|og|oga|om|ome|im|ih|ima)$", "u");
  const COUNCIL_NOUNS = new Set([
    "član", "članovi", "članovima", "članova", "članom", "članica", "članice", "članu",
    "predsednik", "predsjednik", "predsednika", "predsjednika", "predsedniku", "predsjedniku",
    "predsednica", "predsjednica", "predsednici", "predsjednici", "sednica", "sjednica",
    "sednici", "sjednici", "sednicu", "sjednicu", "sednice", "sjednice", "zasedanje", "sastanak",
    "odluka", "odluke", "odluku", "odlukom", "sekretar", "sekretara", "zapisnik", "zapisnika",
    "potpredsednik", "potpredsjednik", "potpredsednika", "potpredsjednika"
  ]);
  const COUNCIL_AFTER_NOUNS = new Set([
    "ministara", "evrope", "europe", "bezbednosti", "sigurnosti", "starešina", "staraca",
    "mudraca", "regenata", "nadzornika"
  ]);
  const COUNCIL_VERB_RE = new RegExp(
    "^(?:odlučil|usvojil|donel|donijel|zasedal|održal|izabral|imenoval|potvrdil|odobril|"
    + "raspravljal|saopštil|saopćil|odbil|prihvatil|objavil|razmotril|razmatral|zaključil|"
    + "konstatoval|proglasil|raspustil|sazval|formiral|sastal|odlučuje|usvaja|zaseda|donosi|"
    + "razmatra|raspravlja|imenuje|odobrava|odbija|prihvata|potvrđuje|odlučuju|usvajaju|"
    + "zasedaju|donose)(?:o|a|i)?$", "u");
  const COUNCIL_AUXILIARIES = new Set(["je", "su", "će", "bi", "nije", "nisu", "bilo", "bila"]);

  function decideCouncil(context) {
    // Mid-sentence "Veće" is the institution's name; ALL CAPS carries no signal.
    if (!context.sentenceStart && /^\p{Lu}\p{Ll}/u.test(context.word)) return true;
    const previous = context.before[0];
    if (previous !== undefined && (COUNCIL_ADJECTIVE_RE.test(previous) || COUNCIL_NOUNS.has(previous))) {
      return true;
    }
    if (COUNCIL_AFTER_NOUNS.has(context.after[0])) return true;
    const verb = COUNCIL_AUXILIARIES.has(context.after[0]) ? context.after[1] : context.after[0];
    return verb !== undefined && COUNCIL_VERB_RE.test(verb);
  }

  // Given names and surnames that spell like an Ekavian common word: Vera
  // (vjera), Levi (lijevi), Bela (bijela). Lower-case and ALL CAPS forms are the
  // common word. A capitalised form is a name when it is mid-sentence, or opens
  // a sentence and a capitalised word (the surname) follows: "Primo Levi",
  // "Vera Jovanović", "Levi Strauss", "Bela Bartok". "Vera je došla." and
  // "Levi bok boli." open a sentence with the common word and still convert.
  function decideGivenName(context) {
    if (!/^\p{Lu}\p{Ll}/u.test(context.word)) return true;
    if (!context.sentenceStart) return false;
    return !/^\p{Lu}/u.test(context.rawAfter[0] ?? "");
  }

  // Nouns that make a capitalised Bela/Beli/... the adjective "white" even
  // when the phrase is written with capitals (Bela kuća, Bela garda, Bela knjiga).
  const WHITE_NOUN_RE = /^(?:kuć|kuci|kući|gard|armij|knjig|rusij)/u;

  // Bela is the Hungarian first name; its oblique forms (Bele, Belu, Beli,
  // Belom) are also common adjectives, so they stay only before a capitalised
  // word ("Bele Bartoka", "Belom Lugosiju"), never after the common nouns
  // above or on their own.
  function decideBelaName(context) {
    if (!/^\p{Lu}\p{Ll}/u.test(context.word)) return true;
    if (WHITE_NOUN_RE.test(context.after[0] ?? "")) return true;
    if (/^\p{Lu}/u.test(context.rawAfter[0] ?? "")) return false;
    return toLatinLower(context.word) !== "bela" || context.sentenceStart;
  }

  // mesni/mesna/... is "of meat" (mesne prerađevine, mesni narezak) in Serbian
  // and "local" (mjesni) only before an administrative noun: mesna zajednica,
  // mesni odbor, mesni narodni odbor, mesna samouprava, ...
  const LOCAL_NOUN_RE = new RegExp(
    "^(?:zajednic\\p{L}*|odbor\\p{L}*|kancelarij\\p{L}*|ured(?:a|u|om|i|e|ima)?|"
    + "sud(?:a|u|om|ovi|ova|ove|ovima)?|groblj\\p{L}*|organizacij\\p{L}*|samouprav\\p{L}*|"
    + "vlast|vlasti|vlašću|vlastima|stanovništv\\p{L}*|prilik(?:e|a|u|i|ama)|crkv\\p{L}*)$", "u");
  // Adjectives and conjunctions that may stand between "mesni" and the noun.
  const LOCAL_FILLER_RE = new RegExp(
    "^(?:i|ili|te|narodn\\p{L}*|opštinsk\\p{L}*|općinsk\\p{L}*|gradsk\\p{L}*|seosk\\p{L}*|"
    + "sresk\\p{L}*|okružn\\p{L}*|republičk\\p{L}*|pokrajinsk\\p{L}*|regionaln\\p{L}*|"
    + "partijsk\\p{L}*|sindikaln\\p{L}*|izvršn\\p{L}*|upravn\\p{L}*|vojn\\p{L}*|sudsk\\p{L}*)$", "u");

  function decideLocalMesni(context) {
    for (const word of context.after.slice(0, 3)) {
      if (LOCAL_NOUN_RE.test(word)) return true;
      if (!LOCAL_FILLER_RE.test(word)) return false;
    }
    return false;
  }

  for (const form of ["vera", "vere", "veri", "veru", "verom", "vero", "levi"]) {
    HOMOGRAPH_CONTEXT_RULES.set(form, Object.freeze({ decide: decideGivenName }));
  }
  for (const form of ["bela", "bele", "beli", "belu", "belom"]) {
    HOMOGRAPH_CONTEXT_RULES.set(form, Object.freeze({ decide: decideBelaName }));
  }
  for (const form of [
    "mesni", "mesna", "mesne", "mesnih", "mesnim", "mesnima", "mesnoj", "mesnu", "mesnog",
    "mesnoga", "mesnom", "mesnome", "mesnomu", "mesno"
  ]) {
    HOMOGRAPH_CONTEXT_RULES.set(form, Object.freeze({ decide: decideLocalMesni }));
  }

  // The words of the same clause around a span (nearest first), lowercase Latin
  // in `before`/`after` and as written in `rawBefore`/`rawAfter`.
  function clauseNeighbours(text, start, end, count) {
    const before = [];
    const rawBefore = [];
    const windowBefore = text.slice(Math.max(0, start - 80), start);
    const matchesBefore = Array.from(windowBefore.matchAll(WORD_RE));
    let position = windowBefore.length;
    for (let i = matchesBefore.length - 1; i >= 0 && before.length < count; i--) {
      const match = matchesBefore[i];
      if (!/^\s*$/.test(windowBefore.slice(match.index + match[0].length, position))) break;
      before.push(toLatinLower(match[0]));
      rawBefore.push(match[0]);
      position = match.index;
    }
    const after = [];
    const rawAfter = [];
    const windowAfter = text.slice(end, end + 80);
    position = 0;
    for (const match of windowAfter.matchAll(WORD_RE)) {
      if (after.length >= count || !/^\s*$/.test(windowAfter.slice(position, match.index))) break;
      after.push(toLatinLower(match[0]));
      rawAfter.push(match[0]);
      position = match.index + match[0].length;
    }
    return { before, after, rawBefore, rawAfter };
  }

  // True when only whitespace, quotes, brackets or dashes separate the span
  // from the start of the text or a sentence-ending mark (or a line break).
  function opensSentence(text, start) {
    const window = text.slice(Math.max(0, start - 40), start);
    const gap = /[\s"„“”«»'‘’()[\]{}—–-]*$/u.exec(window)[0];
    const rest = window.slice(0, window.length - gap.length);
    if (rest === "") return start <= 40;
    return gap.includes("\n") || /[.!?…]$/u.test(rest);
  }

  function homographConverts(text, start, end, latinLower) {
    const rule = HOMOGRAPH_CONTEXT_RULES.get(latinLower);
    if (rule === undefined) return true;
    const neighbours = clauseNeighbours(text, start, end, 3);
    if (rule.decide !== undefined) {
      return rule.decide({
        ...neighbours,
        word: text.slice(start, end),
        sentenceStart: opensSentence(text, start),
        beforeText: toLatinLower(text.slice(Math.max(0, start - 40), start)),
        afterText: toLatinLower(text.slice(end, end + 40))
      });
    }
    const { before, after } = neighbours;
    if (rule.blockersBefore.has(before[0]) || rule.blockersAfter.has(after[0])) return false;
    return [before, after].some((side) =>
      rule.triggers.has(side[0]) || (rule.clitics.has(side[0]) && rule.triggers.has(side[1])));
  }

  const HOMOGRAPH_LENGTHS = new Set(Array.from(HOMOGRAPH_CONTEXT_RULES.keys(), (form) => form.length));

  // True when the word is a homograph whose converting reading the context
  // does not support, so dialect conversion must leave it as written.
  function isHomographKeptForContext(text, match, options) {
    if (options.targetDialect === "original" || !HOMOGRAPH_LENGTHS.has(match[0].length)) return false;
    const latinLower = (CYRILLIC_RE.test(match[0]) ? cyrillicToLatin(match[0]) : match[0]).toLocaleLowerCase("sr");
    return HOMOGRAPH_CONTEXT_RULES.has(latinLower)
      && !homographConverts(text, match.index, match.index + match[0].length, latinLower);
  }

  function convertUnprotectedTextDetailed(text, options) {
    let cursor = 0;
    let output = "";
    const dialectRanges = [];
    let phraseEnd = 0;
    for (const match of text.matchAll(WORD_RE)) {
      if (match.index < phraseEnd) continue;
      output += text.slice(cursor, match.index);
      const phrase = CYRILLIC_RE.test(match[0]) ? matchRussianPhrase(text, match.index) : null;
      let converted;
      if (phrase) converted = renderLatin(phrase.latin, "cyrillic", options);
      else if (isHomographKeptForContext(text, match, options)) {
        converted = convertWordDetailed(match[0], { ...options, targetDialect: "original" });
      } else converted = convertWordDetailed(match[0], options);
      const length = phrase ? phrase.length : match[0].length;
      phraseEnd = match.index + length;
      const start = output.length;
      output += converted.text;
      if (converted.dialectChanged && converted.text.length > 0) {
        dialectRanges.push(Object.freeze({ start, end: output.length }));
      }
      cursor = match.index + length;
    }
    output += text.slice(cursor);
    return Object.freeze({ text: output, dialectRanges: Object.freeze(dialectRanges) });
  }

  function convertUnprotectedText(text, options) {
    return convertUnprotectedTextDetailed(text, options).text;
  }

  function normaliseOptions(options = {}) {
    const targetScript = ["original", "latin", "cyrillic"].includes(options.targetScript)
      ? options.targetScript : "original";
    const targetDialect = ["original", ...DIALECTS].includes(options.targetDialect)
      ? options.targetDialect : "original";
    const suppliedTerms = options.customProtectedTerms;
    const customProtectedTerms = [];
    if (Array.isArray(suppliedTerms)) {
      for (let index = 0, length = suppliedTerms.length; index < length; index += 1) {
        if (!(index in suppliedTerms)) continue;
        const term = String(suppliedTerms[index]).trim();
        if (term) customProtectedTerms.push(term);
      }
    }
    const localizeCapitals = typeof options.localizeCapitals === "boolean" ? options.localizeCapitals : true;
    return { targetScript, targetDialect, customProtectedTerms, localizeCapitals };
  }

  function convertTextDetailed(text, suppliedOptions = {}) {
    const options = normaliseOptions(suppliedOptions);
    if (options.targetScript === "original" && options.targetDialect === "original") {
      return Object.freeze({ text, dialectRanges: Object.freeze([]) });
    }
    const ranges = findProtectedRanges(text, options);
    if (ranges.length === 0) return convertUnprotectedTextDetailed(text, options);

    let cursor = 0;
    let output = "";
    const dialectRanges = [];
    function appendConverted(segment) {
      const converted = convertUnprotectedTextDetailed(segment, options);
      const offset = output.length;
      output += converted.text;
      for (const range of converted.dialectRanges) {
        dialectRanges.push(Object.freeze({ start: offset + range.start, end: offset + range.end }));
      }
    }
    for (const range of ranges) {
      appendConverted(text.slice(cursor, range.start));
      output += range.replacement ?? text.slice(range.start, range.end);
      cursor = range.end;
    }
    appendConverted(text.slice(cursor));
    return Object.freeze({ text: output, dialectRanges: Object.freeze(dialectRanges) });
  }

  function convertText(text, suppliedOptions = {}) {
    return convertTextDetailed(text, suppliedOptions).text;
  }

  const api = Object.freeze({
    cyrillicToLatin,
    latinToCyrillic,
    convertDialectLatin,
    convertTextDetailed,
    convertText,
    normaliseOptions,
    DEFAULT_PROTECTED_TERMS,
    DEFAULT_CASE_SENSITIVE_TERMS,
    get DIALECT_GROUPS() { return resolveDialectData()?.GROUPS || LEGACY_DIALECT_GROUPS; },
    get DIALECT_FAMILIES() { return resolveDialectData()?.FAMILIES || Object.freeze([]); },
    get DIALECT_SOURCES() { return resolveDialectData()?.SOURCES || Object.freeze({}); }
  });

  root.PrepisiConverter = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
