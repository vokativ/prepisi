import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { compilePairs } from "../scripts/build-lexicon-data.mjs";
import { pairKey } from "../scripts/lib/blocked-pairs.mjs";
import { RSJ_GENERATED_SOURCE, RSJ_SOURCE } from "../scripts/lib/rsj-reference.mjs";

const require = createRequire(import.meta.url);

function lexicon(entries) {
  return {
    forms: new Map(Object.entries(entries).map(([lemma, slots]) => [
      lemma,
      new Map(Object.entries(slots).map(([msd, forms]) => [msd, new Set(forms)]))
    ]))
  };
}

const MILK = {
  sr: lexicon({ mleko: { Ncnsn: ["mleko"], Ncnsg: ["mleka"], Ncnsd: ["mleku"] } }),
  hr: lexicon({ mlijeko: { Ncnsn: ["mlijeko"], Ncnsg: ["mlijeka"], Ncnsd: ["mlijeku"] } })
};

function relations(pairs, surfacePairs = []) {
  return { pairs, alignments: new Map(), surfacePairs };
}

const rsjOnly = [["mleko", "mlijeko", null, [RSJ_SOURCE]]];
const shared = [["mleko", "mlijeko", null, [RSJ_SOURCE, "another source"]]];
const noBlocked = new Set();

function rows(compiled) {
  return compiled.pairs.map(([ekavian, ijekavian]) => `${ekavian}>${ijekavian}`).sort();
}

test("Tier A expands an RSJ-only lemma pair through the srLex/hrLex slots like any other relation", () => {
  const viaRsj = compilePairs(relations(rsjOnly), MILK.sr, MILK.hr, noBlocked);
  const viaOther = compilePairs(relations(shared), MILK.sr, MILK.hr, noBlocked);
  assert.deepEqual(rows(viaRsj), ["mleka>mlijeka", "mleko>mlijeko", "mleku>mlijeku"]);
  assert.deepEqual(rows(viaRsj), rows(viaOther));
  assert.equal(viaRsj.tierA.lemmaPairs, 1);
  assert.equal(viaRsj.tierA.accepted, 3);
  assert.equal(viaRsj.tierAPairKeys.size, 3);
  // A pair another source also supplies is base data, not Tier A.
  assert.equal(viaOther.tierA.lemmaPairs, 0);
  assert.equal(viaOther.tierAPairKeys.size, 0);
});

test("Tier A only adds rows: an Ekavian or Ijekavian form of an existing group never gets a second partner", () => {
  const base = [["mleka", "mljeka", null]];
  const compiled = compilePairs(relations(rsjOnly), MILK.sr, MILK.hr, noBlocked, { baseGroups: base });
  assert.deepEqual(rows(compiled), ["mleko>mlijeko", "mleku>mlijeku"]);
  assert.equal(compiled.tierA.dropped.ekavianCollision, 1);
  const ijekavianClash = compilePairs(
    relations(rsjOnly), MILK.sr, MILK.hr, noBlocked, { baseGroups: [["mlekoj", "mlijeka", null]] }
  );
  assert.deepEqual(rows(ijekavianClash), ["mleko>mlijeko", "mleku>mlijeku"]);
  assert.equal(ijekavianClash.tierA.dropped.ijekavianCollision, 1);
});

test("Tier A drops pairs that are blocked, aliased, contradict a reviewed surface pair or read as another dialect", () => {
  const blocked = new Set([pairKey("mleko", "mlijeko")]);
  assert.deepEqual(rows(compilePairs(relations(rsjOnly), MILK.sr, MILK.hr, blocked)), ["mleka>mlijeka", "mleku>mlijeku"]);

  const aliased = compilePairs(
    relations(rsjOnly), MILK.sr, MILK.hr, noBlocked, { reservedForms: new Set(["mlijeka"]) }
  );
  assert.deepEqual(rows(aliased), ["mleko>mlijeko", "mleku>mlijeku"]);
  assert.equal(aliased.tierA.dropped.reserved, 1);

  const reviewed = compilePairs(relations(rsjOnly, [["mleka", "mljeka"]]), MILK.sr, MILK.hr, noBlocked);
  assert.deepEqual(rows(reviewed), ["mleka>mljeka", "mleko>mlijeko", "mleku>mlijeku"]);
  assert.equal(reviewed.tierA.dropped.reviewedSurface, 1);

  // An Ijekavian form that is the Ekavian form of another group would be read as that group.
  const crossDialect = compilePairs(
    relations(rsjOnly), MILK.sr, MILK.hr, noBlocked, { baseGroups: [["mlijeka", "mlijekax", null]] }
  );
  assert.deepEqual(rows(crossDialect), ["mleko>mlijeko", "mleku>mlijeku"]);
  assert.equal(crossDialect.tierA.dropped.crossDialect, 1);

  // An Ekavian or Ijekavian form that is another group's Ikavian form would change how that form converts.
  const shadow = compilePairs(
    relations(rsjOnly), MILK.sr, MILK.hr, noBlocked, { baseGroups: [["mlekq", "mlijekq", "mleku"]] }
  );
  assert.deepEqual(rows(shadow), ["mleka>mlijeka", "mleko>mlijeko"]);
  assert.equal(shadow.tierA.dropped.ikavianShadow, 1);
});

