import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import {
  LEXICON_SOURCES,
  evaluateCandidateForms,
  generateEkavianCandidates,
  generateParticipleCandidates,
  isJatReflexRelated,
  iterateGzipLines,
  normalise,
  pairVariantSlot,
  parseLexiconLine,
  withLexiconArchives
} from "./lib/lexicon-utils.mjs";
import { loadBlockedPairs, pairKey } from "./lib/blocked-pairs.mjs";
import {
  RSJ_GENERATED_SOURCE,
  RSJ_SOURCE,
  candidateForms,
  generateRsjCandidates,
  loadRsjReference
} from "./lib/rsj-reference.mjs";

const require = createRequire(import.meta.url);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const comtextData = require(path.join(projectRoot, "src", "generated", "comtext-pairs.js"));

// `rsj` (loadRsjReference) adds data/rsj-2011/lemmas.json as the lemma relation
// source `rsj-2011` (Tier A).
export async function loadLemmaRelations(blocked, rsj = null) {
  // Relation sources are additive inputs, never a closed vocabulary. COMtext
  // contributes only relationships observed in one legal corpus; its count is
  // descriptive evidence, not a language-wide rule or a build limit.
  const relationSources = [{
    name: "COMtext.SR observed lemma relations",
    status: "corpus-observed",
    role: "secondary",
    exhaustive: false,
    pairs: comtextData.lemmaPairs.map(([ekavian, ijekavian]) => [ekavian, ijekavian]),
    formAlignments: [],
    surfacePairs: [],
    inputAliases: [],
    inputAliasLemmas: [],
    inputAliasRewrites: []
  }];
  const relationDirectories = ["lemma-relations", "ikavian-relations"];
  for (const directory of relationDirectories) {
    const relationDirectory = path.join(projectRoot, "data", directory);
    for (const filename of (await readdir(relationDirectory)).filter((name) => name.endsWith(".json")).sort()) {
      const parsed = JSON.parse(await readFile(path.join(relationDirectory, filename), "utf8"));
    if (!parsed.name || !Array.isArray(parsed.pairs)) throw new Error(`Invalid relation source: ${filename}`);
    if (parsed.status === "generated-strict" && parsed.releaseAudit?.passed !== true) {
      throw new Error(`Generated relation source has not passed release audit: ${filename}`);
    }
    relationSources.push({
      name: parsed.name,
      status: parsed.status || "unclassified",
      role: parsed.role || "supplementary",
      exhaustive: parsed.exhaustive === true,
      releaseAuditPassed: parsed.releaseAudit?.passed ?? null,
      license: parsed.license || null,
      source: parsed.source || null,
      pairs: parsed.pairs,
      // Optional reviewed refinements of one source, see docs/DIALECT_DATA.md:
      // `formAlignments` replaces the spelling-based jat check for a lemma
      // pair whose surface forms differ by a fixed prefix, and `surfacePairs`
      // adds exact reviewed surface rows without morphology expansion.
      formAlignments: parsed.formAlignments || [],
      surfacePairs: parsed.surfacePairs || [],
      // Input-only Ijekavian spellings, see docs/DIALECT_DATA.md: `inputAliases`
      // lists [alias, canonical Ijekavian form] rows, `inputAliasLemmas` aligns
      // two hrLex lemmas slot by slot, and `inputAliasRewrites` rewrites the
      // hrLex forms of a canonical lemma by a fixed prefix.
      inputAliases: parsed.inputAliases || [],
      inputAliasLemmas: parsed.inputAliasLemmas || [],
      inputAliasRewrites: parsed.inputAliasRewrites || []
    });
    }
  }
  if (rsj) {
    relationSources.push({
      name: RSJ_SOURCE,
      status: "reference-confirmed",
      role: "supplementary",
      exhaustive: false,
      license: "Original project data. Matica srpska, Речник српскога језика (2011) is used as a cited reference only; no dictionary text is copied.",
      source: rsj.source,
      pairs: rsj.entries.map((entry) => [entry.ek, entry.ij]),
      formAlignments: [],
      surfacePairs: [],
      inputAliases: [],
      inputAliasLemmas: [],
      inputAliasRewrites: []
    });
  }

  const relationMap = new Map();
  const alignments = new Map();
  const surfacePairs = new Map();
  const aliasSpecs = { explicit: [], lemmas: [], rewrites: [] };
  for (const source of relationSources) {
    for (const pair of source.pairs) {
      if (!Array.isArray(pair) || pair.length < 2) throw new Error(`Invalid pair in ${source.name}`);
      const ekavian = normalise(pair[0]);
      const ijekavian = normalise(pair[1]);
      const ikavian = pair[2] && typeof pair[2] === "string" ? normalise(pair[2]) : null;
      if (!/^\p{L}+$/u.test(ekavian) || !/^\p{L}+$/u.test(ijekavian)) {
        throw new Error(`Invalid lemma pair in ${source.name}: ${pair.join(" / ")}`);
      }
      if (ikavian && !/^\p{L}+$/u.test(ikavian)) {
        throw new Error(`Invalid Ikavian lemma in ${source.name}: ${pair.join(" / ")}`);
      }
      if (blocked.has(pairKey(ekavian, ijekavian))) continue;
      const key = `${ekavian}\u0000${ijekavian}`;
      if (!relationMap.has(key)) relationMap.set(key, { sources: new Set(), ikavian: new Set() });
      relationMap.get(key).sources.add(source.name);
      if (ikavian) relationMap.get(key).ikavian.add(ikavian);
    }
    for (const alignment of source.formAlignments) {
      const ekavian = normalise(alignment.ekavian);
      const ijekavian = normalise(alignment.ijekavian);
      const key = `${ekavian}\u0000${ijekavian}`;
      const ekavianPrefix = normalise(alignment.ekavianPrefix);
      const ijekavianPrefix = normalise(alignment.ijekavianPrefix);
      if (!ijekavian.startsWith(ijekavianPrefix) || !ekavian.startsWith(ekavianPrefix) ||
        !ijekavianPrefix || !ekavianPrefix || ekavianPrefix === ijekavianPrefix) {
        throw new Error(`Invalid form alignment in ${source.name}: ${ekavian} / ${ijekavian}`);
      }
      if (!source.pairs.some(([e, i]) => normalise(e) === ekavian && normalise(i) === ijekavian)) {
        throw new Error(`Form alignment without its lemma pair in ${source.name}: ${ekavian} / ${ijekavian}`);
      }
      if (alignments.has(key)) throw new Error(`Duplicate form alignment: ${ekavian} / ${ijekavian}`);
      alignments.set(key, Object.freeze({ ekavianPrefix, ijekavianPrefix }));
    }
    for (const [rawEkavian, rawIjekavian] of source.surfacePairs) {
      const ekavian = normalise(rawEkavian);
      const ijekavian = normalise(rawIjekavian);
      if (!/^\p{L}+$/u.test(ekavian) || !/^\p{L}+$/u.test(ijekavian) || ekavian === ijekavian) {
        throw new Error(`Invalid surface pair in ${source.name}: ${rawEkavian} / ${rawIjekavian}`);
      }
      if (!blocked.has(pairKey(ekavian, ijekavian))) surfacePairs.set(`${ekavian}\u0000${ijekavian}`, [ekavian, ijekavian]);
    }
    for (const [rawAlias, rawCanonical] of source.inputAliases) {
      aliasSpecs.explicit.push(Object.freeze({ source: source.name, alias: normalise(rawAlias), canonical: normalise(rawCanonical) }));
    }
    for (const spec of source.inputAliasLemmas) {
      aliasSpecs.lemmas.push(Object.freeze({ source: source.name, alias: normalise(spec.alias), canonical: normalise(spec.canonical) }));
    }
    for (const spec of source.inputAliasRewrites) {
      aliasSpecs.rewrites.push(Object.freeze({
        source: source.name,
        canonical: normalise(spec.canonical),
        canonicalPrefix: normalise(spec.canonicalPrefix),
        aliasPrefix: normalise(spec.aliasPrefix)
      }));
    }
  }

  const pairs = Array.from(relationMap, ([key, record]) => {
    const [ekavian, ijekavian] = key.split("\u0000");
    if (record.ikavian.size > 1) throw new Error(`Conflicting Ikavian lemmas for ${ekavian} / ${ijekavian}`);
    return Object.freeze([
      ekavian,
      ijekavian,
      record.ikavian.values().next().value || null,
      Object.freeze(Array.from(record.sources).sort())
    ]);
  }).sort((left, right) => left[0].localeCompare(right[0], "sr") || left[1].localeCompare(right[1], "sr"));
  return Object.freeze({
    alignments,
    aliasSpecs,
    surfacePairs: Array.from(surfacePairs.values()),
    pairs,
    sources: Object.freeze(relationSources.map((source) => Object.freeze({
      name: source.name,
      status: source.status,
      role: source.role,
      exhaustive: source.exhaustive,
      releaseAuditPassed: source.releaseAuditPassed ?? null,
      license: source.license || null,
      source: source.source || null,
      suppliedPairs: source.pairs.length
    })))
  });
}

