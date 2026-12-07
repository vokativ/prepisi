import { readFile } from "node:fs/promises";
import path from "node:path";

export function pairKey(ekavian, ijekavian) {
  return `${String(ekavian).normalize("NFC").toLocaleLowerCase("sr")}\u0000` +
    String(ijekavian).normalize("NFC").toLocaleLowerCase("sr");
}

async function readBlockedEntries(projectRoot) {
  const blockedPath = path.join(projectRoot, "data", "jat-discovery", "blocked.json");
  return JSON.parse(await readFile(blockedPath, "utf8")).pairs || [];
}

// Reviewed rejections in data/jat-discovery/blocked.json apply to every
// generated source: a rejected Ekavian/Ijekavian pair is dropped whether it
// is a lemma relation or an inflected surface pair (COMtext and srLex/hrLex).
export async function loadBlockedPairs(projectRoot) {
  return new Set((await readBlockedEntries(projectRoot)).map((entry) => pairKey(entry.ekavian, entry.ijekavian)));
}

// An entry with `"scope": "surface"` rejects only the inflected surface row,
// not a lemma relation of the same spelling: `brest > brijest` the city is
// blocked while the lemma pair that supplies the elm's plural forms stays.
// These are the entries that reject a lemma relation.
export async function loadBlockedLemmaPairs(projectRoot) {
  return new Set((await readBlockedEntries(projectRoot))
    .filter((entry) => entry.scope !== "surface")
    .map((entry) => pairKey(entry.ekavian, entry.ijekavian)));
}
