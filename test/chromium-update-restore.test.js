"use strict";

// Unit model of the Chromium/Edge service worker's runtime.onInstalled handler.
// scripts/run-chromium-upgrade.mjs drives the real browsers; this file pins the
// handler's decisions with fake extension APIs, so it also runs where no browser
// is installed (and exercises branches a browser cannot reach deterministically,
// such as one site failing while others restore).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");
const persistence = require("../src/site-persistence.js");
const WORKER_SOURCE = fs.readFileSync(path.join(srcDir, "chromium-background.js"), "utf8");
// Raw data files that 1.0.0 registered and 1.1.0 no longer packages.
const REMOVED_FILES = ["src/generated/comtext-pairs.js", "src/generated/lexicon-pairs.js"];

const SCRIPT_RULE = { targetScript: "cyrillic", targetDialect: "original", highlightDialectChanges: false };
const DIALECT_RULE = { targetScript: "latin", targetDialect: "ijekavian", highlightDialectChanges: true };

const json = (value) => JSON.parse(JSON.stringify(value));
const siteFor = (host) => persistence.descriptorForUrl(`https://${host}/`);

// Loads src/chromium-background.js with its real importScripts() dependencies
// into a fresh context and returns the registered onInstalled listener.
function loadWorker({ rules, granted = () => true, unregister, register }) {
  const calls = { contains: [], unregister: [], register: [], request: 0, storageSets: 0 };
  let listener = null;
  const chrome = {
    runtime: { onInstalled: { addListener(fn) { listener = fn; } } },
    storage: {
      local: {
        get: async () => ({ siteRules: rules }),
        set: async () => { calls.storageSets += 1; }
      }
    },
    permissions: {
      contains: async ({ origins }) => {
        calls.contains.push(Array.from(origins));
        return granted(Array.from(origins));
      },
      request: async () => { calls.request += 1; return true; }
    },
    scripting: {
      unregisterContentScripts: async ({ ids }) => {
        calls.unregister.push(...ids);
        if (unregister) await unregister(ids);
      },
      registerContentScripts: async (scripts) => {
        if (register) await register(scripts);
        calls.register.push(...json(scripts));
      }
    }
  };
  const context = vm.createContext({ chrome, URL });
  context.importScripts = (...files) => {
    for (const file of files) {
      vm.runInContext(fs.readFileSync(path.join(srcDir, file), "utf8"), context, { filename: file });
    }
  };
  vm.runInContext(WORKER_SOURCE, context, { filename: "src/chromium-background.js" });
  assert.equal(typeof listener, "function", "the worker registers an onInstalled listener");
  return { calls, fire: (details) => listener(details) };
}

test("only an extension update restores registrations", async () => {
  for (const details of [
    { reason: "install" },
    { reason: "chrome_update" },
    { reason: "shared_module_update" },
    undefined
  ]) {
    const worker = loadWorker({ rules: { "example.com": SCRIPT_RULE } });
    await worker.fire(details);
    assert.deepEqual(worker.calls.register, [], `no registration for ${JSON.stringify(details)}`);
    assert.deepEqual(worker.calls.unregister, []);
  }
});

test("an update rebuilds script-only and dialect+highlight registrations from the stored rules", async () => {
  const rules = { "example.com": SCRIPT_RULE, "example.org": DIALECT_RULE };
  const worker = loadWorker({ rules });
  await worker.fire({ reason: "update", previousVersion: "1.0.0" });

  assert.deepEqual(worker.calls.register, [
    json(persistence.registrationFor(siteFor("example.com"), SCRIPT_RULE)),
    json(persistence.registrationFor(siteFor("example.org"), DIALECT_RULE))
  ]);
  const [script, dialect] = worker.calls.register;
  assert.equal(script.js.includes("src/dialect-data.js"), false);
  assert.equal(script.css, undefined);
  assert.equal(dialect.js.includes("src/generated/dialect-packed.js"), true);
  assert.deepEqual(dialect.css, ["src/highlight.css"]);
  for (const registration of worker.calls.register) {
    for (const file of [...registration.js, ...(registration.css || [])]) {
      assert.equal(REMOVED_FILES.includes(file), false, `${file} is no longer packaged`);
      assert.equal(fs.existsSync(path.join(root, file)), true, `${file} exists in the extension`);
    }
  }
  assert.equal(worker.calls.request, 0, "the worker never asks for a permission");
  assert.equal(worker.calls.storageSets, 0, "the worker never rewrites stored rules");
});

test("a revoked or absent grant is neither registered nor requested again", async () => {
  const rules = { "granted.example": SCRIPT_RULE, "absent.example": DIALECT_RULE };
  const worker = loadWorker({
    rules,
    granted: (origins) => origins.every((origin) => origin.includes("granted.example"))
  });
  await worker.fire({ reason: "update" });

  assert.deepEqual(worker.calls.register.map((registration) => registration.id), [
    siteFor("granted.example").id
  ]);
  assert.equal(worker.calls.unregister.includes(siteFor("absent.example").id), false);
  assert.equal(worker.calls.request, 0);
  assert.equal(worker.calls.storageSets, 0);
});

test("a site that fails to restore does not block the others", async () => {
  const failing = siteFor("failing.example");
  const rules = { "failing.example": SCRIPT_RULE, "healthy.example": DIALECT_RULE };
  const worker = loadWorker({
    rules,
    register: async ([registration]) => {
      if (registration.id === failing.id) throw new Error("Duplicate script ID");
    }
  });
  await worker.fire({ reason: "update" });
  assert.deepEqual(worker.calls.register.map((registration) => registration.id), [
    siteFor("healthy.example").id
  ]);

  const permissionFailure = loadWorker({
    rules,
    granted: (origins) => {
      if (origins.some((origin) => origin.includes("failing.example"))) throw new Error("permission lookup failed");
      return true;
    }
  });
  await permissionFailure.fire({ reason: "update" });
  assert.deepEqual(permissionFailure.calls.register.map((registration) => registration.id), [
    siteFor("healthy.example").id
  ]);
});

test("a registration that does not exist yet does not stop the new registration", async () => {
  const site = siteFor("example.com");
  const worker = loadWorker({
    rules: { "example.com": DIALECT_RULE },
    unregister: async () => { throw new Error("Nonexistent script ID"); }
  });
  await worker.fire({ reason: "update" });
  assert.deepEqual(worker.calls.unregister, Array.from(site.registrationIds));
  assert.equal(worker.calls.register.length, 1);
});

test("curated aliases restore once; malformed keys and rules are ignored", async () => {
  const portal = siteFor("rts.rs");
  const rules = {
    "rts.rs": SCRIPT_RULE,
    "www.rts.rs": DIALECT_RULE,
    "Example.COM": SCRIPT_RULE,
    "example.com/path": SCRIPT_RULE,
    "example.com:8080": SCRIPT_RULE,
    "": SCRIPT_RULE,
    "empty.example": null,
    "string.example": "cyrillic"
  };
  const worker = loadWorker({ rules });
  await worker.fire({ reason: "update" });

  assert.equal(worker.calls.register.length, 1, "alias keys of one portal register once");
  assert.equal(worker.calls.register[0].id, portal.id);
  assert.deepEqual(worker.calls.register[0].matches, Array.from(portal.matches));
  assert.deepEqual(worker.calls.contains, [Array.from(portal.matches)]);

  for (const malformed of [undefined, null, [], "rules", 7]) {
    const empty = loadWorker({ rules: malformed });
    await empty.fire({ reason: "update" });
    assert.deepEqual(empty.calls.register, []);
  }
});
