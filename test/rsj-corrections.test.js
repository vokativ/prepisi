"use strict";

// Owner-reviewed corrections of 2026-12-04, each checked against Matica srpska,
// Речник српскога језика (2011) ("RSJ 2011", reference use only). Page numbers
// are in data/lemma-relations/rsj-2011-reviewed.json and
// data/jat-discovery/blocked.json.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const converter = require("../src/converter.js");
const dialectData = require("../src/dialect-data.js");
const comtextData = require("../src/generated/comtext-pairs.js");
const lexiconData = require("../src/generated/lexicon-pairs.js");

const toEkavian = (text) => converter.convertText(text, { targetScript: "original", targetDialect: "ekavian" });
const toIjekavian = (text) => converter.convertText(text, { targetScript: "original", targetDialect: "ijekavian" });

function assertPairs(pairs) {
  for (const [ekavian, ijekavian] of pairs) {
    assert.equal(toIjekavian(ekavian), ijekavian, `${ekavian} -> ijekavian`);
    assert.equal(toEkavian(ijekavian), ekavian, `${ijekavian} -> ekavian`);
  }
}

test("obeležiti, obeležje and zabeležiti pair with obilježiti, obilježje and zabilježiti (RSJ 2011 p.830, p.362)", () => {
  assertPairs([
    ["obeležiti", "obilježiti"], ["obeležje", "obilježje"], ["zabeležiti", "zabilježiti"],
    ["obeležavanje", "obilježavanje"], ["obeležavati", "obilježavati"],
    ["obeležen", "obilježen"], ["obeleženo", "obilježeno"], ["obeležio", "obilježio"],
    ["obeležju", "obilježju"], ["zabeležena", "zabilježena"], ["zabeležili", "zabilježili"]
  ]);
  assert.equal(toEkavian("Ovaj dan je obilježen."), "Ovaj dan je obeležen.");
  assert.equal(toIjekavian("Obeležiti i zabeležiti."), "Obilježiti i zabilježiti.");
});

test("the spurious Ekavian obiležiti and zabiležiti families are gone from the runtime data", () => {
  const spurious = /^(?:obil[eė]ž|zabil[eė]ž)/u;
  assert.deepEqual(dialectData.GROUPS.filter(([ekavian]) => spurious.test(ekavian)).map(([ekavian]) => ekavian), []);
  assert.deepEqual(lexiconData.pairs.filter(([ekavian]) => spurious.test(ekavian)), []);
  assert.equal(toEkavian("obiležiti"), "obiležiti");
});

test("the paradigm of preseći follows RSJ 2011 p.1008, with the more frequent noun reading for preseci", () => {
  assertPairs([
    ["preseče", "presiječe"], ["presečem", "presiječem"], ["presečeš", "presiječeš"],
    ["preseci", "presjeci"], ["presecimo", "presijecimo"], ["presecite", "presijecite"],
    ["preseći", "presjeći"], ["presekao", "presjekao"], ["presekla", "presjekla"]
  ]);
  // Ekavian preseci is mostly the noun plural of presek (srLex 115 against 49 for the imperative).
  assert.equal(toIjekavian("Put preseče i preseci ga."), "Put presiječe i presjeci ga.");
  // The imperative spelling stays readable as input and is never emitted for preseci.
  assert.equal(toEkavian("Presijeci ga i presijecimo ga."), "Preseci ga i presecimo ga.");
});

test("svetlilo becomes svjetlilo, not svijetlilo (RSJ 2011 p.1178)", () => {
  assertPairs([["svetlilo", "svjetlilo"]]);
  assert.equal(toIjekavian("svetlilo"), "svjetlilo");
  // The verb forms of svetliti keep their own reviewed Ijekavian forms.
  assert.equal(toIjekavian("svetliti"), "svijetliti");
  assert.equal(toIjekavian("svetleći"), "svijetleći");
});

test("sediti 'to make grey' becomes sijediti while sedeti 'to sit' stays sjediti (RSJ 2011 p.1186, p.1185)", () => {
  assertPairs([["sediti", "sijediti"], ["sedeti", "sjediti"], ["sedim", "sjedim"]]);
  assert.equal(toIjekavian("sedeo"), "sjedio");
  assert.equal(toIjekavian("sediti"), "sijediti");
  assert.equal(toIjekavian("sedeti"), "sjediti");
  assert.equal(toEkavian("sjediti"), "sedeti");
});

