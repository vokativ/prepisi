"use strict";

// Grammar-driven jat paradigms (scripts/lib/jat-paradigms.mjs). The alternation
// rules come from Pravopis srpskoga jezika (2010) §§8-10 pp. 22-29, Stanojčić-
// Popović §§145-150 pp. 60-62 and Hrvatska gramatika §§192-201 pp. 88-90; the
// lexical hints come from Matica srpska, Речник српскога језика (2011) ("RSJ 2011").
// See research/GRAMMAR_PARADIGMS.md.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const lemmaFile = JSON.parse(fs.readFileSync(path.join(root, "data", "rsj-2011", "lemmas.json"), "utf8"));
const reviewed = JSON.parse(fs.readFileSync(path.join(root, "data", "lemma-relations", "rsj-2011-reviewed.json"), "utf8"));
const blocked = JSON.parse(fs.readFileSync(path.join(root, "data", "jat-discovery", "blocked.json"), "utf8"));

let modulePromise;
const load = () => (modulePromise ??= import("../scripts/lib/jat-paradigms.mjs"));

const pairSet = (pairs) => new Set(pairs.map((pair) => `${pair.ek}/${pair.ij}`));
const pairsOf = async (entry, options) => pairSet((await load()).generateParadigm(entry, options));

async function assertPairs(entry, expected, options) {
  const have = await pairsOf(entry, options);
  for (const pair of expected) assert.ok(have.has(pair), `${entry.ek}/${entry.ij}: missing ${pair} in ${[...have].join(" ")}`);
}

const lookup = (ek, ij) => lemmaFile.entries.find((entry) => entry.ek === ek && (!ij || entry.ij === ij));

test("reference list has the contracted shape and no contradictions with owner decisions", () => {
  assert.match(lemmaFile.source, /Речник српскога језика, 2011/u);
  assert.ok(lemmaFile.entries.length > 3400);
  const seen = new Set();
  // A `scope: "surface"` entry blocks one inflected row, not the lemma pair of the same spelling;
  // `withholdsRsjLemma` marks an RSJ-confirmed lemma pair that the build deliberately drops.
  const blockedKeys = new Set(blocked.pairs
    .filter((entry) => entry.scope !== "surface" && !entry.withholdsRsjLemma)
    .map((entry) => `${entry.ekavian}/${entry.ijekavian}`));
  const reviewedByEk = new Map(reviewed.pairs.map(([ek, ij]) => [ek, ij]));
  const reviewedByIj = new Map(reviewed.pairs.map(([ek, ij]) => [ij, ek]));
  const aliases = new Set([...reviewed.inputAliases.map(([alias]) => alias), ...reviewed.inputAliasLemmas.map((entry) => entry.alias)]);
  const surface = new Map();
  for (const [ek, ij] of reviewed.surfacePairs) surface.set(ek, (surface.get(ek) || new Set()).add(ij));
  for (const entry of lemmaFile.entries) {
    const key = `${entry.ek}/${entry.ij}`;
    assert.ok(!seen.has(key), `duplicate ${key}`);
    seen.add(key);
    assert.match(entry.ek, /^[a-zčćđšž-]+$/u, key);
    assert.match(entry.ij, /^[a-zčćđšž-]+$/u, key);
    assert.ok(["noun", "adj", "verb", "adv", "other"].includes(entry.pos), key);
    assert.ok(Number.isInteger(entry.page) && entry.page > 0 && entry.page < 1700, key);
    assert.ok(!blockedKeys.has(key), `${key} is blocked`);
    if (reviewedByEk.has(entry.ek)) assert.equal(reviewedByEk.get(entry.ek), entry.ij, key);
    if (reviewedByIj.has(entry.ij)) assert.equal(reviewedByIj.get(entry.ij), entry.ek, key);
    assert.ok(!aliases.has(entry.ij), `${key}: Ijekavian lemma is a reviewed input alias`);
    if (surface.has(entry.ek)) assert.ok(surface.get(entry.ek).has(entry.ij), key);
    if (entry.pos === "noun") assert.ok(["m", "f", "n"].includes(entry.hints?.gender), key);
    for (const [name, hint] of Object.entries(entry.hints || {})) {
      if (name === "gender") continue;
      assert.ok(["gen", "pl", "comp", "fem", "pres", "lpart", "impf", "ppp"].includes(name), `${key}: ${name}`);
      for (const [variety, form] of Object.entries(hint)) {
        assert.ok(variety === "ek" || variety === "ij", key);
        assert.match(form, /^[a-zčćđšž-]+$/u, `${key}: ${name}.${variety}`);
      }
    }
  }
  // Pairs that the page index cites for owner decisions keep their page numbers.
  assert.equal(lookup("redosled", "redoslijed").page, 1128);
  assert.equal(lookup("blesak", "blijesak").page, 89);
  // OCR-garbled and blocked pairs are excluded, not repaired.
  assert.equal(lookup("preko", "prijeko"), undefined);
  assert.equal(lookup("sedeti", "sijedjeti"), undefined);
});

