import { readFile } from "node:fs/promises";
import path from "node:path";

export function pairKey(ekavian, ijekavian) {
  return `${String(ekavian).normalize("NFC").toLocaleLowerCase("sr")}\u0000` +
    String(ijekavian).normalize("NFC").toLocaleLowerCase("sr");
}

// Reviewed rejections in data/jat-discovery/blocked.json apply to every
// generated source: a rejected Ekavian/Ijekavian pair is dropped whether it
// is a lemma relation or an inflected surface pair (COMtext and srLex/hrLex).
export async function loadBlockedPairs(projectRoot) {
  const blockedPath = path.join(projectRoot, "data", "jat-discovery", "blocked.json");
  const parsed = JSON.parse(await readFile(blockedPath, "utf8"));
  return new Set((parsed.pairs || []).map((entry) => pairKey(entry.ekavian, entry.ijekavian)));
}
