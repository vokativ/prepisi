// In-place upgrade check: published 1.0.0 -> this working tree, in a temporary
// Chromium-family browser (Chrome/Chromium and, when installed, Microsoft Edge).
//
//   node scripts/run-chromium-upgrade.mjs [--browser=chrome|edge|all]
//        [--only=<substring of "kind/grant/order">] [--baseline-ref=v1.0.0] [--headed]
//
// Each scenario gets a throwaway profile and a throwaway extension directory;
// nothing outside os.tmpdir() is touched, no permission is added to any manifest
// except the loopback test host in the TEST COPIES (see "Limits"), and builds go
// to a temporary --build-root, never to ./build.
//
// Flow per scenario
//   1. Build the baseline (`git archive <ref>` + its own build-extension.mjs) and
//      the candidate (current tree) for the browser's target (chromium | edge).
//   2. Install the 1.0.0 build unpacked into LIVE_DIR and, for the granted and
//      revoked variants, drive the REAL 1.0.0 popup: choose the mode and press
//      "Remember on this site", so 1.0.0 itself writes `siteRules` and registers
//      its persistent content script (which lists src/generated/lexicon-pairs.js
//      and comtext-pairs.js, files 1.1.0 no longer ships). The absent variant
//      seeds the same storage + 1.0.0 registration from 1.0.0's own
//      site-persistence.js without any grant.
//   3. Replace LIVE_DIR's contents with the candidate and load the same path
//      again (CDP Extensions.loadUnpacked; fallback chrome.runtime.reload()). The
//      extension ID is path-derived, so it must be the SAME ID, the profile and its
//      storage are kept, and Chromium dispatches runtime.onInstalled with
//      reason "update" to the new service worker.
//   4. Exercise the first contact after the update, in both orders:
//        page-first  -> first page load, then the popup
//        popup-first -> the popup on the already-open tab, then a page load
//
// Variants ("kind/grant/order")
//   kind   script   Latin -> Cyrillic, no dialect files
//          dialect  Latin + Ijekavian + highlights, dialect files and highlight CSS
//   grant  granted  host access is kept across the update
//          revoked  host access existed in 1.0.0 and is gone in the candidate
//          absent   host access never existed, stale rule + registration remain
//   order  page-first | popup-first
//
// Expected results
//   granted   the update leaves exactly one registration, built from the stored
//             rule with the 1.1.0 file list; the first page load converts without
//             the popup; opening the popup first applies the rule to the open tab
//             and the next page load converts again.
//   revoked / absent
//             no candidate registration appears, the page stays untouched on first
//             load, and the popup forgets the stale rule (status "tab original",
//             rule and registrations removed) without asking for any permission.
//
// Limits (be explicit about what this does and does not prove)
//   * This is an unpacked-extension reload, not a Chrome Web Store / CRX update:
//     update_url, CRX signature checks, delayed updates while the old version is
//     running and Edge Add-ons packaging are not exercised. Chromium does treat a
//     reload with a changed version as an update for runtime.onInstalled; if this
//     browser build did not, the granted variants fail at "update restores the
//     registration" and say so. test/chromium-update-restore.test.js pins the
//     handler's logic with fake APIs, independent of that browser behavior.
//   * Headless Chromium cannot answer the optional-host-permission prompt, so the
//     grant is modelled in the TEST COPIES of the manifests: `host_permissions`
//     holds http(s)://127.0.0.1/* in the granted variants (both versions) and in
//     the 1.0.0 copy of the revoked variant. Code under test is unchanged.
//     "Revoked" is therefore "the grant disappears with the update", not a click
//     in chrome://extensions; popup-side revocation handling (permissions.contains
//     false -> forget the site) is the same code path either way.
//   * The service worker's onInstalled work has no completion signal, so the
//     granted variants poll until the expected registration appears (20 s cap)
//     and the ungranted variants wait for the worker to start plus a fixed 1.5 s
//     settle, and the "page stays original" checks wait 1.5 s after load. A
//     worker that registered something late would be caught by the later
//     registration assertions, not by timing luck alone.
//   * The race "popup opens while the worker is still restoring" is not covered;
//     the harness waits for the worker before the popup in both orders.
//   * Edge: runs only when a binary is found (PREPISI_EDGE or the usual paths);
//     it needs the same CDP Extensions.loadUnpacked support as Chrome.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { findChrome, findEdge, launchChromium, startStaticServer } from "./lib/browser-drivers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const PAGE_HOST = "127.0.0.1";
const PAGE_PATH = "/test/smoke-page.html";
const HOST_PATTERNS = [`http://${PAGE_HOST}/*`, `https://${PAGE_HOST}/*`];
const REMOVED_FILES = ["src/generated/comtext-pairs.js", "src/generated/lexicon-pairs.js"];
const SETTLE_MS = 1500;