// `attest` optionally names wordforms (plain, lowercase) whose presence under
// any lemma is recorded in the result's `attested` set. `trackReadings`
// records, for every common-word form ending in -eo or -io, each
// `lemma\tmsd` reading it has in the lexicon (`readings`): the variant-slot
// recovery uses it to tell an -io form that only one verb owns from one that
// an -iti verb also has.
const PARTICIPLE_FORM = /(?:eo|io)$/u;

export async function collectForms(source, relevantLemmas, archivePath, attest = null, trackReadings = false) {
  const forms = new Map();
  const attested = new Set();
  const readings = new Map();
  let rows = 0;
  let selectedRows = 0;
  let malformedRows = 0;

  for await (const line of iterateGzipLines(archivePath)) {
    if (!line) continue;
    rows += 1;
    const entry = parseLexiconLine(line);
    if (!entry) {
      malformedRows += 1;
      continue;
    }
    const { wordform, lemma, msd } = entry;
    if (attest?.has(wordform)) attested.add(wordform);
    if (trackReadings && msd && entry.upos !== "PROPN" && PARTICIPLE_FORM.test(wordform) && /^\p{L}+$/u.test(wordform)) {
      if (!readings.has(wordform)) readings.set(wordform, new Set());
      readings.get(wordform).add(`${lemma}\t${msd}`);
    }
    if (!relevantLemmas.has(lemma) || !/^\p{L}+$/u.test(wordform) || !msd) continue;

    selectedRows += 1;
    if (!forms.has(lemma)) forms.set(lemma, new Map());
    const byMsd = forms.get(lemma);
    if (!byMsd.has(msd)) byMsd.set(msd, new Set());
    byMsd.get(msd).add(wordform);
  }

  if (rows !== source.rows || malformedRows > 0) {
    throw new Error(`${source.name} format check failed: ${rows} rows, ${malformedRows} malformed`);
  }
  return Object.freeze({ forms, attested, readings, rows, selectedRows, compressedBytes: source.compressedBytes, origin: archivePath });
}

// Summed wordform frequency (proper nouns excluded) for the given forms, for
// the homograph guard.
export async function collectFrequencies(archivePath, words) {
  const frequencies = new Map();
  for await (const line of iterateGzipLines(archivePath)) {
    if (!line) continue;
    const entry = parseLexiconLine(line);
    if (!entry || entry.upos === "PROPN" || !words.has(entry.wordform)) continue;
    frequencies.set(entry.wordform, (frequencies.get(entry.wordform) || 0) + entry.frequency);
  }
  return frequencies;
}

const PLAIN_FORM = /^[a-zčćđšž]+$/u;
const JAT_REFLEX = /ije|je/u;

function addTo(map, key, value) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
}