test("Tier A never changes the base rows", () => {
  const baseLexicon = {
    sr: lexicon({ mleko: { Ncnsn: ["mleko"] }, vetar: { Ncmsn: ["vetar"] } }),
    hr: lexicon({ mlijeko: { Ncnsn: ["mlijeko"] }, vjetar: { Ncmsn: ["vjetar"] } })
  };
  const baseOnly = compilePairs(relations([["vetar", "vjetar", null, ["base"]]]), baseLexicon.sr, baseLexicon.hr, noBlocked);
  const withRsj = compilePairs(
    relations([["vetar", "vjetar", null, ["base"]], ...rsjOnly]), baseLexicon.sr, baseLexicon.hr, noBlocked
  );
  for (const row of baseOnly.pairs) assert.ok(withRsj.pairs.some((candidate) => candidate.join() === row.join()), row.join());
  assert.deepEqual(rows(withRsj), ["mleko>mlijeko", "vetar>vjetar"]);
});

function generatedEntry(ek, ij, pairs, page = 1) {
  return { ek, ij, page, pairs: pairs.map(([e, i]) => ({ ek: e, ij: i, family: "noun" })) };
}

test("Tier B keeps generated pairs with one attested form, appended last with evidence 0; Tier C stays out", () => {
  const sr = lexicon({ mleko: { Ncnsn: ["mleko"] } });
  const hr = lexicon({ mlijeko: { Ncnsn: ["mlijeko"] } });
  const entry = generatedEntry("zvezdara", "zvjezdara", [
    ["zvezdara", "zvjezdara"], ["zvezdare", "zvjezdare"], ["zvezdari", "zvjezdari"], ["zvezdaru", "zvjezdaru"]
  ]);
  const compiled = compilePairs(relations([["mleko", "mlijeko", null, ["base"]]]), sr, hr, noBlocked, {
    generated: {
      entries: [entry],
      attested: {
        srLex: new Set(["zvezdare"]),
        hrLex: new Set(["zvjezdari"])
      }
    }
  });
  assert.deepEqual(compiled.pairs.map((row) => row.join(">")), [
    "mleko>mlijeko>>1", "zvezdare>zvjezdare>>0", "zvezdari>zvjezdari>>0"
  ]);
  assert.equal(compiled.mainPairCount, 1);
  assert.equal(compiled.tierB.entries, 1);
  assert.equal(compiled.tierB.accepted, 2);
  // Neither form attested: counted, resolved for sizing, never in `pairs`.
  assert.equal(compiled.tierC.distinctCandidates, 2);
  assert.deepEqual(compiled.tierC.pairs.map(([ek]) => ek), ["zvezdara", "zvezdaru"]);
  assert.equal(compiled.pairs.some(([ek]) => ek === "zvezdara"), false);
});

test("Tier B skips entries that Tier A can expand and entries whose pairs are all unchanged", () => {
  const entry = generatedEntry("mleko", "mlijeko", [["mleka", "mlijeka"]]);
  const compiled = compilePairs(relations(shared), MILK.sr, MILK.hr, noBlocked, {
    generated: { entries: [entry], attested: { srLex: new Set(["mleka"]), hrLex: new Set() } }
  });
  assert.equal(compiled.tierB.entriesExpandedByTierA, 1);
  assert.equal(compiled.tierB.entries, 0);
  assert.equal(compiled.pairs.length, compiled.mainPairCount);
});