const BROWSERS = {
  chrome: { label: "Chrome/Chromium", find: findChrome, target: "chromium" },
  edge: { label: "Microsoft Edge", find: findEdge, target: "edge" }
};

const HIGHLIGHT_NAME = "prepisi-dialect-change";
const HIGHLIGHT_BACKGROUND = "rgba(255, 215, 64, 0.48)";
const UNSTYLED_BACKGROUND = "rgba(0, 0, 0, 0)";
const WORLD_WITHOUT_DIALECT = { packed: "undefined", data: "undefined", converter: "object" };
const WORLD_WITH_DIALECT = { packed: "object", data: "object", converter: "object" };

const KINDS = {
  script: {
    rule: { targetScript: "cyrillic", targetDialect: "original", highlightDialectChanges: false },
    choose: [["targetScript", "cyrillic"]],
    highlight: false,
    text: ["Песник је описао светлост."],
    absent: ["Пјесник", "свјетлост"],
    world: WORLD_WITHOUT_DIALECT,
    styled: false,
    words: []
  },
  dialect: {
    rule: { targetScript: "latin", targetDialect: "ijekavian", highlightDialectChanges: true },
    choose: [["targetScript", "latin"], ["targetDialect", "ijekavian"]],
    highlight: true,
    text: ["Pjesnik je opisao svjetlost."],
    absent: [],
    world: WORLD_WITH_DIALECT,
    styled: true,
    words: ["Pjesnik", "svjetlost"]
  }
};

const GRANTS = ["granted", "revoked", "absent"];
const ORDERS = ["page-first", "popup-first"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function argValue(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

// --- Builds -------------------------------------------------------------------

function runNode(args, cwd) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) throw new Error(`node ${args.join(" ")} failed (exit ${result.status})`);
}

// Only what build-extension.mjs reads from a checkout.
const BASELINE_PATHS = [
  "manifest.json", "manifests", "src", "assets", "_locales",
  "PRIVACY.md", "ATTRIBUTIONS.md", "LICENSE", "scripts/build-extension.mjs"
];

function buildBaseline(ref, workDir) {
  const source = path.join(workDir, "baseline-src");
  fs.mkdirSync(source, { recursive: true });
  const archive = spawnSync("git", ["archive", "--format=tar", ref, "--", ...BASELINE_PATHS], {
    cwd: root, maxBuffer: 1024 * 1024 * 1024
  });
  if (archive.status !== 0) {
    throw new Error(`git archive ${ref} failed: ${archive.stderr?.toString() || archive.error?.message}`);
  }
  const untar = spawnSync("tar", ["-x", "-C", source], { input: archive.stdout, maxBuffer: 1024 * 1024 * 1024 });
  if (untar.status !== 0) throw new Error(`tar failed: ${untar.stderr?.toString() || untar.error?.message}`);
  const output = path.join(workDir, "baseline-build");
  runNode([path.join(source, "scripts/build-extension.mjs"), "chromium", "edge", `--build-root=${output}`], source);
  return output;
}

function buildCandidate(workDir) {
  const output = path.join(workDir, "candidate-build");
  runNode([path.join(root, "scripts/build-extension.mjs"), "chromium", "edge", `--build-root=${output}`], root);
  return output;
}

// Each version's own site-persistence.js in its own context: the module keeps a
// load guard on globalThis, so two versions cannot share one realm. A fresh vm
// context has the ECMAScript builtins only; descriptorForUrl needs the WHATWG
// URL class, which is a host global, so it is passed in explicitly. (No other
// host global is used: both files guard `require`/`module` with typeof.)
function loadPersistence(dir) {
  const context = vm.createContext({ URL });
  for (const file of ["src/curated-portals.js", "src/site-persistence.js"]) {
    vm.runInContext(fs.readFileSync(path.join(dir, file), "utf8"), context, { filename: file });
  }
  return context.PrepisiSitePersistence;
}