// Variant-slot recovery. A slot whose forms the strict rules above could not
// pair (several variants on one side) or paired without a changed row (srLex
// lists the Ijekavian spelling next to the Ekavian one, -eo/-io participles)
// is paired form by form with `pairVariantSlot`. Recovered pairs only ever add
// rows: a pair is dropped when its Ekavian, Ijekavian or Ikavian form would
// then name two groups, or when it would read one group's form as another
// group's other-dialect form. `baseGroups` are the curated and corpus groups
// that the runtime merges with these rows, `reservedForms` the input aliases.
// `options.reviewedSurface` ({ekavian: Map, ijekavian: Map} of reviewed
// `surfacePairs` rows) reports a candidate that contradicts a reviewed row as
// its own drop reason; `options.shadowIkavian` also drops a candidate whose
// Ekavian or Ijekavian form is already an Ikavian form of another group (the
// runtime reads Ekavian before Ijekavian before Ikavian, so that new reading
// would change how the Ikavian form converts). `options.homograph(ekavian,
// ijekavian)` drops a candidate that would rewrite a correct word.
// `options.tier` additionally requires every difference between the two forms
// to be a jat reflex (isJatReflexRelated) and withholds -eo/-io participles
// without a jat letter in the Ijekavian form: Ijekavian pustio, letio, crvenio
// are also Ekavian forms of -iti verbs, so reading them as -eo would rewrite
// correct Ekavian text.
// `options.readings` ({srLex, hrLex}: form -> `lemma\tmsd` readings, from
// collectForms) does the same for the base recovery: a recovered -eo/-io pair
// is dropped when its Ekavian or Ijekavian form has a reading in either lexicon
// that is not one of the lemmas and slots the pair was recovered from
// (opustio is also the l-participle of opustiti, dospio of dospiti), so the
// pair would rewrite a correct word of the other dialect. The dropped pairs
// are listed in `droppedPairs`. The later tiers pass them back as
// `options.withheld`: they stay in the collision maps, so a competing spelling
// of the same form (zastarjeo against the withheld zastario) is not let in.
function resolveRecoveredPairs(candidates, compiled, baseGroups, reservedForms, blocked, options = {}) {
  const { reviewedSurface = null, shadowIkavian = false, homograph = null, tier = false, readings = null, withheld = [] } = options;
  const dropped = { marked: 0, blocked: 0, reserved: 0, ekavianCollision: 0, ijekavianCollision: 0, crossDialect: 0, ikavianForm: 0 };
  if (reviewedSurface) dropped.reviewedSurface = 0;
  if (shadowIkavian) dropped.ikavianShadow = 0;
  if (homograph) dropped.homograph = 0;
  if (tier) {
    dropped.notJatRelated = 0;
    dropped.ambiguousParticiple = 0;
  }
  if (readings) dropped.ambiguousReading = 0;
  const droppedPairs = [];
  const ekavianTargets = new Map();
  const ijekavianSources = new Map();
  const ikavianOwners = new Map();
  const ikavianForms = new Set();
  const register = (ekavian, ijekavian, ikavian) => {
    addTo(ekavianTargets, ekavian, ijekavian);
    addTo(ijekavianSources, ijekavian, ekavian);
    if (ikavian) {
      addTo(ikavianOwners, ikavian, `${ekavian}\u0000${ijekavian}`);
      ikavianForms.add(ikavian);
    }
  };
  for (const [ekavian, ijekavian, ikavian] of baseGroups) register(ekavian, ijekavian, ikavian);
  for (const [key, record] of compiled) {
    const [ekavian, ijekavian] = key.split("\u0000");
    register(ekavian, ijekavian, record.ikavian.size === 1 ? record.ikavian.values().next().value : null);
  }
  for (const { ekavian, ijekavian, ikavian } of withheld) register(ekavian, ijekavian, ikavian);

  const contradictsReviewed = (ekavian, ijekavian) => {
    if (!reviewedSurface) return false;
    const targets = reviewedSurface.ekavian.get(ekavian);
    const sources = reviewedSurface.ijekavian.get(ijekavian);
    return Boolean((targets && !targets.has(ijekavian)) || (sources && !sources.has(ekavian)));
  };

  const pending = [];
  for (const candidate of candidates.values()) {
    const { ekavian, ijekavian } = candidate;
    if (compiled.has(`${ekavian}\u0000${ijekavian}`)) {
      candidate.existing = true;
      continue;
    }
    if (!PLAIN_FORM.test(ekavian) || !PLAIN_FORM.test(ijekavian)) dropped.marked += 1;
    else if (blocked.has(pairKey(ekavian, ijekavian))) dropped.blocked += 1;
    else if (reservedForms.has(ekavian) || reservedForms.has(ijekavian)) dropped.reserved += 1;
    else if (contradictsReviewed(ekavian, ijekavian)) dropped.reviewedSurface += 1;
    else if (shadowIkavian && (ikavianForms.has(ekavian) || ikavianForms.has(ijekavian))) dropped.ikavianShadow += 1;
    else if (tier && !isJatReflexRelated(ekavian, ijekavian)) dropped.notJatRelated += 1;
    else if (tier && ekavian.endsWith("eo") && ijekavian.endsWith("io") && !JAT_REFLEX.test(ijekavian)) dropped.ambiguousParticiple += 1;
    else if (homograph && homograph(ekavian, ijekavian)) dropped.homograph += 1;
    else {
      pending.push(candidate);
      register(ekavian, ijekavian, null);
    }
  }
  for (const candidate of pending) {
    const ikavian = candidate.ikavian.size === 1 ? candidate.ikavian.values().next().value : null;
    if (ikavian) addTo(ikavianOwners, ikavian, `${candidate.ekavian}\u0000${candidate.ijekavian}`);
  }

  const accepted = [];
  for (const candidate of pending) {
    const { ekavian, ijekavian } = candidate;
    // An ambiguous participle is dropped last, after it has taken part in the
    // collision maps: a competing spelling of the same Ekavian form (zastario
    // against zastarjeo) must stay blocked, not take its place.
    if (ekavianTargets.get(ekavian).size > 1) dropped.ekavianCollision += 1;
    else if (ijekavianSources.get(ijekavian).size > 1) dropped.ijekavianCollision += 1;
    else if (ijekavianSources.has(ekavian) || ekavianTargets.has(ijekavian)) dropped.crossDialect += 1;
    else if (readings && foreignParticipleReadings(candidate, readings).length) {
      dropped.ambiguousReading += 1;
      droppedPairs.push(Object.freeze({
        ekavian,
        ijekavian,
        ikavian: candidate.ikavian.size === 1 ? candidate.ikavian.values().next().value : null,
        readings: Object.freeze(foreignParticipleReadings(candidate, readings))
      }));
    } else {
      candidate.accepted = true;
      accepted.push(candidate);
      // A third form that another group already owns is left out; the pair stays.
      const ikavian = candidate.ikavian.size === 1 ? candidate.ikavian.values().next().value : null;
      if (ikavian && ikavianOwners.get(ikavian).size > 1) {
        candidate.ikavian = new Set();
        dropped.ikavianForm += 1;
      }
    }
  }
  return { accepted, dropped, droppedPairs };
}

function newCandidate(ekavian, ijekavian) {
  return { ekavian, ijekavian, ikavian: new Set(), slots: 0, existing: false, accepted: false, readings: new Set() };
}

// The `lemma\tmsd` readings of an -eo/-io pair's two forms that the pair does
// not come from, in srLex or hrLex: the Ijekavian -io form is also an -iti
// verb's participle, or the Ekavian -eo form belongs to another word. Pairs
// that are not -eo/-io have none. The adjective that the lexicons list under
// the participle itself (lemma oboleo, Agpmsnn) is the same verb's participle
// used as an adjective, not another word, and is not counted.
export function foreignParticipleReadings(candidate, readings) {
  if (!candidate.ekavian.endsWith("eo") || !candidate.ijekavian.endsWith("io")) return [];
  const foreign = new Set();
  for (const form of [candidate.ekavian, candidate.ijekavian]) {
    for (const lexicon of [readings.srLex, readings.hrLex]) {
      for (const reading of lexicon.get(form) || []) {
        if (candidate.readings.has(reading)) continue;
        const [lemma, msd] = reading.split("\t");
        if (msd.startsWith("A") && (lemma === candidate.ekavian || lemma === candidate.ijekavian)) continue;
        foreign.add(`${form}: ${reading.replace("\t", " ")}`);
      }
    }
  }
  return Array.from(foreign).sort();
}

function sortRows(rows) {
  return rows.sort((left, right) => left[0].localeCompare(right[0], "sr") || left[1].localeCompare(right[1], "sr"));
}

// Homograph guard for the RSJ tiers (frequencies are non-proper-noun wordform
// counts from the lexicon rows). Lemma relations and generated paradigms pair
// forms by slot or by rule, so a pair can rewrite a word that is correct as it
// stands: a form that is frequent in hrLex and much rarer than its Ijekavian
// partner there is a valid Croatian word (leži, meni, nema), and an Ijekavian
// form that is frequent in srLex, much rarer than that in hrLex terms and far
// more frequent than the Ekavian partner is a valid Serbian Ekavian word
// (dosije, sijalica). srLex also holds Ijekavian text, so the Ekavian-side test
// only fires when the form is at least as common in srLex as in hrLex.
export const HOMOGRAPH_MIN_FREQUENCY = 20;
export const HOMOGRAPH_RATIO = Object.freeze({ croatianWord: 3, serbianWord: 10 });

