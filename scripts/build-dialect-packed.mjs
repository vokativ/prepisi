// Packs the merged dialect groups into src/generated/dialect-packed.js.
//
// The extension ships that file instead of generated/lexicon-pairs.js and
// generated/comtext-pairs.js: src/dialect-data.js reads the packed table, so a
// tab never holds the ~30,000 raw rows or the Maps built from them. The merge,
// the ambiguity handling and the alias validation stay in src/dialect-data.js:
// this script runs that module in Node over the raw rows and packs its result.
//
// Layout of the packed table (the reader is src/dialect-data.js, buildPacked):
//   blob        every distinct form, sorted by code unit, front-coded in blocks of
//               16 forms. A record is one prefix-length character (code 60 + the
//               number of leading characters shared with the previous form; 0 at
//               the start of a block), the rest of the form, and a terminator:
//               "," after a record, ";" after the last record of a block. A
//               block therefore starts with its first form in full.
//   groupForms  form id of each group's Ekavian, Ijekavian and Ikavian form, as
//               delta-coded text (decoded when the file loads).
//   gid         not stored: derived when the file loads from groupForms (see the
//               generated file) and checked here against the converter's index.
//
//   node scripts/build-dialect-packed.mjs          rewrite the generated file
//   node scripts/build-dialect-packed.mjs --check  fail if the file is stale
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(projectRoot, "src", "generated", "dialect-packed.js");
const NONE = 0xffff;
// Group ids must stay below this: the loader marks forms several groups share with it.
const AMBIGUOUS = 0xfffe;
const DIALECT_NAMES = ["ekavian", "ijekavian", "ikavian"];
// č ć š ž đ become Latin-1 letters that no form contains, so V8 stores the
// blob as a one-byte string (with the real letters it would be two-byte).
const PACK = Object.freeze({ "č": "\u00e7", "ć": "\u00e6", "š": "\u00df", "ž": "\u00fe", "đ": "\u00f0" });
const pack = (form) => form.replace(/[čćšžđ]/gu, (letter) => PACK[letter]);

// Front-coded blob: 2 ** BLOCK_SHIFT forms per block. These constants and the
// record layout are mirrored in src/dialect-data.js.
const BLOCK_SHIFT = 4;
const BLOCK_SIZE = 1 << BLOCK_SHIFT;
const PREFIX_BASE = 60; // "<", above both terminators
const MAX_PREFIX = 31; // keeps the prefix character below "\\" (92)
const RECORD_END = ",";
const BLOCK_END = ";";

// Delta streams are written as text: a value below VARINT_FINAL is one
// character; larger values put base-VARINT_MORE digits first. Characters run
// from "#" (35) up and never reach `"` or `\`, so the literal needs no escapes.
const VARINT_BASE = 35;
const VARINT_FINAL = 40;
const VARINT_MORE = 17;

function varint(value) {
  const digits = [String.fromCharCode(VARINT_BASE + (value % VARINT_FINAL))];
  for (let rest = Math.floor(value / VARINT_FINAL); rest > 0; rest = Math.floor(rest / VARINT_MORE)) {
    digits.push(String.fromCharCode(VARINT_BASE + VARINT_FINAL + (rest % VARINT_MORE)));
  }
  return digits.reverse().join("");
}

const zigzag = (delta) => (delta >= 0 ? delta * 2 : -delta * 2 - 1);

function frontCode(sorted) {
  let text = "";
  for (let id = 0; id < sorted.length; id += 1) {
    const form = sorted[id];
    let shared = 0;
    if (id % BLOCK_SIZE !== 0) {
      const previous = sorted[id - 1];
      const limit = Math.min(previous.length, form.length, MAX_PREFIX);
      while (shared < limit && previous.charCodeAt(shared) === form.charCodeAt(shared)) shared += 1;
    }
    const last = id % BLOCK_SIZE === BLOCK_SIZE - 1 || id === sorted.length - 1;
    text += String.fromCharCode(PREFIX_BASE + shared) + form.slice(shared) + (last ? BLOCK_END : RECORD_END);
  }
  return text;
}

