import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import {
  CONTEXT_GATED_PAIRS, GENERATED_GUARD, LEXICAL_GUARD, compilePairs, createGeneratedPairGuard, createLexicalGuard,
  reportLexicalGuard
} from "../scripts/build-lexicon-data.mjs";
import { pairKey } from "../scripts/lib/blocked-pairs.mjs";
import { RSJ_SOURCE } from "../scripts/lib/rsj-reference.mjs";

const require = createRequire(import.meta.url);
const lexiconData = require("../src/generated/lexicon-pairs.js");
const converter = require("../src/converter.js");

const toEkavian = (text) => converter.convertText(text, { targetScript: "original", targetDialect: "ekavian" });
const toIjekavian = (text) => converter.convertText(text, { targetScript: "original", targetDialect: "ijekavian" });

// Wordform statistics as collectFormStatistics reads them from srLex 1.3 and
// hrLex 1.3 (`common` is the summed frequency of the non-PROPN readings).
const SR = {
  sedam: [65020, 0], sjedam: [0, 0], "veče": [18476, 0], "viječe": [0, 0], testa: [7543, 0], tijesta: [63, 0],
  uvrede: [4138, 0], uvrijede: [25, 0], svete: [14936, 0], svijete: [24, 0], plesni: [1651, 0], plijesni: [35, 0],
  nego: [468708, 0], njego: [0, 0], nega: [3352, 0], njega: [158420, 0],
  pobeda: [21007, 0], pobjeda: [0, 0], lekari: [16570, 0], ljekari: [0, 0], svet: [89801, 0], svijet: [6899, 0],
  "stoleće": [393, 0], "stoljeće": [0, 0], "ozleđen": [17, 0], "ozlijeđen": [25, 0], sudeonik: [0, 0], sudionik: [119, 0],
  hleb: [12048, 0], hljeb: [0, 0], zenica: [0, 218], zjenica: [28, 0], hlebar: [0, 2], hljebar: [0, 0],
  "veću": [32072, 0], "vijeću": [669, 0], leti: [10787, 0], ljeti: [404, 0]
};
const HR = {
  sedam: [142953, 0], sjedam: [1273, 0], "veče": [4645, 0], "viječe": [0, 0], testa: [10934, 0], tijesta: [5909, 0],
  uvrede: [11899, 0], uvrijede: [957, 0], svete: [30740, 0], svijete: [485, 0], plesni: [8199, 0], plijesni: [2978, 0],
  nego: [1450766, 0], njego: [8, 0], nega: [110, 0], njega: [495342, 0],
  pobeda: [0, 0], pobjeda: [69503, 0], lekari: [0, 0], ljekari: [257, 0], svet: [8764, 0], svijet: [220923, 0],
  "stoleće": [0, 0], "stoljeće": [14312, 0], "ozleđen": [0, 0], "ozlijeđen": [12588, 0], sudeonik: [0, 0], sudionik: [11272, 0],
  hleb: [698, 0], hljeb: [499, 0], zenica: [0, 1305], zjenica: [1103, 0], hlebar: [0, 0], hljebar: [0, 0],
  "veću": [68863, 0], "vijeću": [27455, 0], leti: [12952, 0], ljeti: [21257, 0]
};

// [common, proper, lemmas]: the common-word frequency per lemma is only read by the generated-tier guard.
function statistics(table) {
  return new Map(Object.entries(table).map(([form, [common, proper, lemmas = {}]]) => [form, {
    common, proper, commonRows: common ? 1 : 0, properRows: proper ? 1 : 0, lemmas: new Map(Object.entries(lemmas))
  }]));
}

const guard = createLexicalGuard({ srLex: statistics(SR), hrLex: statistics(HR) });

test("the guard rejects the regressions the readiness review found, whichever relation supplied them", () => {
  assert.equal(guard("sedam", "sjedam"), "ekavianIsIjekavianWord");
  assert.equal(guard("veče", "viječe"), "ekavianIsIjekavianWord");
  assert.equal(guard("testa", "tijesta"), "ekavianIsIjekavianWord");
  assert.equal(guard("uvrede", "uvrijede"), "ekavianIsIjekavianWord");
  assert.equal(guard("svete", "svijete"), "ekavianIsIjekavianWord");
  assert.equal(guard("plesni", "plijesni"), "ekavianIsIjekavianWord");
  assert.equal(guard("nego", "njego"), "ekavianIsIjekavianWord");
});

