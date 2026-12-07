import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  forEachBrowser,
  launchBrowser,
  parseBrowserFlag,
  startStaticServer
} from "./lib/browser-drivers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

// Smoke test of the REAL, built extension in Chrome (build/chromium) and Firefox
// (build/firefox), including the capitals toggle (--browser=chrome|firefox|all,
// default all; --skip-build reuses the existing build/ directories).
//
// The extension is installed unpacked and driven through its own pages:
//   * the options page (chrome-extension:// / moz-extension://): the capitals
//     checkbox is read, unchecked and saved with the page's own Save button;
//   * the popup page, opened in a BACKGROUND tab so that the test page stays the
//     active tab and the popup's `tabs.query({ active, currentWindow })` targets
//     it. Its radio buttons and Restore button are clicked, so the popup's own
//     injection + `__PREPISI__.apply` code path runs unmodified.
//
// Injection flow (script-only tabs and rules load no dialect files, dialect
// choices do): the content-script world of the test tab is inspected with the
// popup page's own `scripting.executeScript`, the same API the popup uses, and
// Chrome's registered content scripts are read back with
// `scripting.getRegisteredContentScripts`.
//
// Automation compromises (headless cannot press the toolbar button):
//   * Chrome: the build only has optional host permissions, so the popup could
//     not touch the page. CDP `Extensions.triggerAction` clicks the toolbar
//     action on the test tab, which grants `activeTab` exactly as a real click.
//   * Firefox: BiDi has no toolbar click, but the Firefox build ships host
//     permissions for curated portals, so the test page is served from
//     http://n1info.rs:<port>/ (the name resolves to 127.0.0.1 through the
//     profile pref network.dns.localDomains; the port is ignored by match patterns).
//   * Chrome remembered-site steps: headless Chrome cannot answer the optional
//     host permission prompt, so those steps run a temp copy of the build whose
//     manifest already lists the test host in host_permissions (separate
//     extension id; code under test unchanged).
//   * Firefox remembered-site steps: the popup's "Remember" toggle calls
//     permissions.request, which needs trusted input, so it is clicked with
//     WebDriver pointer actions instead of element.click().
//   * Firefox only: the moz-extension:// UUID is read from the profile's prefs.js,
//     and navigating to extension pages needs MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1.

const TARGETS = {
  chrome: {
    buildTarget: "chromium",
    pageHost: "127.0.0.1",
    api: "chrome",
    launch: {}
  },
  firefox: {
    buildTarget: "firefox",
    pageHost: "n1info.rs",
    api: "browser",
    launch: { prefs: { "network.dns.localDomains": "n1info.rs" } }
  }
};

const EXPECTED_CAPITALS_ON = ["Вашингтон", "Брисел", "Вашингтону", "самит", "Москва", "џез"];
const PROTECTED = ["Chris Rock", "https://example.com/vijesti/summit"];
// Ekavian words only the full reviewed table converts (the converter's built-in
// fallback leaves them alone): svetlost -> svjetlost, pesnik -> pjesnik.
const SCRIPT_ONLY_CYRILLIC = ["Песник је описао светлост."];
const IJEKAVIAN_CYRILLIC = ["Пјесник је описао свјетлост."];
const IJEKAVIAN_LATIN = ["Pjesnik je opisao svjetlost."];
const DIALECT_FILES = ["src/generated/dialect-packed.js", "src/dialect-data.js"];
const WORLD_WITHOUT_DIALECT = { packed: "undefined", data: "undefined", converter: "object" };
const WORLD_WITH_DIALECT = { packed: "object", data: "object", converter: "object" };

class Checks {
  constructor() {
    this.rows = [];
  }

  async step(name, fn) {
    try {
      await fn();
      this.rows.push({ name, pass: true, detail: "" });
    } catch (error) {
      this.rows.push({ name, pass: false, detail: String(error.message || error).split("\n")[0] });
    }
  }