test("redosled follows RSJ 2011 p.1128 rather than the COMtext spelling redosljed", () => {
  assertPairs([["redosled", "redoslijed"], ["redosledu", "redoslijedu"]]);
  assert.equal(toIjekavian("redosljed"), "redosljed");
});

test("tromesečje follows RSJ 2011 p.1317 rather than the COMtext spelling tromjesječje", () => {
  assertPairs([["tromesečje", "tromjesečje"], ["tromesečju", "tromjesečju"]]);
  assert.equal(toEkavian("tromjesječje"), "tromjesječje");
});

test("umešan stays paired with umiješan", () => {
  assertPairs([["umešan", "umiješan"]]);
});

test("Ijekavian output stays Croatian-style for sjediti and vrijedi", () => {
  assert.equal(toIjekavian("sedeti"), "sjediti");
  assert.equal(toIjekavian("vredi"), "vrijedi");
  assert.equal(toEkavian("vrijedi"), "vredi");
});

test("reviewed rejections are honoured by both generated data builds", () => {
  const blocked = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "jat-discovery", "blocked.json"), "utf8"));
  assert.ok(blocked.pairs.length > 30);
  const surfaceRows = new Set([
    ...comtextData.pairs.map(([ekavian, ijekavian]) => `${ekavian}\u0000${ijekavian}`),
    ...lexiconData.pairs.map(([ekavian, ijekavian]) => `${ekavian}\u0000${ijekavian}`)
  ]);
  const lemmaRows = new Set(comtextData.lemmaPairs.map(([ekavian, ijekavian]) => `${ekavian}\u0000${ijekavian}`));
  for (const entry of blocked.pairs) {
    const key = `${entry.ekavian}\u0000${entry.ijekavian}`;
    assert.equal(surfaceRows.has(key), false, `${entry.ekavian}/${entry.ijekavian} is blocked but still generated`);
    // A `scope: "surface"` entry rejects the inflected row and keeps the lemma relation.
    if (entry.scope !== "surface") {
      assert.equal(lemmaRows.has(key), false, `${entry.ekavian}/${entry.ijekavian} is a blocked lemma pair but still in COMtext`);
    }
  }
});

test("every RSJ decision in the durable ledger cites its dictionary page", () => {
  const text = fs.readFileSync(path.join(__dirname, "..", "data", "jat-discovery", "reviews.csv"), "utf8");
  const rows = text.trim().split("\n").slice(1).filter((line) => line.includes("owner-rsj-2011"));
  assert.ok(rows.length >= 360);
  for (const row of rows) assert.match(row, /RSJ 2011 p\.\d+/u, row);
});

test("Serbian Ijekavian sjedjeti and vrijedjeti are read as Ekavian but never emitted (RSJ 2011 p.1185, p.161)", () => {
  const sjedjeti = ["sjedjeti", "sjedjela", "sjedjele", "sjedjeli", "sjedjelo"];
  const sedeti = ["sedeti", "sedela", "sedele", "sedeli", "sedelo"];
  const vrijedjeti = ["vrijedjeti", "vrijedjela", "vrijedjele", "vrijedjeli", "vrijedjelo"];
  const vredeti = ["vredeti", "vredela", "vredele", "vredeli", "vredelo"];
  sjedjeti.forEach((form, index) => assert.equal(toEkavian(form), sedeti[index], form));
  vrijedjeti.forEach((form, index) => assert.equal(toEkavian(form), vredeti[index], form));
  assert.equal(toEkavian("Sjedjela je dugo, a vrijedjela je više."), "Sedela je dugo, a vredela je više.");
  assert.equal(converter.convertText("sjedjeti", { targetScript: "original", targetDialect: "ikavian" }), "sidit");
  // Output is Croatian-style whichever Ijekavian spelling the input used.
  sedeti.forEach((form) => assert.equal(sjedjeti.includes(toIjekavian(form)), false, form));
  vredeti.forEach((form) => assert.equal(vrijedjeti.includes(toIjekavian(form)), false, form));
  assert.equal(toIjekavian("sedeti i vredeti"), "sjediti i vrijediti");
  assert.equal(toIjekavian("sedela"), "sjedila");
  assert.equal(toIjekavian("vredela"), "vrijedila");
  assert.equal(toIjekavian("vredeo"), "vrijedio");
  assert.equal(toEkavian("vrijediti"), "vredeti");
  assertPairs([["sedeo", "sjedio"]]);
  // sjedio was ambiguous while sedio ('made grey') was paired with it.
  assert.equal(toEkavian("sjedio"), "sedeo");
  assertPairs([["sedio", "sijedio"], ["sedila", "sijedila"]]);
});