test("Tier B guards: blocked, aliased, reviewed, colliding and homograph pairs are dropped and counted", () => {
  const empty = lexicon({});
  const entries = [generatedEntry("zvezdara", "zvjezdara", [
    ["zvezdare", "zvjezdare"], ["zvezdari", "zvjezdari"], ["zvezdaru", "zvjezdaru"], ["zvezdarom", "zvjezdarom"]
  ])];
  const attested = { srLex: new Set(["zvezdare", "zvezdari", "zvezdaru", "zvezdarom"]), hrLex: new Set() };
  const compiled = compilePairs(
    relations([], [["zvezdarom", "zvjezdarom2"]]), empty, empty, new Set([pairKey("zvezdare", "zvjezdare")]),
    {
      reservedForms: new Set(["zvjezdari"]),
      baseGroups: [],
      generated: { entries, attested }
    }
  );
  assert.deepEqual(compiled.pairs.filter(([, , , evidence]) => evidence === 0).map(([ek, ij]) => `${ek}>${ij}`), ["zvezdaru>zvjezdaru"]);
  assert.equal(compiled.tierB.dropped.blocked, 1);
  assert.equal(compiled.tierB.dropped.reserved, 1);
  assert.equal(compiled.tierB.dropped.reviewedSurface, 1);
  assert.equal(compiled.tierB.accepted, 1);

  const collision = compilePairs(relations([]), empty, empty, noBlocked, {
    baseGroups: [["zvezdaru", "zvijezdaru", null]],
    generated: { entries, attested }
  });
  assert.equal(collision.tierB.dropped.ekavianCollision, 1);
  assert.equal(collision.pairs.some(([ek]) => ek === "zvezdaru"), false);
});

test("Tier A and B drop slot mismatches, ambiguous -eo/-io participles and homographs of the other variety", () => {
  const empty = lexicon({});
  const entries = [
    generatedEntry("zavejati", "zavijati", [["zavejao", "zavijao"], ["zavejem", "zavijam"]]),
    generatedEntry("pusteti", "pustjeti", [["pusteo", "pustio"], ["sedeo", "sjedio"]]),
    generatedEntry("dečkić", "dječkić", [["dečko", "dječko"]]),
    generatedEntry("sijalica", "sijalica", [["sejalica", "sijalica"]]),
    generatedEntry("opeti", "opjeti", [["opeo", "opjeo"]])
  ];
  const everyForm = new Set(entries.flatMap((entry) => entry.pairs.flatMap(({ ek, ij }) => [ek, ij])));
  const compiled = compilePairs(relations([]), empty, empty, noBlocked, {
    generated: { entries, attested: { srLex: everyForm, hrLex: everyForm } },
    frequencies: {
      // dečko is a Croatian word, dječko is not; sijalica is a Serbian Ekavian word
      hrLex: new Map([["dečko", 500], ["dječko", 2], ["sijalica", 3]]),
      srLex: new Map([["sijalica", 2700], ["sejalica", 98]])
    }
  });
  assert.deepEqual(compiled.pairs.map(([ek, ij]) => `${ek}>${ij}`), ["opeo>opjeo", "sedeo>sjedio", "zavejao>zavijao"]);
  assert.equal(compiled.tierB.dropped.notJatRelated, 1);
  assert.equal(compiled.tierB.dropped.ambiguousParticiple, 1);
  assert.equal(compiled.tierB.dropped.homograph, 2);
  assert.equal(compiled.tierC.distinctCandidates, 0);
});

test("a form frequent in hrLex but rare as an Ijekavian partner is a Croatian word, not an Ekavian one", async () => {
  const { createHomographGuard } = await import("../scripts/build-lexicon-data.mjs");
  const guard = createHomographGuard({
    hrLex: new Map([["leži", 42100], ["liježi", 2], ["hleb", 698], ["hljeb", 499], ["rarity", 5]]),
    srLex: new Map()
  });
  assert.equal(guard("leži", "liježi"), true);
  assert.equal(guard("hleb", "hljeb"), false);
  assert.equal(guard("rarity", "rarijetj"), false);
});

test("compilePairs is deterministic across tiers", () => {
  const entries = [generatedEntry("zvezdara", "zvjezdara", [["zvezdare", "zvjezdare"], ["zvezdari", "zvjezdari"]])];
  const run = () => compilePairs(relations(rsjOnly), MILK.sr, MILK.hr, noBlocked, {
    generated: { entries, attested: { srLex: new Set(["zvezdare"]), hrLex: new Set() } }
  });
  const left = run();
  const right = run();
  assert.equal(JSON.stringify(left.pairs), JSON.stringify(right.pairs));
  assert.equal(JSON.stringify(left.tierB), JSON.stringify(right.tierB));
});

