(function initialisePrepisiLoanwords(root) {
  "use strict";

  // Reviewed static data. The extension never contacts the cited sources. The
  // Serbian spellings and paradigms were checked against the Matica srpska
  // Rečnik srpskoga jezika (2011) with the local index built by
  // scripts/rsj-index.py; no dictionary text is stored here.
  //
  // Scope: loanwords that Croatian (and part of Bosnian) text prints in their
  // original English, French or Italian spelling while Serbian has an
  // established adapted Cyrillic form (summit -> самит, jazz -> џез, online ->
  // онлајн). Letter-by-letter transliteration gives the wrong word for these
  // (суммит, јазз, онлине), so the converter looks them up whole. See
  // research/LOANWORD_SPELLINGS.md for the measurements, sources and the
  // rejected candidates.
  //
  // Keys are lowercase Latin spellings with their Croatian case forms; values
  // are lowercase Serbian Cyrillic. The converter re-applies the casing of the
  // source word (Summit -> Самит, SUMMIT -> САМИТ).

  const WIKTIONARY = "https://en.wiktionary.org/wiki/";
  const SR_WIKI_SEARCH = "https://sr.wikipedia.org/w/index.php?fulltext=1&ns0=1&search=";

  // Case endings: Latin suffix -> Cyrillic suffix. The Cyrillic stem is the
  // Serbian nominative (or base for feminines), the Latin stem is the Croatian
  // spelling of the nominative (or base).
  const ENDING = Object.freeze({
    a: "а", u: "у", om: "ом", i: "и", e: "е", ima: "има", ama: "ама",
    ov: "ов", ovi: "ови", ove: "ове", ova: "ова", ovima: "овима",
    ja: "ја", ju: "ју", jem: "јем", ji: "ји", je: "је", jima: "јима"
  });

  const PARADIGMS = Object.freeze({
    inv: [],
    // Masculine, singular only (mass nouns, gerunds, rare plurals).
    sg: ["a", "u", "om"],
    // Masculine, -i plural (Croatian -i/-e/-ima).
    m: ["a", "u", "om", "i", "e", "ima"],
    // Masculine, -ov- plural (chatovi, jackpotovi).
    mov: ["a", "u", "om", "ovi", "ove", "ova", "ovima"],
    // Masculine whose plural is written both ways (startupi / startupovi).
    mboth: ["a", "u", "om", "i", "e", "ima", "ovi", "ove", "ova", "ovima"],
    // Feminine -a stem: the Latin and Cyrillic bases exclude the final -a.
    f: ["a", "e", "i", "u", "om", "ama"],
    // Masculine ending in -i with a -ja genitive (RSJ: рагби, -ија; дерби, -ија).
    ija: ["ja", "ju", "jem", "ji", "je", "jima"]
  });

  // [latin lemma, Serbian Cyrillic lemma, paradigm, Wiktionary page of the
  //  Serbo-Croatian Latin spelling or null, extra source URLs]. Every entry
  // also cites the Serbian Wikipedia full-text search for the Cyrillic lemma,
  // which lists the pages that print it. Feminine rows give the base without
  // -a in both scripts.
  const DATA = [
    // Politics, finance and business
    ["summit", "самит", "m", "samit"],
    ["business", "бизнис", "sg", null],
    ["management", "менаџмент", "sg", null],
    ["manager", "менаџер", "m", "menadžer"],
    ["rating", "рејтинг", "sg", "rejting"],
    ["brand", "бренд", "mov", "brend"],
    ["cash", "кеш", "sg", "keš"],
    ["briefing", "брифинг", "sg", null],
    ["dealer", "дилер", "m", "diler"],
    ["voucher", "ваучер", "m", null],
    ["charter", "чартер", "m", "čarter"],
    ["express", "експрес", "sg", "ekspres"],
    ["expert", "експерт", "m", "ekspert"],
    ["export", "експорт", "sg", "eksport"],
    ["extra", "екстра", "inv", null],
    ["leasing", "лизинг", "sg", null],
    ["outsourcing", "аутсорсинг", "sg", null],
    ["feedback", "фидбек", "sg", null],
    ["deadline", "дедлајн", "sg", null],
    ["coach", "коуч", "sg", null],
    ["coaching", "коучинг", "sg", null],
    ["catering", "кетеринг", "sg", null],
    ["banner", "банер", "m", null],
    ["casting", "кастинг", "sg", null],
    ["mobbing", "мобинг", "sg", null],

    // Technology
    ["online", "онлајн", "inv", null],
    ["e-mail", "имејл", "mov", "imejl"],
    ["email", "имејл", "mov", "imejl"],
    ["mail", "мејл", "mov", null],
    ["hardware", "хардвер", "sg", "hardver"],
    ["software", "софтвер", "sg", "softver"],
    ["freelancer", "фриленсер", "m", null, ["https://frilenseri.purs.gov.rs/korisne-informacije/o-projektu.html"]],
    ["hacker", "хакер", "m", "haker"],
    ["browser", "браузер", "m", "brauzer"],
    ["provider", "провајдер", "m", null],
    ["router", "рутер", "m", "ruter"],
    ["scanner", "скенер", "m", "skener"],
    ["joystick", "џојстик", "m", "džojstik"],
    ["gamer", "гејмер", "m", "gejmer"],
    ["design", "дизајн", "m", "dizajn"],
    ["designer", "дизајнер", "m", "dizajner"],
    ["pixel", "пиксел", "m", "piksel"],
    ["flash", "флеш", "sg", null],
    ["fax", "факс", "mov", "faks"],
    ["web", "веб", "sg", null],
    ["offline", "офлајн", "inv", null],
    ["chat", "чет", "mov", null],
    ["smartphone", "смартфон", "m", null],
    ["startup", "стартап", "mboth", null],
    ["bitcoin", "биткоин", "sg", null],
    ["phishing", "фишинг", "sg", null],
    ["hashtag", "хештег", "mov", null],
    ["podcast", "подкаст", "m", null],
    ["streaming", "стриминг", "sg", null],
    ["influencer", "инфлуенсер", "m", null],
    ["blogger", "блогер", "m", null],
    ["gaming", "гејминг", "sg", null],
    ["cyber", "сајбер", "inv", null],
    ["website", "вебсајт", "m", null],

    // Music, media and entertainment
    ["jazz", "џез", "sg", "džez"],
    ["rock", "рок", "sg", "rok"],
    ["rocker", "рокер", "m", null],
    ["blues", "блуз", "sg", "bluz"],
    ["single", "сингл", "inv", "singl"],
    ["musical", "мјузикл", "m", "mjuzikl"],
    ["thriller", "трилер", "m", "triler"],
    ["show", "шоу", "mov", "šou"],
    ["live", "лајв", "inv", null],
    ["selfie", "селфи", "inv", "selfi"],
    ["quiz", "квиз", "mov", "kviz"],
    ["jackpot", "џекпот", "mov", null],
    ["gay", "геј", "inv", "gej"],
    ["sex", "секс", "sg", "seks"],
    ["sexy", "секси", "inv", "seksi"],
    ["reggae", "реге", "inv", null],
    ["remix", "ремикс", "sg", null],
    ["trailer", "трејлер", "m", null],
    ["reality", "реалити", "inv", null],
    ["talk-show", "ток-шоу", "mov", null],

    // Sports, leisure and lifestyle
    ["fitness", "фитнес", "sg", null],
    ["yog", "јог", "f", "joga"],
    ["jogging", "џогинг", "sg", "džoging"],
    ["bodybuilding", "боди-билдинг", "sg", null],
    ["rugby", "рагби", "ija", "ragbi"],
    ["squash", "сквош", "sg", "skvoš"],
    ["derby", "дерби", "ija", "derbi"],
    ["rally", "рели", "ija", null],
    ["playoff", "плеј-оф", "m", null],
    ["play-off", "плеј-оф", "m", null],
    ["hobby", "хоби", "ija", "hobi"],
    ["weekend", "викенд", "m", "vikend"],
    ["outfit", "аутфит", "mov", "autfit"],
    ["shopping", "шопинг", "sg", "šoping"],
    ["shop", "шоп", "mov", null],
    ["puzzle", "пазл", "sg", "pazl"],
    ["jeans", "џинс", "sg", "džins"],
    ["taxi", "такси", "ija", "taksi"],
    ["mix", "микс", "sg", null],
    ["yen", "јен", "sg", "jen"],
    ["wellness", "велнес", "sg", null],
    ["detox", "детокс", "sg", null],
    ["timeout", "тајм-аут", "m", null],
    ["time-out", "тајм-аут", "m", null],
    ["hat-trick", "хет-трик", "mov", null],
    ["party", "парти", "inv", null],
    ["lifestyle", "лајфстајл", "sg", null],
    ["fashion", "фешн", "sg", null],
    ["yuan", "јуан", "sg", null],

    // Food and drink
    ["pizz", "пиц", "f", null],
    ["pizzeria", "пицерија", "inv", null],
    ["pizzerij", "пицериј", "f", null],
    ["mozzarell", "моцарел", "f", null],
    ["carbonar", "карбонар", "f", null],
    ["latte", "лате", "inv", null],
    ["muffin", "мафин", "m", null],
    ["steak", "стејк", "m", null],
    ["cappuccino", "капућино", "inv", null],
    ["espresso", "еспресо", "inv", null],
    ["spaghetti", "шпагети", "inv", null],
    ["cocktail", "коктел", "m", "koktel"],
    ["ketchup", "кечап", "sg", "kečap"],
    ["grill", "грил", "sg", null],
    ["brunch", "бранч", "sg", null],
    ["sandwich", "сендвич", "m", "sendvič"],
    ["chef", "шеф", "mov", "šef"],
    ["yoghurt", "јогурт", "m", "jogurt"],
    ["yogurt", "јогурт", "m", "jogurt"]
  ];

  function expand(row) {
    const [latin, cyrillic, paradigm, wiktionaryPage, extraSources] = row;
    const endings = PARADIGMS[paradigm];
    if (!endings) throw new Error(`Unknown loanword paradigm: ${paradigm}`);
    // Feminine rows give the base; the nominative is the base plus -a.
    const feminine = paradigm === "f";
    const lemma = feminine ? latin + "a" : latin;
    const serbian = feminine ? cyrillic + "а" : cyrillic;
    const forms = feminine ? [] : [[latin, cyrillic]];
    for (const ending of endings) forms.push([latin + ending, cyrillic + ENDING[ending]]);
    const sources = [SR_WIKI_SEARCH + encodeURIComponent(`"${serbian}"`)];
    if (wiktionaryPage) sources.push(WIKTIONARY + encodeURIComponent(wiktionaryPage));
    for (const url of extraSources || []) sources.push(url);
    return { lemma, serbian, sources, forms };
  }

  const latinToCyrillic = {};
  const seen = new Set();
  const entries = DATA.map((row) => {
    const entry = expand(row);
    const forms = entry.forms.map((pair) => Object.freeze([pair[0], pair[1]]));
    for (const [latin, cyrillic] of forms) {
      if (seen.has(latin)) throw new Error(`Duplicate loanword key: ${latin}`);
      seen.add(latin);
      latinToCyrillic[latin] = cyrillic;
    }
    return Object.freeze({
      lemma: entry.lemma,
      serbian: entry.serbian,
      sources: Object.freeze(entry.sources),
      forms: Object.freeze(forms)
    });
  });

  const api = Object.freeze({
    LATIN_TO_CYRILLIC: Object.freeze(latinToCyrillic),
    ENTRIES: Object.freeze(entries)
  });

  root.PrepisiLoanwords = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