export function createHomographGuard(frequencies) {
  const count = (map, form) => map.get(form) || 0;
  return (ekavian, ijekavian) => {
    const croatian = count(frequencies.hrLex, ekavian);
    if (croatian >= HOMOGRAPH_MIN_FREQUENCY &&
      croatian >= HOMOGRAPH_RATIO.croatianWord * (count(frequencies.hrLex, ijekavian) + 1)) return true;
    const serbian = count(frequencies.srLex, ijekavian);
    return serbian >= HOMOGRAPH_MIN_FREQUENCY &&
      serbian >= HOMOGRAPH_RATIO.serbianWord * (count(frequencies.srLex, ekavian) + 1) &&
      serbian > count(frequencies.hrLex, ijekavian);
  };
}

const isRsjOnly = (pair) => Array.isArray(pair[3]) && pair[3].length === 1 && pair[3][0] === RSJ_SOURCE;

function reviewedSurfaceIndex(surfacePairs) {
  const index = { ekavian: new Map(), ijekavian: new Map() };
  for (const [ekavian, ijekavian] of surfacePairs) {
    addTo(index.ekavian, ekavian, ijekavian);
    addTo(index.ijekavian, ijekavian, ekavian);
  }
  return index;
}

// Expands lemma relations through the lexicons in up to three stages.
//
//   Base: every relation except those only `rsj-2011` supplies. Strict slot
//     matches are rows at once; variant-slot recoveries are candidates that
//     resolveRecoveredPairs accepts or drops.
//   Tier A: the `rsj-2011`-only lemma pairs go through the same slot matching,
//     but every surface pair they yield (strict or recovered) is a candidate
//     that must pass resolveRecoveredPairs against the base rows, so Tier A
//     only adds rows and can never change how an existing form converts.
//   Tier B (`context.generated`): RSJ entries whose Ekavian or Ijekavian lemma
//     is missing from srLex/hrLex contribute their grammar-generated core pairs
//     when at least one form is attested (`generated.attested`). Pairs with
//     neither form attested are Tier C: resolved the same way for sizing, never
//     emitted. Tier B rows come last in `pairs` with evidence 0.
export function compilePairs(lemmaRelations, srLex, hrLex, blocked, context = {}) {
  const { baseGroups = [], reservedForms = new Set(), recoverVariants = true, generated = null, frequencies = null } = context;
  const homograph = frequencies ? createHomographGuard(frequencies) : null;
  const compiled = new Map();
  // Readings the strict base rows come from, for the -eo/-io audit.
  const strictReadings = new Map();

  const ikavianFor = (ekavian, ijekavian, ikavianLemma, withParticiple) => {
    if (!ikavianLemma) return null;
    const generatedCandidates = generateEkavianCandidates(ijekavian);
    const all = withParticiple ? [...generatedCandidates, ...generateParticipleCandidates(ijekavian)] : generatedCandidates;
    const ikavianCandidates = all
      .filter((candidate) => candidate.ekavian === ekavian)
      .map((candidate) => candidate.ikavianSuggestion);
    return new Set(ikavianCandidates).size === 1 ? ikavianCandidates[0] : null;
  };

  // `phase.strictToCandidates` routes strict rows to the candidate map (Tier A)
  // instead of straight into `compiled` (base).
  const createPhase = (strictToCandidates) => ({
    strictToCandidates,
    candidates: new Map(),
    slots: [],
    matchedLemmaPairs: 0,
    matchedMsdSlots: 0,
    rejectedVariantSlots: 0
  });
  const addCandidate = (phase, ekavian, ijekavian, ikavian, readings = []) => {
    const key = `${ekavian}\u0000${ijekavian}`;
    if (!phase.candidates.has(key)) phase.candidates.set(key, newCandidate(ekavian, ijekavian));
    const candidate = phase.candidates.get(key);
    candidate.slots += 1;
    for (const reading of readings) candidate.readings.add(reading);
    if (ikavian) candidate.ikavian.add(ikavian);
    return key;
  };

  const expandLemmaPair = (ekavianLemma, ijekavianLemma, ikavianLemma, phase) => {
    const ekavianByMsd = srLex.forms.get(ekavianLemma);
    const ijekavianByMsd = hrLex.forms.get(ijekavianLemma);
    if (!ekavianByMsd || !ijekavianByMsd) return;
    phase.matchedLemmaPairs += 1;

    for (const [msd, ekavianForms] of ekavianByMsd) {
      const ijekavianForms = ijekavianByMsd.get(msd);
      if (!ijekavianForms) continue;
      let surfacePairs = [];
      let accepted = true;
      let recoverable = null;
      const alignment = lemmaRelations.alignments.get(`${ekavianLemma}\u0000${ijekavianLemma}`);
      if (alignment) {
        // Reviewed fixed-prefix alignment: every Ijekavian form is rewritten
        // to its Ekavian counterpart and only kept when srLex has that exact
        // form in the same morphosyntactic slot.
        const aligned = new Map();
        for (const ijekavian of ijekavianForms) {
          if (!ijekavian.startsWith(alignment.ijekavianPrefix)) continue;
          const ekavian = alignment.ekavianPrefix + ijekavian.slice(alignment.ijekavianPrefix.length);
          if (ekavianForms.has(ekavian)) aligned.set(`${ekavian}\u0000${ijekavian}`, Object.freeze([ekavian, ijekavian]));
        }
        if (aligned.size > 1) {
          accepted = false;
          recoverable = Array.from(aligned.values());
        } else {
          surfacePairs = Array.from(aligned.values());
        }
      } else if (ekavianForms.size === 1 && ijekavianForms.size === 1) {
        surfacePairs = [Object.freeze([
          ekavianForms.values().next().value,
          ijekavianForms.values().next().value
        ])];
      } else {
        const evidence = evaluateCandidateForms(
          new Map([[msd, ekavianForms]]),
          new Map([[msd, ijekavianForms]])
        );
        if (evidence.ambiguousMsdSlots || evidence.compatibleMsdSlots !== 1) accepted = false;
        else surfacePairs = evidence.surfacePairs;
        if (recoverVariants) {
          recoverable = pairVariantSlot(ekavianForms, ijekavianForms).pairs;
        }
      }

      if (accepted) {
        phase.matchedMsdSlots += 1;
        for (const [ekavian, ijekavian] of surfacePairs) {
          const ikavian = ikavianFor(ekavian, ijekavian, ikavianLemma, false);
          if ((ekavian === ijekavian && !ikavian) || blocked.has(pairKey(ekavian, ijekavian))) continue;
          if (phase.strictToCandidates) {
            if (ekavian !== ijekavian) addCandidate(phase, ekavian, ijekavian, ikavian);
            continue;
          }
          const key = `${ekavian}\u0000${ijekavian}`;
          if (!compiled.has(key)) compiled.set(key, { evidence: 0, ikavian: new Set() });
          const record = compiled.get(key);
          record.evidence += 1;
          if (ikavian) record.ikavian.add(ikavian);
          if (ekavian.endsWith("eo") && ijekavian.endsWith("io")) {
            if (!strictReadings.has(key)) strictReadings.set(key, new Set());
            strictReadings.get(key).add(`${ekavianLemma}\t${msd}`).add(`${ijekavianLemma}\t${msd}`);
          }
        }
      }

      if (recoverable?.length) {
        const slot = { rejected: !accepted, keys: [] };
        phase.slots.push(slot);
        for (const [ekavian, ijekavian] of recoverable) {
          if (ekavian === ijekavian) continue;
          slot.keys.push(addCandidate(
            phase, ekavian, ijekavian, ikavianFor(ekavian, ijekavian, ikavianLemma, true),
            [`${ekavianLemma}\t${msd}`, `${ijekavianLemma}\t${msd}`]
          ));
        }
      } else if (!accepted) {
        phase.rejectedVariantSlots += 1;
      }
    }
  };

  // A slot the strict rules rejected counts as recovered when at least one of
  // its pairs is now emitted (or already was); otherwise it stays rejected.
  const finishRecovery = (phase) => {
    let recovered = 0;
    for (const slot of phase.slots) {
      if (!slot.rejected) continue;
      if (slot.keys.some((key) => phase.candidates.get(key).accepted || phase.candidates.get(key).existing)) recovered += 1;
      else phase.rejectedVariantSlots += 1;
    }
    return recovered;
  };
  const emit = (accepted) => {
    for (const candidate of accepted) {
      compiled.set(`${candidate.ekavian}\u0000${candidate.ijekavian}`, {
        evidence: candidate.slots,
        ikavian: candidate.ikavian
      });
    }
  };

  // Base.
  const base = createPhase(false);
  const rsjOnly = [];
  for (const pair of lemmaRelations.pairs) {
    if (isRsjOnly(pair)) rsjOnly.push(pair);
    else expandLemmaPair(pair[0], pair[1], pair[2], base);
  }
  for (const [ekavian, ijekavian] of lemmaRelations.surfacePairs) {
    const key = `${ekavian}\u0000${ijekavian}`;
    if (!compiled.has(key)) compiled.set(key, { evidence: 0, ikavian: new Set() });
    compiled.get(key).evidence += 1;
  }
  // Strict -eo/-io rows whose forms have a reading the pair does not come
  // from. Reported, never changed. Reviewed surface rows carry no lemma, so
  // every reading of their forms counts.
  const participleReadings = srLex.readings && hrLex.readings ? { srLex: srLex.readings, hrLex: hrLex.readings } : null;
  const strictParticipleAudit = [];
  if (participleReadings) {
    for (const key of compiled.keys()) {
      const [ekavian, ijekavian] = key.split("\u0000");
      const foreign = foreignParticipleReadings(
        { ekavian, ijekavian, readings: strictReadings.get(key) || new Set() }, participleReadings
      );
      if (foreign.length) {
        strictParticipleAudit.push(Object.freeze({
          ekavian, ijekavian, origin: strictReadings.has(key) ? "lemma-relation" : "reviewed-surface", readings: Object.freeze(foreign)
        }));
      }
    }
    strictParticipleAudit.sort((left, right) => left.ekavian.localeCompare(right.ekavian, "sr"));
  }
  const baseResolution = resolveRecoveredPairs(
    base.candidates, compiled, baseGroups, reservedForms, blocked,
    { readings: participleReadings }
  );
  emit(baseResolution.accepted);
  const recoveredVariantSlots = finishRecovery(base);

  // Tier A.
  const tierA = createPhase(true);
  for (const pair of rsjOnly) expandLemmaPair(pair[0], pair[1], pair[2], tierA);
  const reviewed = reviewedSurfaceIndex(lemmaRelations.surfacePairs);
  const tierAResolution = resolveRecoveredPairs(
    tierA.candidates, compiled, baseGroups, reservedForms, blocked, { reviewedSurface: reviewed, shadowIkavian: true, homograph, tier: true, readings: participleReadings, withheld: baseResolution.droppedPairs }
  );
  const tierAKeys = new Set(tierAResolution.accepted.map((candidate) => `${candidate.ekavian}\u0000${candidate.ijekavian}`));
  emit(tierAResolution.accepted);
  finishRecovery(tierA);

  const toRows = (map) => sortRows(Array.from(map, ([key, record]) => {
    const [ekavian, ijekavian] = key.split("\u0000");
    const ikavian = record.ikavian.size === 1 ? record.ikavian.values().next().value : null;
    return Object.freeze([ekavian, ijekavian, ikavian, record.evidence]);
  }));
  const mainRows = toRows(compiled);

  // Tier B and C.
  let tierBResult = null;
  let tierCResult = null;
  let generatedRows = [];
  const considered = new Set();
  for (const candidate of tierA.candidates.values()) {
    considered.add(candidate.ekavian);
    considered.add(candidate.ijekavian);
  }
  if (generated) {
    const attestedCandidates = createPhase(false);
    const unattestedCandidates = createPhase(false);
    const stats = { entries: 0, entriesExpandedByTierA: 0, entriesWithoutPairs: 0 };
    const { srLex: srForms, hrLex: hrForms } = generated.attested;
    for (const entry of generated.entries) {
      if (srLex.forms.has(entry.ek) && hrLex.forms.has(entry.ij)) {
        stats.entriesExpandedByTierA += 1;
        continue;
      }
      stats.entries += 1;
      if (!entry.pairs.length) stats.entriesWithoutPairs += 1;
      for (const { ek, ij } of entry.pairs) {
        if (ek === ij) continue;
        const phase = srForms.has(ek) || hrForms.has(ij) ? attestedCandidates : unattestedCandidates;
        const key = addCandidate(phase, ek, ij, null);
        const candidate = phase.candidates.get(key);
        if (!candidate.lemma) {
          candidate.lemma = `${entry.ek} / ${entry.ij}`;
          candidate.page = entry.page;
        }
      }
    }
    for (const phase of [attestedCandidates, unattestedCandidates]) {
      for (const candidate of phase.candidates.values()) {
        considered.add(candidate.ekavian);
        considered.add(candidate.ijekavian);
      }
    }
    const options = { reviewedSurface: reviewed, shadowIkavian: true, homograph, tier: true, readings: participleReadings, withheld: baseResolution.droppedPairs };
    const tierBResolution = resolveRecoveredPairs(
      attestedCandidates.candidates, compiled, baseGroups, reservedForms, blocked, options
    );
    generatedRows = sortRows(tierBResolution.accepted.map((candidate) =>
      Object.freeze([candidate.ekavian, candidate.ijekavian, null, 0])));
    tierBResult = {
      ...stats,
      distinctCandidates: attestedCandidates.candidates.size,
      existing: Array.from(attestedCandidates.candidates.values()).filter((candidate) => candidate.existing).length,
      accepted: tierBResolution.accepted.length,
      dropped: tierBResolution.dropped
    };
    // Tier C is resolved against base, Tier A and Tier B rows so that its size
    // estimate is what opting in would really add. Nothing here is emitted.
    const withB = new Map(compiled);
    for (const candidate of tierBResolution.accepted) {
      withB.set(`${candidate.ekavian}\u0000${candidate.ijekavian}`, { evidence: 0, ikavian: new Set() });
    }
    const tierCResolution = resolveRecoveredPairs(
      unattestedCandidates.candidates, withB, baseGroups, reservedForms, blocked, options
    );
    tierCResult = {
      distinctCandidates: unattestedCandidates.candidates.size,
      existing: Array.from(unattestedCandidates.candidates.values()).filter((candidate) => candidate.existing).length,
      accepted: tierCResolution.accepted.length,
      dropped: tierCResolution.dropped,
      pairs: sortRows(tierCResolution.accepted.map((candidate) => Object.freeze([
        candidate.ekavian, candidate.ijekavian, null, 0, candidate.lemma, candidate.page
      ])))
    };
  }

  return Object.freeze({
    pairs: [...mainRows, ...generatedRows],
    mainPairCount: mainRows.length,
    tierAPairKeys: tierAKeys,
    candidateForms: considered,
    matchedLemmaPairs: base.matchedLemmaPairs + tierA.matchedLemmaPairs,
    matchedMsdSlots: base.matchedMsdSlots + tierA.matchedMsdSlots,
    rejectedVariantSlots: base.rejectedVariantSlots + tierA.rejectedVariantSlots,
    recoveredVariantSlots,
    recoveredPairs: baseResolution.accepted.length,
    droppedRecoveredPairs: Object.freeze(baseResolution.dropped),
    droppedAmbiguousParticiples: Object.freeze(baseResolution.droppedPairs),
    strictParticipleAudit: Object.freeze(strictParticipleAudit),
    tierA: Object.freeze({
      lemmaPairs: rsjOnly.length,
      expandedLemmaPairs: tierA.matchedLemmaPairs,
      candidates: tierA.candidates.size,
      existing: Array.from(tierA.candidates.values()).filter((candidate) => candidate.existing).length,
      accepted: tierAResolution.accepted.length,
      dropped: Object.freeze(tierAResolution.dropped)
    }),
    tierB: tierBResult && Object.freeze(tierBResult),
    tierC: tierCResult && Object.freeze(tierCResult)
  });
}