test("every reference entry generates only Latin lowercase surface pairs, deterministically", async () => {
  const { generateParadigm, ALL_FAMILIES } = await load();
  let total = 0;
  for (const entry of lemmaFile.entries) {
    const pairs = generateParadigm(entry, { families: ALL_FAMILIES });
    assert.deepEqual(generateParadigm(entry, { families: ALL_FAMILIES }), pairs, entry.ek);
    for (const pair of pairs) {
      assert.match(pair.ek, /^[a-zčćđšž-]+$/u, `${entry.ek}: ${pair.ek}`);
      assert.match(pair.ij, /^[a-zčćđšž-]+$/u, `${entry.ij}: ${pair.ij}`);
      assert.notEqual(pair.ek, pair.ij);
      assert.ok(ALL_FAMILIES.includes(pair.family));
    }
    total += pairs.length;
  }
  assert.ok(total > 60000);
});

test("A1: neuters with an augment alternate in the stem (дете/дијете - детета/дјетета, тело/тијело - телеса/тјелеса)", async () => {
  await assertPairs(lookup("dete", "dijete"), ["dete/dijete", "deteta/djeteta", "detetu/djetetu", "detetom/djetetom", "detetima/djetetima"]);
  await assertPairs(
    { ek: "telo", ij: "tijelo", pos: "noun", hints: { gender: "n", gen: { ek: "telesa", ij: "tjelesa" } } },
    ["telo/tijelo", "telesa/tjelesa", "telesu/tjelesu", "telesom/tjelesom"]
  );
  // after r the distinction is neutralised: врeме/вријеме - времена
  const vreme = { ek: "vreme", ij: "vrijeme", pos: "noun", hints: { gender: "n", gen: { ek: "vremena", ij: "vremena" } } };
  const changed = await pairsOf(vreme);
  assert.deepEqual([...changed], ["vreme/vrijeme"]);
  const { generateParadigm } = await load();
  assert.ok(pairSet(generateParadigm(vreme, { includeUnchanged: true })).has("vremena/vremena"));
});

test("A2/R2: short masculines take -ов- plurals with је (цвет/цвијет - цветови/цвјетови)", async () => {
  await assertPairs(lookup("cvet", "cvijet"), [
    "cvet/cvijet", "cveta/cvijeta", "cvetu/cvijetu", "cvetom/cvijetom",
    "cvetovi/cvjetovi", "cvetova/cvjetova", "cvetovima/cvjetovima", "cvetove/cvjetove",
  ]);
  await assertPairs({ ek: "vek", ij: "vijek", pos: "noun", hints: { gender: "m" } }, ["veka/vijeka", "vekovi/vjekovi"]);
  // R2 does not fire before -st (брест/бријест - брестови/бријестови), nor when RSJ prints the plural
  await assertPairs({ ek: "brest", ij: "brijest", pos: "noun", hints: { gender: "m" } }, ["brestovi/brijestovi"]);
  await assertPairs(lookup("sneg", "snijeg"), ["snegovi/snjegovi", "snegova/snjegova"]);
});