test("the guard rejects an Ijekavian spelling that is a plain Serbian word, but not Ijekavian text in srLex", () => {
  assert.equal(guard("nega", "njega"), "ijekavianIsEkavianWord");
  // sudionik occurs 119 times in srLex against 11,272 in hrLex: Ijekavian text, not a Serbian word.
  assert.equal(guard("sudeonik", "sudionik"), null);
});

// Wordform statistics of srLex 1.3 and hrLex 1.3 for the generated-tier guard.
const GEN_SR = {
  "delaš": [0, 12], beli: [1338, 1320], cela: [23506, 36], premeru: [175, 0], izrekom: [345, 0], deda: [9783, 0],
  zeni: [0, 12]
};
const GEN_HR = {
  "delaš": [0, 1951], beli: [0, 3947], bijeli: [33587, 0], cela: [0, 126], cijela: [77686, 0], premeru: [0, 115],
  premjeru: [222, 0], izrekom: [703, 0, { izreka: 703 }], izrijekom: [3605, 0, { izrijekom: 3605 }],
  deda: [5491, 0, { deda: 5491 }], djeda: [12000, 0, { djed: 12000 }], zeni: [0, 19], zjeni: [0, 0],
  naseli: [394, 0, { naseliti: 394 }], nasjeli: [0, 0], leti: [12952, 0, { letjeti: 12952 }], ljeti: [21257, 0, { ljeto: 21257 }]
};
const generatedGuard = createGeneratedPairGuard({ srLex: statistics(GEN_SR), hrLex: statistics(GEN_HR) });
const pairOf = (ekavian, ijekavian, ...lemmas) => ({ ekavian, ijekavian, ownLemmas: new Set(lemmas) });

test("the generated-tier guard rejects an Ekavian form that hrLex knows only as a name", () => {
  assert.equal(generatedGuard(pairOf("delaš", "djelaš", "delati", "djelati")), "properNounEkavianInHrLex");
  // 19 occurrences are below the `properNoun` floor, however name-like the form is.
  assert.ok(GEN_HR.zeni[1] < GENERATED_GUARD.properNoun);
  assert.equal(generatedGuard(pairOf("zeni", "zjeni", "zena", "zjena")), null);
});

test("the generated-tier guard keeps a common word that the surname merely shares", () => {
  // beli: 3,947 names, but 1,338 common in srLex and 33,587 bijeli in hrLex.
  assert.equal(generatedGuard(pairOf("beli", "bijeli", "bel", "bijel")), null);
  assert.equal(generatedGuard(pairOf("cela", "cijela", "cel", "cijel")), null);
  // premeru has a Croatian surname share of a third against both its Serbian count and its Ijekavian partner.
  assert.equal(generatedGuard(pairOf("premeru", "premjeru", "premer", "premjer")), "properNounEkavianInHrLex");
});

test("the generated-tier guard rejects an Ekavian form that hrLex files under a lemma the pair does not own", () => {
  assert.equal(generatedGuard(pairOf("izrekom", "izrijekom", "izrekom", "izrijekom")), "ekavianIsOtherLemma");
  assert.equal(generatedGuard(pairOf("naseli", "nasjeli", "naselje", "naseljeti")), "ekavianIsOtherLemma");
  // The lexicons' lemma deda for the RSJ lemma ded is the same word, not another one.
  assert.equal(generatedGuard(pairOf("deda", "djeda", "ded", "djed")), null);
});

test("the generated-tier guard leaves the context-gated homographs to the converter", () => {
  assert.equal(generatedGuard(pairOf("leti", "ljeti", "leto", "ljeto")), null);
});

