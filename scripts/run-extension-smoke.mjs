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
// (build/firefox), including the capitals toggle and dialect highlighting
// (--browser=chrome|firefox|all, default all; --skip-build reuses build/).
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
// Chrome's registered content scripts (including CSS) are read back with
// `scripting.getRegisteredContentScripts`. The page checks highlight ranges
// and the computed author style separately: even an empty highlight can have CSS.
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
const HIGHLIGHT_FILE = "src/highlight.css";
const HIGHLIGHT_NAME = "prepisi-dialect-change";
const HIGHLIGHT_BACKGROUND = "rgba(255, 215, 64, 0.48)";
const UNSTYLED_BACKGROUND = "rgba(0, 0, 0, 0)";
const CYRILLIC_HIGHLIGHTS = ["Пјесник", "свјетлост"];
const LATIN_HIGHLIGHTS = ["Pjesnik", "svjetlost"];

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
  const waitForPage = async (condition, label, timeout = 10000) => {
    try {
      await page.waitFor(condition, { timeout });
    } catch (error) {
      throw new Error(`${label}: page never reached the expected state; popup status: "${await popupStatus()}"; page: "${(await bodyText(page)).replace(/\s+/g, " ")}"`);
    }
  };
  const pageHas = (needles) => needles.map((needle) => `document.body.innerText.includes(${JSON.stringify(needle)})`).join(" && ");
  // Controls are disabled while the popup applies a choice and saves a site rule.
  const popupIdle = () => popup.waitFor("!document.querySelector('#restore').disabled", { timeout: 10000 });
  const clickAndWait = async (selector) => {
    await popupIdle();
    await click(popup, selector);
    await popupIdle();
  };
  const choose = (group, value) => clickAndWait(`input[name=${group}][value=${value}]`);
  const highlightChecked = () => popup.evaluate("document.querySelector('#highlight-dialect').checked");
  const setHighlight = async (checked) => {
    await popupIdle();
    if ((await highlightChecked()) !== checked) await clickAndWait("#highlight-dialect");
    assert((await highlightChecked()) === checked, `highlight checkbox did not switch to ${checked}`);
  };
  const assertHighlights = async (label, { styled, words = [] }) => {
    const actual = await page.evaluate(`(() => {
      const name = ${JSON.stringify(HIGHLIGHT_NAME)};
      const root = document.documentElement;
      // The fixture defines a separate highlight, so unsupported CSSOM is
      // distinguishable from a missing extension stylesheet.
      const canReadStyle = getComputedStyle(root, "::highlight(prepisi-smoke-probe)").backgroundColor === "rgb(1, 2, 3)";
      return {
        background: canReadStyle ? getComputedStyle(root, "::highlight(" + name + ")").backgroundColor : null,
        ranges: CSS.highlights ? Array.from(CSS.highlights.get(name) || [], (range) => range.toString()) : null
      };
    })()`);
    if (styled !== undefined && actual.background !== null) {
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
  const waitForRule = (dialect, script, highlight) => popup.waitFor(
    `${target.api}.storage.local.get({ siteRules: {} }).then((value) => Object.values(value.siteRules)
      .some((rule) => rule.targetDialect === ${JSON.stringify(dialect)} && rule.targetScript === ${JSON.stringify(script)}
        && rule.highlightDialectChanges === ${highlight}))`,
    { timeout: 10000 }
  );
  const assertRemembered = async (dialect, script, highlight) => {
    await waitForRule(dialect, script, highlight).catch(async () => {
      throw new Error(`expected ${script}/${dialect} rule with highlights ${highlight}; popup status: "${await popupStatus()}"`);
    });
    await popupIdle();
    const rules = await storedRules();
    assert(rules.length === 1, `expected one stored rule, got ${JSON.stringify(rules)}`);
    if (target.api !== "chrome") return;
    const registrations = await popup.evaluate("chrome.scripting.getRegisteredContentScripts()");
    assert(registrations.length === 1, `expected one registered script, got ${JSON.stringify(registrations)}`);
    const { js, css = [] } = registrations[0];
    assert(js.includes("src/converter.js"), `site registration lacks the converter: ${js.join(", ")}`);
    for (const file of DIALECT_FILES) {
      assert(js.includes(file) === (dialect !== "original"), `unexpected ${file} registration for ${dialect}: ${js.join(", ")}`);
    }
    const expectedCss = highlight && dialect !== "original" ? [HIGHLIGHT_FILE] : [];
    assert(JSON.stringify(css) === JSON.stringify(expectedCss), `registered CSS ${JSON.stringify(css)}, expected ${JSON.stringify(expectedCss)}`);
  };
  const reloadTest = async () => {
    const previousDocument = await page.evaluate("performance.timeOrigin");
    await page.navigate(pageUrl);
    // The URL and even the converted text can match the old document.
    await page.waitFor(`performance.timeOrigin !== ${previousDocument} && document.readyState === "complete"`);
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
      await choose("targetScript", "cyrillic");
      await waitForPage(pageHas(EXPECTED_CAPITALS_ON), "capitals on");
      assertIncludes(await bodyText(page), EXPECTED_CAPITALS_ON, "capitals on");
    });
    await checks.step("popup: Chris Rock and the https URL stay unchanged", async () => {
      assertIncludes(await bodyText(page), PROTECTED, "protected text");
    });
    await checks.step("script-only Cyrillic: no dialect files, highlight CSS or ranges even with highlighting enabled", async () => {
      assertIncludes(await bodyText(page), SCRIPT_ONLY_CYRILLIC, "script-only Cyrillic");
      await assertWorld(WORLD_WITHOUT_DIALECT, "script-only Cyrillic");
      await assertHighlights("script-only, highlight off", { styled: false });
      await setHighlight(true);
      await assertHighlights("script-only, highlight on", { styled: false });
      await setHighlight(false);
    });
    await checks.step("popup: switching to Ijekavian loads the dialect files and uses the full table (свјетлост, Пјесник)", async () => {
      await choose("targetDialect", "ijekavian");
      await waitForPage(pageHas(["Пјесник", "свјетлост"]), "Ijekavian");
      assertIncludes(await bodyText(page), [...IJEKAVIAN_CYRILLIC, ...EXPECTED_CAPITALS_ON], "Cyrillic Ijekavian");
      await assertWorld(WORLD_WITH_DIALECT, "after Ijekavian");
      await assertHighlights("Ijekavian with highlights off", { styled: false });
    });
    await checks.step("popup: dialect highlight CSS and ranges follow off/on without leaving a stale manual stylesheet", async () => {
      await setHighlight(true);
      await assertHighlights("highlighted Cyrillic Ijekavian", { styled: true, words: CYRILLIC_HIGHLIGHTS });
      // Reapply another mode while highlighting is still on, before testing cleanup.
      await choose("targetScript", "latin");
      await assertHighlights("highlighted Latin Ijekavian", { styled: true, words: LATIN_HIGHLIGHTS });
      await setHighlight(false);
      assertIncludes(await bodyText(page), IJEKAVIAN_LATIN, "highlight disabled, dialect still active");
      await assertHighlights("manual highlight disabled", { styled: false });
      await setHighlight(true);
      await assertHighlights("manual highlight re-enabled", { styled: true, words: LATIN_HIGHLIGHTS });
    });
    await checks.step("popup: Restore returns the exact original, clears ranges and removes manual CSS", async () => {
      await restoreViaPopup("restore after Ijekavian");
      await assertHighlights("restored manual page", { styled: false });
      assert(await highlightChecked(), "Restore reset the highlight preference");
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
      await choose("targetScript", "cyrillic");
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
    await checks.step("remember Latin + Ijekavian with highlights: stored and applied; Chrome registers dialect files and CSS", async () => {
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
      await setHighlight(true);
      await waitForPage(pageHas(IJEKAVIAN_LATIN), "Latin Ijekavian");
      // The remember toggle's change handler calls permissions.request, which
      // Firefox only allows from trusted input; Chrome accepts the script click.
      if (popup.trustedClick) await popup.trustedClick("#remember-site");
      else await click(popup, "#remember-site");
      await assertRemembered("ijekavian", "latin", true);
      await assertHighlights("remembered rule on the current page", { styled: true, words: LATIN_HIGHLIGHTS });
    });
    await checks.step("remembered highlighted Ijekavian auto-applies with the full table, CSS and ranges on reload", async () => {
      await reloadTest();
      await waitForPage(pageHas(IJEKAVIAN_LATIN), "reload with highlighted Ijekavian rule", 15000);
      await assertWorld(WORLD_WITH_DIALECT, "reload with highlighted Ijekavian rule");
      await assertHighlights("reload with highlighted Ijekavian rule", { styled: true, words: LATIN_HIGHLIGHTS });
    });
    await checks.step("remembered highlights off/on update Chrome's future registration and the live document's ranges", async () => {
      for (const enabled of [false, true, false]) {
        await setHighlight(enabled);
        await assertRemembered("ijekavian", "latin", enabled);
        // Unregistering CSS affects future documents. The registered sheet can
        // still be present in the live Chromium document even with no ranges.
        await assertHighlights(`remembered live document, highlight ${enabled}`, {
          styled: enabled ? true : target.api === "chrome" ? undefined : false,
          words: enabled ? LATIN_HIGHLIGHTS : []
        });
      }
    });
    await checks.step("remembered dialect still auto-applies after reload with highlights off, without author CSS or ranges", async () => {
      await reloadTest();
      await waitForPage(pageHas(IJEKAVIAN_LATIN), "reload with unhighlighted Ijekavian rule", 15000);
      await assertWorld(WORLD_WITH_DIALECT, "reload with unhighlighted Ijekavian rule");
      await assertHighlights("reload with unhighlighted Ijekavian rule", { styled: false });
    });
    await checks.step("remembered script-only Cyrillic clears CSS and ranges; Chrome stops registering dialect files and CSS", async () => {
      await setHighlight(true);
      await assertHighlights("manual highlight after unhighlighted navigation", { styled: true, words: LATIN_HIGHLIGHTS });
      await choose("targetScript", "cyrillic");
      await choose("targetDialect", "original");
      await assertRemembered("original", "cyrillic", true);
      await assertHighlights("script-only rule on the live page", { styled: false });
    });
    await checks.step("remembered script-only site auto-applies on reload without dialect files, CSS or ranges", async () => {
      await reloadTest();
      await waitForPage(pageHas(SCRIPT_ONLY_CYRILLIC), "reload with script-only rule", 15000);
      assertExcludes(await bodyText(page), CYRILLIC_HIGHLIGHTS, "reload with script-only rule");
      await assertWorld(WORLD_WITHOUT_DIALECT, "reload with script-only rule");
      await assertHighlights("reload with script-only rule", { styled: false });
      await popupIdle();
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
