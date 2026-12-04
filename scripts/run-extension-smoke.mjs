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
// Automation compromises (headless cannot press the toolbar button):
//   * Chrome: the build only has optional host permissions, so the popup could
//     not touch the page. CDP `Extensions.triggerAction` clicks the toolbar
//     action on the test tab, which grants `activeTab` exactly as a real click.
//   * Firefox: BiDi has no toolbar click, but the Firefox build ships host
//     permissions for curated portals, so the test page is served from
//     http://n1info.rs:<port>/ (the name resolves to 127.0.0.1 through the
//     profile pref network.dns.localDomains; the port is ignored by match patterns).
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
    await click(popup, "input[name=targetScript][value=cyrillic]");
  };
  const restoreViaPopup = async (label) => {
    await click(popup, "#restore");
    await waitForPage(`document.body.innerText === ${JSON.stringify(original)}`, label);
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
  } catch (error) {
    checks.rows.push({ name: "unexpected error", pass: false, detail: String(error.stack || error.message).split("\n").slice(0, 3).join(" | ") });
  } finally {
    if (browser) await browser.close();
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