test("A7: after љ/њ the ije becomes је in the -ов- plural (лес/лијес - лесови/љесови)", async () => {
  await assertPairs({ ek: "les", ij: "lijes", pos: "noun", hints: { gender: "m" } }, ["lesa/lijesa", "lesovi/ljesovi", "lesovima/ljesovima"]);
});

test("A8: -ео/-ио stems keep the stem in the feminine and plural (део/дио - дела/дијела, видео/видио - видела/видјела)", async () => {
  await assertPairs(lookup("deo", "dio"), ["deo/dio", "dela/dijela", "delu/dijelu", "delima/dijelima"]);
  await assertPairs(lookup("videti", "vidjeti"), [
    "videti/vidjeti", "video/vidio", "videla/vidjela", "videlo/vidjelo", "videli/vidjeli", "videle/vidjele",
  ]);
  await assertPairs(
    { ek: "želeti", ij: "željeti", pos: "verb", hints: { pres: { ek: "želim", ij: "želim" }, lpart: { ek: "želeo", ij: "želio" } } },
    ["želeo/želio", "želela/željela"]
  );
  await assertPairs(lookup("razumeti", "razumjeti"), ["razumeo/razumio", "razumem/razumijem", "razume/razumije", "razumu/razumiju", "razumi/razumij"]);
});

test("A5: infinitive and present stems differ (сећи/сјећи - сечем/сијечем, умрети/умријети - умрем)", async () => {
  await assertPairs(lookup("seći", "sjeći"), [
    "seći/sjeći", "sečem/siječem", "sečeš/siječeš", "seče/siječe", "sečemo/siječemo", "sečete/siječete", "seču/siječu",
    "seči/siječi", "sečimo/siječimo", "sečite/siječite",
  ]);
  // l-participle from the RSJ hint р. пр. секао: stable reflex је, no -io
  await assertPairs(
    { ek: "preseći", ij: "presjeći", pos: "verb", hints: { pres: { ek: "presečem", ij: "presiječem" }, lpart: { ek: "presekao", ij: "presjekao" } } },
    ["preseći/presjeći", "presečem/presiječem", "presekao/presjekao", "presekla/presjekla", "preseči/presiječi"]
  );
  const umreti = await pairsOf(lookup("umreti", "umrijeti"));
  assert.ok(umreti.has("umreti/umrijeti"));
  for (const pair of umreti) assert.ok(!/umrijem|umrijel/u.test(pair), pair); // r-verbs: umrem, umro are common
});

test("A4: iterative -ивати verbs keep the је stem (замењивати/замјењивати - замењујем/замјењујем)", async () => {
  await assertPairs(
    { ek: "zamenjivati", ij: "zamjenjivati", pos: "verb", hints: { pres: { ek: "zamenjujem", ij: "zamjenjujem" } } },
    ["zamenjivati/zamjenjivati", "zamenjujem/zamjenjujem", "zamenjuju/zamjenjuju", "zamenjuj/zamjenjuj", "zamenjivao/zamjenjivao"]
  );
});

test("A6: a is inserted in the genitive plural of feminines (девојка/дјевојка - девојака/дјевојака)", async () => {
  await assertPairs(lookup("devojka", "djevojka"), ["devojka/djevojka", "devojke/djevojke", "devojci/djevojci", "devojaka/djevojaka", "devojkama/djevojkama"]);
  await assertPairs(lookup("reka", "rijeka"), ["reka/rijeka", "reke/rijeke", "reci/rijeci", "reku/rijeku", "rekom/rijekom", "rekama/rijekama"]);
});