function loadBuild(buildRoot, target) {
  const dir = path.join(buildRoot, target);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
  return { dir, version: manifest.version, persistence: loadPersistence(dir) };
}

// Replaces the contents of the live extension directory with `sourceDir`. The
// directory itself (and so the path-derived extension ID) never changes.
function installTree(liveDir, sourceDir, { grantHost }) {
  for (const entry of fs.readdirSync(liveDir)) {
    fs.rmSync(path.join(liveDir, entry), { recursive: true, force: true });
  }
  fs.cpSync(sourceDir, liveDir, { recursive: true });
  if (!grantHost) return;
  const manifestFile = path.join(liveDir, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  manifest.host_permissions = [...(manifest.host_permissions || []), ...HOST_PATTERNS];
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
}

// --- Page and extension-page helpers --------------------------------------------

const bodyText = (page) => page.evaluate("document.body.innerText");
const click = (page, selector) => page.evaluate(
  `document.querySelector(${JSON.stringify(selector)}).click()`, { userGesture: true }
);
const pageHas = (needles) => needles
  .map((needle) => `document.body.innerText.includes(${JSON.stringify(needle)})`).join(" && ");

async function reloadPage(page, url) {
  const previous = await page.evaluate("performance.timeOrigin");
  await page.navigate(url);
  await page.waitFor(`performance.timeOrigin !== ${previous} && document.readyState === "complete"`);
}

async function assertPageText(page, needles, label, timeout = 15000) {
  try {
    await page.waitFor(pageHas(needles), { timeout });
  } catch (_) {
    throw new Error(`${label}: page never contained ${JSON.stringify(needles)}; page: "${(await bodyText(page)).replace(/\s+/g, " ")}"`);
  }
}

async function assertHighlights(page, label, { styled, words }) {
  const actual = await page.evaluate(`(() => {
    const name = ${JSON.stringify(HIGHLIGHT_NAME)};
    const rootElement = document.documentElement;
    // The fixture defines a separate highlight, so unsupported CSSOM is
    // distinguishable from a missing extension stylesheet.
    const canReadStyle = getComputedStyle(rootElement, "::highlight(prepisi-smoke-probe)").backgroundColor === "rgb(1, 2, 3)";
    return {
      background: canReadStyle ? getComputedStyle(rootElement, "::highlight(" + name + ")").backgroundColor : null,
      ranges: CSS.highlights ? Array.from(CSS.highlights.get(name) || [], (range) => range.toString()) : null
    };
  })()`);
  if (actual.background !== null) {
    const expected = styled ? HIGHLIGHT_BACKGROUND : UNSTYLED_BACKGROUND;
    const matches = actual.background === expected || (!styled && actual.background === "");
    assert(matches, `${label}: highlight background is "${actual.background}", expected "${expected}"`);
  }
  if (actual.ranges !== null) {
    const matches = words.length
      ? words.every((word) => actual.ranges.filter((range) => range === word).length === 1)
      : actual.ranges.length === 0;
    assert(matches, `${label}: highlight ranges ${JSON.stringify(actual.ranges)}, expected ${JSON.stringify(words)} once each`);
  }
}

const normalizeRegistration = (registration) => ({
  id: registration.id,
  matches: Array.from(registration.matches),
  js: Array.from(registration.js || []),
  css: Array.from(registration.css || [])
});
const sortById = (list) => list.slice().sort((a, b) => a.id.localeCompare(b.id));
const same = (left, right) => JSON.stringify(sortById(left)) === JSON.stringify(sortById(right));

async function registrationsOf(extensionPage) {
  const list = await extensionPage.evaluate("chrome.scripting.getRegisteredContentScripts()");
  return list.map(normalizeRegistration);
}

const storedRules = (extensionPage) => extensionPage.evaluate(
  "chrome.storage.local.get({ siteRules: {} }).then((value) => value.siteRules)"
);

async function waitForRegistrations(extensionPage, expected, timeout = 20000) {
  const deadline = Date.now() + timeout;
  let actual = [];
  while (Date.now() < deadline) {
    actual = await registrationsOf(extensionPage);
    if (same(actual, expected)) return actual;
    await sleep(250);
  }
  throw new Error(`registrations never became ${JSON.stringify(expected)}; last seen ${JSON.stringify(actual)}`);
}

// The options page is a plain extension page: it holds the extension APIs but
// never registers scripts or changes site rules, unlike the popup.
async function openInspector(browser, extension, expectedVersion) {
  const deadline = Date.now() + 20000;
  let last = null;
  while (Date.now() < deadline) {
    let page = null;
    try {
      page = await browser.newPage(`${extension.origin}/src/options/options.html`, { background: true });
      const version = await page.evaluate("chrome.runtime.getManifest().version");
      if (version === expectedVersion) return page;
      last = new Error(`extension reports version ${version}`);
    } catch (error) {
      last = error;
    }
    if (page) await page.close().catch(() => {});
    await sleep(300);
  }
  throw new Error(`extension never reported version ${expectedVersion}: ${last?.message}`);
}

async function inspectWorld(inspector, url) {
  return inspector.evaluate(`(async () => {
    const tab = (await chrome.tabs.query({})).find((candidate) => candidate.url === ${JSON.stringify(url)});
    if (!tab) throw new Error("test tab not found by URL");
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        packed: typeof globalThis.PrepisiPackedDialect,
        data: typeof globalThis.PrepisiDialectData,
        converter: typeof globalThis.PrepisiConverter
      })
    });
    return injection.result;
  })()`);
}

async function waitForServiceWorker(browser, extension, timeout) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const { targetInfos } = await browser.send("Target.getTargets");
    if (targetInfos.some((info) => info.type === "service_worker" && info.url.startsWith(`${extension.origin}/`))) {
      return true;
    }
    await sleep(100);
  }
  return false;
}

