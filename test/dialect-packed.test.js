"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const packedPath = path.join(root, "src", "generated", "dialect-packed.js");
const DIALECTS = ["ekavian", "ijekavian", "ikavian"];

// The raw-row world, exactly as Node and the tests load it.
const raw = require("../src/dialect-data.js");
const rawConverter = require("../src/converter.js");

// The extension world: the packed file and no raw rows at all.
function loadPackedWorld() {
  const context = vm.createContext({});
  for (const file of [
    "src/generated/dialect-packed.js", "src/generated/company-names.js", "src/dialect-data.js",
    "src/capital-exonyms.js", "src/loanword-spellings.js", "src/converter.js"
  ]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
  assert.equal(context.PrepisiLexiconData, undefined);
  assert.equal(context.PrepisiComtextData, undefined);
  return { data: context.PrepisiDialectData, converter: context.PrepisiConverter, packed: context.PrepisiPackedDialect };
}

const caps = (word) => [
  word,
  word ? word[0].toLocaleUpperCase("sr") + word.slice(1) : word,
  word.toLocaleUpperCase("sr")
];

test("the packed dialect file is current with the raw rows", async () => {
  const { buildPackedSource } = await import("../scripts/build-dialect-packed.mjs");
  assert.equal(
    fs.readFileSync(packedPath, "utf8"),
    buildPackedSource(raw),
    "src/generated/dialect-packed.js is stale; run `npm run build:packed`"
  );
});

test("packed lookups and conversions are byte-identical to the raw rows", () => {
  const { data, converter, packed } = loadPackedWorld();
  assert.equal(packed.groups, raw.GROUPS.length);
  assert.equal(packed.aliases.length, raw.INPUT_ALIASES.length);

  const words = new Set();
  for (const group of raw.GROUPS) for (const form of group) if (form) words.add(form);
  for (const [alias] of raw.INPUT_ALIASES) words.add(alias);
  for (const name of DIALECTS) for (const form of raw.SOURCES.ambiguities[name]) words.add(form);
  const known = Array.from(words);
  // Misses: neighbours of real forms, the reserved packing letters standing in
  // for the real ones, and words that are not Latin-script forms at all.
  const swap = { "č": "ç", "ć": "æ", "š": "ß", "ž": "þ", "đ": "ð" };
  const explicitMisses = new Set(["", "z", "zzzzzz", "ne", "a", "constructor", "__proto__", "toString", "нешто", "mleko-", "mle ko",
    "ćevap", "nepostojeće", "sjutra", "ŝuma", "mlekő", "\u0000"]);
  const misses = new Set(explicitMisses);
  for (const form of known) {
    misses.add(`${form}x`);
    if (form.length > 1) misses.add(form.slice(0, -1));
    if (/[čćšžđ]/u.test(form)) misses.add(form.replace(/[čćšžđ]/gu, (letter) => swap[letter]));
  }

  let compared = 0;
  function compare(word, variants = []) {
    const lower = word.toLocaleLowerCase("sr");
    for (let column = 0; column < 3; column += 1) {
      const expected = raw.lookup(lower, column);
      const actual = data.lookup(lower, column);
      if (actual !== expected) assert.equal(actual, expected, `${JSON.stringify(lower)} column ${column}`);
    }
    for (const variant of variants) {
      for (const target of DIALECTS) {
        const expectedForm = rawConverter.convertDialectLatin(variant, target);
        const actualForm = converter.convertDialectLatin(variant, target);
        if (actualForm !== expectedForm) assert.equal(actualForm, expectedForm, `${variant} -> ${target}`);
        compared += 1;
      }
    }
  }
  for (const word of known) compare(word, caps(word));
  // Generated neighbours only need the lookup to agree; the fixed list also converts.
  for (const word of misses) compare(word, explicitMisses.has(word) ? caps(word) : []);
  assert.ok(compared > 3 * 3 * known.length);

  // Whole-text conversion goes through the same lookups.
  const sample = "Ćevap u mestu, gde je Mleko i vreme. Srećan ti ZAUVEK cvet! Ђак је дошао у школу.";
  for (const targetDialect of DIALECTS) {
    for (const targetScript of ["original", "latin", "cyrillic"]) {
      const options = { targetDialect, targetScript };
      assert.equal(converter.convertText(sample, options), rawConverter.convertText(sample, options));
    }
  }
});

test("the packed table keeps the exported group rows, aliases and hash", () => {
  const { data, packed } = loadPackedWorld();
  assert.equal(data.GROUPS.length, raw.GROUPS.length);
  for (let group = 0; group < raw.GROUPS.length; group += 1) {
    const expected = raw.GROUPS[group];
    const actual = data.GROUPS[group];
    for (let column = 0; column < 3; column += 1) {
      if (actual[column] !== expected[column]) assert.equal(actual[column], expected[column], `group ${group} column ${column}`);
    }
  }
  assert.deepEqual(JSON.parse(JSON.stringify(data.INPUT_ALIASES)), JSON.parse(JSON.stringify(raw.INPUT_ALIASES.map(([a, g]) => [a, g]).sort((l, r) => (l[0] < r[0] ? -1 : 1)))));
  assert.equal(data.SOURCES.packed.sourceHash, packed.sourceHash);
  assert.match(fs.readFileSync(packedPath, "utf8"), new RegExp(`sourceHash[^\\n]*: ${packed.sourceHash}\\n`, "u"));
  assert.throws(() => data.INDEX, /not available/u);
});

test("the packed table is front-coded, sorted, one-byte and addressed by 16-bit ids", () => {
  const { packed } = loadPackedWorld();
  assert.ok(packed.count > 0 && packed.count < 0xffff);
  assert.ok(packed.groups < 0xfffe);
  assert.equal(packed.gid.length, packed.count);
  assert.equal(packed.groupForms.length, packed.groups * 3);
  assert.doesNotMatch(packed.blob, /[^\u0000-\u00ff]/u);

  // An independent reader of the layout: records are a prefix-length character
  // (code 60 + shared characters), the rest of the form and "," or ";" (last of
  // its block).
  const blockSize = 1 << packed.blockShift;
  assert.equal(blockSize, 16);
  assert.equal(packed.blockStart.length, Math.ceil(packed.count / blockSize));
  const forms = [];
  let previous = "";
  let position = 0;
  for (let id = 0; id < packed.count; id += 1) {
    if (id % blockSize === 0) {
      assert.equal(packed.blockStart[id / blockSize], position, `block ${id / blockSize} starts elsewhere`);
      previous = "";
    }
    const shared = packed.blob.charCodeAt(position) - 60;
    assert.ok(shared >= 0 && shared <= (id % blockSize === 0 ? 0 : previous.length), `form ${id} shares ${shared} characters`);
    const last = id % blockSize === blockSize - 1 || id === packed.count - 1;
    const end = packed.blob.indexOf(last ? ";" : ",", position + 1);
    const form = previous.slice(0, shared) + packed.blob.slice(position + 1, end);
    assert.doesNotMatch(form, /[,;]/u);
    assert.ok(form.length > 0 && form.length <= packed.maxFormLength);
    if (id > 0) assert.ok(form > forms[id - 1], `form ${id} is out of order`);
    forms.push(form);
    previous = form;
    position = end + 1;
  }
  assert.equal(position, packed.blob.length);
  assert.equal(Math.max(...forms.map((form) => form.length)), packed.maxFormLength);

  // The delta-coded group rows and the derived gid agree with the merged rows
  // and with the converter's own per-dialect index.
  const pack = (form) => form.replace(/[čćšžđ]/gu, (letter) => ({ "č": "ç", "ć": "æ", "š": "ß", "ž": "þ", "đ": "ð" })[letter]);
  const idOf = new Map(forms.map((form, id) => [form, id]));
  assert.equal(idOf.size, packed.count);
  const NONE = 0xffff;
  for (let group = 0; group < raw.GROUPS.length; group += 1) {
    for (let column = 0; column < 3; column += 1) {
      const form = raw.GROUPS[group][column];
      const expected = form ? idOf.get(pack(form)) : NONE;
      if (packed.groupForms[group * 3 + column] !== expected) assert.equal(packed.groupForms[group * 3 + column], expected, `group ${group} column ${column}`);
    }
  }
  for (let id = 0; id < packed.count; id += 1) {
    const form = Array.from(forms[id], (letter) => ({ "ç": "č", "æ": "ć", "ß": "š", "þ": "ž", "ð": "đ" })[letter] || letter).join("");
    let expected = NONE;
    for (const name of DIALECTS) {
      const group = raw.INDEX[name].get(form);
      if (group !== undefined && group !== null) {
        expected = group;
        break;
      }
    }
    if (packed.gid[id] !== expected) assert.equal(packed.gid[id], expected, `gid of ${form}`);
  }
});