test("adjective positives: all genders and cases incl. short and long -ог/-ога forms (леп/лијеп)", async () => {
  const lep = { ek: "lep", ij: "lijep", pos: "adj", hints: { fem: { ek: "lepa", ij: "lijepa" }, comp: { ek: "lepši", ij: "ljepši" } } };
  await assertPairs(lep, [
    "lep/lijep", "lepa/lijepa", "lepo/lijepo", "lepu/lijepu", "lepe/lijepe", "lepoj/lijepoj", "lepom/lijepom",
    "lepi/lijepi", "lepih/lijepih", "lepima/lijepima", "lepog/lijepog", "lepoga/lijepoga", "lepomu/lijepomu", "lepome/lijepome",
  ]);
  const core = await pairsOf(lep);
  for (const pair of core) assert.ok(!/ljep|lepš/u.test(pair), `comparative leaked into the core set: ${pair}`);
  // -ео adjectives decline from the -ел- stem (бео/бијел - бела/бијела)
  await assertPairs(
    { ek: "beo", ij: "bijel", pos: "adj", hints: { fem: { ek: "bela", ij: "bijela" } } },
    ["bela/bijela", "belog/bijelog", "beloga/bijeloga", "beli/bijeli"]
  );
});

test("A3: comparatives and superlatives come from the RSJ comp. hint and only when requested", async () => {
  const { generateParadigm } = await load();
  const lep = { ek: "lep", ij: "lijep", pos: "adj", hints: { comp: { ek: "lepši", ij: "ljepši" } } };
  await assertPairs(lep, ["lepši/ljepši", "lepšeg/ljepšeg", "najlepši/najljepši", "lepšim/ljepšim"], { families: ["adj-comp", "adj-sup"] });
  const only = generateParadigm(lep, { families: ["adj-comp"] });
  assert.ok(only.length > 5 && only.every((pair) => pair.family === "adj-comp"));
  await assertPairs(lookup("bled", "blijed"), ["bleđi/bljeđi", "bleđeg/bljeđeg"], { families: ["adj-comp"] });
  await assertPairs(lookup("lepo", "lijepo"), ["lepše/ljepše"], { families: ["adv-comp"] });
  await assertPairs(lookup("lepo", "lijepo"), ["najlepše/najljepše"], { families: ["adv-sup"] });
});

test("positive adverbs are core; comparative adverbs are not", async () => {
  const { generateParadigm } = await load();
  const core = generateParadigm(lookup("lepo", "lijepo"));
  assert.deepEqual(core.map((pair) => `${pair.ek}/${pair.ij}:${pair.family}`), ["lepo/lijepo:adv"]);
});

test("default families are the core set; optional verb families only on request", async () => {
  const { generateParadigm, CORE_FAMILIES, ALL_FAMILIES, OPTIONAL_FAMILIES } = await load();
  assert.deepEqual([...CORE_FAMILIES], ["noun", "adj", "adv", "verb-inf", "verb-pres", "verb-imp", "verb-lpart"]);
  assert.deepEqual([...ALL_FAMILIES].sort(), [...CORE_FAMILIES, ...OPTIONAL_FAMILIES].sort());
  const razumeti = lookup("razumeti", "razumjeti");
  const core = new Set(generateParadigm(razumeti).map((pair) => pair.family));
  assert.deepEqual([...core].sort(), ["verb-imp", "verb-inf", "verb-lpart", "verb-pres"]);
  const all = new Set(generateParadigm(razumeti, { families: ALL_FAMILIES }).map((pair) => pair.family));
  for (const family of ["verb-aor", "verb-ger", "verb-ppp"]) assert.ok(all.has(family), family);
  const pairs = generateParadigm(razumeti, { families: ["verb-aor"] });
  assert.ok(pairs.length > 0 && pairs.every((pair) => pair.family === "verb-aor"));
});

test("pluralia tantum, identical-variety lemmas and non-inflecting entries generate nothing", async () => {
  const { generateParadigm } = await load();
  assert.deepEqual(generateParadigm({ ek: "lestve", ij: "ljestve", pos: "noun", hints: { gender: "f" } }), []);
  assert.deepEqual(generateParadigm({ ek: "nedra", ij: "nedra", pos: "noun", hints: { gender: "n" } }), []);
  assert.deepEqual(generateParadigm({ ek: "nositi", ij: "nositi", pos: "verb" }), []);
  assert.deepEqual(generateParadigm({ ek: "pre", ij: "prije", pos: "other" }), []);
});