// Input-only Ijekavian spellings: `[alias, canonical Ijekavian form]`. The
// canonical form names the group the alias reads as. An alias is never an
// output, so it may not equal any form of any group (the same rule is enforced
// again over the merged groups in src/dialect-data.js).
function compileInputAliases(aliasSpecs, hrLex) {
  const aliases = new Map();
  let skippedSlots = 0;
  // Lexicon forms occasionally carry length marks (redoslijedâ); those are
  // skipped when derived and rejected when written by hand.
  const plainLetters = /^[a-zčćđšž]+$/u;
  const add = (alias, canonical, origin, derived = true) => {
    if (!plainLetters.test(alias) || !plainLetters.test(canonical)) {
      if (derived) return;
      throw new Error(`Invalid input alias in ${origin}: ${alias} / ${canonical}`);
    }
    if (alias === canonical) return;
    const existing = aliases.get(alias);
    if (existing && existing !== canonical) {
      throw new Error(`Input alias ${alias} has two targets: ${existing} and ${canonical}`);
    }
    aliases.set(alias, canonical);
  };
  const lemmaForms = (lemma, origin) => {
    const forms = hrLex.forms.get(lemma);
    if (!forms) throw new Error(`Input alias source lemma ${lemma} is not in hrLex (${origin})`);
    return forms;
  };

  for (const { source, alias, canonical } of aliasSpecs.explicit) {
    if (alias === canonical) throw new Error(`Input alias equals its canonical form in ${source}: ${alias}`);
    add(alias, canonical, source, false);
  }
  for (const { source, alias, canonical } of aliasSpecs.lemmas) {
    const aliasForms = lemmaForms(alias, source);
    const canonicalForms = lemmaForms(canonical, source);
    for (const [msd, aliasSet] of aliasForms) {
      const canonicalSet = canonicalForms.get(msd);
      // Slots with competing variants on either side are not aligned by guesswork.
      if (!canonicalSet || aliasSet.size !== 1 || canonicalSet.size !== 1) {
        skippedSlots += 1;
        continue;
      }
      add(aliasSet.values().next().value, canonicalSet.values().next().value, source);
    }
  }
  for (const { source, canonical, canonicalPrefix, aliasPrefix } of aliasSpecs.rewrites) {
    if (!canonicalPrefix || !aliasPrefix || canonicalPrefix === aliasPrefix) {
      throw new Error(`Invalid input alias rewrite in ${source}: ${canonicalPrefix} / ${aliasPrefix}`);
    }
    for (const forms of lemmaForms(canonical, source).values()) {
      for (const form of forms) {
        if (form.startsWith(canonicalPrefix)) add(aliasPrefix + form.slice(canonicalPrefix.length), form, source);
      }
    }
  }

  const rows = Array.from(aliases, ([alias, canonical]) => Object.freeze([alias, canonical]))
    .sort((left, right) => left[0].localeCompare(right[0], "sr"));
  return Object.freeze({ rows, skippedSlots });
}

