"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const persistence = require("../src/site-persistence.js");
const source = fs.readFileSync(path.join(root, "src/firefox-background.js"), "utf8");

function backgroundWithRules(rules) {
  const calls = { css: [], scripts: [], diagnostics: [], storageSets: [] };
  let listener;
  let filter;
  const page = vm.createContext({});
  const context = vm.createContext({
    PrepisiSitePersistence: persistence,
    PrepisiFirefoxDiagnostics: {
      INSTALL_KEY: "firefoxInstallTemporary",
      record: async (stage, details) => calls.diagnostics.push({ stage, details })
    },
    PrepisiWebExt: {
      runtime: {
        onInstalled: { addListener() {} }
      },
      webNavigation: {
        onCompleted: {
          addListener(callback, suppliedFilter) {
            listener = callback;
            filter = suppliedFilter;
          }
        }
      },
      storage: { local: {
        get: async () => ({
          siteRules: rules,
          customProtectedTerms: [],
          respectForeignLanguageSpans: true
        }),
        set: async (details) => calls.storageSets.push(details)
      } },
      permissions: { contains: async () => true },
      scripting: {
        insertCSS: async (details) => calls.css.push(details),
        executeScript: async ({ func, args, ...details }) => {
          if (func) {
            const run = vm.runInContext(`(${func.toString()})`, page);
            return [{ result: run(...args) }];
          }
          calls.scripts.push(details);
          return [{ result: { stage: "auto-apply-complete", changedTextNodes: 3 } }];
        }
      }
    }
  });
  context.globalThis = context;
  vm.runInContext(source, context);
  return { calls, listener, filter };
}

test("Firefox MV3 event page registers a top-level navigation listener", () => {
  const background = backgroundWithRules({});
  assert.equal(typeof background.listener, "function");
  assert.deepEqual(JSON.parse(JSON.stringify(background.filter)), {
    url: [{ schemes: ["http", "https"] }]
  });
});

test("Firefox MV3 event page injects ordered scripts only for a remembered rule", async () => {
  const remembered = backgroundWithRules({
    "rts.rs": { targetScript: "cyrillic", targetDialect: "original", highlightDialectChanges: true }
  });
  await remembered.listener({
    tabId: 7, frameId: 0, url: "https://www.rts.rs/lat/vesti.html"
  });
  assert.deepEqual(remembered.calls.css, []);
  assert.deepEqual(JSON.parse(JSON.stringify(remembered.calls.scripts[0].files)),
    Array.from(persistence.BASE_CONTENT_SCRIPTS));
  assert.deepEqual(remembered.calls.diagnostics.map((entry) => entry.stage), [
    "background-start", "navigation-completed", "permission-checked", "scripts-executed"
  ]);
  assert.equal(remembered.calls.diagnostics.at(-1).details.result, "changed:3");

  const forgotten = backgroundWithRules({});
  await forgotten.listener({
    tabId: 8, frameId: 0, url: "https://www.rts.rs/lat/druga.html"
  });
  await forgotten.listener({
    tabId: 8, frameId: 2, url: "https://www.rts.rs/lat/iframe.html"
  });
  assert.deepEqual(forgotten.calls.css, []);
  assert.deepEqual(forgotten.calls.scripts, []);
  assert.deepEqual(forgotten.calls.diagnostics.map((entry) => entry.stage), [
    "background-start", "navigation-completed", "rule-missing"
  ]);
});

test("Firefox inserts CSS once per document and only for an opted-in dialect", async () => {
  const navigation = { tabId: 7, frameId: 0, url: "https://www.rts.rs/lat/vesti.html" };
  for (const highlightDialectChanges of [false, true]) {
    const background = backgroundWithRules({
      "rts.rs": { targetDialect: "ijekavian", highlightDialectChanges }
    });
    await background.listener(navigation);
    await background.listener(navigation);
    const css = JSON.parse(JSON.stringify(background.calls.css));
    assert.deepEqual(css, highlightDialectChanges
      ? [{ target: { tabId: 7 }, files: ["/src/highlight.css"] }] : []);
    assert.equal(background.calls.diagnostics.filter(({ stage }) => stage === "css-inserted").length,
      Number(highlightDialectChanges));
  }
});

test("Firefox event page picks the file list from the stored rule at injection time", async () => {
  const files = async (rule) => {
    const background = backgroundWithRules({ "rts.rs": rule });
    await background.listener({ tabId: 3, frameId: 0, url: "https://www.rts.rs/lat/vesti.html" });
    return JSON.parse(JSON.stringify(background.calls.scripts[0].files));
  };
  const dialectFiles = ["src/generated/dialect-packed.js", "src/dialect-data.js"];
  const scriptOnly = await files({ targetScript: "latin", targetDialect: "original" });
  const ijekavian = await files({ targetScript: "latin", targetDialect: "ijekavian" });
  for (const file of dialectFiles) {
    assert.equal(scriptOnly.includes(file), false, file);
    assert.ok(ijekavian.indexOf(file) > -1 && ijekavian.indexOf(file) < ijekavian.indexOf("src/converter.js"), file);
  }
  assert.deepEqual(ijekavian, persistence.contentScriptsFor({ targetDialect: "ijekavian" }));
  assert.deepEqual(scriptOnly, Array.from(persistence.BASE_CONTENT_SCRIPTS));
});