test("generation is pure: entries are not mutated and results are distinct", async () => {
  const { generateParadigm, ALL_FAMILIES } = await load();
  const entry = Object.freeze({
    ek: "seći", ij: "sjeći", pos: "verb",
    hints: Object.freeze({ pres: Object.freeze({ ek: "sečem", ij: "siječem" }) }),
  });
  const first = generateParadigm(entry, { families: ALL_FAMILIES });
  assert.deepEqual(generateParadigm(entry, { families: ALL_FAMILIES }), first);
  assert.equal(new Set(first.map((pair) => `${pair.ek}/${pair.ij}`)).size, first.length);
  assert.deepEqual(generateParadigm({ ...entry, ek: "SEĆI", ij: "SJEĆI" }), generateParadigm(entry));
});

// ---------------------------------------------------------------------------
// Backtest against srLex 1.3 / hrLex 1.3 (CLARIN.SI 11356/1233, 11356/1232).
// Opt-in (about one to two minutes): runs only with PREPISI_BACKTEST=1 and when
// both archives are available, PREPISI_SRLEX_PATH and PREPISI_HRLEX_PATH or
// research/cache/lex/{srLex,hrLex}_v1.3.gz. `npm run check` skips it.

function lexiconPaths() {
  const sr = process.env.PREPISI_SRLEX_PATH || path.join(root, "research", "cache", "lex", "srLex_v1.3.gz");
  const hr = process.env.PREPISI_HRLEX_PATH || path.join(root, "research", "cache", "lex", "hrLex_v1.3.gz");
  return fs.existsSync(sr) && fs.existsSync(hr) ? { sr, hr } : null;
}

async function collectForms(file, lemmas, utils) {
  const out = new Map();
  for await (const line of utils.iterateGzipLines(file)) {
    const row = utils.parseLexiconLine(line);
    if (!row || !lemmas.has(row.lemma) || !row.msd || !/^\p{L}+$/u.test(row.wordform)) continue;
    if (!out.has(row.lemma)) out.set(row.lemma, []);
    out.get(row.lemma).push([row.wordform, row.msd, row.upos]);
  }
  return out;
}