// No input alias may equal a form of a lexicon group. Recovered pairs avoid
// alias forms, so a failure here is a reviewed-data conflict.
function assertAliasesDisjoint(aliasRows, compiled) {
  const groupForms = new Set(compiled.pairs.flatMap(([ekavian, ijekavian, ikavian]) => [ekavian, ijekavian, ikavian]));
  for (const [alias] of aliasRows) {
    if (groupForms.has(alias)) throw new Error(`Input alias ${alias} equals a form of a reviewed group`);
  }
}

// Runs src/dialect-data.js in a sandbox over the given lexicon rows, as the
// runtime merges them with the curated and corpus groups.
async function loadMergedDialectData(lexiconPairs) {
  const source = await readFile(path.join(projectRoot, "src", "dialect-data.js"), "utf8");
  const sandbox = { PrepisiComtextData: comtextData, PrepisiLexiconData: { pairs: lexiconPairs, inputAliases: [] } };
  vm.runInNewContext(source, sandbox);
  return sandbox.PrepisiDialectData;
}

// Variant-slot recovery must never make a form name two groups: every form that
// is ambiguous with the recovered rows must already be ambiguous without them.
function assertNoNewAmbiguity(before, after) {
  for (const dialect of ["ekavian", "ijekavian", "ikavian"]) {
    const known = new Set(before.SOURCES.ambiguities[dialect]);
    const added = after.SOURCES.ambiguities[dialect].filter((form) => !known.has(form));
    if (added.length) throw new Error(`Recovered pairs made ${dialect} forms ambiguous: ${added.slice(0, 10).join(", ")}`);
  }
}

const DIALECTS = ["ekavian", "ijekavian", "ikavian"];

// How src/converter.js resolves a lower-case word: the first dialect column that
// names exactly one group wins, input aliases read as Ijekavian but never emit.
function conversionIndex(data) {
  const columns = DIALECTS.map(() => new Map());
  data.GROUPS.forEach((forms, groupIndex) => {
    forms.forEach((form, column) => {
      if (!form) return;
      const current = columns[column].get(form);
      columns[column].set(form, current === undefined || current === groupIndex ? groupIndex : null);
    });
  });
  return { columns, aliases: new Map(data.INPUT_ALIASES), groups: data.GROUPS };
}

function convertWith(index, word, target) {
  let groupIndex;
  for (const column of index.columns) {
    const candidate = column.get(word);
    if (candidate !== undefined && candidate !== null) {
      groupIndex = candidate;
      break;
    }
  }
  if (groupIndex === undefined) {
    groupIndex = index.aliases.get(word);
    if (groupIndex === undefined || target === "ijekavian") return word;
  }
  return index.groups[groupIndex][DIALECTS.indexOf(target)] || word;
}