  get failed() {
    return this.rows.some((row) => !row.pass);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(text, needles, label) {
  const missing = needles.filter((needle) => !text.includes(needle));
  assert(missing.length === 0, `${label}: missing ${missing.join(", ")} in "${text.replace(/\s+/g, " ")}"`);
}

function assertExcludes(text, needles, label) {
  const present = needles.filter((needle) => text.includes(needle));
  assert(present.length === 0, `${label}: unexpected ${present.join(", ")} in "${text.replace(/\s+/g, " ")}"`);
}

function build(target) {
  const result = spawnSync(process.execPath, [path.join(root, "scripts/build-extension.mjs"), target], {
    cwd: root, stdio: "inherit"
  });
  if (result.status !== 0) throw new Error(`Build failed for ${target}`);
}

async function smokeBrowser(name, server, checks) {
  const target = TARGETS[name];
  const buildDir = path.join(root, "build", target.buildTarget);
  const pageUrl = `http://${target.pageHost}:${server.port}/test/smoke-page.html`;
  const bodyText = (page) => page.evaluate("document.body.innerText");
  let browser;
  let extension;
  let page;
  let options;
  let popup;
  let rememberExtension = null;
  let hostGrantedBuild = null;
  let original = "";

  const click = (extensionPage, selector) => extensionPage.evaluate(
    `document.querySelector(${JSON.stringify(selector)}).click()`, { userGesture: true }
  );
  const popupStatus = () => popup.evaluate("document.querySelector('#status').textContent");
  // Waits for the page text to satisfy `condition` (a JS expression on the test
  // page); on timeout reports what the popup said, since it surfaces apply errors.
  const waitForPage = async (condition, label) => {
    try {
      await page.waitFor(condition, { timeout: 10000 });
    } catch (error) {
      throw new Error(`${label}: page never reached the expected state; popup status: "${await popupStatus()}"; page: "${(await bodyText(page)).replace(/\s+/g, " ")}"`);
    }
  };
  const pageHas = (needles) => needles.map((needle) => `document.body.innerText.includes(${JSON.stringify(needle)})`).join(" && ");
  const chooseCyrillic = async () => {
    await popupIdle();
    await click(popup, "input[name=targetScript][value=cyrillic]");
  };
  // Controls are disabled while the popup applies a choice and saves a site rule.
  const popupIdle = () => popup.waitFor("!document.querySelector('#restore').disabled", { timeout: 10000 });
  const choose = async (group, value) => {
    await popupIdle();
    await click(popup, `input[name=${group}][value=${value}]`);
    await popupIdle();
  };
  // Which converter inputs the test tab's content-script world holds, read with
  // the popup's own scripting API (typeof, so a missing global is not an error).
  const inspectWorld = () => popup.evaluate(`(async () => {
    const [tab] = await ${target.api}.tabs.query({ active: true, currentWindow: true });
    const [injection] = await ${target.api}.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        packed: typeof globalThis.PrepisiPackedDialect,
        data: typeof globalThis.PrepisiDialectData,
        converter: typeof globalThis.PrepisiConverter
      })
    });
    return injection.result;
  })()`);
  const assertWorld = async (expected, label) => {
    const actual = await inspectWorld();
    const same = Object.keys(expected).every((key) => actual?.[key] === expected[key]);
    assert(same, `${label}: content-script world is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  };
  const storedRules = () => popup.evaluate(
    `${target.api}.storage.local.get({ siteRules: {} }).then((value) => Object.values(value.siteRules))`
  );
  const waitForRule = (dialect, script) => popup.waitFor(
    `${target.api}.storage.local.get({ siteRules: {} }).then((value) => Object.values(value.siteRules)
      .some((rule) => rule.targetDialect === ${JSON.stringify(dialect)} && rule.targetScript === ${JSON.stringify(script)}))`,
    { timeout: 10000 }
  );
  // Chrome only: the file list of the persistent registration made for the site.
  const registeredScripts = () => popup.evaluate(
    `chrome.scripting.getRegisteredContentScripts().then((list) => list.flatMap((entry) => entry.js))`
  );
  const reloadTest = async () => {
    await page.navigate(pageUrl);
  };
  const restoreViaPopup = async (label) => {
    await popupIdle();
    await click(popup, "#restore");
    await waitForPage(`document.body.innerText === ${JSON.stringify(original)}`, label);
    await popupIdle();
  };

  try {
    browser = await launchBrowser(name, target.launch);
    checks.version = browser.version;

    await checks.step(`install ${path.relative(root, buildDir)}`, async () => {
      extension = await browser.installExtension(buildDir);
      assert(extension.id, "no extension id returned");
    });
    if (!extension) return;

    page = await browser.newPage(pageUrl);
    original = await bodyText(page);
    await checks.step("test page is served and unconverted", async () => {
      assertIncludes(original, ["Washington", "Bruxelles", "Washingtonu", "summit", "Moskva", "jazz", "Chris Rock"], "original page");
    });

    // Options page: the capitals toggle defaults to on.
    options = await browser.newPage(`${extension.origin}/src/options/options.html`, { background: true });
    await checks.step("options: 'Prilagođeni nazivi stranih glavnih gradova' checked by default", async () => {
      // `#builtins` is filled once options.js has finished loading storage.
      await options.waitFor("document.querySelector('#builtins').textContent.length > 0", { timeout: 8000 });
      const label = await options.evaluate("document.querySelector('label[for=localize-capitals] strong').textContent");
      assert(label === "Prilagođeni nazivi stranih glavnih gradova", `unexpected label "${label}"`);
      assert(await options.evaluate("document.querySelector('#localize-capitals').checked"), "checkbox is not checked");
    });

    // Popup page in a background tab so the test page remains the active tab.
    popup = await browser.newPage(`${extension.origin}/src/popup/popup.html`, { background: true });
    if (browser.triggerAction) await browser.triggerAction(extension.id, page);
    await popup.waitFor(
      "document.querySelector('#status').textContent !== PrepisiUI.translate(PrepisiUI.DEFAULT_SCRIPT, 'initialStatus')",
      { timeout: 8000 }
    ).catch(() => {});

    await checks.step("popup: Cyrillic, capitals on → Вашингтон, Брисел, Вашингтону, самит, Москва, џез", async () => {
      await chooseCyrillic();
      await waitForPage(pageHas(EXPECTED_CAPITALS_ON), "capitals on");
      assertIncludes(await bodyText(page), EXPECTED_CAPITALS_ON, "capitals on");
    });
    await checks.step("popup: Chris Rock and the https URL stay unchanged", async () => {
      assertIncludes(await bodyText(page), PROTECTED, "protected text");
    });
    await checks.step("script-only Cyrillic: no dialect files in the tab, converter loaded", async () => {
      assertIncludes(await bodyText(page), SCRIPT_ONLY_CYRILLIC, "script-only Cyrillic");
      await assertWorld(WORLD_WITHOUT_DIALECT, "script-only Cyrillic");
    });
    await checks.step("popup: switching to Ijekavian loads the dialect files and uses the full table (свјетлост, Пјесник)", async () => {
      await choose("targetDialect", "ijekavian");
      await waitForPage(pageHas(["Пјесник", "свјетлост"]), "Ijekavian");
      assertIncludes(await bodyText(page), [...IJEKAVIAN_CYRILLIC, ...EXPECTED_CAPITALS_ON], "Cyrillic Ijekavian");
      await assertWorld(WORLD_WITH_DIALECT, "after Ijekavian");
    });
    await checks.step("popup: Restore after Ijekavian returns the exact original text", async () => {
      await restoreViaPopup("restore after Ijekavian");
      assert((await bodyText(page)) === original, "restored text differs from the original");
    });
    await checks.step("popup: Restore returns the exact original text (capitals on)", async () => {
      await restoreViaPopup("restore after capitals on");
      assert((await bodyText(page)) === original, "restored text differs from the original");
    });

    // Options page: turn the capitals toggle off and save with the page's button.
    await checks.step("options: uncheck capitals toggle and Save", async () => {
      await click(options, "#localize-capitals");
      assert(!(await options.evaluate("document.querySelector('#localize-capitals').checked")), "checkbox still checked");
      await click(options, "#save");
      const stored = await options.waitFor(
        `${target.api}.storage.local.get({ localizeCapitals: true }).then((value) => value.localizeCapitals === false)`,
        { timeout: 8000 }
      );
      assert(stored === true, "localizeCapitals was not stored as false");
    });

    await checks.step("popup: Cyrillic, capitals off → Washington and Bruxelles stay Latin, самит converts", async () => {
      await chooseCyrillic();
      await waitForPage(pageHas(["самит"]), "capitals off");
      const text = await bodyText(page);
      assertIncludes(text, ["Washington", "Bruxelles", "Washingtonu", "самит", "Москва", "џез"], "capitals off");
      assertExcludes(text, ["Вашингтон", "Брисел"], "capitals off");
      assertIncludes(text, PROTECTED, "capitals off protected text");
    });
    await checks.step("popup: Restore returns the exact original text (capitals off)", async () => {
      await restoreViaPopup("restore after capitals off");
      assert((await bodyText(page)) === original, "restored text differs from the original");
    });

    // Chrome only: the same build with the test host moved into host_permissions,
    // so "Remember this site" needs no permission prompt. The injection code under
    // test is unchanged; only the manifest grant differs.
    if (target.api === "chrome") {
      await checks.step("install a copy of the build with the test host pre-granted (Chrome remembered-site runs)", async () => {
        hostGrantedBuild = fs.mkdtempSync(path.join(os.tmpdir(), "prepisi-smoke-ext-"));
        fs.cpSync(buildDir, hostGrantedBuild, { recursive: true });
        const manifestFile = path.join(hostGrantedBuild, "manifest.json");
        const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
        manifest.host_permissions = [`http://${target.pageHost}/*`, `https://${target.pageHost}/*`];
        fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
        rememberExtension = await browser.installExtension(hostGrantedBuild);
        assert(rememberExtension.id && rememberExtension.id !== extension.id, "no separate extension id returned");
      });
      if (!rememberExtension) return;
    }

    // Remembered site: the stored rule decides which files the next load gets
    // (Chrome: persistent registered content scripts; Firefox: the event page's
    // webNavigation listener).
    await checks.step("remember site with Latin + Ijekavian: stored, applied now; Chrome registers the dialect files", async () => {
      // A fresh popup for the remembering extension. Headless Chrome cannot
      // answer the optional-host-permission prompt that "Remember" raises, so
      // its copy of the build (below) already holds the test host; Firefox
      // already ships the portal host, so it reuses the same add-on.
      const remembering = rememberExtension || extension;
      await popup.close();
      popup = await browser.newPage(`${remembering.origin}/src/popup/popup.html`, { background: true });
      await popup.waitFor(
        "document.querySelector('#status').textContent !== PrepisiUI.translate(PrepisiUI.DEFAULT_SCRIPT, 'initialStatus')",
        { timeout: 8000 }
      ).catch(() => {});
      await choose("targetScript", "latin");
      await choose("targetDialect", "ijekavian");
      await waitForPage(pageHas(["Pjesnik", "svjetlost"]), "Latin Ijekavian");
      await popupIdle();
      // The remember toggle's change handler calls permissions.request, which
      // Firefox only allows from trusted input; Chrome accepts the script click.
      if (popup.trustedClick) await popup.trustedClick("#remember-site");
      else await click(popup, "#remember-site");
      await waitForRule("ijekavian", "latin").catch(async () => {
        throw new Error(`rule was not stored; popup status: "${await popupStatus()}"`);
      });
      await popupIdle();
      const rules = await storedRules();
      assert(rules.length === 1, `expected one stored rule, got ${JSON.stringify(rules)}`);
      if (target.api === "chrome") {
        const files = await registeredScripts();
        for (const file of DIALECT_FILES) assert(files.includes(file), `registration lacks ${file}: ${files.join(", ")}`);
      }
    });
    await checks.step("remembered Ijekavian site auto-applies on reload with the full table and dialect files", async () => {
      await reloadTest();
      await page.waitFor(pageHas(IJEKAVIAN_LATIN), { timeout: 15000 }).catch(async () => {
        throw new Error(`reload never applied the rule; page: "${(await bodyText(page)).replace(/\s+/g, " ")}"; popup status: "${await popupStatus()}"`);
      });
      assertIncludes(await bodyText(page), IJEKAVIAN_LATIN, "reload with Ijekavian rule");
      await assertWorld(WORLD_WITH_DIALECT, "reload with Ijekavian rule");
    });
    await checks.step("remembered rule switched to script-only Cyrillic: Chrome registration drops the dialect files", async () => {
      await choose("targetScript", "cyrillic");
      await choose("targetDialect", "original");
      await waitForRule("original", "cyrillic");
      await popupIdle();
      assert((await storedRules()).length === 1, "expected exactly one stored rule");
      if (target.api === "chrome") {
        const files = await registeredScripts();
        assert(files.includes("src/converter.js"), `site is no longer registered: ${files.join(", ")}`);
        for (const file of DIALECT_FILES) assert(!files.includes(file), `script-only registration still lists ${file}`);
      }
    });
    await checks.step("remembered script-only site auto-applies on reload and injects no dialect files", async () => {
      await reloadTest();
      await page.waitFor(pageHas(SCRIPT_ONLY_CYRILLIC), { timeout: 15000 }).catch(async () => {
        throw new Error(`reload never applied the rule; page: "${(await bodyText(page)).replace(/\s+/g, " ")}"; popup status: "${await popupStatus()}"`);
      });
      assertIncludes(await bodyText(page), SCRIPT_ONLY_CYRILLIC, "reload with script-only rule");
      assertExcludes(await bodyText(page), ["Пјесник", "свјетлост"], "reload with script-only rule");
      await assertWorld(WORLD_WITHOUT_DIALECT, "reload with script-only rule");
    });
  } catch (error) {
    checks.rows.push({ name: "unexpected error", pass: false, detail: String(error.stack || error.message).split("\n").slice(0, 3).join(" | ") });
  } finally {
    if (browser) await browser.close();
    if (hostGrantedBuild) fs.rmSync(hostGrantedBuild, { recursive: true, force: true });
  }
}

const requested = parseBrowserFlag(process.argv.slice(2));
const skipBuild = process.argv.includes("--skip-build");
const server = await startStaticServer(root);
const reports = [];
let ran = [];
try {
  if (!skipBuild) {
    for (const name of requested) build(TARGETS[name].buildTarget);
  } else {
    console.log("--skip-build: using the existing build/ directories.");
  }
  ({ ran } = await forEachBrowser(requested, async (name) => {
    console.log(`\n--- ${name} ---`);
    const checks = new Checks();
    await smokeBrowser(name, server, checks);
    reports.push({ name, checks });
  }));
} finally {
  await server.close();
}

let failed = false;
for (const { name, checks } of reports) {
  console.log(`\n=== Extension smoke: ${name}${checks.version ? ` (${checks.version})` : ""} ===`);
  for (const row of checks.rows) {
    console.log(`[${row.pass ? "PASS" : "FAIL"}] ${row.name}${row.detail ? `\n       ${row.detail}` : ""}`);
  }
  if (checks.failed || checks.rows.length === 0) failed = true;
}
if (ran.length === 0) {
  console.error("\nFAILURE: no browser binary found (install Chrome or Firefox, or set PREPISI_CHROME / PREPISI_FIREFOX).");
  process.exit(1);
}
if (failed) {
  console.error("\nFAILURE: extension smoke test failed.");
  process.exit(1);
}
console.log(`\nSUCCESS: extension smoke test passed in ${ran.join(" and ")}.`);
