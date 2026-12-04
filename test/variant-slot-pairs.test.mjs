import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { compilePairs } from "../scripts/build-lexicon-data.mjs";
import { generateParticipleCandidates, pairVariantSlot } from "../scripts/lib/lexicon-utils.mjs";
import { RSJ_SOURCE } from "../scripts/lib/rsj-reference.mjs";

const require = createRequire(import.meta.url);

// `readings` ({form: ["lemma msd", ...]}) is what collectForms records for
// forms ending in -eo/-io; without it the readings check is not applied.
function lexicon(entries, readings = null) {
  return {
    forms: new Map(Object.entries(entries).map(([lemma, slots]) => [
      lemma,
      new Map(Object.entries(slots).map(([msd, forms]) => [msd, new Set(forms)]))
    ])),
    ...(readings && {
      readings: new Map(Object.entries(readings).map(([form, list]) => [form, new Set(list.map((entry) => entry.replace(" ", "\t")))]))
    })
  };
}

function relations(pairs) {
  return { pairs, alignments: new Map(), surfacePairs: [] };
}

function rows(compiled) {
  return compiled.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`).sort();
}

test("the -io participle rule reaches -eo and keeps the ordinary jat rule on the stem", () => {
  const sedeo = generateParticipleCandidates("sjedio").find((candidate) => candidate.ekavian === "sedeo");
  assert.equal(sedeo.ikavianSuggestion, "sidio");
  assert.ok(generateParticipleCandidates("vidio").some((candidate) => candidate.ekavian === "video"));
  assert.ok(generateParticipleCandidates("dio").some((candidate) => candidate.ekavian === "deo"));
  assert.deepEqual(Array.from(generateParticipleCandidates("vidjeli")), []);
});

test("variant slots are paired form by form, never as a cross product", () => {
  const ekavian = new Set(["bednom", "bednome", "bednomu", "bijednom", "bijednome", "bijednomu"]);
  const ijekavian = new Set(["bijednom", "bijednome", "bijednomu"]);
  assert.deepEqual(
    pairVariantSlot(ekavian, ijekavian).pairs.map((pair) => pair.join(">")),
    ["bednom>bijednom", "bednome>bijednome", "bednomu>bijednomu"]
  );
  // Each Ijekavian spelling is matched on its own, so two spellings that read
  // from one Ekavian form both pair with it; compilePairs then drops that clash.
  const sled = pairVariantSlot(new Set(["sledove", "slijedove", "sljedove"]), new Set(["slijedove", "sljedove"]));
  assert.deepEqual(sled.pairs.map((pair) => pair.join(">")), ["sledove>slijedove", "sledove>sljedove"]);
  // An Ijekavian form with two Ekavian candidates in the slot is left unpaired.
  const ambiguous = pairVariantSlot(new Set(["deljenja", "delenja"]), new Set(["dijeljenja"]));
  assert.deepEqual(ambiguous.pairs, []);
  assert.equal(ambiguous.ambiguous, 1);
});

test("recovers adjective variant slots and -eo/-io participles that the strict rules drop", () => {
  const sr = lexicon({
    bedan: { Agpmsdy: ["bednom", "bednome", "bednomu", "bijednom", "bijednome", "bijednomu"] },
    boleti: { "Vmp-sm": ["boleo", "bolio"] }
  });
  const hr = lexicon({
    bijedan: { Agpmsdy: ["bijednom", "bijednome", "bijednomu"] },
    boljeti: { "Vmp-sm": ["bolio"] }
  });
  const relation = relations([["bedan", "bijedan", null], ["boleti", "boljeti", null]]);
  const strict = compilePairs(relation, sr, hr, new Set(), { recoverVariants: false });
  assert.deepEqual(rows(strict), []);
  assert.equal(strict.rejectedVariantSlots, 1);

  const compiled = compilePairs(relation, sr, hr, new Set());
  assert.deepEqual(rows(compiled), [
    "bednom>bijednom", "bednome>bijednome", "bednomu>bijednomu", "boleo>bolio"
  ]);
  assert.equal(compiled.recoveredPairs, 4);
  assert.equal(compiled.recoveredVariantSlots, 1);
  assert.equal(compiled.rejectedVariantSlots, 0);
});

test("a recovered -eo/-io pair is withheld when its -io or -eo form also reads as another word", () => {
  const sr = lexicon({
    opusteti: { "Vmp-sm": ["opusteo", "opustio"] },
    trpeti: { "Vmp-sm": ["trpeo", "trpio"] },
    oboleti: { "Vmp-sm": ["oboleo", "obolio"] },
    videti: { "Vmp-sm": ["video", "vidio"] }
  }, {
    opusteo: ["opusteti Vmp-sm"],
    opustio: ["opusteti Vmp-sm"],
    trpeo: ["trpeti Vmp-sm"],
    trpio: ["trpeti Vmp-sm"],
    oboleo: ["oboleti Vmp-sm", "oboleo Agpmsnn"],
    obolio: ["oboleti Vmp-sm"],
    video: ["videti Vmp-sm", "video Ncmsn"],
    vidio: ["videti Vmp-sm"]
  });
  const hr = lexicon({
    opustjeti: { "Vmp-sm": ["opustio"] },
    trpjeti: { "Vmp-sm": ["trpio"] },
    oboljeti: { "Vmp-sm": ["obolio"] },
    vidjeti: { "Vmp-sm": ["vidio"] }
  }, {
    // opustio is also the participle of opustiti, a verb of its own in both dialects.
    opustio: ["opustjeti Vmp-sm", "opustiti Vmp-sm"],
    trpio: ["trpjeti Vmp-sm"],
    obolio: ["oboljeti Vmp-sm", "obolio Agpmsnn"],
    vidio: ["vidjeti Vmp-sm"]
  });
  const relation = relations([
    ["opusteti", "opustjeti", null], ["trpeti", "trpjeti", null], ["oboleti", "oboljeti", null], ["videti", "vidjeti", null]
  ]);
  const compiled = compilePairs(relation, sr, hr, new Set());
  // The adjective listed under the participle itself is the same word; the noun video is not.
  assert.deepEqual(rows(compiled), ["oboleo>obolio", "trpeo>trpio"]);
  assert.equal(compiled.droppedRecoveredPairs.ambiguousReading, 2);
  assert.deepEqual(
    compiled.droppedAmbiguousParticiples.map(({ ekavian, ijekavian, readings }) => [ekavian, ijekavian, readings]),
    [
      ["opusteo", "opustio", ["opustio: opustiti Vmp-sm"]],
      ["video", "vidio", ["video: video Ncmsn"]]
    ]
  );
  // Without readings the check does not run.
  const unchecked = compilePairs(relation, lexicon(Object.fromEntries(sr.forms.entries().map(([lemma, slots]) =>
    [lemma, Object.fromEntries(slots.entries().map(([msd, forms]) => [msd, Array.from(forms)]))]))), hr, new Set());
  assert.equal(rows(unchecked).length, 4);
});

test("a withheld -eo/-io pair keeps blocking a competing spelling in the RSJ tier", () => {
  const sr = lexicon({
    zastareti: { "Vmp-sm": ["zastareo", "zastario"] },
    zastareti2: { "Vmp-sm": ["zastareo"] }
  }, { zastareo: ["zastareti Vmp-sm", "zastareti2 Vmp-sm"], zastario: ["zastareti Vmp-sm"] });
  const hr = lexicon({
    zastarjeti: { "Vmp-sm": ["zastario"] },
    zastarjeti2: { "Vmp-sm": ["zastarjeo"] }
  }, { zastario: ["zastarjeti Vmp-sm", "zastariti Vmp-sm"] });
  const compiled = compilePairs(relations([
    ["zastareti", "zastarjeti", null, ["base"]],
    ["zastareti2", "zastarjeti2", null, [RSJ_SOURCE]]
  ]), sr, hr, new Set());
  // zastario is also the participle of zastariti, so zastario>zastareo is withheld,
  // and zastarjeo must not take the Ekavian form zastareo in its place.
  assert.deepEqual(rows(compiled), []);
  assert.equal(compiled.tierA.dropped.ekavianCollision, 1);
});

test("a recovered pair never makes an Ekavian or Ijekavian form name two groups", () => {
  const sr = lexicon({
    sled: { Ncmpa: ["sledove", "slijedove", "sljedove"] },
    bedan: { Agpmsdy: ["bednom", "bednome", "bijednom", "bijednome"] }
  });
  const hr = lexicon({
    slijed: { Ncmpa: ["slijedove", "sljedove"] },
    bijedan: { Agpmsdy: ["bijednom", "bijednome"] }
  });
  const relation = relations([["sled", "slijed", null], ["bedan", "bijedan", null]]);
  // "bednome" is already the Ekavian form of another group: only the clashing pair is dropped.
  const compiled = compilePairs(relation, sr, hr, new Set(), { baseGroups: [["bednome", "bijednomu", null]] });
  assert.deepEqual(rows(compiled), ["bednom>bijednom"]);
  assert.equal(compiled.droppedRecoveredPairs.ekavianCollision, 3);
  const ekavian = compiled.pairs.map(([form]) => form);
  assert.equal(new Set(ekavian).size, ekavian.length);
});

test("recovered pairs honour blocked pairs, input aliases, length marks and cross-dialect forms", () => {
  const sr = lexicon({
    bedan: { Agpmsdy: ["bednom", "bednome", "bednomu", "bijednom", "bijednome", "bijednomu", "bedânom", "bijedânom"] }
  });
  const hr = lexicon({
    bijedan: { Agpmsdy: ["bijednom", "bijednome", "bijednomu", "bijedânom"] }
  });
  const relation = relations([["bedan", "bijedan", null]]);
  const blocked = new Set(["bednom\u0000bijednom"]);
  const compiled = compilePairs(relation, sr, hr, blocked, {
    reservedForms: new Set(["bijednome"]),
    baseGroups: [["x", "bednomu", null]]
  });
  assert.deepEqual(rows(compiled), []);
  assert.deepEqual(
    { ...compiled.droppedRecoveredPairs },
    { marked: 1, blocked: 1, reserved: 1, ekavianCollision: 0, ijekavianCollision: 0, crossDialect: 1, ikavianForm: 0 }
  );
});

test("strict rows are never lost or changed by recovery", () => {
  const sr = lexicon({
    dete: { Ncnsn: ["dete"], Ncnpg: ["dece", "dijece"] },
    bedan: { Agpmsdy: ["bednom", "bijednom"] }
  });
  const hr = lexicon({
    dijete: { Ncnsn: ["dijete"], Ncnpg: ["djece", "dijece"] },
    bijedan: { Agpmsdy: ["bijednom"] }
  });
  const relation = relations([["dete", "dijete", null], ["bedan", "bijedan", null]]);
  const strict = compilePairs(relation, sr, hr, new Set(), { recoverVariants: false });
  const recovered = compilePairs(relation, sr, hr, new Set());
  const recoveredRows = new Map(recovered.pairs.map((row) => [`${row[0]}\u0000${row[1]}`, row]));
  for (const row of strict.pairs) assert.deepEqual(recoveredRows.get(`${row[0]}\u0000${row[1]}`), row);
});

test("generated lexicon rows include the recovered variant and participle pairs", () => {
  const converter = require("../src/converter.js");
  const dialects = require("../src/dialect-data.js");
  for (const [ekavian, ijekavian] of [
    ["trpeo", "trpio"],
    ["izvesnog", "izvjesnog"],
    ["lekarskog", "ljekarskog"],
    ["najslepijeg", "najslijepijeg"]
  ]) {
    assert.equal(converter.convertText(ekavian, { targetDialect: "ijekavian" }), ijekavian);
    assert.equal(converter.convertText(ijekavian, { targetDialect: "ekavian" }), ekavian);
  }
  assert.deepEqual(Array.from(dialects.SOURCES.ambiguities.ijekavian), []);
  assert.deepEqual(Array.from(dialects.SOURCES.ambiguities.ikavian), []);
});

test("generated rows keep unambiguous -eo/-io pairs and leave -iti participles alone", () => {
  const converter = require("../src/converter.js");
  for (const [ekavian, ijekavian] of [
    ["dospeo", "dospio"], ["hteo", "htio"], ["želeo", "želio"], ["doneo", "donio"], ["sedeo", "sjedio"]
  ]) {
    assert.equal(converter.convertText(ekavian, { targetDialect: "ijekavian" }), ijekavian);
    assert.equal(converter.convertText(ijekavian, { targetDialect: "ekavian" }), ekavian);
  }
  // Bare "video" is the noun; the participle needs verb context (auxiliary biti).
  assert.equal(converter.convertText("video je", { targetDialect: "ijekavian" }), "vidio je");
  assert.equal(converter.convertText("vidio", { targetDialect: "ekavian" }), "video");
  // opustio, doživio, umio are -iti participles in both dialects: nothing to convert.
  for (const word of ["opustio", "doživio", "umio", "poželio", "šutio", "zastario"]) {
    assert.equal(converter.convertText(`${word} se`, { targetDialect: "ekavian" }), `${word} se`);
    assert.equal(converter.convertText(`${word} se`, { targetDialect: "ijekavian" }), `${word} se`);
  }
  assert.equal(converter.convertText("zastareo", { targetDialect: "ijekavian" }), "zastareo");
});