test("compilePairs reports a generated-tier pair the guard drops and keeps the rest of the paradigm", () => {
  const entry = {
    ek: "delati", ij: "djelati", page: 248,
    pairs: [{ ek: "delaš", ij: "djelaš" }, { ek: "delali", ij: "djelali" }]
  };
  const compiled = compilePairs(
    { pairs: [], alignments: new Map(), surfacePairs: [] }, lexicon({}), lexicon({}), noBlocked,
    {
      statistics: { srLex: statistics({}), hrLex: statistics({ "delaš": [0, 1951] }) },
      generated: { entries: [entry], attested: { srLex: new Set(["delaš", "delali"]), hrLex: new Set() } }
    }
  );
  assert.deepEqual(compiled.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`), ["delali>djelali"]);
  assert.equal(compiled.tierB.dropped.generatedGuard, 1);
  assert.deepEqual(compiled.lexicalGuardDrops.map(({ ekavian, reason, origin }) => [ekavian, reason, origin]),
    [["delaš", "properNounEkavianInHrLex", "tierB"]]);
});

test("the guard keeps the pairs that are real jat correspondences", () => {
  for (const [ekavian, ijekavian] of [
    ["pobeda", "pobjeda"], ["lekari", "ljekari"], ["svet", "svijet"], ["stoleće", "stoljeće"],
    ["ozleđen", "ozlijeđen"], ["sudeonik", "sudionik"], ["hleb", "hljeb"]
  ]) assert.equal(guard(ekavian, ijekavian), null, `${ekavian}>${ijekavian}`);
});

test("a form that srLex or hrLex lists only as a proper noun is a name, unless it is rare", () => {
  assert.equal(guard("zenica", "zjenica"), "properNounEkavian");
  // Two occurrences of a surname next to a common word do not make the pair a name.
  assert.equal(guard("hlebar", "hljebar"), null);
  const suteska = createLexicalGuard({
    srLex: statistics({ suteska: [0, 0] }),
    hrLex: statistics({ sutjeska: [0, 358] })
  });
  assert.equal(suteska("suteska", "sutjeska"), "properNounIjekavian");
});

test("context-gated homographs stay in the data even where the thresholds would reject them", () => {
  const ungated = createLexicalGuard({ srLex: statistics(SR), hrLex: statistics(HR) });
  assert.ok(CONTEXT_GATED_PAIRS.has("veću\u0000vijeću"));
  assert.equal(ungated("veću", "vijeću"), null);
  assert.equal(ungated("leti", "ljeti"), null);
  for (const [ek, ij] of [["leta", "ljeta"], ["letu", "ljetu"], ["letom", "ljetom"], ["sveta", "svijeta"], ["svetu", "svijetu"]]) {
    assert.ok(CONTEXT_GATED_PAIRS.has(`${ek}\u0000${ij}`), ek);
  }
  // The same frequencies without the exemption would be rejected.
  assert.ok(SR["veću"][0] >= LEXICAL_GUARD.frequent && HR["veću"][0] >= LEXICAL_GUARD.ekavianRatio * (HR["vijeću"][0] + 1));
});

function lexicon(entries) {
  return {
    forms: new Map(Object.entries(entries).map(([lemma, slots]) => [
      lemma,
      new Map(Object.entries(slots).map(([msd, forms]) => [msd, new Set(forms)]))
    ]))
  };
}

const SEDATI = {
  sr: lexicon({ sedati: { Vmr1s: ["sedam"], Vmr3s: ["seda"] } }),
  hr: lexicon({ sjedati: { Vmr1s: ["sjedam"], Vmr3s: ["sjeda"] } })
};
const context = { statistics: { srLex: statistics({ ...SR, seda: [1, 0] }), hrLex: statistics({ ...HR, sjeda: [1, 0] }) } };
const noBlocked = new Set();

test("compilePairs drops a strict base row the guard rejects and reports it once with its reason", () => {
  const relations = { pairs: [["sedati", "sjedati", null, ["human"]]], alignments: new Map(), surfacePairs: [] };
  const unguarded = compilePairs(relations, SEDATI.sr, SEDATI.hr, noBlocked);
  assert.deepEqual(unguarded.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`).sort(), ["seda>sjeda", "sedam>sjedam"]);
  const guarded = compilePairs(relations, SEDATI.sr, SEDATI.hr, noBlocked, context);
  assert.deepEqual(guarded.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`), ["seda>sjeda"]);
  assert.deepEqual(guarded.lexicalGuardDrops.map(({ ekavian, reason, origin }) => [ekavian, reason, origin]),
    [["sedam", "ekavianIsIjekavianWord", "strict"]]);
  // The unguarded probe compile is what names the forms whose statistics the build collects.
  assert.ok(unguarded.candidateForms.has("sedam"));
});

test("compilePairs applies the guard to Tier A candidates and counts the drop", () => {
  const relations = { pairs: [["sedati", "sjedati", null, [RSJ_SOURCE]]], alignments: new Map(), surfacePairs: [] };
  const compiled = compilePairs(relations, SEDATI.sr, SEDATI.hr, noBlocked, context);
  assert.deepEqual(compiled.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`), ["seda>sjeda"]);
  assert.equal(compiled.tierA.dropped.lexicalGuard, 1);
  assert.deepEqual(compiled.lexicalGuardDrops.map(({ origin }) => origin), ["tierA"]);
});