// Same MSD-slot matching as the research backtest and scripts/lib/lexicon-utils.mjs
// evaluateCandidateForms, with the wider jat test that also accepts -ео/-ио:
// every Ekavian `е` may correspond to ије, је, е or и.
function jatCompatible(ek, ij) {
  const pattern = [...ek].map((char) => (char === "e" ? "(?:ije|je|e|i)" : char.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&"))).join("");
  return new RegExp(`^${pattern}$`).test(ij);
}

function slotMap(rows) {
  const slots = new Map();
  for (const [form, msd, upos] of rows || []) {
    const key = `${upos}\u0000${msd}`;
    if (!slots.has(key)) slots.set(key, new Set());
    slots.get(key).add(form);
  }
  return slots;
}

function truthPairs(srRows, hrRows) {
  const sr = slotMap(srRows);
  const hr = slotMap(hrRows);
  const truth = new Set();
  for (const [key, ekForms] of sr) {
    const ijForms = hr.get(key);
    if (!ijForms) continue;
    const changed = new Map();
    const unchanged = new Map();
    for (const ij of ijForms) {
      for (const ek of ekForms) {
        if (!jatCompatible(ek, ij)) continue;
        (ek === ij ? unchanged : changed).set(`${ek}\u0000${ij}`, [ek, ij]);
      }
    }
    if (changed.size > 1 || (changed.size === 0 && unchanged.size > 1)) continue;
    const chosen = changed.size ? changed : unchanged;
    if (chosen.size !== 1) continue;
    const [ek, ij] = [...chosen.values()][0];
    if (ek !== ij) truth.add(`${ek}\u0000${ij}`);
  }
  return truth;
}

// Strict precision per core family on the covered half of the RSJ pairs
// (research/GRAMMAR_PARADIGMS.md §5.2, "exact" column), and the minimum recall
// (§5.2: every family has recall >= 80 %).
const RESEARCH_STRICT_PRECISION = {
  noun: 0.884,
  adj: 0.598,
  adv: 0.989,
  "verb-inf": 0.981,
  "verb-pres": 0.948,
  "verb-imp": 0.872,
  "verb-lpart": 0.973,
};
const MIN_RECALL = 0.8;

test("backtest: 200 covered lemma pairs reproduce srLex/hrLex core-family pairs at research precision", async (t) => {
  if (process.env.PREPISI_BACKTEST !== "1") {
    t.skip("opt-in: set PREPISI_BACKTEST=1 to run the srLex/hrLex backtest");
    return;
  }
  const archives = lexiconPaths();
  if (!archives) {
    t.skip("srLex/hrLex archives not available locally");
    return;
  }
  const utils = await import("../scripts/lib/lexicon-utils.mjs");
  const { generateParadigm, CORE_FAMILIES, ALL_FAMILIES } = await load();
  const sample = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "jat-paradigms-backtest-sample.json"), "utf8")).pairs;
  assert.equal(sample.length, 200);
  const entries = sample.map(([ek, ij]) => {
    const entry = lookup(ek, ij);
    assert.ok(entry, `${ek}/${ij} missing from data/rsj-2011/lemmas.json`);
    return entry;
  });

  await utils.verifyArchive(utils.LEXICON_SOURCES.srLex, archives.sr);
  await utils.verifyArchive(utils.LEXICON_SOURCES.hrLex, archives.hr);
  const [sr, hr] = await Promise.all([
    collectForms(archives.sr, new Set(entries.map((entry) => entry.ek)), utils),
    collectForms(archives.hr, new Set(entries.map((entry) => entry.ij)), utils),
  ]);

  const perFamily = {};
  const perPos = {};
  for (const entry of entries) {
    assert.ok(sr.has(entry.ek) && hr.has(entry.ij), `${entry.ek}/${entry.ij} is not covered by both lexicons`);
    const truth = truthPairs(sr.get(entry.ek), hr.get(entry.ij));
    const everything = pairSet(generateParadigm(entry, { families: ALL_FAMILIES }));
    const pos = (perPos[entry.pos] ??= { truth: 0, found: 0 });
    pos.truth += truth.size;
    for (const key of truth) if (everything.has(key.replace("\u0000", "/"))) pos.found += 1;
    const attestedEk = new Set(sr.get(entry.ek).map((row) => row[0]));
    const attestedIj = new Set(hr.get(entry.ij).map((row) => row[0]));
    for (const pair of generateParadigm(entry, { families: CORE_FAMILIES })) {
      const stats = (perFamily[pair.family] ??= { generated: 0, exact: 0, attested: 0 });
      stats.generated += 1;
      if (truth.has(`${pair.ek}\u0000${pair.ij}`)) stats.exact += 1;
      else if (attestedEk.has(pair.ek) && attestedIj.has(pair.ij)) stats.attested += 1;
    }
  }

  const percent = (a, b) => `${((100 * a) / Math.max(b, 1)).toFixed(1)} %`;
  for (const [family, stats] of Object.entries(perFamily)) {
    t.diagnostic(`${family}: generated ${stats.generated}, strict precision ${percent(stats.exact, stats.generated)}, valid precision ${percent(stats.exact + stats.attested, stats.generated)}`);
  }
  for (const [pos, stats] of Object.entries(perPos)) t.diagnostic(`${pos}: truth ${stats.truth}, recall (all families) ${percent(stats.found, stats.truth)}`);

  for (const [family, minimum] of Object.entries(RESEARCH_STRICT_PRECISION)) {
    const stats = perFamily[family];
    assert.ok(stats && stats.generated > 0, `${family}: no generated pairs in the sample`);
    assert.ok(stats.exact / stats.generated >= minimum, `${family}: strict precision ${stats.exact}/${stats.generated} < ${minimum}`);
  }
  for (const [pos, stats] of Object.entries(perPos)) {
    assert.ok(stats.found / stats.truth >= MIN_RECALL, `${pos}: recall ${stats.found}/${stats.truth} < ${MIN_RECALL}`);
  }
});