// Clicking the toolbar action grants `activeTab` for the tab, exactly what a real
// popup opening has; then the popup page is opened in a background tab so the
// test page stays the active tab.
async function openPopup(browser, extension, page) {
  await browser.triggerAction(extension.id, page);
  const popup = await browser.newPage(`${extension.origin}/src/popup/popup.html`, { background: true });
  await popup.waitFor(
    "document.querySelector('#status').textContent !== PrepisiUI.translate(PrepisiUI.DEFAULT_SCRIPT, 'initialStatus')",
    { timeout: 10000 }
  ).catch(() => {});
  return popup;
}

const popupStatus = (popup) => popup.evaluate("document.querySelector('#status').textContent");
const popupIdle = (popup) => popup.waitFor("!document.querySelector('#restore').disabled", { timeout: 10000 });

async function popupClickAndWait(popup, selector) {
  await popupIdle(popup);
  await click(popup, selector);
  await popupIdle(popup);
}

async function waitForPopupStatus(popup, key, label) {
  try {
    await popup.waitFor(
      `document.querySelector('#status').textContent === PrepisiUI.translate(PrepisiUI.DEFAULT_SCRIPT, ${JSON.stringify(key)})`,
      { timeout: 10000 }
    );
  } catch (_) {
    throw new Error(`${label}: popup status is "${await popupStatus(popup)}", expected the "${key}" message`);
  }
}

// State-based: the status text after an apply depends on the remembered-site
// disclosure wording, so wait for an idle popup that is not in an error state;
// the caller asserts the page itself.
async function waitForPopupSettled(popup, label) {
  try {
    await popup.waitFor(
      "!document.querySelector('#restore').disabled && !document.querySelector('#status').className.includes('error')",
      { timeout: 15000 }
    );
  } catch (_) {
    throw new Error(`${label}: popup never settled without an error; status: "${await popupStatus(popup)}"`);
  }
}

// Replaces the live directory's contents and loads the same path again (CDP
// Extensions.loadUnpacked, falling back to chrome.runtime.reload() from an
// extension page). Returns an inspector page on the reloaded extension.
async function reloadInPlace(browser, extension, live, sourceDir, { grantHost, fromVersion, toVersion }) {
  const keeper = await openInspector(browser, extension, fromVersion);
  installTree(live, sourceDir, { grantHost });
  let method = "Extensions.loadUnpacked";
  let reloaded = null;
  try {
    reloaded = await browser.installExtension(live);
  } catch (error) {
    method = `chrome.runtime.reload() (Extensions.loadUnpacked failed: ${String(error.message).split("\n")[0]})`;
    await keeper.evaluate("chrome.runtime.reload()").catch(() => {});
    await sleep(500);
  }
  await keeper.close().catch(() => {});
  if (reloaded) {
    assert(reloaded.id === extension.id, `reload produced extension ID ${reloaded.id}, expected ${extension.id}`);
  }
  const inspector = await openInspector(browser, extension, toVersion);
  assert(await inspector.evaluate("chrome.runtime.id") === extension.id, "extension ID changed");
  return { inspector, method };
}