test("a blocked row is still counted by the guard that would have rejected it", () => {
  const relations = { pairs: [["sedati", "sjedati", null, ["human"]]], alignments: new Map(), surfacePairs: [] };
  const compiled = compilePairs(relations, SEDATI.sr, SEDATI.hr, new Set([pairKey("sedam", "sjedam")]), context);
  assert.equal(compiled.lexicalGuardDrops.length, 1);
  assert.equal(compiled.pairs.some(([ekavian]) => ekavian === "sedam"), false);
});

test("the guard report ranks distinct pairs by frequency and merges the stages that met them", () => {
  const drops = [
    { ekavian: "sedam", ijekavian: "sjedam", reason: "ekavianIsIjekavianWord", origin: "strict" },
    { ekavian: "sedam", ijekavian: "sjedam", reason: "ekavianIsIjekavianWord", origin: "recovered" },
    { ekavian: "veče", ijekavian: "viječe", reason: "ekavianIsIjekavianWord", origin: "tierB" }
  ];
  const report = reportLexicalGuard(drops, { srLex: statistics(SR), hrLex: statistics(HR) }, 1);
  assert.equal(report.dropped, 2);
  assert.deepEqual(report.byOrigin, { strict: 1, tierB: 1 });
  assert.equal(report.top.length, 1);
  assert.deepEqual(report.top[0].origins, ["strict", "recovered"]);
  assert.equal(report.top[0].frequencies.hrEkavian, 142953);
});