// Every word that converted before must convert to the same output after.
// Words that start to convert are the intended gain and only counted.
export function conversionChanges(before, after) {
  const beforeIndex = conversionIndex(before);
  const afterIndex = conversionIndex(after);
  const words = new Set();
  for (const groups of [before.GROUPS, after.GROUPS]) {
    for (const forms of groups) for (const form of forms) if (form) words.add(form);
  }
  const changed = [];
  let gained = 0;
  for (const word of words) {
    for (const target of DIALECTS) {
      const previous = convertWith(beforeIndex, word, target);
      const next = convertWith(afterIndex, word, target);
      if (previous === next) continue;
      if (previous === word) gained += 1;
      else changed.push(Object.freeze({ word, target, before: previous, after: next }));
    }
  }
  changed.sort((left, right) => left.word.localeCompare(right.word, "sr") || left.target.localeCompare(right.target));
  return Object.freeze({ changed, gained });
}

function generatedModule(compiled, metrics) {
  const rows = compiled.pairs
    .map(([ekavian, ijekavian, ikavian, evidence]) =>
      `    ${JSON.stringify([ekavian, ijekavian, ikavian, evidence])}`)
    .join(",\n");
  const aliasRows = compiled.inputAliases.map((row) => `    ${JSON.stringify(row)}`).join(",\n");
  return `// Generated by scripts/build-lexicon-data.mjs. Do not edit manually.\n` +
`(function initialisePrepisiLexiconData(root) {\n` +
`  "use strict";\n\n` +
`  if (root.PrepisiLexiconData) return;\n` +
`  const api = Object.freeze({\n` +
`    license: "CC BY-SA 4.0",\n` +
`    sources: Object.freeze(${JSON.stringify({
      srLex: { name: LEXICON_SOURCES.srLex.name, handle: LEXICON_SOURCES.srLex.handle, sha256: LEXICON_SOURCES.srLex.sha256 },
      hrLex: { name: LEXICON_SOURCES.hrLex.name, handle: LEXICON_SOURCES.hrLex.handle, sha256: LEXICON_SOURCES.hrLex.sha256 }
    })}),\n` +
`    relationSources: Object.freeze(${JSON.stringify(metrics.relationSources)}),\n` +
`    relationVocabularyExhaustive: false,\n` +
`    lemmaPairsConsidered: ${metrics.lemmaPairsConsidered},\n` +
`    matchedLemmaPairs: ${compiled.matchedLemmaPairs},\n` +
`    matchedMsdSlots: ${compiled.matchedMsdSlots},\n` +
`    rejectedVariantSlots: ${compiled.rejectedVariantSlots},\n` +
`    recoveredVariantSlots: ${compiled.recoveredVariantSlots},\n` +
`    recoveredPairs: ${compiled.recoveredPairs},\n` +
`    sourceRows: Object.freeze(${JSON.stringify(metrics.sourceRows)}),\n` +
`    // The last \`generatedPairs.count\` rows of \`pairs\` are grammar-generated (evidence 0):\n` +
`    // RSJ 2011 core paradigms with one attested form. Dropping the tier means\n` +
`    // dropping that tail; see docs/DIALECT_DATA.md.\n` +
`    generatedPairs: Object.freeze(${JSON.stringify({
      source: RSJ_GENERATED_SOURCE,
      start: compiled.mainPairCount,
      count: compiled.pairs.length - compiled.mainPairCount
    })}),\n` +
`    pairs: Object.freeze([\n${rows}\n    ].map((row) => Object.freeze(row))),\n` +
`    // Input-only Ijekavian spellings: [alias, canonical Ijekavian form]. Never emitted.\n` +
`    inputAliases: Object.freeze([\n${aliasRows}\n    ].map((row) => Object.freeze(row)))\n` +
`  });\n\n` +
`  root.PrepisiLexiconData = api;\n` +
`  if (typeof module !== "undefined" && module.exports) module.exports = api;\n` +
`})(typeof globalThis !== "undefined" ? globalThis : this);\n`;
}

// Raw and gzip size of the module with `pairs` replaced by the given rows.
function moduleSizes(compiled, metrics, pairs, mainPairCount) {
  const text = generatedModule({ ...compiled, pairs, mainPairCount }, metrics);
  return { raw: Buffer.byteLength(text), gzip: gzipSync(text).length };
}

function evenSample(rows, count) {
  if (rows.length <= count) return rows;
  return Array.from({ length: count }, (_, index) => rows[Math.floor((index * rows.length) / count)]);
}

