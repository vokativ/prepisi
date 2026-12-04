import { readFile } from "node:fs/promises";
import path from "node:path";
import { pairKey } from "./blocked-pairs.mjs";
import { CORE_FAMILIES, generateParadigm } from "./jat-paradigms.mjs";
import { normalise } from "./lexicon-utils.mjs";

// Matica srpska, Речник српскога језика (2011), is the reference list behind
// data/rsj-2011/lemmas.json (one lemma pair per entry, with the RSJ page of the
// head line and the grammatical hints RSJ prints). Two build tiers use it:
//
//   Tier A, `rsj-2011`: every usable entry is a lemma relation, expanded
//     through srLex/hrLex exactly like any other relation source.
//   Tier B, `rsj-2011-generated`: for entries whose lemma is missing from the
//     lexicons, generateParadigm supplies the surface pairs and only those with
//     one form attested in srLex (Ekavian side) or hrLex (Ijekavian side) ship.
//
// See docs/DIALECT_DATA.md and research/GRAMMAR_PARADIGMS.md section 8.

export const RSJ_SOURCE = "rsj-2011";
export const RSJ_GENERATED_SOURCE = "rsj-2011-generated";

const LETTERS = /^\p{L}+$/u;

export async function loadRsjReference(projectRoot, blocked) {
  const parsed = JSON.parse(await readFile(path.join(projectRoot, "data", "rsj-2011", "lemmas.json"), "utf8"));
  if (!Array.isArray(parsed.entries)) throw new Error("Invalid data/rsj-2011/lemmas.json");
  const excluded = { nonLetterLemma: 0, identicalLemmas: 0, blocked: 0, duplicate: 0 };
  const seen = new Set();
  const entries = [];
  for (const entry of parsed.entries) {
    const ek = normalise(entry.ek);
    const ij = normalise(entry.ij);
    const key = pairKey(ek, ij);
    if (!LETTERS.test(ek) || !LETTERS.test(ij)) excluded.nonLetterLemma += 1;
    else if (ek === ij) excluded.identicalLemmas += 1;
    else if (blocked.has(key)) excluded.blocked += 1;
    else if (seen.has(key)) excluded.duplicate += 1;
    else {
      seen.add(key);
      entries.push(Object.freeze({ ...entry, ek, ij }));
    }
  }
  return Object.freeze({ source: parsed.source, total: parsed.entries.length, entries, excluded });
}

// Core-family surface pairs of every entry (pure, lexicon-independent). The
// build streams the lexicons once, so it needs every candidate form up front.
export function generateRsjCandidates(entries) {
  return entries.map((entry) => Object.freeze({
    ek: entry.ek,
    ij: entry.ij,
    page: entry.page ?? null,
    pairs: Object.freeze(generateParadigm(entry, { families: CORE_FAMILIES }))
  }));
}

export function candidateForms(generated) {
  const ekavian = new Set();
  const ijekavian = new Set();
  for (const entry of generated) {
    for (const pair of entry.pairs) {
      ekavian.add(pair.ek);
      ijekavian.add(pair.ij);
    }
  }
  return Object.freeze({ ekavian, ijekavian });
}