// The generated data and the converter. Each family is a regression of the
// readiness review; the blocklist entries carry the evidence.
const blockedEntries = JSON.parse(readFileSync(new URL("../data/jat-discovery/blocked.json", import.meta.url), "utf8")).pairs;
const emitted = new Set(lexiconData.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`));

const FAMILIES = {
  "the numeral sedam": ["sedam>sjedam"],
  "veče 'evening'": ["veče>viječe"],
  "test against testo": ["testa>tijesta", "testu>tijestu", "testom>tijestom", "testima>tijestima"],
  "uvreda against uvrediti": ["uvrede>uvrijede", "uvredi>uvrijedi"],
  "plesni 'dance' adjective": ["plesni>plijesni", "plesnima>plijesnima"],
  "sveti 'holy'": ["svete>svijete"],
  "present 3pl identical in both dialects": [
    "prežive>preživje", "smrde>smrdje", "požele>poželje", "uvide>uvidje", "obole>obolje", "razbole>razbolje",
    "zavole>zavolje", "svide>svidje", "izvole>izvolje", "poštede>poštedje", "vide>vidje", "dožive>doživje",
    "zagore>zagorje", "zalete>zaletije", "zalete>zaletje"
  ],
  "podne 'noon'": ["podne>podnije"],
  "nego 'than' and the pronoun njega": ["nego>njego", "nega>njega"],
  "proper names": [
    "zenica>zjenica", "zenici>zjenici", "zenicu>zjenicu", "sena>sijena", "delić>djelić", "delića>djelića",
    "brest>brijest", "bresta>brijesta", "brestu>brijestu", "suteska>sutjeska", "cvetić>cvjetić"
  ],
  "first names, surnames and place names that the RSJ tiers paired with a common word": [
    "senka>sjenka", "senko>sjenko", "senkom>sjenkom", "bled>blijed", "les>lijes", "lesko>lijesko", "zane>zanije",
    "leha>lijeha", "leho>lijeho", "lehu>lijehu", "vesnica>vjesnica", "vesnice>vjesnice", "vesnicu>vjesnicu",
    "delaš>djelaš", "delale>djelale", "lesić>ljesić", "lesića>ljesića", "lesica>ljesica", "deverić>djeverić",
    "deverića>djeverića", "zdene>zdjene", "rudela>rudjela", "senu>sijenu", "senom>sijenom", "nane>nanije",
    "levak>ljevak", "levaka>ljevaka"
  ],
  "forms that another word spells the same in both dialects": [
    "setom>sjetom", "tremom>trijemom", "umeću>umijeću", "izrekom>izrijekom"
  ]
};

for (const [family, rows] of Object.entries(FAMILIES)) {
  test(`${family}: no row is generated and every row is blocked with evidence`, () => {
    for (const row of rows) {
      const [ekavian, ijekavian] = row.split(">");
      assert.equal(emitted.has(row), false, `${row} is still generated`);
      const entry = blockedEntries.find((candidate) => candidate.ekavian === ekavian && candidate.ijekavian === ijekavian);
      assert.ok(entry, `${row} is not in blocked.json`);
      assert.match(entry.reason, /RSJ 2011 p\.\d+|srLex|hrLex/u, `${row} has no evidence`);
    }
  });
}

test("razvijati and zavijati are not rewritten to razvejati and zavejati (RSJ 2011 p.1089, p.366)", () => {
  assert.deepEqual(lexiconData.pairs.filter(([ekavian, ijekavian]) =>
    /^(razvej|zavej)/u.test(ekavian) || /^(razvij|zavij)/u.test(ijekavian)).map(([ekavian]) => ekavian), []);
  for (const entry of blockedEntries.filter((candidate) => /^(razvejati|zavejati)$/u.test(candidate.ekavian))) {
    assert.equal(entry.scope, undefined, `${entry.ekavian} must block the lemma pair, not only one row`);
  }
  assert.equal(toEkavian("Firma razvija nove proizvode, a oni razvijaju vakcinu."), "Firma razvija nove proizvode, a oni razvijaju vakcinu.");
  assert.equal(toEkavian("Razvijali su suradnju, a pas zavija."), "Razvijali su suradnju, a pas zavija.");
  assert.equal(toIjekavian("Razvijamo usluge i zavijamo pakete."), "Razvijamo usluge i zavijamo pakete.");
});

test("the homographs convert to nothing: the Ekavian text stays as it is", () => {
  for (const sentence of [
    "Utakmica počinje u sedam sati.",
    "Dobro veče, dame i gospodine.",
    "Rezultati testa stižu za dva dana.",
    "Pozitivan rezultat testu nije promijenio ništa.",
    "Njegove uvrede nisu prošle nezapaženo.",
    "Ne uvredi me.",
    "Plesni korak je savršen.",
    "Svete Petko, moli se za nas.",
    "Ako prežive noć, oni često smrde na duvan.",
    "Oni požele da uvide.",
    "Autobus je stigao u podne.",
    "Ovo je skuplje nego juče."
  ]) assert.equal(toIjekavian(sentence), sentence, sentence);
});

test("the proper names keep their spelling", () => {
  for (const name of ["Zenici", "Zenica", "Brest", "Brestu", "Sena", "Delić", "Delića", "Cvetić"]) {
    assert.equal(toIjekavian(name), name, name);
  }
  for (const name of ["Sutjeska", "Zjenica"]) assert.equal(toEkavian(name), name, name);
});

test("first names, surnames and the river keep their spelling, and so do the words that share a form with them", () => {
  for (const name of ["Senka", "Senkom", "Senko", "Senu", "Senom", "Bled", "Les", "Zane", "Vesnica", "Delaš", "Lesić", "Levak"]) {
    assert.equal(toIjekavian(name), name, name);
  }
  for (const word of ["Setom", "Tremom", "Izrekom", "Umeću"]) assert.equal(toIjekavian(word), word, word);
});

test("the neighbouring forms of those families still convert", () => {
  for (const [ekavian, ijekavian] of [
    ["senke", "sjenke"], ["senci", "sjenci"], ["senkama", "sjenkama"], ["bleda", "blijeda"], ["bledo", "blijedo"],
    ["beli", "bijeli"], ["cela", "cijela"], ["deda", "djeda"], ["dedu", "djedu"], ["umeće", "umijeće"],
    ["lesom", "lijesom"], ["trem", "trijem"], ["delali", "djelali"]
  ]) assert.equal(toIjekavian(ekavian), ijekavian, ekavian);
});

test("the pairs that the guard calibration protects still convert in both directions", () => {
  for (const [ekavian, ijekavian] of [
    ["pobeda", "pobjeda"], ["lekari", "ljekari"], ["svet", "svijet"], ["stoleće", "stoljeće"],
    ["ozleđen", "ozlijeđen"], ["sudeonik", "sudionik"], ["hleb", "hljeb"]
  ]) {
    assert.equal(toIjekavian(ekavian), ijekavian, `${ekavian} -> ijekavian`);
    assert.equal(toEkavian(ijekavian), ekavian, `${ijekavian} -> ekavian`);
  }
});

test("the context-gated homographs remain in the data for the converter to decide", () => {
  for (const row of ["leti>ljeti", "leta>ljeta", "letu>ljetu", "letom>ljetom", "sveta>svijeta", "svetu>svijetu", "svetom>svijetom", "veće>vijeće", "veća>vijeća", "veću>vijeću", "većem>vijećem"]) {
    assert.equal(emitted.has(row), true, row);
  }
});