// --- One scenario -------------------------------------------------------------------

class StopScenario extends Error {}

class Checks {
  constructor(title) {
    this.title = title;
    this.rows = [];
  }

  // Records the result and, on failure, stops the scenario: later steps depend
  // on the state this one was meant to establish.
  async step(name, fn) {
    try {
      await fn();
      this.rows.push({ name, pass: true, detail: "" });
    } catch (error) {
      this.rows.push({ name, pass: false, detail: String(error.message || error).split("\n")[0] });
      throw new StopScenario(name);
    }
  }

  get failed() {
    return this.rows.some((row) => !row.pass);
  }
}

async function runScenario({ browserName, kindName, grant, order, baseline, candidate, server, workDir, headless }, checks) {
  const kind = KINDS[kindName];
  const spec = BROWSERS[browserName];
  const pageUrl = `http://${PAGE_HOST}:${server.port}${PAGE_PATH}`;
  const rule = kind.rule;
  const site = candidate.persistence.descriptorForUrl(pageUrl);
  const baselineSite = baseline.persistence.descriptorForUrl(pageUrl);
  const expectedRegistration = normalizeRegistration(candidate.persistence.registrationFor(site, rule));
  const live = fs.mkdtempSync(path.join(workDir, "live-"));
  let browser;
  let extension;
  let page;
  let original = "";
  let inspector = null;
  let popup = null;

  try {
    browser = await launchChromium({ headless, binary: spec.find(), name: browserName });
    checks.version = browser.version;

    // --- 1.0.0 state ----------------------------------------------------------
    await checks.step(`install ${baseline.version} unpacked${grant === "absent" ? "" : " with the test host pre-granted"}`, async () => {
      installTree(live, baseline.dir, { grantHost: grant !== "absent" });
      extension = await browser.installExtension(live);
      assert(extension.id, "no extension id returned");
      page = await browser.newPage(pageUrl);
      original = await bodyText(page);
      assert(original.includes("Pesnik je opisao svetlost."), `unexpected test page text "${original}"`);
    });

    await checks.step(grant === "absent"
      ? "seed 1.0.0's stale rule and registration without any grant"
      : "1.0.0 popup: choose the mode, Remember on this site, Restore", async () => {
      if (grant === "absent") {
        const seeder = await openInspector(browser, extension, baseline.version);
        const registration = JSON.parse(JSON.stringify(baseline.persistence.registrationFor(baselineSite, rule)));
        const seeded = await seeder.evaluate(`(async () => {
          await chrome.storage.local.set({ siteRules: { [${JSON.stringify(baselineSite.key)}]: ${JSON.stringify(rule)} } });
          try {
            await chrome.scripting.registerContentScripts([${JSON.stringify(registration)}]);
            return "registered";
          } catch (error) {
            return "not registered: " + error.message;
          }
        })()`);
        console.log(`    seeded storage; 1.0.0 registration ${seeded}`);
        assert(await seeder.evaluate("chrome.permissions.contains({ origins: " + JSON.stringify(HOST_PATTERNS) + " })") === false,
          "the absent variant unexpectedly has the host granted");
        await seeder.close();
        return;
      }
      popup = await openPopup(browser, extension, page);
      for (const [group, value] of kind.choose) {
        await popupClickAndWait(popup, `input[name=${group}][value=${value}]`);
      }
      if (kind.highlight) await popupClickAndWait(popup, "#highlight-dialect");
      await click(popup, "#remember-site");
      await popup.waitFor(
        "chrome.storage.local.get({ siteRules: {} }).then((value) => Object.keys(value.siteRules).length === 1)",
        { timeout: 10000 }
      );
      await popupIdle(popup);
      await popupClickAndWait(popup, "#restore");
      await page.waitFor(`document.body.innerText === ${JSON.stringify(original)}`, { timeout: 10000 });
      await popup.close();
      popup = null;
    });

    await checks.step("1.0.0 holds the remembered rule and its persistent registration (with the raw lexicon files)", async () => {
      const probe = await openInspector(browser, extension, baseline.version);
      try {
        const rules = Object.values(await storedRules(probe));
        assert(rules.length === 1, `expected one stored rule, got ${JSON.stringify(rules)}`);
        for (const key of Object.keys(rule)) {
          assert(rules[0][key] === rule[key], `stored rule ${JSON.stringify(rules[0])}, expected ${JSON.stringify(rule)}`);
        }
        const registrations = await registrationsOf(probe);
        if (grant === "absent" && registrations.length === 0) return; // registerContentScripts refused without a grant
        assert(registrations.length === 1, `expected one 1.0.0 registration, got ${JSON.stringify(registrations)}`);
        assert(registrations[0].js.includes("src/generated/lexicon-pairs.js"),
          `1.0.0 registration lacks lexicon-pairs.js: ${registrations[0].js.join(", ")}`);
      } finally {
        await probe.close();
      }
    });

    // Chromium keeps a previously granted required host as a granted OPTIONAL
    // permission once the manifest stops requiring it (the manifest declares
    // optional_host_permissions). So the revoked variant first reloads the same
    // 1.0.0 build without required hosts and then removes the grant with
    // permissions.remove, exactly what a user-side revocation ends up as.
    if (grant === "revoked") {
      await checks.step("revoke the grant in 1.0.0: reload without required hosts, permissions.remove, rule kept", async () => {
        const { inspector: oldInspector } = await reloadInPlace(browser, extension, live, baseline.dir, {
          grantHost: false, fromVersion: baseline.version, toVersion: baseline.version
        });
        try {
          const origins = JSON.stringify(Array.from(baselineSite.matches));
          assert(await oldInspector.evaluate(`chrome.permissions.contains({ origins: ${origins} })`) === true,
            "the grant did not persist as an optional permission after dropping the required host, so there is nothing to revoke");
          assert(await oldInspector.evaluate(`chrome.permissions.remove({ origins: ${origins} })`) === true,
            "chrome.permissions.remove did not remove the grant");
          assert(await oldInspector.evaluate(`chrome.permissions.contains({ origins: ${origins} })`) === false,
            "the grant is still present after permissions.remove");
          const stored = Object.values(await storedRules(oldInspector));
          assert(stored.length === 1, `permissions.remove changed the stored rules: ${JSON.stringify(stored)}`);
        } finally {
          await oldInspector.close().catch(() => {});
        }
      });
    }

    // --- In-place update --------------------------------------------------------
    let method = "";
    await checks.step(`update in place to ${candidate.version}: same path, same extension ID, profile kept`, async () => {
      ({ inspector, method } = await reloadInPlace(browser, extension, live, candidate.dir, {
        grantHost: grant === "granted", fromVersion: baseline.version, toVersion: candidate.version
      }));
      console.log(`    updated via ${method}`);
    });

    const serviceWorkerSeen = await waitForServiceWorker(browser, extension, 8000);
    await sleep(SETTLE_MS);
    const grantedNow = await inspector.evaluate(`chrome.permissions.contains({ origins: ${JSON.stringify(Array.from(site.matches))} })`);

    if (grant === "granted") {
      await checks.step("update restores exactly one registration from the stored rule with the 1.1.0 file list", async () => {
        assert(grantedNow === true, "the test host is not granted after the update");
        try {
          await waitForRegistrations(inspector, [expectedRegistration]);
        } catch (error) {
          throw new Error(`${error.message}${serviceWorkerSeen ? "" : " (no extension service worker was seen: the update may not have dispatched runtime.onInstalled)"}`);
        }
        const [registration] = await registrationsOf(inspector);
        for (const file of REMOVED_FILES) {
          assert(!registration.js.includes(file), `registration still lists ${file}`);
        }
        const stored = Object.values(await storedRules(inspector));
        assert(stored.length === 1 && Object.keys(rule).every((key) => stored[0][key] === rule[key]),
          `stored rule changed to ${JSON.stringify(stored)}`);
      });
    } else {
      await checks.step("update leaves the site ungranted and creates no candidate registration", async () => {
        assert(grantedNow === false, "the test host is unexpectedly granted after the update");
        const registrations = await registrationsOf(inspector);
        assert(!registrations.some((registration) => registration.id === expectedRegistration.id &&
          same([registration], [expectedRegistration])),
        `candidate registered an ungranted site: ${JSON.stringify(registrations)}`);
        console.log(`    registrations after the update: ${JSON.stringify(registrations.map((registration) => registration.id))}`);
      });
    }

    // --- First contact: page load and popup, in the requested order -----------------
    const assertConvertedPage = async (label) => {
      await assertPageText(page, kind.text, label);
      if (kind.absent.length) {
        const text = await bodyText(page);
        assert(!kind.absent.some((needle) => text.includes(needle)), `${label}: unexpected text "${text.replace(/\s+/g, " ")}"`);
      }
      const world = await inspectWorld(inspector, pageUrl);
      assert(Object.keys(kind.world).every((key) => world[key] === kind.world[key]),
        `${label}: content-script world is ${JSON.stringify(world)}, expected ${JSON.stringify(kind.world)}`);
      await assertHighlights(page, label, { styled: kind.styled, words: kind.words });
    };
    const assertOriginalPage = async (label) => {
      await sleep(SETTLE_MS);
      const text = await bodyText(page);
      assert(text === original, `${label}: page changed to "${text.replace(/\s+/g, " ")}"`);
      await assertHighlights(page, label, { styled: false, words: [] });
    };
    const assertGrantedPopup = async () => {
      // The registration must survive the popup's own re-registration.
      await waitForRegistrations(inspector, [expectedRegistration], 10000);
      const form = await popup.evaluate(`({
        remembered: document.querySelector('#remember-site').checked,
        script: document.querySelector("input[name='targetScript']:checked")?.value,
        dialect: document.querySelector("input[name='targetDialect']:checked")?.value,
        highlight: document.querySelector('#highlight-dialect').checked
      })`);
      assert(form.remembered && form.script === rule.targetScript && form.dialect === rule.targetDialect &&
        form.highlight === rule.highlightDialectChanges, `popup form is ${JSON.stringify(form)}, expected the remembered rule`);
    };
    const assertForgottenByPopup = async () => {
      await waitForPopupStatus(popup, "tabOriginal", "popup with a stale rule and no grant");
      await popupIdle(popup);
      assert(await popup.evaluate("document.querySelector('#remember-site').checked") === false,
        "popup shows the ungranted site as remembered");
      const rules = Object.keys(await storedRules(popup));
      assert(rules.length === 0, `stale rule was not forgotten: ${JSON.stringify(rules)}`);
      const registrations = await registrationsOf(popup);
      assert(registrations.length === 0, `stale registration remains: ${JSON.stringify(registrations)}`);
    };

    const pageStage = async () => {
      if (grant === "granted") {
        await checks.step("first page load applies the remembered rule without opening the popup", async () => {
          await reloadPage(page, pageUrl);
          await assertConvertedPage("first load after the update");
        });
      } else {
        await checks.step("first page load stays untouched (no grant, no auto-apply)", async () => {
          await reloadPage(page, pageUrl);
          await assertOriginalPage("first load after the update");
        });
      }
    };
    const popupStage = async () => {
      if (grant === "granted") {
        if (order === "page-first") {
          await checks.step("popup after the converted load shows the remembered rule on an already-applied tab", async () => {
            popup = await openPopup(browser, extension, page);
            await waitForPopupStatus(popup, "tabConfigured", "popup on an applied tab");
            await assertGrantedPopup();
          });
        } else {
          // Contract: the update restores the registration for the NEXT navigation.
          // The already-open document predates the update (its old controller, CSS
          // and page-local Restore state are not ours to rewrite), so nothing is
          // asserted about its text, computed styles or the popup's form fields.
          await checks.step("popup before any page load is functional: no error, Remember stays checked, rule and registration persist", async () => {
            popup = await openPopup(browser, extension, page);
            await waitForPopupSettled(popup, "popup on the pre-update document");
            const state = await popup.evaluate(`({
              remembered: document.querySelector('#remember-site').checked,
              restoreEnabled: !document.querySelector('#restore').disabled,
              statusClass: document.querySelector('#status').className
            })`);
            assert(state.remembered, "popup shows the granted, remembered site as not remembered");
            assert(state.restoreEnabled && !state.statusClass.includes("error"),
              `popup is not functional: ${JSON.stringify(state)}; status: "${await popupStatus(popup)}"`);
            const stored = Object.values(await storedRules(popup));
            assert(stored.length === 1 && Object.keys(rule).every((key) => stored[0][key] === rule[key]),
              `stored rule changed to ${JSON.stringify(stored)}`);
            await waitForRegistrations(popup, [expectedRegistration], 10000);
          });
          await checks.step("first new document after the popup applies the remembered rule (text, CSS, world)", async () => {
            await popup.close();
            popup = null;
            await reloadPage(page, pageUrl);
            await assertConvertedPage("first new document after the popup");
          });
        }
      } else {
        await checks.step("popup forgets the stale rule and registration without requesting access", async () => {
          popup = await openPopup(browser, extension, page);
          await assertForgottenByPopup();
        });
        if (order === "popup-first") {
          await checks.step("page load after the popup stays untouched", async () => {
            await popup.close();
            popup = null;
            await reloadPage(page, pageUrl);
            await assertOriginalPage("page load after the popup");
          });
        } else {
          await checks.step("a later page load stays untouched", async () => {
            await reloadPage(page, pageUrl);
            await assertOriginalPage("page load after the popup");
          });
        }
      }
    };

    if (order === "page-first") {
      await pageStage();
      await popupStage();
    } else {
      await popupStage();
    }
  } catch (error) {
    if (!(error instanceof StopScenario)) {
      checks.rows.push({ name: "unexpected error", pass: false, detail: String(error.stack || error.message).split("\n").slice(0, 3).join(" | ") });
    }
  } finally {
    if (browser) await browser.close();
    fs.rmSync(live, { recursive: true, force: true });
  }
}