export async function buildLexiconData(archives) {
  const blocked = await loadBlockedPairs(projectRoot);
  const rsj = await loadRsjReference(projectRoot, blocked);
  const lemmaRelations = await loadLemmaRelations(blocked, rsj);
  const generatedEntries = generateRsjCandidates(rsj.entries);
  const candidateTargets = candidateForms(generatedEntries);
  const ekavianLemmas = new Set(lemmaRelations.pairs.map(([lemma]) => lemma));
  const ijekavianLemmas = new Set(lemmaRelations.pairs.map(([, lemma]) => lemma));
  for (const { alias, canonical } of lemmaRelations.aliasSpecs.lemmas) {
    ijekavianLemmas.add(alias);
    ijekavianLemmas.add(canonical);
  }
  for (const { canonical } of lemmaRelations.aliasSpecs.rewrites) ijekavianLemmas.add(canonical);
  const [srLex, hrLex] = await Promise.all([
    collectForms(LEXICON_SOURCES.srLex, ekavianLemmas, archives.srLex, candidateTargets.ekavian, true),
    collectForms(LEXICON_SOURCES.hrLex, ijekavianLemmas, archives.hrLex, candidateTargets.ijekavian, true)
  ]);
  const aliasResult = compileInputAliases(lemmaRelations.aliasSpecs, hrLex);
  const withoutRsj = Object.freeze({ ...lemmaRelations, pairs: lemmaRelations.pairs.filter((pair) => !isRsjOnly(pair)) });
  const legacyDialectData = await loadMergedDialectData(
    compilePairs(withoutRsj, srLex, hrLex, blocked, { recoverVariants: false }).pairs
  );
  const baseDialectData = await loadMergedDialectData([]);
  const rsjContext = {
    baseGroups: baseDialectData.GROUPS,
    reservedForms: new Set(aliasResult.rows.map(([alias]) => alias)),
    generated: { entries: generatedEntries, attested: { srLex: srLex.attested, hrLex: hrLex.attested } }
  };
  // The homograph guard needs the frequency of every form a Tier A or B/C
  // candidate names in both lexicons: a probe compile lists those forms, one
  // more pass over the archives counts them, the real compile applies the guard.
  const probe = compilePairs(lemmaRelations, srLex, hrLex, blocked, rsjContext);
  const [srFrequencies, hrFrequencies] = await Promise.all([
    collectFrequencies(archives.srLex, probe.candidateForms),
    collectFrequencies(archives.hrLex, probe.candidateForms)
  ]);
  const compiled = {
    ...compilePairs(lemmaRelations, srLex, hrLex, blocked, {
      ...rsjContext,
      frequencies: { srLex: srFrequencies, hrLex: hrFrequencies }
    })
  };
  assertAliasesDisjoint(aliasResult.rows, compiled);
  const mergedDialectData = await loadMergedDialectData(compiled.pairs);
  assertNoNewAmbiguity(legacyDialectData, mergedDialectData);
  // The runtime state before the RSJ tiers: base and recovered rows only.
  const beforeRsjPairs = compiled.pairs.slice(0, compiled.mainPairCount)
    .filter(([ekavian, ijekavian]) => !compiled.tierAPairKeys.has(`${ekavian}\u0000${ijekavian}`));
  const rsjChanges = conversionChanges(await loadMergedDialectData(beforeRsjPairs), mergedDialectData);
  if (rsjChanges.changed.length) {
    throw new Error(`RSJ tiers changed ${rsjChanges.changed.length} existing conversions: ` +
      rsjChanges.changed.slice(0, 10).map((change) => `${change.word}>${change.target} ${change.before}->${change.after}`).join(", "));
  }
  compiled.inputAliases = aliasResult.rows;
  const metrics = {
    sourceRows: { srLex: srLex.rows, hrLex: hrLex.rows },
    relationSources: lemmaRelations.sources,
    lemmaPairsConsidered: lemmaRelations.pairs.length
  };
  const outputDirectory = path.join(projectRoot, "src", "generated");
  const outputPath = path.join(outputDirectory, "lexicon-pairs.js");
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(outputPath, generatedModule(compiled, metrics), "utf8");
  // Load the merged groups in a fresh process: it rejects any alias that equals
  // a form of another group (curated, COMtext or lexicon) and reports aliases
  // whose canonical group cannot be resolved.
  const verification = JSON.parse(execFileSync(process.execPath, ["-e",
    `console.log(JSON.stringify(require(${JSON.stringify(path.join(projectRoot, "src", "dialect-data.js"))}).SOURCES.inputAliases))`
  ], { encoding: "utf8" }));

  // Tier report (reproducible): counts, drop reasons, the Tier C sizing that
  // lets the owner opt in later, sizes of the module with and without each tier.
  const mainRows = compiled.pairs.slice(0, compiled.mainPairCount);
  const withoutTierA = mainRows.filter(([ekavian, ijekavian]) => !compiled.tierAPairKeys.has(`${ekavian}\u0000${ijekavian}`));
  const tierCRows = compiled.tierC.pairs.map((row) => row.slice(0, 4));
  const sizes = {
    shipped: moduleSizes(compiled, metrics, compiled.pairs, compiled.mainPairCount),
    withoutTierB: moduleSizes(compiled, metrics, mainRows, mainRows.length),
    withoutRsj: moduleSizes(compiled, metrics, withoutTierA, withoutTierA.length),
    withTierC: moduleSizes(compiled, metrics, [...compiled.pairs, ...tierCRows], compiled.mainPairCount)
  };
  const expandedEntries = rsj.entries.filter((entry) => srLex.forms.has(entry.ek) && hrLex.forms.has(entry.ij)).length;
  const report = {
    recovery: {
      description: "variant-slot -eo/-io pairs withheld because a form also has a reading outside its own lemmas, and strict -eo/-io rows with the same property (reported, kept)",
      recoveredPairs: compiled.recoveredPairs,
      droppedAmbiguousParticiples: compiled.droppedAmbiguousParticiples,
      strictParticipleAudit: compiled.strictParticipleAudit
    },
    reference: { source: rsj.source, entries: rsj.total, usable: rsj.entries.length, excluded: rsj.excluded },
    tierA: {
      source: RSJ_SOURCE,
      entriesWithBothLemmasInLexicons: expandedEntries,
      lemmaPairsOnlyRsjSupplies: compiled.tierA.lemmaPairs,
      lemmaPairsExpanded: compiled.tierA.expandedLemmaPairs,
      surfaceCandidates: compiled.tierA.candidates,
      alreadyPresent: compiled.tierA.existing,
      surfacePairsAdded: compiled.tierA.accepted,
      dropped: compiled.tierA.dropped
    },
    tierB: {
      source: RSJ_GENERATED_SOURCE,
      entriesGenerated: compiled.tierB.entries,
      entriesWithoutPairs: compiled.tierB.entriesWithoutPairs,
      entriesExpandedByTierA: compiled.tierB.entriesExpandedByTierA,
      attestedCandidates: compiled.tierB.distinctCandidates,
      alreadyPresent: compiled.tierB.existing,
      surfacePairsAdded: compiled.tierB.accepted,
      dropped: compiled.tierB.dropped
    },
    tierC: {
      shipped: false,
      description: "core-family generated pairs of Tier B entries with neither form attested in srLex or hrLex",
      candidates: compiled.tierC.distinctCandidates,
      alreadyPresent: compiled.tierC.existing,
      wouldAdd: compiled.tierC.accepted,
      dropped: compiled.tierC.dropped,
      sample30: evenSample(compiled.tierC.pairs, 30).map(([ekavian, ijekavian, , , lemma, page]) =>
        ({ ekavian, ijekavian, rsjLemma: lemma, rsjPage: page }))
    },
    sizes,
    outputChangesVersusPreRsj: rsjChanges.changed,
    newlyConvertingForms: rsjChanges.gained
  };
  await mkdir(path.join(projectRoot, "research", "generated"), { recursive: true });
  await writeFile(path.join(projectRoot, "research", "generated", "rsj-tiers.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");

  const summary = {
    outputPath,
    relationSources: lemmaRelations.sources,
    lemmaPairsConsidered: lemmaRelations.pairs.length,
    matchedLemmaPairs: compiled.matchedLemmaPairs,
    matchedMsdSlots: compiled.matchedMsdSlots,
    rejectedVariantSlots: compiled.rejectedVariantSlots,
    recoveredVariantSlots: compiled.recoveredVariantSlots,
    recoveredPairs: compiled.recoveredPairs,
    droppedRecoveredPairs: compiled.droppedRecoveredPairs,
    droppedAmbiguousParticiples: compiled.droppedAmbiguousParticiples.length,
    strictParticipleAudit: compiled.strictParticipleAudit.length,
    rsjTiers: report,
    ambiguousForms: {
      withoutRecovery: Object.fromEntries(Object.entries(legacyDialectData.SOURCES.ambiguities).map(([key, forms]) => [key, forms.length])),
      withRecovery: Object.fromEntries(Object.entries(mergedDialectData.SOURCES.ambiguities).map(([key, forms]) => [key, forms.length]))
    },
    distinctSurfacePairs: compiled.pairs.length,
    ikavianSurfacePairs: compiled.pairs.filter(([, , ikavian]) => ikavian).length,
    inputAliases: { rows: compiled.inputAliases.length, skippedSlots: aliasResult.skippedSlots, ...verification },
    srLex: { rows: srLex.rows, selectedRows: srLex.selectedRows, compressedBytes: srLex.compressedBytes },
    hrLex: { rows: hrLex.rows, selectedRows: hrLex.selectedRows, compressedBytes: hrLex.compressedBytes }
  };
  console.log(JSON.stringify(summary, null, 2));
  return Object.freeze(summary);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) await withLexiconArchives(buildLexiconData);