test("Ijekavian inputs lost to the Croatian-style corrections are read again (RSJ 2011 p.1128, p.1383, p.1008, p.1178)", () => {
  for (const [ijekavian, ekavian] of [
    ["redosljed", "redosled"], ["redosljeda", "redosleda"], ["redosljedu", "redosledu"],
    ["redosljedom", "redosledom"], ["redosljedima", "redosledima"],
    ["usljed", "usled"], ["presječe", "preseče"], ["presijeci", "preseci"], ["presjeci", "preseci"],
    ["svijetlilo", "svetlilo"]
  ]) {
    assert.equal(toEkavian(ijekavian), ekavian, ijekavian);
  }
  // Outputs stay on the reviewed Croatian-style form.
  assert.equal(toIjekavian("redosled"), "redoslijed");
  assert.equal(toIjekavian("usled"), "uslijed");
  assert.equal(toIjekavian("preseče"), "presiječe");
  assert.equal(toIjekavian("svetlilo"), "svjetlilo");
  // tromjesječje is a corpus misspelling and is deliberately not an alias.
  for (const typo of ["tromjesječje", "tromjesječju", "tromjesječja"]) assert.equal(toEkavian(typo), typo, typo);
});

test("rejected Croatian output pairs stay rejected but their Ijekavian spellings are accepted as input", () => {
  for (const [ijekavian, ekavian] of [
    ["naslijeđe", "nasleđe"], ["naslijeđa", "nasleđa"], ["naslijeđem", "nasleđem"], ["naslijeđu", "nasleđu"],
    ["bljesak", "blesak"], ["bljeska", "bleska"], ["bljeskom", "bleskom"], ["bljesku", "blesku"],
    ["bljesci", "blesci"], ["bljescima", "blescima"], ["bljesaka", "blesaka"], ["bljeske", "bleske"],
    ["svijetlo", "svetlo"]
  ]) {
    assert.equal(toEkavian(ijekavian), ekavian, ijekavian);
    assert.equal(toIjekavian(ijekavian), ijekavian, `${ijekavian} is not rewritten`);
  }
  assert.equal(toIjekavian("nasleđe"), "nasljeđe");
  assert.equal(toIjekavian("blesak"), "blijesak");
  assert.equal(toIjekavian("bleskovi"), "bljeskovi");
  assert.equal(toIjekavian("svetlo"), "svjetlo");
  assertPairs([["blesak", "blijesak"], ["blesci", "blijesci"], ["bleskovi", "bljeskovi"]]);
  const blocked = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "jat-discovery", "blocked.json"), "utf8"));
  for (const [ekavian, ijekavian] of [["nasleđe", "naslijeđe"], ["blesak", "bljesak"], ["svetlo", "svijetlo"]]) {
    const entry = blocked.pairs.find((row) => row.ekavian === ekavian && row.ijekavian === ijekavian);
    assert.ok(entry, `${ekavian}/${ijekavian} must stay rejected`);
    assert.match(entry.reason, /accepted as an input alias/u);
  }
  const ledger = fs.readFileSync(path.join(__dirname, "..", "data", "jat-discovery", "reviews.csv"), "utf8");
  for (const pair of ["nasleđe,naslijeđe", "blesak,bljesak", "svetlo,svijetlo"]) {
    const row = ledger.split("\n").find((line) => line.startsWith(`reject,owner-rsj-2011,${pair},`));
    assert.ok(row, pair);
    assert.match(row, /accepted as an input alias/u);
    assert.match(row, /RSJ 2011 p\.\d+/u);
  }
});

test("every input alias in the reviewed RSJ file cites a dictionary page", () => {
  const relations = JSON.parse(fs.readFileSync(
    path.join(__dirname, "..", "data", "lemma-relations", "rsj-2011-reviewed.json"), "utf8"));
  const documented = relations.reviews.filter((entry) => entry.kind === "alias");
  const covered = new Set(documented.map((entry) => entry.alias));
  for (const alias of ["sjedjeti", "vrijedjeti", "usljed", "presječe", "presijeci", "svijetlilo", "svijetlo",
    "naslijeđe", "bljesak", "redosljed"]) {
    assert.ok(covered.has(alias), `${alias} needs a review note`);
  }
  for (const entry of documented) assert.match(entry.note, /RSJ 2011 p\.\d+/u, entry.alias);
});