// --- Main ---------------------------------------------------------------------------

const browserFlag = argValue("browser", "all");
assert(["all", ...Object.keys(BROWSERS)].includes(browserFlag), `--browser must be chrome, edge or all (got "${browserFlag}")`);
const only = argValue("only", "");
const baselineRef = argValue("baseline-ref", "v1.0.0");
const headless = !process.argv.includes("--headed");

const selected = (browserFlag === "all" ? Object.keys(BROWSERS) : [browserFlag]).filter((name) => {
  if (BROWSERS[name].find()) return true;
  console.log(`SKIP ${name}: binary not found (set PREPISI_${name.toUpperCase()} to its path).`);
  return false;
});
if (selected.length === 0) {
  console.error("FAILURE: no Chromium-family browser found (install Chrome/Chromium or Edge, or set PREPISI_CHROME / PREPISI_EDGE).");
  process.exit(1);
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepisi-upgrade-"));
const server = await startStaticServer(root);
const reports = [];
try {
  console.log(`Building baseline ${baselineRef} and the candidate into ${workDir} ...`);
  const baselineRoot = buildBaseline(baselineRef, workDir);
  const candidateRoot = buildCandidate(workDir);

  for (const browserName of selected) {
    const { target, label } = BROWSERS[browserName];
    const baseline = loadBuild(baselineRoot, target);
    const candidate = loadBuild(candidateRoot, target);
    assert(baseline.version !== candidate.version, `baseline and candidate are both ${candidate.version}`);
    console.log(`\n--- ${label}: ${baseline.version} -> ${candidate.version} (${target} build) ---`);

    for (const kindName of Object.keys(KINDS)) {
      for (const grant of GRANTS) {
        for (const order of ORDERS) {
          const title = `${browserName} ${kindName}/${grant}/${order}`;
          if (only && !title.includes(only)) continue;
          console.log(`\n* ${title}`);
          const checks = new Checks(title);
          await runScenario({ browserName, kindName, grant, order, baseline, candidate, server, workDir, headless }, checks);
          reports.push(checks);
        }
      }
    }
  }
} finally {
  await server.close();
  fs.rmSync(workDir, { recursive: true, force: true });
}

let failed = reports.length === 0;
for (const checks of reports) {
  console.log(`\n=== Upgrade: ${checks.title}${checks.version ? ` (${checks.version})` : ""} ===`);
  for (const row of checks.rows) {
    console.log(`[${row.pass ? "PASS" : "FAIL"}] ${row.name}${row.detail ? `\n       ${row.detail}` : ""}`);
  }
  if (checks.failed || checks.rows.length === 0) failed = true;
}
if (failed) {
  console.error("\nFAILURE: in-place upgrade check failed.");
  process.exit(1);
}
console.log(`\nSUCCESS: in-place upgrade check passed (${reports.length} scenarios in ${selected.join(" and ")}).`);
