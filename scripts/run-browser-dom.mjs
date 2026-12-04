import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  forEachBrowser,
  launchBrowser,
  parseBrowserFlag,
  startStaticServer
} from "./lib/browser-drivers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

// Browser-DOM integration test for the conversion engine and content controller,
// run in Chrome and Firefox (--browser=chrome|firefox|all, default all).
// The fixture loads repository source files directly, so this does not validate
// extension installation, manifests, popup controls, or browser permissions;
// `npm run test:extension-smoke` covers the installed extension.

const portalSamples = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/portal-samples.json"), "utf8"));

// Waits (bounded) for `expression` to become truthy; a timeout is not an error
// here because the assertion that follows reports the real failure.
async function settle(page, expression) {
  await page.waitFor(expression, { timeout: 5000, interval: 50 }).catch(() => {});
}

async function click(page, selector) {
  await page.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`, { userGesture: true });
}

const text = (page, selector) => page.evaluate(`document.querySelector(${JSON.stringify(selector)}).innerText`);

async function runChecks(page) {
  const results = [];

  // Step 1: Initial state check
  const title = await page.evaluate(`document.querySelector("h1").textContent`);
  results.push({ test: "Page Title Initialized", pass: title.includes("Probna stranica") });

  // Step 2: Apply Cyrillic + Ijekavian through the fixture harness.
  await click(page, "#apply-cyr-ijek");
  await settle(page, `document.querySelector("article").innerText.includes("млијеко")`);
  const cyrText = await text(page, "article");
  results.push({ test: "Cyrillic + Ijekavian conversion", pass: cyrText.includes("млијеко") || cyrText.includes("мјесто") });
  results.push({ test: "Brand Protection (Google/Apple)", pass: cyrText.includes("Google") && cyrText.includes("Apple") && cyrText.includes("GitHub") });
  results.push({ test: "URL and Email Protection", pass: cyrText.includes("https://primer.rs/mjesto") && cyrText.includes("test@primer.rs") });
  results.push({ test: "English Span Protection", pass: cyrText.includes("This explicitly English sentence should remain untouched.") });
  results.push({ test: "Code Block Protection", pass: cyrText.includes('const mjesto = "vrijeme";') });

  // Step 3: Apply Dynamic insertion & conversion
  await click(page, "#dynamic");
  await settle(page, `/млијеко|цвијеће|Ново/.test(document.querySelector("#dynamic-output").innerText)`);
  const dynamicText = await text(page, "#dynamic-output");
  results.push({
    test: "Dynamic Content Conversion",
    pass: dynamicText.includes("млијеко") || dynamicText.includes("цвијеће") || dynamicText.includes("Ново")
  });

  // Step 4: Restore Original
  await click(page, "#restore-original");
  await settle(page, `document.querySelector("article").innerText.includes("Njegoš čita lepu vest")`);
  const restoredText = await text(page, "article");
  results.push({ test: "Exact Text Restoration", pass: restoredText.includes("Njegoš čita lepu vest: mleko stiže u sledeće mesto u ponedeljak.") });

  // Step 5: Verify Portal Fixtures inside browser DOM
  for (const sample of portalSamples) {
    const converted = await page.evaluate(
      `globalThis.PrepisiConverter.convertText(${JSON.stringify(sample.source)}, ${JSON.stringify(sample.options)})`
    );
    results.push({
      test: `Portal Fixture Offline Conversion (${sample.portal})`,
      pass: converted === sample.expected
    });
  }
  return results;
}

async function runInBrowser(name, fixtureUrl) {
  const browser = await launchBrowser(name);
  try {
    const page = await browser.newPage(fixtureUrl);
    const results = await runChecks(page);
    return { version: browser.version, results };
  } finally {
    await browser.close();
  }
}

const server = await startStaticServer(root);
console.log(`Local HTTP server running on ${server.origin}`);

const summary = [];
let failed = false;
let ran = [];
try {
  const requested = parseBrowserFlag(process.argv.slice(2));
  ({ ran } = await forEachBrowser(requested, async (name) => {
    console.log(`\n=== Automated Browser-DOM Integration Report: ${name} ===`);
    try {
      const { version, results } = await runInBrowser(name, `${server.origin}/test/fixture.html`);
      console.log(`(${version})`);
      for (const result of results) {
        console.log(`[${result.pass ? "PASS" : "FAIL"}] ${result.test}`);
        if (!result.pass) failed = true;
      }
      summary.push({ name, passed: results.filter((r) => r.pass).length, total: results.length });
    } catch (error) {
      failed = true;
      console.error(`[FAIL] ${name} could not run: ${error.stack || error.message}`);
      summary.push({ name, passed: 0, total: 0, error: error.message });
    }
  }));
} catch (error) {
  failed = true;
  console.error(error.message);
} finally {
  await server.close();
}

if (ran.length === 0) {
  console.error("FAILURE: no browser binary found (install Chrome or Firefox, or set PREPISI_CHROME / PREPISI_FIREFOX).");
  process.exit(1);
}
console.log("");
for (const entry of summary) {
  console.log(`${entry.name}: ${entry.passed}/${entry.total} checks passed${entry.error ? ` (error: ${entry.error})` : ""}`);
}
if (failed) {
  console.error("FAILURE: Some browser-DOM integration checks failed.");
  process.exit(1);
}
console.log(`SUCCESS: All browser-DOM integration checks passed in ${ran.join(" and ")}.`);
