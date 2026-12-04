// Load cost and throughput of src/converter.js.
//
//   node scripts/bench-converter.mjs [--src <dir>] [--runs N] [--json]
//
// --src names a directory that contains src/converter.js (default: this
// checkout), so a snapshot of an older tree can be measured the same way.
// Load and first-dialect latency come from fresh child processes, timed inside
// the child so Node's own start-up is excluded.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}
const root = path.resolve(option("--src", projectRoot));
const runs = Number(option("--runs", 15));
const asJson = args.includes("--json");
const converterPath = path.join(root, "src", "converter.js");

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// One fresh process: milliseconds to require the converter and, after that,
// the first conversion that targets a dialect (builds the dialect index).
const childSource = `
  const start = process.hrtime.bigint();
  const converter = require(${JSON.stringify(converterPath)});
  const loaded = process.hrtime.bigint();
  converter.convertText("Mlijeko je bijelo.", { targetScript: "latin", targetDialect: "ekavian" });
  const done = process.hrtime.bigint();
  console.log(JSON.stringify({ load: Number(loaded - start) / 1e6, firstDialect: Number(done - loaded) / 1e6 }));
`;
const samples = Array.from({ length: runs }, () => JSON.parse(
  execFileSync(process.execPath, ["-e", childSource], { encoding: "utf8" })));

// About 50 KB of mixed Latin and Cyrillic prose with dialect words, names and
// numbers, deterministic and independent of the generated data.
const paragraphs = [
  "Dječak je vidio ljepotu rijeke i htio je pjevati o mlijeku i vremenu. Google je u Beogradu otvorio novi ured.",
  "Мој брат је јуче чуо лијепу пјесму и осјетио да ће дијете сједити уз ријеку. Састанак је у 18:30 часова.",
  "Sedeli smo pored reke, pevali pesmu i gledali kako vetar nosi lišće preko polja; cena je 1.250,00 dinara.",
  "Ona je rekla da je bilo lijepo vrijeme, ali da joj se nije sviđao njegov odgovor na pitanje o djeci.",
  "Председник је у Загребу и Сарајеву разговарао о сарадњи; извјештај ће бити објављен у понедјељак."
];
let sample = "";
for (let index = 0; sample.length < 50_000; index += 1) sample += `${paragraphs[index % paragraphs.length]} `;

const converter = await import("node:module").then(({ createRequire }) => createRequire(import.meta.url)(converterPath));
function throughput(options) {
  converter.convertText(sample, options);
  const times = [];
  for (let run = 0; run < 7; run += 1) {
    const start = process.hrtime.bigint();
    converter.convertText(sample, options);
    times.push(Number(process.hrtime.bigint() - start) / 1e6);
  }
  const ms = median(times);
  return { ms, kbPerSecond: sample.length / 1024 / (ms / 1000) };
}
const result = {
  root,
  runs,
  loadMs: median(samples.map((entry) => entry.load)),
  firstDialectMs: median(samples.map((entry) => entry.firstDialect)),
  sampleChars: sample.length,
  scriptOnly: throughput({ targetScript: "cyrillic" }),
  dialect: throughput({ targetScript: "latin", targetDialect: "ekavian" })
};

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  const fixed = (value) => value.toFixed(1);
  console.log(`source:                    ${root}`);
  console.log(`load (median of ${runs}):      ${fixed(result.loadMs)} ms`);
  console.log(`first dialect conversion:  ${fixed(result.firstDialectMs)} ms`);
  console.log(`script-only, ${result.sampleChars} chars: ${fixed(result.scriptOnly.ms)} ms (${fixed(result.scriptOnly.kbPerSecond)} KB/s)`);
  console.log(`dialect,     ${result.sampleChars} chars: ${fixed(result.dialect.ms)} ms (${fixed(result.dialect.kbPerSecond)} KB/s)`);
}