// groupForms as delta text, one stream per column. Column 0 is coded against the
// previous group's Ekavian form id, column 1 against this group's Ekavian form
// id, column 2 against its Ijekavian form id; a missing form is the value 0 and
// is skipped as a base (the last present Ekavian id stands in). The reader in
// the generated file mirrors this exactly.
function deltaStreams(groupForms, groupCount) {
  let text = "";
  for (let column = 0; column < 3; column += 1) {
    let last = 0;
    for (let group = 0; group < groupCount; group += 1) {
      const row = group * 3;
      if (column > 0 && groupForms[row] !== NONE) last = groupForms[row];
      const value = groupForms[row + column];
      let base = last;
      if (column === 2 && groupForms[row + 1] !== NONE) base = groupForms[row + 1];
      if (value === NONE) {
        text += varint(0);
        continue;
      }
      text += varint(zigzag(value - base) + 1);
      if (column === 0) last = value;
    }
  }
  return text;
}

// dialectData: the exports of src/dialect-data.js built from the raw rows.
// Returns the text of src/generated/dialect-packed.js. Deterministic.
export function buildPackedSource(dialectData) {
  const groups = dialectData.GROUPS;
  const index = dialectData.INDEX;
  const aliasRows = dialectData.INPUT_ALIASES;
  if (!index) throw new Error("buildPackedSource needs dialect data built from the raw rows");

  const forms = new Set();
  let maxFormLength = 0;
  for (const group of groups) {
    for (const form of group) {
      if (!form) continue;
      // Everything the runtime encoding cannot represent must fail here, not
      // turn into a silent miss or a false match in the browser.
      if (/[\u00e6\u00e7\u00df\u00f0\u00fe]/u.test(form) || !/^[\u0020-\u007e\u00e6\u00e7\u00df\u00f0\u00fe]+$/u.test(pack(form))) {
        throw new Error(`Dialect form ${JSON.stringify(form)} contains a letter the packed table cannot hold`);
      }
      if (form.includes(RECORD_END) || form.includes(BLOCK_END)) {
        throw new Error(`Dialect form ${JSON.stringify(form)} contains a character the packed table uses as a separator`);
      }
      if (form.length > maxFormLength) maxFormLength = form.length;
      forms.add(form);
    }
  }
  // Code-unit order of the packed form: the order the runtime binary search compares in.
  const sorted = Array.from(forms, pack).sort();
  const formCount = sorted.length;
  if (formCount >= NONE) throw new Error(`${formCount} forms no longer fit in 16 bits; switch the packed table to Uint32Array`);
  if (groups.length >= AMBIGUOUS) throw new Error(`${groups.length} groups no longer fit in 16 bits; switch the packed table to Uint32Array`);
  const idOf = new Map(sorted.map((form, id) => [form, id]));

  // gid[form]: the group the converter resolves the form to, i.e. the first of
  // ekavian, ijekavian, ikavian whose index entry names exactly one group.
  const gid = new Array(formCount).fill(NONE);
  for (const form of forms) {
    for (const name of DIALECT_NAMES) {
      const group = index[name].get(form);
      if (group !== undefined && group !== null) {
        gid[idOf.get(pack(form))] = group;
        break;
      }
    }
  }
  const groupForms = new Array(groups.length * 3);
  groups.forEach((group, groupIndex) => {
    for (let column = 0; column < 3; column += 1) {
      groupForms[groupIndex * 3 + column] = group[column] ? idOf.get(pack(group[column])) : NONE;
    }
  });
  const aliases = aliasRows.map(([alias, group]) => [alias, group]).sort((left, right) => (left[0] < right[0] ? -1 : 1));

  const sourceHash = createHash("sha256")
    .update(JSON.stringify({ groups, aliases }))
    .digest("hex");

  const source = `// Generated by scripts/build-dialect-packed.mjs. Do not edit manually.
// Packed merge of src/dialect-data.js, src/generated/comtext-pairs.js and
// src/generated/lexicon-pairs.js; the extension loads this file instead of both.
// Regenerate with \`npm run build:packed\` after any change to those inputs.
// forms: ${formCount}, groups: ${groups.length}, input aliases: ${aliases.length}
// sourceHash (sha256 of the merged groups and aliases): ${sourceHash}
(function initialisePrepisiPackedDialect(root) {
  "use strict";

  if (root.PrepisiPackedDialect) return;
  const NONE = ${NONE};
  const AMBIGUOUS = ${AMBIGUOUS};
  const count = ${formCount};
  const groups = ${groups.length};
  // Front-coded forms, ${BLOCK_SIZE} per block; see scripts/build-dialect-packed.mjs.
  const blob = ${JSON.stringify(frontCode(sorted))};
  const blockStart = new Uint32Array(${Math.ceil(formCount / BLOCK_SIZE)});
  for (let block = 0, position = 0; block < blockStart.length; block += 1) {
    blockStart[block] = position;
    position = blob.indexOf(${JSON.stringify(BLOCK_END)}, position) + 1;
  }

  // groupForms[group * 3 + column]: form id of the group's form (NONE: no such form).
  const deltas = ${JSON.stringify(deltaStreams(groupForms, groups.length))};
  let at = 0;
  function read() {
    let value = 0;
    for (;;) {
      const digit = deltas.charCodeAt(at) - ${VARINT_BASE};
      at += 1;
      if (digit < ${VARINT_FINAL}) return value * ${VARINT_FINAL} + digit;
      value = value * ${VARINT_MORE} + digit - ${VARINT_FINAL};
    }
  }
  const groupForms = new Uint16Array(groups * 3);
  let last = 0;
  for (let group = 0; group < groups; group += 1) {
    const z = read() - 1;
    if (z < 0) groupForms[group * 3] = NONE;
    else {
      last += (z >>> 1) ^ -(z & 1);
      groupForms[group * 3] = last;
    }
  }
  for (let column = 1; column < 3; column += 1) {
    last = 0;
    for (let group = 0; group < groups; group += 1) {
      const row = group * 3;
      if (groupForms[row] !== NONE) last = groupForms[row];
      const z = read() - 1;
      if (z < 0) groupForms[row + column] = NONE;
      else groupForms[row + column] = ((column === 2 && groupForms[row + 1] !== NONE) ? groupForms[row + 1] : last) + ((z >>> 1) ^ -(z & 1));
    }
  }

  // gid[form]: the group the form names, from the first column (Ekavian,
  // Ijekavian, Ikavian) in which exactly one group lists it; NONE otherwise,
  // which includes forms every column shares between groups.
  const gid = new Uint16Array(count).fill(NONE);
  const owner = new Uint16Array(count);
  for (let column = 0; column < 3; column += 1) {
    owner.fill(NONE);
    for (let group = 0; group < groups; group += 1) {
      const form = groupForms[group * 3 + column];
      if (form === NONE) continue;
      if (owner[form] === NONE) owner[form] = group;
      else if (owner[form] !== group) owner[form] = AMBIGUOUS;
    }
    for (let group = 0; group < groups; group += 1) {
      const form = groupForms[group * 3 + column];
      if (form !== NONE && owner[form] === group && gid[form] === NONE) gid[form] = group;
    }
  }

  const api = Object.freeze({
    sourceHash: ${JSON.stringify(sourceHash)},
    count,
    groups,
    blob,
    blockShift: ${BLOCK_SHIFT},
    blockStart,
    maxFormLength: ${maxFormLength},
    gid,
    groupForms,
    aliases: Object.freeze(${JSON.stringify(aliases)})
  });
  root.PrepisiPackedDialect = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
`;

  // The generated file derives gid and decodes groupForms by itself: run it and
  // compare with what this script computed from the converter's own index.
  const context = vm.createContext({});
  vm.runInContext(source, context, { filename: "dialect-packed.js" });
  const loaded = context.PrepisiPackedDialect;
  for (const [name, expected, actual] of [["gid", gid, loaded.gid], ["groupForms", groupForms, loaded.groupForms]]) {
    if (actual.length !== expected.length) throw new Error(`packed ${name} has ${actual.length} entries, expected ${expected.length}`);
    for (let i = 0; i < expected.length; i += 1) {
      if (actual[i] !== expected[i]) throw new Error(`packed ${name}[${i}] decodes to ${actual[i]}, expected ${expected[i]}`);
    }
  }
  return source;
}

function currentSource() {
  const require = createRequire(import.meta.url);
  return buildPackedSource(require(path.join(projectRoot, "src", "dialect-data.js")));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = currentSource();
  if (process.argv.includes("--check")) {
    const existing = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, "utf8") : "";
    if (existing !== source) {
      console.error("src/generated/dialect-packed.js is stale; run `npm run build:packed`");
      process.exit(1);
    }
    console.log("src/generated/dialect-packed.js is up to date");
  } else {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, source, "utf8");
    console.log(`src/generated/dialect-packed.js: ${Buffer.byteLength(source)} bytes`);
  }
}
