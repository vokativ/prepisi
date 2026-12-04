(function initialisePrepisiCapitalExonyms(root) {
  "use strict";

  // Reviewed static data. The extension never contacts the cited sources.
  //
  // Scope: every world capital (the 195 states of the Serbian official list,
  // plus Taiwan, Kosovo, Hong Kong, the Cook Islands, Niue, Western Sahara and
  // Somaliland) and a few major news cities, but only the surface forms that do
  // not already convert to the Serbian form; see research/CAPITAL_NAMES.md.
  // Each surface form is an exact, case-sensitive Latin spelling that a
  // Croatian, Bosnian or Montenegrin page prints; the converter maps it to the
  // matching Serbian Cyrillic case form (ALL-CAPS spellings are derived by the
  // converter).
  //
  // Serbian target form: the Commission for the Standardization of Geographical
  // Names list «Имена држава на српском језику» (RGZ, 2025), cited per entry
  // as `${RGZ}#page=N`. Exceptions: Kazakhstan (the list still has Нур-Султан;
  // Astana already converts) and entities outside the list (sr.wikipedia).
  // Comments name what is attested (LZMK genitive/locative, sr.wikipedia
  // article text) and what is derived from the regular paradigm; the other
  // case forms follow the same paradigm (instrumental, and accusative of
  // feminine nouns).
  //
  // Two tables:
  //   LATIN_TO_CYRILLIC / ENTRIES   unconditional forms.
  //   CONTEXTUAL                    forms that collide with another place or a
  //                                 person; the converter applies them only when
  //                                 the same sentence holds a word that starts
  //                                 with one of the entry's `context` stems.
  //
  // Bare names that collide with a country or an unrelated place (Santiago,
  // México, unaccented San Jose, bare Sucre/Georgetown, bare Sydney, Victoria,
  // Juba, Haag ...) are deliberately never unconditional keys.

  const SR_WIKI = "https://sr.wikipedia.org/wiki/";
  const LZMK = "https://egzonimi.lzmk.hr/?p=";
  const RGZ = "https://www.rgz.gov.rs/content/images/stranice/dokumenta/2025/Standardizacija%20GI/"
    + "%D0%98%D0%BC%D0%B5%D0%BD%D0%B0%20%D0%B4%D1%80%D0%B6%D0%B0%D0%B2%D0%B0%20%D0%BD%D0%B0"
    + "%20%D1%81%D1%80%D0%BF%D1%81%D0%BA%D0%BE%D0%BC%20%D1%98%D0%B5%D0%B7%D0%B8%D0%BA%D1%83.pdf";
  const APOSTROPHES = ["'", "\u2019", "\u02BC"];

  // Masculine consonant stem: nominative = accusative, then -a, -u (dative =
  // locative), -om. Cyrillic stem is the Serbian nominative.
  function masculine(latin, cyrillic) {
    return [
      [latin, cyrillic],
      [`${latin}a`, `${cyrillic}а`],
      [`${latin}u`, `${cyrillic}у`],
      [`${latin}om`, `${cyrillic}ом`]
    ];
  }

  // Feminine -a stem: base excludes the final -a.
  function feminine(latinBase, cyrillicBase) {
    return [
      [`${latinBase}a`, `${cyrillicBase}а`],
      [`${latinBase}e`, `${cyrillicBase}е`],
      [`${latinBase}i`, `${cyrillicBase}и`],
      [`${latinBase}u`, `${cyrillicBase}у`],
      [`${latinBase}om`, `${cyrillicBase}ом`]
    ];
  }

  // Neuter -o stem (Quito -> Quita, Quitu, Quitom): base excludes the final -o.
  function neuter(latinBase, cyrillicBase) {
    return [
      [`${latinBase}o`, `${cyrillicBase}о`],
      [`${latinBase}a`, `${cyrillicBase}а`],
      [`${latinBase}u`, `${cyrillicBase}у`],
      [`${latinBase}om`, `${cyrillicBase}ом`]
    ];
  }

  // "Saint John's" in every prefix and apostrophe spelling, with the
  // masculine endings LZMK uses ("Saint John'sa", "u Saint John'su").
  function saintPossessive(name, cyrillic) {
    const forms = [];
    for (const prefix of ["Saint", "St.", "St"]) {
      for (const mark of APOSTROPHES) {
        forms.push(...masculine(`${prefix} ${name}${mark}s`, cyrillic));
      }
    }
    return forms;
  }

  // Pairs whose Latin form holds an ASCII apostrophe, in every apostrophe
  // spelling (N'Djamena, Sana'a); other pairs pass through unchanged.
  function apostropheForms(pairs) {
    return pairs.flatMap(([latin, cyrillic]) => (latin.includes("'")
      ? APOSTROPHES.map((mark) => [latin.replace(/'/g, mark), cyrillic])
      : [[latin, cyrillic]]));
  }

  // "Washington, D.C." and its spellings: the Serbian form is the bare city
  // name (sr.wikipedia redirects "Washington, D.C." to Вашингтон; Serbian news
  // print "Vašington"), so the D.C. disambiguator is consumed with it.
  const DC_SUFFIXES = [", D.C.", " D.C.", ", DC", " DC", ", D. C.", " D. C."];
  function washingtonDistrict() {
    const forms = [];
    for (const [latin, cyrillic] of masculine("Washington", "Вашингтон")) {
      for (const suffix of DC_SUFFIXES) forms.push([`${latin}${suffix}`, cyrillic]);
    }
    return forms;
  }

  const DATA = [
    // European and European-neighbour capitals
    {
      capital: "Brussels", country: "Belgium", serbianCyrillic: "Брисел",
      forms: masculine("Bruxelles", "Брисел"),
      sources: [`${SR_WIKI}Брисел`, `${LZMK}3094`]
    },
    {
      capital: "Athens", country: "Greece", serbianCyrillic: "Атина",
      forms: feminine("Aten", "Атин"),
      sources: [`${SR_WIKI}Атина`, `${LZMK}199`]
    },
    {
      capital: "Yerevan", country: "Armenia", serbianCyrillic: "Јереван",
      forms: masculine("Erevan", "Јереван"),
      sources: [`${SR_WIKI}Јереван`, `${LZMK}711`]
    },
    {
      capital: "Dublin", country: "Ireland", serbianCyrillic: "Даблин",
      forms: masculine("Dublin", "Даблин"),
      sources: [`${SR_WIKI}Даблин`, `${LZMK}3113`]
    },
    {
      capital: "Tallinn", country: "Estonia", serbianCyrillic: "Талин",
      forms: masculine("Tallinn", "Талин"),
      sources: [`${SR_WIKI}Талин`, `${LZMK}3225`]
    },
    {
      capital: "Vilnius", country: "Lithuania", serbianCyrillic: "Вилњус",
      forms: masculine("Vilnius", "Вилњус"),
      sources: [`${SR_WIKI}Вилњус`, `${LZMK}3244`]
    },
    {
      capital: "Luxembourg", country: "Luxembourg", serbianCyrillic: "Луксембург",
      forms: masculine("Luxembourg", "Луксембург"),
      sources: [`${SR_WIKI}Луксембург_(град)`, `${LZMK}3148`]
    },
    {
      capital: "Valletta", country: "Malta", serbianCyrillic: "Валета",
      forms: [
        ["Valletta", "Валета"], ["Vallette", "Валете"], ["Valletti", "Валети"],
        ["Vallettu", "Валету"], ["Vallettom", "Валетом"]
      ],
      sources: [`${SR_WIKI}Валета`, `${LZMK}3237`]
    },
    {
      capital: "Stockholm", country: "Sweden", serbianCyrillic: "Стокхолм",
      forms: masculine("Stockholm", "Стокхолм"),
      sources: [`${SR_WIKI}Стокхолм`, `${LZMK}3219`]
    },
    {
      capital: "Vaduz", country: "Liechtenstein", serbianCyrillic: "Вадуц",
      forms: masculine("Vaduz", "Вадуц"),
      sources: [`${SR_WIKI}Вадуц`, `${LZMK}3235`]
    },
    {
      // LZMK keeps "Andorra" undeclined and declines only "Velle/Velli";
      // the Serbian forms follow the same pattern.
      capital: "Andorra la Vella", country: "Andorra", serbianCyrillic: "Андора ла Веља",
      forms: [
        ["Andorra la Vella", "Андора ла Веља"], ["Andorra la Velle", "Андора ла Веље"],
        ["Andorra la Velli", "Андора ла Вељи"], ["Andorra la Vellu", "Андора ла Вељу"],
        ["Andorra la Vellom", "Андора ла Вељом"]
      ],
      sources: [`${SR_WIKI}Андора_ла_Веља`, `${LZMK}3062`]
    },

    // The Americas
    {
      // Croatian pages print "Washington" alone or with the district
      // disambiguator ("u Washingtonu, DC", "u Washingtonu D.C."); Serbian
      // news and sr.wikipedia (redirect "Washington, D.C." -> Вашингтон) print
      // the bare city name, so every spelling maps to Вашингтон.
      capital: "Washington, D.C.", country: "United States", serbianCyrillic: "Вашингтон",
      forms: masculine("Washington", "Вашингтон").concat(washingtonDistrict()),
      sources: [
        `${SR_WIKI}Вашингтон`, `${SR_WIKI}Washington,_D.C.`, `${LZMK}3245`,
        "https://washington.org/hr/visit-dc/affordable-budget-friendly-cheap-dining-in-washington-dc",
        "https://www.amcham.hr/novosti/amcham-hrvatska-na-godisnjem-sastanku-u-washingtonu-dc"
      ]
    },
    {
      capital: "Ottawa", country: "Canada", serbianCyrillic: "Отава",
      forms: feminine("Ottaw", "Отав"),
      sources: [`${SR_WIKI}Отава`, `${LZMK}3184`]
    },
    {
      // Owner override of the RGZ list: RGZ and the Pravopis (t. 287) have
      // Сијудад Мексико, but the colloquial Мексико Сити (sr.wikipedia, the
      // press) is used on purpose. Croatian:
      // Ciudad de México (LZMK genitive "Ciudad de Méxica"), the ASCII-folded
      // spelling, and the English name common in Croatian news. The oblique
      // forms of the Serbian name decline the last word: Мексико Ситија,
      // Ситију, Ситијем.
      capital: "Mexico City", country: "Mexico", serbianCyrillic: "Мексико Сити",
      forms: [
        ["Ciudad de México", "Мексико Сити"], ["Ciudad de Méxica", "Мексико Ситија"],
        ["Ciudad de Méxicu", "Мексико Ситију"], ["Ciudad de Méxicom", "Мексико Ситијем"],
        ["Ciudad de Mexico", "Мексико Сити"], ["Ciudad de Mexica", "Мексико Ситија"],
        ["Ciudad de Mexicu", "Мексико Ситију"], ["Ciudad de Mexicom", "Мексико Ситијем"],
        ["Mexico City", "Мексико Сити"], ["Mexico Cityja", "Мексико Ситија"],
        ["Mexico Cityju", "Мексико Ситију"], ["Mexico Cityjem", "Мексико Ситијем"]
      ],
      sources: [`${RGZ}#page=185`, `${SR_WIKI}Мексико_(град)`, `${LZMK}3163`]
    },
    {
      // Brasília (LZMK genitive Brasílije, locative u Brasíliji) and the
      // ASCII-folded spelling. Croatian "Brazilija" already converts correctly.
      capital: "Brasília", country: "Brazil", serbianCyrillic: "Бразилија",
      forms: [
        ["Brasília", "Бразилија"], ["Brasílije", "Бразилије"], ["Brasíliji", "Бразилији"],
        ["Brasíliju", "Бразилију"], ["Brasílijom", "Бразилијом"],
        ["Brasilia", "Бразилија"], ["Brasilije", "Бразилије"], ["Brasiliji", "Бразилији"],
        ["Brasiliju", "Бразилију"], ["Brasilijom", "Бразилијом"]
      ],
      sources: [`${SR_WIKI}Бразилија`, `${LZMK}3090`]
    },
    {
      capital: "Buenos Aires", country: "Argentina", serbianCyrillic: "Буенос Ајрес",
      forms: masculine("Buenos Aires", "Буенос Ајрес"),
      sources: [`${SR_WIKI}Буенос_Ајрес`, `${LZMK}3095`]
    },
    {
      capital: "Caracas", country: "Venezuela", serbianCyrillic: "Каракас",
      forms: masculine("Caracas", "Каракас"),
      sources: [`${SR_WIKI}Каракас`, `${LZMK}3101`]
    },
    {
      // RGZ p. 158 and the Pravopis (t. 285) have Сантјаго (the list adds
      // Валпараисо as the second capital); sr.wikipedia has Сантијаго де
      // Чиле. Only the full name; bare "Santiago" is ambiguous. LZMK genitive
      // "Santiago de Chilea", locative "u Santiago de Chileu"; the Serbian
      // oblique forms are derived (-о stem: Сантјага, Сантјагу, Сантјагом).
      capital: "Santiago", country: "Chile", serbianCyrillic: "Сантјаго",
      forms: [
        ["Santiago de Chile", "Сантјаго"], ["Santiago de Chilea", "Сантјага"],
        ["Santiago de Chileu", "Сантјагу"], ["Santiago de Chileom", "Сантјагом"]
      ],
      sources: [`${RGZ}#page=158`, `${LZMK}3210`]
    },
    {
      // sr.wikipedia declines Розо as Розоа / Розоу; LZMK: Roseaua, u Roseauu.
      capital: "Roseau", country: "Dominica", serbianCyrillic: "Розо",
      forms: masculine("Roseau", "Розо"),
      sources: [`${SR_WIKI}Розо`, `${LZMK}3202`]
    },
    {
      capital: "Nassau", country: "Bahamas", serbianCyrillic: "Насау",
      forms: masculine("Nassau", "Насау"),
      sources: [`${SR_WIKI}Насау`, `${LZMK}3171`]
    },
    {
      capital: "Bridgetown", country: "Barbados", serbianCyrillic: "Бриџтаун",
      forms: masculine("Bridgetown", "Бриџтаун"),
      sources: [`${SR_WIKI}Бриџтаун`, `${LZMK}3093`]
    },
    {
      capital: "Basseterre", country: "Saint Kitts and Nevis", serbianCyrillic: "Бастер",
      forms: masculine("Basseterre", "Бастер"),
      sources: [`${SR_WIKI}Бастер_(град)`, `${LZMK}3079`]
    },
    {
      // sr.wikipedia article title Кастриз (Кастри redirects to it); the article
      // declines it Кастриза / Кастризу.
      capital: "Castries", country: "Saint Lucia", serbianCyrillic: "Кастриз",
      forms: masculine("Castries", "Кастриз"),
      sources: [`${SR_WIKI}Кастриз`, `${LZMK}3102`]
    },
    {
      capital: "Kingstown", country: "Saint Vincent and the Grenadines", serbianCyrillic: "Кингстаун",
      forms: masculine("Kingstown", "Кингстаун"),
      sources: [`${SR_WIKI}Кингстаун`, `${LZMK}3135`]
    },
    {
      // RGZ p. 193 and sr.wikipedia's article title are hyphenated
      // (Порт-ов-Спејн); the former entry used spaces.
      capital: "Port of Spain", country: "Trinidad and Tobago", serbianCyrillic: "Порт-ов-Спејн",
      forms: masculine("Port of Spain", "Порт-ов-Спејн").concat(masculine("Port-of-Spain", "Порт-ов-Спејн")),
      sources: [`${RGZ}#page=193`, `${SR_WIKI}Порт-ов-Спејн`, `${LZMK}3193`]
    },
    {
      // RGZ p. 194 and the 2019 Government conclusion: Порт-о-Пренс (the former
      // entry, from sr.wikipedia, had spaces).
      capital: "Port-au-Prince", country: "Haiti", serbianCyrillic: "Порт-о-Пренс",
      forms: masculine("Port-au-Prince", "Порт-о-Пренс"),
      sources: [`${RGZ}#page=194`, `${SR_WIKI}Порт_о_Пренс`, `${LZMK}3195`]
    },
    {
      capital: "Tegucigalpa", country: "Honduras", serbianCyrillic: "Тегусигалпа",
      forms: feminine("Tegucigalp", "Тегусигалп"),
      sources: [`${SR_WIKI}Тегусигалпа`, `${LZMK}3228`]
    },
    {
      capital: "Quito", country: "Ecuador", serbianCyrillic: "Кито",
      forms: neuter("Quit", "Кит"),
      sources: [`${SR_WIKI}Кито`, `${LZMK}3200`]
    },
    {
      capital: "Asunción", country: "Paraguay", serbianCyrillic: "Асунсион",
      forms: masculine("Asunción", "Асунсион").concat(masculine("Asuncion", "Асунсион")),
      sources: [`${SR_WIKI}Асунсион`, `${LZMK}3072`]
    },
    {
      // Accented spelling only: it is the Spanish form, and Serbian transcribes
      // every Spanish San José as Сан Хосе. The unaccented English spelling is
      // California's San Jose (Сан Хозе) and lives in CONTEXTUAL.
      capital: "San José", country: "Costa Rica", serbianCyrillic: "Сан Хосе",
      forms: masculine("San José", "Сан Хосе"),
      sources: [`${SR_WIKI}Сан_Хосе_(Костарика)`, `${LZMK}3206`]
    },
    {
      // RGZ p. 177: Гватемала (the MFA page has Гватемала Сити, sr.wikipedia
      // Град Гватемала). The capital and the country share the name, so the
      // bare LZMK headword "Guatemala" (genitive Guatemale, locative Guatemali)
      // is a key too; the compounds are Croatian "Guatemala City" and Spanish
      // "Ciudad de Guatemala". The -ja oblique forms of the compound are derived.
      capital: "Guatemala City", country: "Guatemala", serbianCyrillic: "Гватемала",
      forms: [
        ["Guatemala City", "Гватемала"], ["Ciudad de Guatemala", "Гватемала"],
        ["Guatemala Cityja", "Гватемале"], ["Guatemala Cityju", "Гватемали"],
        ["Guatemala Cityjem", "Гватемалом"]
      ].concat(feminine("Guatemal", "Гватемал")),
      sources: [`${RGZ}#page=177`, `${SR_WIKI}Гватемала_(град)`, `${LZMK}3124`]
    },
    {
      capital: "Saint John's", country: "Antigua and Barbuda", serbianCyrillic: "Сент Џонс",
      forms: saintPossessive("John", "Сент Џонс"),
      sources: [`${SR_WIKI}Сент_Џонс_(Антигва_и_Барбуда)`, `${LZMK}3204`]
    },

    // Asia and Oceania
    {
      capital: "Canberra", country: "Australia", serbianCyrillic: "Канбера",
      forms: feminine("Canberr", "Канбер"),
      sources: [`${SR_WIKI}Канбера`, `${LZMK}3099`]
    },
    {
      capital: "Wellington", country: "New Zealand", serbianCyrillic: "Велингтон",
      forms: masculine("Wellington", "Велингтон"),
      sources: [`${SR_WIKI}Велингтон`, `${LZMK}3246`]
    },
    {
      // LZMK genitive "New Delhija", locative "u New Delhiju"; sr.wikipedia
      // declines it Њу Делхија.
      capital: "New Delhi", country: "India", serbianCyrillic: "Њу Делхи",
      forms: [
        ["New Delhi", "Њу Делхи"], ["New Delhija", "Њу Делхија"],
        ["New Delhiju", "Њу Делхију"], ["New Delhijem", "Њу Делхијем"]
      ],
      sources: [
        `${SR_WIKI}Њу_Делхи`, `${LZMK}3174`,
        "https://vijesti.hrt.hr/svijet/masovni-prosvjedi-u-new-delhiju-mladi-traze-ostavku-glavnog-povjerenika-za-izbore-12951391"
      ]
    },
    {
      // Croatian "Džakarta" (LZMK) already converts; hr.wikipedia and Croatian
      // news print "Jakarta".
      capital: "Jakarta", country: "Indonesia", serbianCyrillic: "Џакарта",
      forms: feminine("Jakart", "Џакарт"),
      sources: [
        `${SR_WIKI}Џакарта`, `${LZMK}649`,
        "https://www.index.hr/vijesti/clanak/video-i-foto-indonezija-zatvara-golemo-smetliste-tisuce-ljudi-strahuju-za-posao/2812812.aspx"
      ]
    },
    {
      // LZMK headword "Dhaka / Daka" (genitive Dhake / Dake); "Daka" already
      // converts.
      capital: "Dhaka", country: "Bangladesh", serbianCyrillic: "Дака",
      forms: feminine("Dhak", "Дак"),
      sources: [`${SR_WIKI}Дака`, `${LZMK}3110`]
    },
    {
      // No LZMK paradigm; the oblique forms are the Croatian press spellings
      // (-ju) and their plain -u variants. Serbian instrumental -jem.
      capital: "Hanoi", country: "Vietnam", serbianCyrillic: "Ханој",
      forms: [
        ["Hanoi", "Ханој"], ["Hanoia", "Ханоја"], ["Hanoija", "Ханоја"],
        ["Hanoiu", "Ханоју"], ["Hanoiju", "Ханоју"],
        ["Hanoiom", "Ханојем"], ["Hanoijem", "Ханојем"]
      ],
      sources: [`${SR_WIKI}Ханој`, `${LZMK}969`, "https://enciklopedija.hr/clanak/vijetnam"]
    },
    {
      // LZMK has no paradigm for Taipei; "u Taipeiju" is attested in DW (hr,
      // bs). The -u / -a / -om variants are derived.
      capital: "Taipei", country: "Taiwan", serbianCyrillic: "Тајпеј",
      forms: [
        ["Taipei", "Тајпеј"], ["Taipeia", "Тајпеја"], ["Taipeija", "Тајпеја"],
        ["Taipeiu", "Тајпеју"], ["Taipeiju", "Тајпеју"],
        ["Taipeiom", "Тајпејем"], ["Taipeijem", "Тајпејем"]
      ],
      sources: [
        `${SR_WIKI}Тајпеј`, `${LZMK}2623`,
        "http://www.dw.com/hr/kineske-vojne-vje%C5%BEbe-ja%C4%8Daju-strah-od-invazije-na-tajvan/a-75343632"
      ]
    },
    {
      // bs.wikipedia title "Seoul" (hr.wikipedia and LZMK headword "Seul" already
      // convert); Croatian press prints "u Seoulu", "iz Seoula".
      capital: "Seoul", country: "South Korea", serbianCyrillic: "Сеул",
      forms: masculine("Seoul", "Сеул"),
      sources: [
        `${SR_WIKI}Сеул`, `${LZMK}2324`,
        "https://www.hztk.hr/odlicni-rezultati-hrvatskih-inovatora-iz-seoula-u-juznoj-koreji.aspx"
      ]
    },
    {
      // Croatian "Jeruzalem" (LZMK genitive Jeruzalema, locative u Jeruzalemu)
      // and Bosnian "Jerusalem". A city name only; no claim about status.
      capital: "Jerusalem", country: "Israel", serbianCyrillic: "Јерусалим",
      forms: masculine("Jeruzalem", "Јерусалим").concat(masculine("Jerusalem", "Јерусалим")),
      sources: [
        `${SR_WIKI}Јерусалим`, `${LZMK}1160`,
        "https://www.oslobodjenje.ba/vijesti/bih/u-jerusalemu-potvrdeno-stratesko-partnerstvo-republike-srpske-i-izraela"
      ]
    },
    {
      // "Tel Aviv" and "Tel Avivu" already convert; the genitive "Tel Aviva" is
      // read as the protected company name "Aviva" (mixed script).
      capital: "Tel Aviv", country: "Israel", serbianCyrillic: "Тел Авив",
      forms: [["Tel Aviva", "Тел Авива"]],
      sources: [`${SR_WIKI}Тел_Авив`]
    },
    {
      // LZMK headword "Abu Dabi" (genitive Abu Dabija, locative u Abu Dabiju)
      // already converts; Croatian press prints "Abu Dhabi", "u Abu Dhabiju".
      capital: "Abu Dhabi", country: "United Arab Emirates", serbianCyrillic: "Абу Даби",
      forms: [
        ["Abu Dhabi", "Абу Даби"], ["Abu Dhabija", "Абу Дабија"],
        ["Abu Dhabiju", "Абу Дабију"], ["Abu Dhabijem", "Абу Дабијем"]
      ],
      sources: [
        `${SR_WIKI}Абу_Даби`, `${LZMK}5`,
        "https://vijesti.hrt.hr/svijet/kremlj-nijece-da-ce-europljani-sudjelovati-na-pregovorima-u-abu-dhabiju-13001062"
      ]
    },
    {
      // City-state: Croatian "Singapur" already converts; LZMK also lists the
      // English-form city headword Singapore (genitive Singaporea, locative u
      // Singaporeu).
      capital: "Singapore", country: "Singapore", serbianCyrillic: "Сингапур",
      forms: masculine("Singapore", "Сингапур"),
      sources: [`${SR_WIKI}Сингапур`, `${LZMK}3214`]
    },

    // Major non-capital news cities whose Croatian and Serbian forms differ.
    {
      // Oblique forms only. Bare "Sydney" is also a given name (Sydney Sweeney)
      // and is in CONTEXTUAL.
      capital: "Sydney", country: "Australia", serbianCyrillic: "Сиднеј",
      forms: [
        ["Sydneya", "Сиднеја"], ["Sydneyja", "Сиднеја"],
        ["Sydneyu", "Сиднеју"], ["Sydneyju", "Сиднеју"],
        ["Sydneyom", "Сиднејем"], ["Sydneyjem", "Сиднејем"]
      ],
      sources: [
        `${SR_WIKI}Сиднеј`,
        "https://www.tportal.hr/vijesti/clanak/veliki-nemiri-u-sydneyju-propalestinski-prosvjednici-sukobili-se-s-policijom-20260210"
      ]
    },
    {
      // Croatian press: "u Melbourneu", "u Melbournu", "iz Melbournea".
      capital: "Melbourne", country: "Australia", serbianCyrillic: "Мелбурн",
      forms: [
        ["Melbourne", "Мелбурн"], ["Melbournea", "Мелбурна"], ["Melbourna", "Мелбурна"],
        ["Melbourneu", "Мелбурну"], ["Melbournu", "Мелбурну"],
        ["Melbourneom", "Мелбурном"], ["Melbournom", "Мелбурном"]
      ],
      sources: [
        `${SR_WIKI}Мелбурн`,
        "https://glashrvatske.hrt.hr/hr/izvan-domovine/hrvati-na-misi-svih-naroda-u-melbourneu-12975756"
      ]
    },
    {
      // LZMK has only the former name Bombaj; Croatian press prints "u Mumbaiju",
      // "iz Mumbaija".
      capital: "Mumbai", country: "India", serbianCyrillic: "Мумбај",
      forms: [
        ["Mumbai", "Мумбај"], ["Mumbaia", "Мумбаја"], ["Mumbaija", "Мумбаја"],
        ["Mumbaiu", "Мумбају"], ["Mumbaiju", "Мумбају"],
        ["Mumbaiom", "Мумбајем"], ["Mumbaijem", "Мумбајем"]
      ],
      sources: [
        `${SR_WIKI}Мумбај`, `${LZMK}375`,
        "https://vijesti.hrt.hr/svijet/obilne-kise-odnijele-sest-zivota-u-mumbaiju-12802521"
      ]
    },
    {
      // Croatian and Bosnian print two words; sr.wikipedia and "Hongkong" (which
      // already converts) are one word.
      capital: "Hong Kong", country: "China", serbianCyrillic: "Хонгконг",
      forms: masculine("Hong Kong", "Хонгконг"),
      sources: [
        `${SR_WIKI}Хонгконг`,
        "https://www.tportal.hr/vijesti/clanak/dva-aktivista-komemorirala-veliki-pokolj-u-kini-sud-u-hong-kongu-ih-kaznio-20260821"
      ]
    },

    // Africa (RGZ list; sr.wikipedia for cities outside it)
    {
      // RGZ p. 51; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Cotonou", country: "Benin", serbianCyrillic: "Котону",
      forms: [
        ["Cotonou", "Котону"], ["Cotonoua", "Котону"], ["Cotonouu", "Котону"], ["Cotonouom", "Котону"]
      ],
      sources: [`${RGZ}#page=51`, `${SR_WIKI}Котону`, `${LZMK}3104`]
    },
    {
      // RGZ p. 53; hr gen/loc LZMK, other cases derived; sr cases derived from the RGZ nominative.
      // RGZ Вагадугу (sr.wikipedia and the MFA have Уагадугу); the u-stem is indeclinable.
      capital: "Ouagadougou", country: "Burkina Faso", serbianCyrillic: "Вагадугу",
      forms: [
        ["Ouagadougou", "Вагадугу"], ["Ouagadougoua", "Вагадугу"], ["Ouagadougouu", "Вагадугу"],
        ["Ouagadougouom", "Вагадугу"]
      ],
      sources: [`${RGZ}#page=53`, `${LZMK}3185`]
    },
    {
      // RGZ p. 54; hr gen/loc LZMK, other cases derived; sr cases derived.
      // Only the dative/locative differs: Serbian sibilarises g before -i (Гитези), Croatian LZMK keeps Gitegi.
      capital: "Gitega", country: "Burundi", serbianCyrillic: "Гитега",
      forms: [
        ["Gitegi", "Гитези"]
      ],
      sources: [`${RGZ}#page=54`, `${SR_WIKI}Гитега`, `${LZMK}6912`]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Bujumbura", country: "Burundi", serbianCyrillic: "Буџумбура",
      forms: [
        ["Bujumbura", "Буџумбура"], ["Bujumbure", "Буџумбуре"], ["Bujumburi", "Буџумбури"],
        ["Bujumburu", "Буџумбуру"], ["Bujumburom", "Буџумбуром"]
      ],
      sources: [`${SR_WIKI}Буџумбура`, `${LZMK}3096`]
    },
    {
      // RGZ p. 71; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Yaoundé", country: "Cameroon", serbianCyrillic: "Јаунде",
      forms: [
        ["Yaoundé", "Јаунде"], ["Yaoundéa", "Јаундеа"], ["Yaoundéu", "Јаундеу"], ["Yaoundéom", "Јаундеом"],
        ["Yaounde", "Јаунде"], ["Yaoundea", "Јаундеа"], ["Yaoundeu", "Јаундеу"], ["Yaoundeom", "Јаундеом"]
      ],
      sources: [`${RGZ}#page=71`, `${SR_WIKI}Јаунде`, `${LZMK}3249`]
    },
    {
      // RGZ p. 70; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Praia", country: "Cape Verde", serbianCyrillic: "Праја",
      forms: [
        ["Praia", "Праја"], ["Praie", "Праје"], ["Praii", "Праји"], ["Praiu", "Прају"],
        ["Praiom", "Прајом"]
      ],
      sources: [`${RGZ}#page=70`, `${SR_WIKI}Праја`, `${LZMK}3198`]
    },
    {
      // RGZ p. 100; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Bangui", country: "Central African Republic", serbianCyrillic: "Банги",
      forms: [
        ["Bangui", "Банги"], ["Banguija", "Бангија"], ["Banguiju", "Бангију"], ["Banguijem", "Бангијем"]
      ],
      sources: [`${RGZ}#page=100`, `${SR_WIKI}Банги`, `${LZMK}3076`]
    },
    {
      // RGZ p. 101; hr gen/loc LZMK, other cases derived; sr cases derived from the RGZ nominative.
      // RGZ spelling with an apostrophe.
      capital: "N'Djamena", country: "Chad", serbianCyrillic: "Н'Џамена",
      forms: apostropheForms([
        ["N'Djamena", "Н'Џамена"], ["N'Djamene", "Н'Џамене"], ["N'Djameni", "Н'Џамени"],
        ["N'Djamenu", "Н'Џамену"], ["N'Djamenom", "Н'Џаменом"]
      ]),
      sources: [`${RGZ}#page=101`, `${LZMK}3173`, "https://bs.wikipedia.org/wiki/N'Djamena"]
    },
    {
      // RGZ p. 60; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Kinshasa", country: "Democratic Republic of the Congo", serbianCyrillic: "Киншаса",
      forms: [
        ["Kinshasa", "Киншаса"], ["Kinshase", "Киншасе"], ["Kinshasi", "Киншаси"], ["Kinshasu", "Киншасу"],
        ["Kinshasom", "Киншасом"]
      ],
      sources: [`${RGZ}#page=60`, `${SR_WIKI}Киншаса`, `${LZMK}3136`]
    },
    {
      // RGZ p. 88; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Brazzaville", country: "Republic of the Congo", serbianCyrillic: "Бразавил",
      forms: [
        ["Brazzaville", "Бразавил"], ["Brazzavillea", "Бразавила"], ["Brazzavilleu", "Бразавилу"],
        ["Brazzavilleom", "Бразавилом"]
      ],
      sources: [`${RGZ}#page=88`, `${SR_WIKI}Бразавил`, `${LZMK}3092`]
    },
    {
      // RGZ p. 102; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Djibouti", country: "Djibouti", serbianCyrillic: "Џибути",
      forms: [
        ["Djibouti", "Џибути"], ["Djiboutija", "Џибутија"], ["Djiboutiju", "Џибутију"],
        ["Djiboutijem", "Џибутијем"]
      ],
      sources: [`${RGZ}#page=102`, `${SR_WIKI}Џибути_(град)`, `${LZMK}656`, "https://bs.wikipedia.org/wiki/Djibouti"]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr cases derived (no LZMK paradigm); sr cases derived.
      // Capital of Equatorial Guinea since 2026; younger than the RGZ list (which has Малабо), so sr.wikipedia.
      capital: "Ciudad de la Paz", country: "Equatorial Guinea", serbianCyrillic: "Сијудад де ла Паз",
      forms: [
        ["Ciudad de la Paz", "Сијудад де ла Паз"], ["Ciudad de la Paza", "Сијудад де ла Паза"],
        ["Ciudad de la Pazu", "Сијудад де ла Пазу"], ["Ciudad de la Pazom", "Сијудад де ла Пазом"]
      ],
      sources: [`${SR_WIKI}Сијудад_де_ла_Паз`, "https://hr.wikipedia.org/wiki/Ciudad_de_la_Paz"]
    },
    {
      // RGZ p. 63; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Asmara", country: "Eritrea", serbianCyrillic: "Асмара",
      forms: [
        ["Asmere", "Асмаре"], ["Asmeri", "Асмари"], ["Asmerom", "Асмаром"], ["Asmera", "Асмара"],
        ["Asmeru", "Асмару"]
      ],
      sources: [`${RGZ}#page=63`, `${SR_WIKI}Асмара`, `${LZMK}3070`]
    },
    {
      // RGZ p. 65; hr gen/loc LZMK, other cases derived; sr dat/acc sr.wikipedia-attested, rest derived.
      capital: "Addis Ababa", country: "Ethiopia", serbianCyrillic: "Адис Абеба",
      forms: [
        ["Addis Abeba", "Адис Абеба"], ["Addis Abebe", "Адис Абебе"], ["Addis Abebi", "Адис Абеби"],
        ["Addis Abebu", "Адис Абебу"], ["Addis Abebom", "Адис Абебом"]
      ],
      sources: [`${RGZ}#page=65`, `${SR_WIKI}Адис_Абеба`, `${LZMK}3060`]
    },
    {
      // RGZ p. 55; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Libreville", country: "Gabon", serbianCyrillic: "Либрвил",
      forms: [
        ["Libreville", "Либрвил"], ["Librevillea", "Либрвила"], ["Librevilleu", "Либрвилу"],
        ["Librevilleom", "Либрвилом"]
      ],
      sources: [`${RGZ}#page=55`, `${SR_WIKI}Либрвил`, `${LZMK}3140`]
    },
    {
      // RGZ p. 56; hr gen/loc LZMK, other cases derived; sr dat sr.wikipedia-attested, rest derived.
      capital: "Banjul", country: "The Gambia", serbianCyrillic: "Банџул",
      forms: [
        ["Banjul", "Банџул"], ["Banjula", "Банџула"], ["Banjulu", "Банџулу"], ["Banjulom", "Банџулом"]
      ],
      sources: [`${RGZ}#page=56`, `${SR_WIKI}Банџул`, `${LZMK}3077`]
    },
    {
      // RGZ p. 57; hr gen/loc LZMK, other cases derived; sr gen/acc sr.wikipedia-attested, rest derived.
      capital: "Accra", country: "Ghana", serbianCyrillic: "Акра",
      forms: [
        ["Accra", "Акра"], ["Accre", "Акре"], ["Accri", "Акри"], ["Accru", "Акру"], ["Accrom", "Акром"]
      ],
      sources: [`${RGZ}#page=57`, `${SR_WIKI}Акра`, `${LZMK}3059`]
    },
    {
      // RGZ p. 58; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Conakry", country: "Guinea", serbianCyrillic: "Конакри",
      forms: [
        ["Conakry", "Конакри"], ["Conakryja", "Конакрија"], ["Conakryju", "Конакрију"],
        ["Conakryjem", "Конакријем"]
      ],
      sources: [`${RGZ}#page=58`, `${SR_WIKI}Конакри`, `${LZMK}3103`]
    },
    {
      // RGZ p. 59; hr gen/loc LZMK, other cases derived; sr cases derived from the RGZ nominative.
      // RGZ Бисау (sr.wikipedia and the MFA have Бисао); indeclinable. Also the second half of Guinea-Bissau.
      capital: "Bissau", country: "Guinea-Bissau", serbianCyrillic: "Бисау",
      forms: [
        ["Bissau", "Бисау"], ["Bissaua", "Бисау"], ["Bissauu", "Бисау"], ["Bissauom", "Бисау"]
      ],
      sources: [`${RGZ}#page=59`, `${LZMK}3085`]
    },
    {
      // RGZ p. 74; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Yamoussoukro", country: "Ivory Coast", serbianCyrillic: "Јамусукро",
      forms: [
        ["Yamoussoukro", "Јамусукро"], ["Yamoussoukra", "Јамусукра"], ["Yamoussoukru", "Јамусукру"],
        ["Yamoussoukrom", "Јамусукром"]
      ],
      sources: [`${RGZ}#page=74`, `${SR_WIKI}Јамусукро`, `${LZMK}3248`]
    },
    {
      // RGZ p. 74; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Abidjan", country: "Ivory Coast", serbianCyrillic: "Абиџан",
      forms: [
        ["Abidjan", "Абиџан"], ["Abidjana", "Абиџана"], ["Abidjanu", "Абиџану"], ["Abidjanom", "Абиџаном"]
      ],
      sources: [`${RGZ}#page=74`, `${SR_WIKI}Абиџан`, `${LZMK}3057`]
    },
    {
      // RGZ p. 72; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Nairobi", country: "Kenya", serbianCyrillic: "Најроби",
      forms: [
        ["Nairobi", "Најроби"], ["Nairobija", "Најробија"], ["Nairobiju", "Најробију"],
        ["Nairobijem", "Најробијем"]
      ],
      sources: [`${RGZ}#page=72`, `${SR_WIKI}Најроби`, `${LZMK}3170`]
    },
    {
      // RGZ p. 75; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Maseru", country: "Lesotho", serbianCyrillic: "Масеру",
      forms: [
        ["Maserua", "Масеру"], ["Maseruu", "Масеру"], ["Maseruom", "Масеру"]
      ],
      sources: [`${RGZ}#page=75`, `${SR_WIKI}Масеру`, `${LZMK}3159`]
    },
    {
      // RGZ p. 76; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Monrovia", country: "Liberia", serbianCyrillic: "Монровија",
      forms: [
        ["Monrovia", "Монровија"]
      ],
      sources: [`${RGZ}#page=76`, `${SR_WIKI}Монровија`, `${LZMK}3165`]
    },
    {
      // RGZ p. 79; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Lilongwe", country: "Malawi", serbianCyrillic: "Лилонгве",
      forms: [
        ["Lilongwe", "Лилонгве"], ["Lilongwea", "Лилонгвеа"], ["Lilongweu", "Лилонгвеу"],
        ["Lilongweom", "Лилонгвеом"]
      ],
      sources: [`${RGZ}#page=79`, `${SR_WIKI}Лилонгве`, `${LZMK}3141`]
    },
    {
      // RGZ p. 82; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Nouakchott", country: "Mauritania", serbianCyrillic: "Нуакшот",
      forms: [
        ["Nouakchott", "Нуакшот"], ["Nouakchotta", "Нуакшота"], ["Nouakchottu", "Нуакшоту"],
        ["Nouakchottom", "Нуакшотом"]
      ],
      sources: [`${RGZ}#page=82`, `${SR_WIKI}Нуакшот`, `${LZMK}3179`]
    },
    {
      // RGZ p. 83; hr gen/loc LZMK, other cases derived; sr cases derived from the RGZ nominative.
      // Serbian RGZ Луис (sr.wikipedia has Порт Луј).
      capital: "Port Louis", country: "Mauritius", serbianCyrillic: "Порт Луис",
      forms: [
        ["Port Louis", "Порт Луис"], ["Port Louisa", "Порт Луиса"], ["Port Louisu", "Порт Луису"],
        ["Port Louisom", "Порт Луисом"]
      ],
      sources: [`${RGZ}#page=83`, `${LZMK}3191`]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr cases derived (no LZMK paradigm); sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Casablanca", country: "Morocco", serbianCyrillic: "Казабланка",
      forms: [
        ["Casablanca", "Казабланка"], ["Casablance", "Казабланке"], ["Casablanci", "Казабланци"],
        ["Casablancu", "Казабланку"], ["Casablancom", "Казабланком"]
      ],
      sources: [`${SR_WIKI}Казабланка`, "https://hr.wikipedia.org/wiki/Casablanca"]
    },
    {
      // RGZ p. 85; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Windhoek", country: "Namibia", serbianCyrillic: "Виндхук",
      forms: [
        ["Windhoek", "Виндхук"], ["Windhoeka", "Виндхука"], ["Windhoeku", "Виндхуку"],
        ["Windhoekom", "Виндхуком"]
      ],
      sources: [`${RGZ}#page=85`, `${SR_WIKI}Виндхук`, `${LZMK}3247`]
    },
    {
      // RGZ p. 86; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Niamey", country: "Niger", serbianCyrillic: "Нијамеј",
      forms: [
        ["Niamey", "Нијамеј"], ["Niameya", "Нијамеја"], ["Niameyu", "Нијамеју"], ["Niameyom", "Нијамејем"]
      ],
      sources: [`${RGZ}#page=86`, `${SR_WIKI}Нијамеј`, `${LZMK}3176`]
    },
    {
      // RGZ p. 87; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Abuja", country: "Nigeria", serbianCyrillic: "Абуџа",
      forms: [
        ["Abuja", "Абуџа"], ["Abuje", "Абуџе"], ["Abuji", "Абуџи"], ["Abuju", "Абуџу"],
        ["Abujom", "Абуџом"]
      ],
      sources: [`${RGZ}#page=87`, `${SR_WIKI}Абуџа`, `${LZMK}3058`]
    },
    {
      // RGZ p. 90; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "São Tomé", country: "São Tomé and Príncipe", serbianCyrillic: "Сао Томе",
      forms: [
        ["São Tomé", "Сао Томе"], ["São Toméa", "Сао Томеа"], ["São Toméu", "Сао Томеу"],
        ["São Toméom", "Сао Томеом"]
      ],
      sources: [`${RGZ}#page=90`, `${SR_WIKI}Сао_Томе`, `${LZMK}3212`]
    },
    {
      // RGZ p. 92; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Dakar", country: "Senegal", serbianCyrillic: "Дакар",
      forms: [
        ["Dakra", "Дакара"], ["Dakru", "Дакару"], ["Dakrom", "Дакаром"]
      ],
      sources: [`${RGZ}#page=92`, `${SR_WIKI}Дакар`, `${LZMK}3107`]
    },
    {
      // RGZ p. 93; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Freetown", country: "Sierra Leone", serbianCyrillic: "Фритаун",
      forms: [
        ["Freetown", "Фритаун"], ["Freetowna", "Фритауна"], ["Freetownu", "Фритауну"],
        ["Freetownom", "Фритауном"]
      ],
      sources: [`${RGZ}#page=93`, `${SR_WIKI}Фритаун`, `${LZMK}3116`]
    },
    {
      // RGZ p. 68; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Pretoria", country: "South Africa", serbianCyrillic: "Преторија",
      forms: [
        ["Pretoria", "Преторија"]
      ],
      sources: [`${RGZ}#page=68`, `${SR_WIKI}Преторија`, `${LZMK}3199`]
    },
    {
      // RGZ p. 68; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      // LZMK short form Kap is not mapped (common word); hr.wikipedia Kaapstad is.
      capital: "Cape Town", country: "South Africa", serbianCyrillic: "Кејптаун",
      forms: [
        ["Cape Town", "Кејптаун"], ["Cape Towna", "Кејптауна"], ["Cape Townu", "Кејптауну"],
        ["Cape Townom", "Кејптауном"], ["Kaapstad", "Кејптаун"], ["Kaapstada", "Кејптауна"],
        ["Kaapstadu", "Кејптауну"], ["Kaapstadom", "Кејптауном"]
      ],
      sources: [`${RGZ}#page=68`, `${SR_WIKI}Кејптаун`, `${LZMK}3100`]
    },
    {
      // RGZ p. 68; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Bloemfontein", country: "South Africa", serbianCyrillic: "Блумфонтејн",
      forms: [
        ["Bloemfontein", "Блумфонтејн"], ["Bloemfonteina", "Блумфонтејна"],
        ["Bloemfonteinu", "Блумфонтејну"], ["Bloemfonteinom", "Блумфонтејном"]
      ],
      sources: [`${RGZ}#page=68`, `${SR_WIKI}Блумфонтејн`, `${LZMK}3087`]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr cases derived (no LZMK paradigm); sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Johannesburg", country: "South Africa", serbianCyrillic: "Јоханезбург",
      forms: [
        ["Johannesburg", "Јоханезбург"], ["Johannesburga", "Јоханезбурга"],
        ["Johannesburgu", "Јоханезбургу"], ["Johannesburgom", "Јоханезбургом"]
      ],
      sources: [`${SR_WIKI}Јоханезбург`, "https://hr.wikipedia.org/wiki/Johannesburg"]
    },
    {
      // RGZ p. 95; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Khartoum", country: "Sudan", serbianCyrillic: "Картум",
      forms: [
        ["Khartoum", "Картум"], ["Khartouma", "Картума"], ["Khartoumu", "Картуму"],
        ["Khartoumom", "Картумом"]
      ],
      sources: [`${RGZ}#page=95`, `${SR_WIKI}Картум`, `${LZMK}1354`]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr gen/loc LZMK, other cases derived; sr dat sr.wikipedia-attested, rest derived.
      capital: "Dar es Salaam", country: "Tanzania", serbianCyrillic: "Дар ес Салам",
      forms: [
        ["Dar es Salaam", "Дар ес Салам"], ["Dar es Salaama", "Дар ес Салама"],
        ["Dar es Salaamu", "Дар ес Саламу"], ["Dar es Salaamom", "Дар ес Саламом"],
        ["Dar-es-Salaam", "Дар ес Салам"], ["Dar-es-Salaama", "Дар ес Салама"],
        ["Dar-es-Salaamu", "Дар ес Саламу"], ["Dar-es-Salaamom", "Дар ес Саламом"]
      ],
      sources: [`${SR_WIKI}Дар_ес_Салам`, `${LZMK}3109`]
    },
    {
      // RGZ p. 97; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Lomé", country: "Togo", serbianCyrillic: "Ломе",
      forms: [
        ["Lomé", "Ломе"], ["Loméa", "Ломеа"], ["Loméu", "Ломеу"], ["Loméom", "Ломеом"]
      ],
      sources: [`${RGZ}#page=97`, `${SR_WIKI}Ломе`, `${LZMK}3144`]
    },
    {
      // RGZ p. 66; hr gen/loc LZMK, other cases derived; sr cases derived.
      // Only the dative/locative differs: Serbian sibilarises k before -i (Лусаци), Croatian LZMK keeps Lusaki.
      capital: "Lusaka", country: "Zambia", serbianCyrillic: "Лусака",
      forms: [
        ["Lusaki", "Лусаци"]
      ],
      sources: [`${RGZ}#page=66`, `${SR_WIKI}Лусака`, `${LZMK}3147`]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Laayoune", country: "Western Sahara / Sahrawi Arab Democratic Republic", serbianCyrillic: "Ел Ајун",
      forms: [
        ["Aaiún", "Ел Ајун"], ["Aaiúna", "Ел Ајуна"], ["Aaiúnu", "Ел Ајуну"], ["Aaiúnom", "Ел Ајуном"],
        ["El Aaiún", "Ел Ајун"], ["El Aaiúna", "Ел Ајуна"], ["El Aaiúnu", "Ел Ајуну"],
        ["El Aaiúnom", "Ел Ајуном"], ["Aaiun", "Ел Ајун"], ["Aaiuna", "Ел Ајуна"], ["Aaiunu", "Ел Ајуну"],
        ["Aaiunom", "Ел Ајуном"], ["El Aaiun", "Ел Ајун"], ["El Aaiuna", "Ел Ајуна"],
        ["El Aaiunu", "Ел Ајуну"], ["El Aaiunom", "Ел Ајуном"]
      ],
      sources: [`${SR_WIKI}Ел_Ајун`, `${LZMK}3056`]
    },
    {
      // not in the RGZ list: sr.wikipedia; hr cases derived (no LZMK paradigm); sr cases derived.
      capital: "Hargeisa", country: "Somaliland", serbianCyrillic: "Харгејса",
      forms: [
        ["Hargeisa", "Харгејса"], ["Hargeise", "Харгејсе"], ["Hargeisi", "Харгејси"],
        ["Hargeisu", "Харгејсу"], ["Hargeisom", "Харгејсом"]
      ],
      sources: [`${SR_WIKI}Харгејса`, "https://hr.wikipedia.org/wiki/Hargeisa"]
    },

    // The remaining Asian and Oceanian capitals
    {
      // RGZ p. 6; hr gen/loc LZMK, other cases derived; sr cases derived from the RGZ nominative.
      // RGZ Тимпу (sr.wikipedia Тимбу). The oblique cases follow the sr.wikipedia hiatus pattern Тимбуа/Тимбуу.
      capital: "Thimphu", country: "Bhutan", serbianCyrillic: "Тимпу",
      forms: [
        ["Thimphu", "Тимпу"], ["Thimphua", "Тимпуа"], ["Thimphuu", "Тимпуу"], ["Thimphuom", "Тимпуом"]
      ],
      sources: [`${RGZ}#page=6`, `${LZMK}3229`]
    },
    {
      // RGZ p. 5; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Bandar Seri Begawan", country: "Brunei", serbianCyrillic: "Бандар Сери Бегаван",
      forms: [
        ["Bandar Seri Begawan", "Бандар Сери Бегаван"], ["Bandar Seri Begawana", "Бандар Сери Бегавана"],
        ["Bandar Seri Begawanu", "Бандар Сери Бегавану"],
        ["Bandar Seri Begawanom", "Бандар Сери Бегаваном"]
      ],
      sources: [`${RGZ}#page=5`, `${SR_WIKI}Бандар_Сери_Бегаван`, `${LZMK}3075`]
    },
    {
      // RGZ p. 21; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Phnom Penh", country: "Cambodia", serbianCyrillic: "Пном Пен",
      forms: [
        ["Phnom Penh", "Пном Пен"], ["Phnom Penha", "Пном Пена"], ["Phnom Penhu", "Пном Пену"],
        ["Phnom Penhom", "Пном Пеном"]
      ],
      sources: [`${RGZ}#page=21`, `${SR_WIKI}Пном_Пен`, `${LZMK}3188`]
    },
    {
      // RGZ p. 19; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Amman", country: "Jordan", serbianCyrillic: "Аман",
      forms: [
        ["Ammana", "Амана"], ["Ammanu", "Аману"], ["Ammanom", "Аманом"], ["Amman", "Аман"]
      ],
      sources: [`${RGZ}#page=19`, `${SR_WIKI}Аман`, `${LZMK}86`, "https://bs.wikipedia.org/wiki/Amman"]
    },
    {
      // RGZ p. 26; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      // Serbian city and country share Кувајт; hr.wikipedia prints Kuwait.
      capital: "Kuwait City", country: "Kuwait", serbianCyrillic: "Кувајт",
      forms: [
        ["Kuwait", "Кувајт"], ["Kuwaita", "Кувајта"], ["Kuwaitu", "Кувајту"], ["Kuwaitom", "Кувајтом"]
      ],
      sources: [`${RGZ}#page=26`, `${SR_WIKI}Кувајт_(град)`, `${LZMK}1535`]
    },
    {
      // RGZ p. 27; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Vientiane", country: "Laos", serbianCyrillic: "Вијентијан",
      forms: [
        ["Vientiane", "Вијентијан"], ["Vientiana", "Вијентијана"], ["Vientianu", "Вијентијану"],
        ["Vientianom", "Вијентијаном"]
      ],
      sources: [`${RGZ}#page=27`, `${SR_WIKI}Вијентијан`, `${LZMK}3243`]
    },
    {
      // RGZ p. 28; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Beirut", country: "Lebanon", serbianCyrillic: "Бејрут",
      forms: [
        ["Beirut", "Бејрут"], ["Beiruta", "Бејрута"], ["Beirutu", "Бејруту"], ["Beirutom", "Бејрутом"]
      ],
      sources: [`${RGZ}#page=28`, `${SR_WIKI}Бејрут`, `${LZMK}292`]
    },
    {
      // RGZ p. 29; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Malé", country: "Maldives", serbianCyrillic: "Мале",
      forms: [
        ["Malé", "Мале"], ["Maléa", "Малеа"], ["Maléu", "Малеу"], ["Maléom", "Малеом"]
      ],
      sources: [`${RGZ}#page=29`, `${SR_WIKI}Мале`, `${LZMK}3153`]
    },
    {
      // RGZ p. 32; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Ulaanbaatar", country: "Mongolia", serbianCyrillic: "Улан Батор",
      forms: [
        ["Ulaanbaatar", "Улан Батор"], ["Ulaanbaatara", "Улан Батора"], ["Ulaanbaataru", "Улан Батору"],
        ["Ulaanbaatarom", "Улан Батором"]
      ],
      sources: [`${RGZ}#page=32`, `${SR_WIKI}Улан_Батор`, `${LZMK}2776`]
    },
    {
      // RGZ p. 31; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      // RGZ Нејпјидо; the -o stem declines Нејпјида/Нејпјиду/Нејпјидом.
      capital: "Naypyidaw", country: "Myanmar", serbianCyrillic: "Нејпјидо",
      forms: [
        ["Naypyidaw", "Нејпјидо"], ["Naypyidawa", "Нејпјида"], ["Naypyidawu", "Нејпјиду"],
        ["Naypyidawom", "Нејпјидом"]
      ],
      sources: [`${RGZ}#page=31`, `${SR_WIKI}Нејпјидо`, `${LZMK}3172`]
    },
    {
      // RGZ p. 33; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      capital: "Kathmandu", country: "Nepal", serbianCyrillic: "Катманду",
      forms: [
        ["Kathmandu", "Катманду"], ["Kathmandua", "Катмандуа"], ["Kathmanduu", "Катмандуу"],
        ["Kathmanduom", "Катмандуом"]
      ],
      sources: [`${RGZ}#page=33`, `${SR_WIKI}Катманду`, `${LZMK}1367`]
    },
    {
      // RGZ p. 34; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Muscat", country: "Oman", serbianCyrillic: "Маскат",
      forms: [
        ["Muskat", "Маскат"], ["Muskata", "Маската"], ["Muskatu", "Маскату"], ["Muskatom", "Маскатом"]
      ],
      sources: [`${RGZ}#page=34`, `${SR_WIKI}Маскат`, `${LZMK}1737`]
    },
    {
      // RGZ p. 48; hr gen/loc LZMK, other cases derived; sr cases derived from the RGZ nominative.
      // RGZ spelling Сри (the state name is Шри Ланка, sr.wikipedia Шри Џајаварденепура Коте); -е stem declined like Душанбе (derived).
      capital: "Sri Jayawardenepura Kotte", country: "Sri Lanka", serbianCyrillic: "Сри Џајаварденепура Коте",
      forms: [
        ["Sri Jayawardenepura Kotte", "Сри Џајаварденепура Коте"],
        ["Sri Jayawardenepura Kottea", "Сри Џајаварденепура Котеа"],
        ["Sri Jayawardenepura Kotteu", "Сри Џајаварденепура Котеу"],
        ["Sri Jayawardenepura Kotteom", "Сри Џајаварденепура Котеом"]
      ],
      sources: [`${RGZ}#page=48`, `${LZMK}3218`]
    },
    {
      // RGZ p. 48; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      // RGZ Коломбо; LZMK Kolamba and hr.wikipedia Colombo.
      capital: "Colombo", country: "Sri Lanka", serbianCyrillic: "Коломбо",
      forms: [
        ["Kolamba", "Коломбо"], ["Kolambe", "Коломба"], ["Kolambi", "Коломбу"], ["Kolambu", "Коломбо"],
        ["Kolambom", "Коломбом"], ["Colombo", "Коломбо"], ["Colomba", "Коломба"], ["Colombu", "Коломбу"],
        ["Colombom", "Коломбом"]
      ],
      sources: [`${RGZ}#page=48`, `${SR_WIKI}Коломбо`, `${LZMK}1429`, "https://bs.wikipedia.org/wiki/Colombo"]
    },
    {
      // RGZ p. 43; hr gen/loc LZMK, other cases derived; sr dat sr.wikipedia-attested, rest derived.
      capital: "Ashgabat", country: "Turkmenistan", serbianCyrillic: "Ашхабад",
      forms: [
        ["Ašgabat", "Ашхабад"], ["Ašgabata", "Ашхабада"], ["Ašgabatu", "Ашхабаду"],
        ["Ašgabatom", "Ашхабадом"], ["Aşgabat", "Ашхабад"], ["Aşgabata", "Ашхабада"],
        ["Aşgabatu", "Ашхабаду"], ["Aşgabatom", "Ашхабадом"], ["Asgabat", "Ашхабад"],
        ["Asgabata", "Ашхабада"], ["Asgabatu", "Ашхабаду"], ["Asgabatom", "Ашхабадом"]
      ],
      sources: [`${RGZ}#page=43`, `${SR_WIKI}Ашхабад`, `${LZMK}195`, "https://bs.wikipedia.org/wiki/A%C5%9Fgabat"]
    },
    {
      // RGZ p. 17; hr gen/loc LZMK, other cases derived; sr gen/dat/ins sr.wikipedia-attested, rest derived.
      capital: "Sanaa", country: "Yemen", serbianCyrillic: "Сана",
      forms: apostropheForms([
        ["Sana'a", "Сана"], ["Sana'e", "Сане"], ["Sana'i", "Сани"], ["Sana'u", "Сану"],
        ["Sana'om", "Саном"]
      ]),
      sources: [`${RGZ}#page=17`, `${SR_WIKI}Сана_(Јемен)`, `${LZMK}2295`, "https://bs.wikipedia.org/wiki/Sana'a"]
    },
    {
      // RGZ p. 162; hr gen/loc LZMK, other cases derived; sr dat sr.wikipedia-attested, rest derived.
      capital: "Majuro", country: "Marshall Islands", serbianCyrillic: "Маџуро",
      forms: [
        ["Majuro", "Маџуро"], ["Majura", "Маџура"], ["Majuru", "Маџуру"], ["Majurom", "Маџуром"]
      ],
      sources: [`${RGZ}#page=162`, `${SR_WIKI}Маџуро`, `${LZMK}3151`]
    },
    {
      // RGZ p. 164; hr gen/loc LZMK, other cases derived; sr cases derived.
      capital: "Yaren", country: "Nauru", serbianCyrillic: "Јарен",
      forms: [
        ["Yaren", "Јарен"], ["Yarena", "Јарена"], ["Yarenu", "Јарену"], ["Yarenom", "Јареном"]
      ],
      sources: [`${RGZ}#page=164`, `${SR_WIKI}Јарен`, `${LZMK}3250`]
    },
    {
      // RGZ p. 167; hr gen/loc LZMK, other cases derived; sr dat/ins sr.wikipedia-attested, rest derived.
      capital: "Port Moresby", country: "Papua New Guinea", serbianCyrillic: "Порт Морсби",
      forms: [
        ["Port Moresby", "Порт Морсби"], ["Port Moresbyja", "Порт Морсбија"],
        ["Port Moresbyju", "Порт Морсбију"], ["Port Moresbyjem", "Порт Морсбијем"]
      ],
      sources: [`${RGZ}#page=167`, `${SR_WIKI}Порт_Морсби`, `${LZMK}3192`]
    },
    {
      // RGZ p. 168; hr gen/loc LZMK, other cases derived; sr dat sr.wikipedia-attested, rest derived.
      capital: "Apia", country: "Samoa", serbianCyrillic: "Апија",
      forms: [
        ["Apia", "Апија"]
      ],
      sources: [`${RGZ}#page=168`, `${SR_WIKI}Апија`, `${LZMK}3067`]
    },
    {
      // RGZ p. 169; hr gen/loc LZMK, other cases derived; sr gen/acc sr.wikipedia-attested, rest derived.
      capital: "Honiara", country: "Solomon Islands", serbianCyrillic: "Хонијара",
      forms: [
        ["Honiara", "Хонијара"], ["Honiare", "Хонијаре"], ["Honiari", "Хонијари"], ["Honiaru", "Хонијару"],
        ["Honiarom", "Хонијаром"]
      ],
      sources: [`${RGZ}#page=169`, `${SR_WIKI}Хонијара`, `${LZMK}3129`]
    },
    {
      // RGZ p. 170; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      capital: "Nukuʻalofa", country: "Tonga", serbianCyrillic: "Нукуалофа",
      forms: apostropheForms([
        ["Nukuʻalofa", "Нукуалофа"], ["Nukuʻalofe", "Нукуалофе"], ["Nukuʻalofi", "Нукуалофи"],
        ["Nukuʻalofu", "Нукуалофу"], ["Nukuʻalofom", "Нукуалофом"], ["Nuku'alofa", "Нукуалофа"],
        ["Nuku'alofe", "Нукуалофе"], ["Nuku'alofi", "Нукуалофи"], ["Nuku'alofu", "Нукуалофу"],
        ["Nuku'alofom", "Нукуалофом"]
      ]),
      sources: [`${RGZ}#page=170`, `${SR_WIKI}Нукуалофа`, `${LZMK}3180`]
    },

    // Further Europe and Americas rows under the RGZ list: the RGZ form differs
    // from sr.wikipedia, or the hr.wikipedia / LZMK spelling is not converted.
    {
      // RGZ p. 186 and the sr.wikipedia article title Манагва (the Wikidata
      // label and the converter give Манагуа); the Croatian and Bosnian
      // spelling Managua is the same. -ua feminine stem, paradigm derived.
      capital: "Managua", country: "Nicaragua", serbianCyrillic: "Манагва",
      forms: feminine("Managu", "Манагв"),
      sources: [`${RGZ}#page=186`, `${SR_WIKI}Манагва`]
    },
    {
      // RGZ p. 114 Рејкјавик. LZMK Rejkjavik already converts; hr.wikipedia and
      // Croatian news print Reykjavik (HRT photo captions), bs.wikipedia
      // Reykjavík. The oblique forms ("u Reykjaviku") are derived.
      capital: "Reykjavik", country: "Iceland", serbianCyrillic: "Рејкјавик",
      forms: masculine("Reykjavik", "Рејкјавик").concat(masculine("Reykjavík", "Рејкјавик")),
      sources: [
        `${RGZ}#page=114`, `${SR_WIKI}Рејкјавик`,
        "https://vijesti.hrt.hr/svijet/hoce-li-island-nastaviti-put-prema-eu-u-gradani-odlucuju-o-nastavku-pregovora-12880621"
      ]
    },
    {
      // RGZ p. 123 Монако; LZMK lists the headword "Monako / Monaco" and
      // "Monako" already converts.
      capital: "Monaco", country: "Monaco", serbianCyrillic: "Монако",
      forms: [["Monaco", "Монако"]],
      sources: [`${RGZ}#page=123`, `${SR_WIKI}Монако`]
    },
    {
      // RGZ p. 137 Кијев; LZMK second form "Kijev / Kijiv" (Kijev converts).
      // The oblique forms are derived.
      capital: "Kyiv", country: "Ukraine", serbianCyrillic: "Кијев",
      forms: masculine("Kijiv", "Кијев"),
      sources: [`${RGZ}#page=137`, `${SR_WIKI}Кијев`]
    },
    {
      // RGZ p. 140 lists Хаг next to Амстердам. "Hag" already converts; LZMK's
      // first form is "Haag" (contextual below), bs.wikipedia "Den Haag". The
      // oblique forms are derived.
      capital: "The Hague", country: "Netherlands", serbianCyrillic: "Хаг",
      forms: masculine("Den Haag", "Хаг"),
      sources: [`${RGZ}#page=140`, `${SR_WIKI}Хаг`]
    },
    {
      // RGZ p. 187 Панама (also the country). Accented hr.wikipedia title;
      // Croatian "Panama" already converts. "Panama City" (bs.wikipedia) is also
      // Florida's city and is not mapped.
      capital: "Panama City", country: "Panama", serbianCyrillic: "Панама",
      forms: [["Panamá", "Панама"]],
      sources: [`${RGZ}#page=187`, `${SR_WIKI}Панама_(град)`]
    },
    {
      // RGZ p. 153 Богота; LZMK "Bogota" already converts; hr.wikipedia and
      // bs.wikipedia print Bogotá. The Croatian oblique forms are unaccented.
      capital: "Bogotá", country: "Colombia", serbianCyrillic: "Богота",
      forms: [["Bogotá", "Богота"]],
      sources: [`${RGZ}#page=153`, `${SR_WIKI}Богота`]
    },
    {
      // RGZ p. 158 lists Валпараисо as Chile's second capital; the unaccented
      // spelling already converts. -o stem, the oblique forms are derived.
      capital: "Valparaíso", country: "Chile", serbianCyrillic: "Валпараисо",
      forms: neuter("Valparaís", "Валпараис"),
      sources: [`${RGZ}#page=158`, `${SR_WIKI}Валпараисо`]
    },
    {
      // RGZ p. 37 Сеџонг (second capital of the Republic of Korea). The Latin
      // spelling is the standard romanisation; no LZMK, hr/bs/sr.wikipedia
      // article was found for it [INFERENCE], and the oblique forms are derived.
      capital: "Sejong", country: "South Korea", serbianCyrillic: "Сеџонг",
      forms: masculine("Sejong", "Сеџонг"),
      sources: [`${RGZ}#page=37`]
    },
    {
      // RGZ p. 30 Путраџаја (second capital of Malaysia); Croatian spelling as
      // in hr.wikipedia, feminine -a stem with derived oblique forms.
      capital: "Putrajaya", country: "Malaysia", serbianCyrillic: "Путраџаја",
      forms: feminine("Putrajay", "Путраџај"),
      sources: [`${RGZ}#page=30`, `${SR_WIKI}Путраџаја`]
    }
  ];

  const CONTEXTUAL_DATA = [
    {
      // Many other St. George's (Bermuda, hospitals, churches).
      capital: "Saint George's", country: "Grenada", serbianCyrillic: "Сент Џорџиз",
      forms: saintPossessive("George", "Сент Џорџиз"),
      context: ["grenad"],
      sources: [`${SR_WIKI}Сент_Џорџиз`, `${LZMK}3203`]
    },
    {
      // Surname, currency, Venezuelan state and a French word.
      capital: "Sucre", country: "Bolivia", serbianCyrillic: "Сукре",
      forms: masculine("Sucre", "Сукре"),
      context: ["bolivij"],
      sources: [`${SR_WIKI}Сукре`, `${LZMK}3220`]
    },
    {
      // Georgetown University, a district of Washington, Penang.
      capital: "Georgetown", country: "Guyana", serbianCyrillic: "Џорџтаун",
      forms: masculine("Georgetown", "Џорџтаун"),
      context: ["gvajan", "guyan"],
      sources: [`${SR_WIKI}Џорџтаун_(Гвајана)`, `${LZMK}3120`]
    },
    {
      // Unaccented English spelling: California's San Jose is Сан Хозе.
      capital: "San José", country: "Costa Rica", serbianCyrillic: "Сан Хосе",
      forms: masculine("San Jose", "Сан Хосе"),
      context: ["kostarik"],
      sources: [`${SR_WIKI}Сан_Хосе_(Костарика)`, `${LZMK}3206`]
    },
    {
      // Sydney is also a given name (Sydney Sweeney); the nominative/accusative
      // is mapped only in a sentence about Australia.
      capital: "Sydney", country: "Australia", serbianCyrillic: "Сиднеј",
      forms: [["Sydney", "Сиднеј"]],
      context: ["australi", "australsk", "australac"],
      sources: [`${SR_WIKI}Сиднеј`]
    },
    {
      // RGZ p. 91; hr gen/loc LZMK, other cases derived; sr gen/dat/acc sr.wikipedia-attested, rest derived.
      // Also Victoria in British Columbia, Australia, Hong Kong and Gozo, and a given name: sentence needs Seychelles.
      capital: "Victoria", country: "Seychelles", serbianCyrillic: "Викторија",
      forms: [
        ["Victoria", "Викторија"], ["Victorije", "Викторије"], ["Victoriji", "Викторији"],
        ["Victoriju", "Викторију"], ["Victorijom", "Викторијом"]
      ],
      context: ["sejšel", "seychel"],
      sources: [`${RGZ}#page=91`, `${SR_WIKI}Викторија_(Сејшели)`, `${LZMK}3242`]
    },
    {
      // RGZ p. 69; hr gen/loc LZMK, other cases derived; sr gen/dat sr.wikipedia-attested, rest derived.
      // Also a Numidian king and a river in Somalia: sentence needs (South) Sudan. LZMK Džuba already converts.
      capital: "Juba", country: "South Sudan", serbianCyrillic: "Џуба",
      forms: [
        ["Juba", "Џуба"], ["Jube", "Џубе"], ["Jubi", "Џуби"], ["Jubu", "Џубу"], ["Jubom", "Џубом"]
      ],
      context: ["sudan"],
      sources: [`${RGZ}#page=69`, `${SR_WIKI}Џуба`, `${LZMK}660`, "https://bs.wikipedia.org/wiki/Juba"]
    },
    {
      // LZMK's first form for The Hague is "Haag"; it is also a German surname
      // (RGZ p. 140 Хаг).
      capital: "The Hague", country: "Netherlands", serbianCyrillic: "Хаг",
      forms: masculine("Haag", "Хаг"),
      context: ["nizozem", "holand", "nederland"],
      sources: [`${RGZ}#page=140`, `${SR_WIKI}Хаг`]
    }
  ];

  const latinToCyrillic = {};
  function freezeEntry(row) {
    const forms = row.forms.map((pair) => Object.freeze([pair[0], pair[1]]));
    return { forms, frozen: Object.freeze(forms) };
  }

  const seen = new Set();
  function claim(latin) {
    if (seen.has(latin)) throw new Error(`Duplicate capital exonym key: ${latin}`);
    seen.add(latin);
  }

  const entries = DATA.map((row) => {
    const { forms, frozen } = freezeEntry(row);
    for (const [latin, cyrillic] of forms) {
      claim(latin);
      latinToCyrillic[latin] = cyrillic;
    }
    return Object.freeze({
      capital: row.capital,
      country: row.country,
      serbianCyrillic: row.serbianCyrillic,
      sources: Object.freeze(row.sources.slice()),
      forms: frozen
    });
  });

  const contextual = CONTEXTUAL_DATA.map((row) => {
    const { forms, frozen } = freezeEntry(row);
    for (const [latin] of forms) claim(latin);
    return Object.freeze({
      capital: row.capital,
      country: row.country,
      serbianCyrillic: row.serbianCyrillic,
      sources: Object.freeze(row.sources.slice()),
      forms: frozen,
      context: Object.freeze(row.context.slice())
    });
  });

  const api = Object.freeze({
    LATIN_TO_CYRILLIC: Object.freeze(latinToCyrillic),
    ENTRIES: Object.freeze(entries),
    CONTEXTUAL: Object.freeze(contextual)
  });

  root.PrepisiCapitalExonyms = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