const lexiconData = require("../src/generated/lexicon-pairs.js");
const dialectData = require("../src/dialect-data.js");
const converter = require("../src/converter.js");

test("the generated lexicon file ends with the grammar-generated RSJ tier", () => {
  const { source, start, count } = lexiconData.generatedPairs;
  assert.equal(source, RSJ_GENERATED_SOURCE);
  assert.equal(start + count, lexiconData.pairs.length);
  assert.ok(count > 1000);
  assert.ok(lexiconData.pairs.slice(0, start).every(([, , , evidence]) => evidence > 0));
  assert.ok(lexiconData.pairs.slice(start).every(([, , ikavian, evidence]) => evidence === 0 && ikavian === null));
  const keys = lexiconData.pairs.map(([ekavian, ijekavian]) => `${ekavian}\u0000${ijekavian}`);
  assert.equal(new Set(keys).size, keys.length);
  const rsj = lexiconData.relationSources.find((entry) => entry.name === RSJ_SOURCE);
  assert.equal(rsj.status, "reference-confirmed");
});

test("the RSJ tiers add no ambiguous Ijekavian or Ikavian form and no ambiguous Ekavian form of their own", () => {
  assert.deepEqual(Array.from(dialectData.SOURCES.ambiguities.ijekavian), []);
  assert.deepEqual(Array.from(dialectData.SOURCES.ambiguities.ikavian), []);
  const ambiguous = new Set(dialectData.SOURCES.ambiguities.ekavian);
  const { start } = lexiconData.generatedPairs;
  for (const [ekavian] of lexiconData.pairs.slice(start)) assert.equal(ambiguous.has(ekavian), false, ekavian);
});

// Tier A (lexicon-expanded) and Tier B (grammar-generated, one attested form) rows from RSJ 2011.
const SPOT_PAIRS = [
  // Tier A
  ["antitela", "antitijela"], ["cevovodnom", "cjevovodnom"], ["deverima", "djeverima"],
  ["dvodelnome", "dvodijelnome"], ["međuzvezdanima", "međuzvjezdanima"], ["neosetljivog", "neosjetljivog"],
  ["odeljenih", "odijeljenih"], ["opredeljuje", "opredjeljuje"], ["pobelili", "pobijelili"],
  ["posedničkog", "posjedničkog"], ["povređenostima", "povrijeđenostima"], ["prosečnošću", "prosječnošću"],
  // Tier B
  ["bezverska", "bezvjerska"], ["cepidlačila", "cjepidlačila"], ["daljinomerom", "daljinomjerom"],
  ["ispovednom", "ispovjednom"], ["neizlečivošću", "neizlječivošću"], ["saosećajnu", "saosjećajnu"],
  ["sedmomesečnih", "sedmomjesečnih"], ["pribeleškom", "pribilješkom"]
];

test("20 RSJ spot pairs convert in both directions through convertText", () => {
  assert.equal(SPOT_PAIRS.length, 20);
  const options = (targetDialect) => ({ targetScript: "latin", targetDialect });
  for (const [ekavian, ijekavian] of SPOT_PAIRS) {
    assert.equal(converter.convertText(ekavian, options("ijekavian")), ijekavian, `${ekavian} -> ijekavian`);
    assert.equal(converter.convertText(ijekavian, options("ekavian")), ekavian, `${ijekavian} -> ekavian`);
    assert.equal(converter.convertText(ekavian, options("ekavian")), ekavian);
    assert.equal(converter.convertText(ijekavian, options("ijekavian")), ijekavian);
    const sentence = `${ekavian[0].toUpperCase()}${ekavian.slice(1)} i ${ekavian}.`;
    const expected = `${ijekavian[0].toUpperCase()}${ijekavian.slice(1)} i ${ijekavian}.`;
    assert.equal(converter.convertText(sentence, options("ijekavian")), expected);
  }
});

test("previously correct conversions are untouched by the RSJ tiers", () => {
  const options = (targetDialect) => ({ targetScript: "latin", targetDialect });
  assert.equal(converter.convertText("Sedela je u pesmi o belom vetru.", options("ijekavian")), "Sjedila je u pjesmi o bijelom vjetru.");
  assert.equal(converter.convertText("Vidio sam dijete.", options("ekavian")), "Video sam dete.");
  assert.equal(converter.convertText("Pustio je dosije.", options("ekavian")), "Pustio je dosije.");
});
