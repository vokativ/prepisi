"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const persistence = require("../src/site-persistence.js");
const curated = require("../src/curated-portals.js");

test("creates a narrow HTTP/HTTPS registration for one uncurated hostname", () => {
  const site = persistence.descriptorForUrl("https://example.com/article.html");
  assert.equal(site.key, "example.com");
  assert.deepEqual(Array.from(site.matches), [
    "http://example.com/*", "https://example.com/*"
  ]);
  assert.match(site.id, /^prepisi-site-[0-9a-f]{8}$/u);
  assert.equal(persistence.descriptorForUrl("about:debugging"), null);
  assert.equal(persistence.descriptorForUrl("file:///tmp/article.html"), null);
});

test("curated portal aliases share one rule key and explicit permissions", () => {
  const apex = persistence.descriptorForUrl("https://index.hr/vijesti");
  const www = persistence.descriptorForUrl("https://www.index.hr/vijesti");
  assert.equal(apex.key, "index.hr");
  assert.equal(www.key, "index.hr");
  assert.equal(apex.curated, true);
  assert.deepEqual(Array.from(www.matches), [
    "http://index.hr/*", "https://index.hr/*",
    "http://www.index.hr/*", "https://www.index.hr/*"
  ]);
  assert.equal(www.id, apex.id);
  assert.ok(www.registrationIds.includes(www.id));
  assert.equal(new Set(www.registrationIds).size, www.registrationIds.length);
  assert.equal(persistence.ruleForSite({ "www.index.hr": { targetScript: "latin" } }, apex).targetScript,
    "latin");
});

test("an explicit non-curated descriptor remains exact-host", () => {
  const site = persistence.descriptorForUrl("https://www.index.hr/vijesti", { curated: false });
  assert.equal(site.key, "www.index.hr");
  assert.equal(site.curated, false);
  assert.deepEqual(Array.from(site.matches), [
    "http://www.index.hr/*", "https://www.index.hr/*"
  ]);
});

test("RTS paths share one finite apex and www portal family", () => {
  const homepage = persistence.descriptorForUrl("https://rts.rs/lat/");
  const article = persistence.descriptorForUrl("https://www.rts.rs/vesti/clanak.html?view=full");
  assert.equal(homepage.key, "rts.rs");
  assert.equal(article.key, "rts.rs");
  assert.deepEqual(Array.from(article.hosts), ["rts.rs", "www.rts.rs", "oko.rts.rs"]);
  assert.deepEqual(Array.from(article.matches), [
    "http://rts.rs/*", "https://rts.rs/*",
    "http://www.rts.rs/*", "https://www.rts.rs/*",
    "http://oko.rts.rs/*", "https://oko.rts.rs/*"
  ]);
  assert.equal(article.registrationIds.length, 3);

  const oko = persistence.descriptorForUrl("https://oko.rts.rs/tekst");
  assert.equal(oko.key, "rts.rs");
  assert.equal(oko.curated, true);
  assert.deepEqual(Array.from(oko.hosts), ["rts.rs", "www.rts.rs", "oko.rts.rs"]);
});

test("curated catalog is normalized, non-overlapping, and within the reviewed cap", () => {
  assert.ok(curated.portals.length >= 70);
  assert.ok(curated.portals.length <= 140);
  const ids = new Set();
  const hosts = new Set();
  for (const portal of curated.portals) {
    assert.match(portal.id, /^[a-z0-9-]+$/u);
    assert.equal(ids.has(portal.id), false, portal.id);
    ids.add(portal.id);
    assert.ok(portal.hosts.includes(portal.canonicalHost));
    for (const host of portal.hosts) {
      assert.match(host, /^(?!www\.www\.)[a-z0-9.-]+$/u);
      assert.doesNotMatch(host, /[*\/]/u);
      assert.equal(hosts.has(host), false, host);
      hosts.add(host);
      assert.equal(curated.portalForHostname(host), portal);
    }
  }
  assert.equal(curated.matchPatterns().length, hosts.size * 2);
});

test("outreach entities use exact own-site families, never social platforms", () => {
  const expected = {
    "outreach-wikimedia-rs": ["wikimedia.rs"],
    "outreach-sr-wikipedia": ["sr.wikipedia.org"],
    "outreach-hr-wikipedia": ["hr.wikipedia.org"],
    "outreach-bs-wikipedia": ["bs.wikipedia.org"],
    "outreach-classla": ["clarin.si", "www.clarin.si"],
    "outreach-sigslav": ["sigslav.cs.helsinki.fi"],
    "outreach-bsnlp": ["bsnlp.cs.helsinki.fi"],
    "outreach-ffzg-nlp": ["inf.ffzg.unizg.hr"],
    "outreach-airi": ["airi.uniri.hr", "www.airi.uniri.hr"],
    "outreach-share": ["sharefoundation.info", "www.sharefoundation.info"],
    "outreach-isj-sanu": ["www.isj.sanu.ac.rs"],
    "outreach-matica-srpska": ["maticasrpska.org.rs", "www.maticasrpska.org.rs"],
    "outreach-fcjk": ["fcjk.ac.me"],
    "outreach-cirilica": ["cirilica-beograd.rs", "www.cirilica-beograd.rs"],
    "rs-pcpress": ["pcpress.rs", "www.pcpress.rs"],
    "rs-nspm": ["nspm.rs", "www.nspm.rs"]
  };
  const outreach = curated.portals.filter((portal) => portal.tier === "outreach");
  assert.deepEqual(Object.fromEntries(outreach.map((portal) => [portal.id, Array.from(portal.hosts)])), expected);
  assert.equal(outreach.some((portal) => /(?:^|\.)(?:reddit\.com|discord\.com|groups\.google\.com|mailman\.ijs\.si)$/u.test(portal.canonicalHost)), false);
});

test("browser-verified technology sites use the inspected alias families", () => {
  const expected = {
    "rs-itnetwork": ["itnetwork.rs", "www.itnetwork.rs"],
    "rs-sajbersfera": ["sajbersfera.in.rs"],
    "rs-netokracija": ["netokracija.rs", "www.netokracija.rs"],
    "hr-ictbusiness": ["ictbusiness.info", "www.ictbusiness.info"]
  };
  for (const [id, hosts] of Object.entries(expected)) {
    const portal = curated.portals.find((candidate) => candidate.id === id);
    assert.ok(portal, id);
    assert.deepEqual(Array.from(portal.hosts), hosts);
    assert.equal(portal.tier, "core");
  }
});

test("sports and betting-linked editorial portals retain verified exact hosts", () => {
  const core = {
    "rs-sportske": ["sportske.net"],
    "rs-sportklub": ["sportklub.n1info.rs"],
    "rs-sportski-zurnal": ["zurnal.politika.rs"],
    "hr-sportklub": ["sportklub.n1info.hr"],
    "hr-sportnet": ["sportnet.hr"],
    "ba-reprezentacija": ["reprezentacija.ba"],
    "me-cgsport": ["cgsport.me"],
    "me-sportski": ["sportski.me"]
  };
  const commercial = {
    "rs-mozzart-sport": ["mozzartsport.com", "www.mozzartsport.com"],
    "rs-meridian-sport": ["meridiansport.rs"],
    "hr-germanijak": ["germanijak.hr", "www.germanijak.hr"],
    "ba-meridiansport": ["meridiansport.ba"],
    "me-meridiansport": ["meridiansport.me"]
  };
  for (const [id, hosts] of Object.entries(core)) {
    const portal = curated.portals.find((candidate) => candidate.id === id);
    assert.ok(portal, id);
    assert.deepEqual(Array.from(portal.hosts), hosts);
    assert.equal(portal.tier, "core");
  }
  for (const [id, hosts] of Object.entries(commercial)) {
    const portal = curated.portals.find((candidate) => candidate.id === id);
    assert.ok(portal, id);
    assert.deepEqual(Array.from(portal.hosts), hosts);
    assert.equal(portal.tier, "commercial");
  }
  assert.equal(curated.portalForHostname("sportklub.n1info.com"), null);
});

test("automatic content script applies only a stored rule for the current hostname", async () => {
  const calls = [];
  const context = vm.createContext({
    location: { href: "https://www.nspm.rs/new-page" },
    PrepisiSitePersistence: persistence,
    PrepisiWebExt: {
      storage: { local: { get: async () => ({
        siteRules: {
          "www.nspm.rs": {
            targetScript: "latin", targetDialect: "ijekavian", highlightDialectChanges: true
          }
        },
        customProtectedTerms: ["AfD"],
        respectForeignLanguageSpans: true
      }) } }
    },
    __PREPISI__: { apply: async (settings) => {
      calls.push(settings);
      return { changedTextNodes: 2 };
    } }
  });
  context.globalThis = context;
  const source = fs.readFileSync(path.join(root, "src", "auto-apply.js"), "utf8");
  await vm.runInContext(source, context);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{
    customProtectedTerms: ["AfD"],
    respectForeignLanguageSpans: true,
    targetScript: "latin",
    targetDialect: "ijekavian",
    highlightDialectChanges: true
  }]);
});

test("automatic content script passes localizeCapitals, defaulting to true when unset", async () => {
  async function run(stored) {
    const calls = [];
    const context = vm.createContext({
      location: { href: "https://www.nspm.rs/new-page" },
      PrepisiSitePersistence: persistence,
      PrepisiWebExt: {
        storage: { local: { get: async (defaults) => ({ ...defaults, ...stored }) } }
      },
      __PREPISI__: { apply: async (settings) => { calls.push(settings); return {}; } }
    });
    context.globalThis = context;
    const source = fs.readFileSync(path.join(root, "src", "auto-apply.js"), "utf8");
    await vm.runInContext(source, context);
    return calls[0].localizeCapitals;
  }
  const siteRules = { "www.nspm.rs": { targetScript: "cyrillic", targetDialect: "ijekavian" } };
  assert.equal(await run({ siteRules }), true);
  assert.equal(await run({ siteRules, localizeCapitals: false }), false);
});

// Content-script file lists depend on the rule: script-only sites never load
// the dialect table.
test("registered site scripts are ordered, local, persistent, and top-frame only", () => {
  const site = persistence.descriptorForUrl("https://www.index.hr/chill/article");
  for (const rule of [
    { targetScript: "cyrillic", targetDialect: "original" },
    { targetScript: "latin", targetDialect: "ijekavian" }
  ]) {
    const registration = persistence.registrationFor(site, rule);
    assert.equal(registration.persistAcrossSessions, true);
    assert.equal(registration.allFrames, undefined);
    assert.equal(registration.runAt, "document_idle");
    assert.ok(registration.js.indexOf("src/converter.js") < registration.js.indexOf("src/content.js"));
    assert.ok(registration.js.indexOf("src/content.js") < registration.js.indexOf("src/auto-apply.js"));
    for (const file of registration.js) {
      assert.equal(fs.existsSync(path.join(root, file)), true, file);
      assert.doesNotMatch(file, /^(?:https?:|\/)/u);
    }
  }
});

test("a registered dialect highlight pairs the packaged stylesheet with its marker script", () => {
  const site = persistence.descriptorForUrl("https://example.com/");
  for (const rule of [
    { targetDialect: "original", highlightDialectChanges: true },
    { highlightDialectChanges: true },
    { targetDialect: "ijekavian", highlightDialectChanges: false },
    { targetDialect: "ijekavian" }
  ]) {
    const registration = persistence.registrationFor(site, rule);
    assert.equal(registration.css, undefined);
    assert.equal(registration.js.includes("src/registered-highlight.js"), false);
  }
  const { css, js } = persistence.registrationFor(site, {
    targetDialect: "ijekavian", highlightDialectChanges: true
  });
  assert.deepEqual(css, ["src/highlight.css"]);
  assert.equal(fs.existsSync(path.join(root, css[0])), true);
  assert.ok(js.includes("src/registered-highlight.js"));
});

test("registration uses one canonical ID for every explicit alias match", () => {
  const site = persistence.descriptorForUrl("https://www.rts.rs/lat/");
  const registration = persistence.registrationFor(site, { targetDialect: "original" });
  assert.equal(registration.id, persistence.descriptorForUrl("https://rts.rs/").id);
  assert.deepEqual(registration.matches, Array.from(site.matches));
});

test("script-only rules register no dialect files; dialect rules add them before the converter", () => {
  const site = persistence.descriptorForUrl("https://example.com/");
  const dialectFiles = ["src/generated/dialect-packed.js", "src/dialect-data.js"];
  const scriptOnly = persistence.registrationFor(site, {
    targetScript: "cyrillic", targetDialect: "original"
  }).js;
  assert.deepEqual(scriptOnly, Array.from(persistence.BASE_CONTENT_SCRIPTS));
  for (const file of dialectFiles) assert.equal(scriptOnly.includes(file), false, file);
  for (const file of ["src/generated/lexicon-pairs.js", "src/generated/comtext-pairs.js"]) {
    assert.equal(scriptOnly.includes(file), false, file);
  }
  for (const dialect of ["ekavian", "ijekavian", "ikavian"]) {
    const js = persistence.registrationFor(site, { targetScript: "latin", targetDialect: dialect }).js;
    assert.deepEqual(js.filter((file) => !dialectFiles.includes(file)), scriptOnly);
    for (const file of dialectFiles) {
      assert.ok(js.indexOf(file) > -1 && js.indexOf(file) < js.indexOf("src/converter.js"), file);
    }
    assert.ok(js.indexOf("src/generated/dialect-packed.js") < js.indexOf("src/dialect-data.js"));
  }
});

test("converter resolves dialect data at use time, so files may load after it", () => {
  const context = vm.createContext({ atob });
  context.globalThis = context;
  const load = (file) => vm.runInContext(
    fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file }
  );
  load("src/generated/company-names.js");
  load("src/converter.js");
  const options = { targetScript: "latin", targetDialect: "ekavian" };
  // No dialect files yet: no throw; script conversion still works.
  assert.equal(context.PrepisiConverter.convertText("svjetlost", options), "svjetlost");
  assert.equal(context.PrepisiConverter.convertText("Ђак", { targetScript: "latin" }), "Đak");
  load("src/generated/dialect-packed.js");
  load("src/dialect-data.js");
  assert.equal(context.PrepisiConverter.convertText("svjetlost", options), "svetlost");
  assert.equal(context.PrepisiConverter.convertText("pjesnik", { ...options, targetDialect: "ijekavian" }), "pjesnik");
});

// Popup harness: the real popup.js against fake DOM, storage, scripting and a
// per-tab page world that records which files were injected.
const PAGE_MARKERS = {
  "src/generated/company-names.js": "PrepisiCompanyNames",
  "src/generated/dialect-packed.js": "PrepisiPackedDialect",
  "src/dialect-data.js": "PrepisiDialectData",
  "src/capital-exonyms.js": "PrepisiCapitalExonyms",
  "src/loanword-spellings.js": "PrepisiLoanwords",
  "src/converter.js": "PrepisiConverter",
  "src/content.js": "__PREPISI__"
};

async function settle() {
  for (let index = 0; index < 30; index += 1) await new Promise((resolve) => setImmediate(resolve));
}

function popupHarness({
  url = "https://example.com/article", rules = {}, firefox = false,
  preloaded = [], registered = {}, autoRule, form = {}
} = {}) {
  const state = {
    injections: [], registrations: { ...registered }, appliedSettings: [], permissionRequests: [],
    cssInserts: [], cssRemoves: [],
    store: { siteRules: JSON.parse(JSON.stringify(rules)) },
    form: { targetScript: "original", targetDialect: "original", ...form }
  };
  const page = vm.createContext();
  function installMarker(suppliedFile) {
    const file = suppliedFile.replace(/^\//u, "");
    if (file === "src/content.js") {
      page.__PREPISI__ ||= {
        version: "test",
        getStatus: () => statusFor(state.appliedSettings.at(-1)),
        apply: (settings) => {
          state.appliedSettings.push(settings);
          return { ...statusFor(settings), changedTextNodes: 1 };
        }
      };
    } else if (file === "src/registered-highlight.js") {
      vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), page);
    } else if (PAGE_MARKERS[file]) {
      page[PAGE_MARKERS[file]] = {};
    }
  }
  for (const file of preloaded) installMarker(file);
  if (autoRule) {
    page.__PREPISI_AUTO_APPLY_PROMISE__ = Promise.resolve();
    if (firefox && persistence.needsHighlightCss(autoRule)) {
      page[persistence.PROGRAMMATIC_HIGHLIGHT_MARKER] = true;
    }
    page.__PREPISI__.apply(autoRule);
  }

  function statusFor(options) {
    return {
      active: Boolean(options && (options.targetScript !== "original" || options.targetDialect !== "original")),
      options: options || null
    };
  }

  const elements = new Map();
  const stub = (name) => {
    if (!elements.has(name)) {
      elements.set(name, { listeners: {}, checked: false, disabled: false, hidden: false, dataset: {},
        textContent: "", className: "", children: [],
        replaceChildren(...items) { this.children = items; },
        addEventListener(type, listener) { this.listeners[type] = listener; } });
    }
    return elements.get(name);
  };
  const controls = [stub("control-a"), stub("control-b")];
  const document = {
    createElement: (tag) => ({ tag, textContent: "" }),
    querySelector(selector) {
      const checked = /^input\[name='(\w+)'\]:checked$/u.exec(selector);
      if (checked) return { value: state.form[checked[1]] };
      const valued = /^input\[name='(\w+)'\]\[value='(.*)'\]$/u.exec(selector);
      if (valued) return { set checked(on) { if (on) state.form[valued[1]] = valued[2]; } };
      return stub(selector);
    },
    querySelectorAll: () => controls
  };
  const scripting = {
    insertCSS: async (details) => {
      state.cssInserts.push(JSON.parse(JSON.stringify(details)));
    },
    removeCSS: async (details) => {
      state.cssRemoves.push(JSON.parse(JSON.stringify(details)));
    },
    async executeScript({ files, func, args }) {
      if (files) {
        state.injections.push(Array.from(files));
        for (const file of files) installMarker(file);
        return [{ result: undefined }];
      }
      const run = vm.runInContext(`(${func.toString()})`, page);
      return [{ result: await run(...(args || [])) }];
    }
  };
  if (!firefox) {
    scripting.registerContentScripts = async (list) => {
      for (const entry of list) {
        if (state.registrations[entry.id]) throw new Error(`duplicate ${entry.id}`);
        state.registrations[entry.id] = entry;
      }
    };
    scripting.unregisterContentScripts = async ({ ids }) => {
      for (const id of ids) {
        if (!state.registrations[id]) throw new Error("not registered");
        delete state.registrations[id];
      }
    };
  }
  const webext = {
    runtime: {
      getManifest: () => (firefox ? { browser_specific_settings: { gecko: {} } } : {}),
      openOptionsPage() {}
    },
    storage: { local: {
      get: async (defaults) => ({ ...defaults, ...JSON.parse(JSON.stringify(state.store)) }),
      set: async (values) => Object.assign(state.store, JSON.parse(JSON.stringify(values)))
    } },
    tabs: { query: async () => [{ id: 1, url }] },
    permissions: {
      contains: async () => true,
      request: async (request) => {
        state.permissionRequests.push(JSON.parse(JSON.stringify(request)));
        return true;
      },
      remove: async () => true
    },
    scripting
  };
  const context = vm.createContext({
    document,
    PrepisiWebExt: webext,
    PrepisiSitePersistence: persistence,
    PrepisiUI: {
      DEFAULT_SCRIPT: "latin",
      translate: (script, key) => key,
      applyStaticText() {},
      normaliseScript: (script) => script || "latin"
    }
  });
  context.globalThis = context;
  vm.runInContext(fs.readFileSync(path.join(root, "src/popup/popup.js"), "utf8"), context);
  const site = persistence.descriptorForUrl(url);
  return {
    state,
    page,
    site,
    registeredJs: () => state.registrations[site.id]?.js,
    storedRule: () => state.store.siteRules[site.key],
    remember: () => stub("#remember-site"),
    // What the popup shows under the Remember switch, read from the fake DOM.
    scope: () => ({
      key: stub("#site-scope-intro").textContent,
      hosts: stub("#site-hosts").children.map((item) => item.textContent),
      hostsHidden: stub("#site-hosts").hidden,
      hidden: stub("#site-scope").hidden
    }),
    async opened() { await settle(); },
    async choose(values) {
      const { highlightDialectChanges, ...modes } = values;
      Object.assign(state.form, modes);
      if (highlightDialectChanges !== undefined) stub("#highlight-dialect").checked = highlightDialectChanges;
      controls[0].listeners.change();
      await settle();
    },
    async restore() {
      await stub("#restore").listeners.click();
    },
    async rememberToggle(on) {
      const checkbox = stub("#remember-site");
      checkbox.checked = on;
      checkbox.listeners.change();
      await settle();
    }
  };
}

// Popup injections use extension-root paths with a leading slash (Firefox
// resolves relative paths against the popup page).
const slashed = (files) => files.map((file) => `/${file}`);
const DIALECT_FILES = ["/src/generated/dialect-packed.js", "/src/dialect-data.js"];

test("popup on a fresh tab injects dialect files only for a dialect, once, and never webext/auto-apply", async () => {
  const popup = popupHarness();
  await popup.opened();
  await popup.choose({ targetScript: "latin", targetDialect: "ijekavian" });
  assert.deepEqual(popup.state.injections, [[
    "/src/generated/company-names.js", ...DIALECT_FILES, "/src/capital-exonyms.js",
    "/src/loanword-spellings.js", "/src/converter.js", "/src/content.js"
  ]]);
  // Switching to Cyrillic: everything is loaded; only the controller guard runs.
  await popup.choose({ targetScript: "cyrillic", targetDialect: "original" });
  assert.deepEqual(popup.state.injections[1], ["/src/content.js"]);
  assert.equal(popup.state.appliedSettings.at(-1).targetScript, "cyrillic");
});

test("popup on a script-only tab loads no dialect files until a dialect is chosen", async () => {
  const popup = popupHarness();
  await popup.opened();
  await popup.choose({ targetScript: "cyrillic" });
  assert.deepEqual(popup.state.injections, [[
    "/src/generated/company-names.js", "/src/capital-exonyms.js",
    "/src/loanword-spellings.js", "/src/converter.js", "/src/content.js"
  ]]);
  assert.equal(popup.page.PrepisiDialectData, undefined);
  await popup.choose({ targetDialect: "ijekavian" });
  assert.deepEqual(popup.state.injections[1], [...DIALECT_FILES, "/src/content.js"]);
  assert.ok(popup.page.PrepisiDialectData);
  assert.equal(popup.state.appliedSettings.at(-1).targetDialect, "ijekavian");
});

test("popup inserts and removes the packaged CSS only on highlight transitions", async () => {
  const popup = popupHarness();
  const css = { target: { tabId: 1 }, files: ["/src/highlight.css"] };
  await popup.opened();
  await popup.choose({ targetScript: "latin", highlightDialectChanges: true });
  await popup.choose({ targetDialect: "ijekavian", highlightDialectChanges: false });
  assert.deepEqual(popup.state.cssInserts, []);
  assert.deepEqual(popup.state.cssRemoves, []);

  await popup.choose({ highlightDialectChanges: true });
  await popup.choose({ targetScript: "cyrillic" });
  assert.deepEqual(popup.state.cssInserts, [css]);
  assert.deepEqual(popup.state.cssRemoves, []);

  await popup.choose({ highlightDialectChanges: false });
  await popup.choose({ targetDialect: "ekavian" });
  assert.deepEqual(popup.state.cssRemoves, [css]);

  await popup.choose({ highlightDialectChanges: true });
  await popup.restore();
  assert.deepEqual(popup.state.cssInserts, [css, css]);
  assert.deepEqual(popup.state.cssRemoves, [css, css]);
  assert.equal(popup.state.appliedSettings.at(-1).highlightDialectChanges, true);
  assert.equal(popup.state.appliedSettings.at(-1).targetDialect, "original");
});

test("popup reuses registered CSS across Restore but removes Firefox's programmatic CSS", async () => {
  const rule = { targetScript: "latin", targetDialect: "ijekavian", highlightDialectChanges: true };
  const css = { target: { tabId: 1 }, files: ["/src/highlight.css"] };
  for (const firefox of [false, true]) {
    const site = persistence.descriptorForUrl("https://example.com/");
    const preloaded = firefox ? persistence.contentScriptsFor(rule) : persistence.registrationFor(site, rule).js;
    const popup = popupHarness({
      firefox, rules: { [site.key]: rule }, preloaded, autoRule: rule
    });
    await popup.opened();
    await popup.choose({ targetScript: "cyrillic" });
    assert.deepEqual(popup.state.cssInserts, []);
    assert.deepEqual(popup.state.cssRemoves, []);

    await popup.restore();
    await popup.choose({ targetDialect: "ijekavian" });
    assert.deepEqual(popup.state.cssInserts, firefox ? [css] : []);
    assert.deepEqual(popup.state.cssRemoves, firefox ? [css] : []);
    assert.equal(popup.state.appliedSettings.at(-1).targetDialect, "ijekavian");
    assert.equal(popup.state.appliedSettings.at(-1).highlightDialectChanges, true);
  }
});

test("an auto-applied highlighted mode without a registered marker still needs programmatic CSS", async () => {
  const rule = { targetScript: "latin", targetDialect: "ijekavian", highlightDialectChanges: true };
  const site = persistence.descriptorForUrl("https://example.com/");
  // A document can have loaded an older registration before the rule was
  // updated. Auto-apply reads the stored choices, not the injected CSS list.
  const registration = persistence.registrationFor(site, { ...rule, highlightDialectChanges: false });
  const popup = popupHarness({
    rules: { [site.key]: rule }, registered: { [site.id]: registration },
    preloaded: registration.js, autoRule: rule
  });
  const css = { target: { tabId: 1 }, files: ["/src/highlight.css"] };
  await popup.opened();
  await popup.choose({ targetScript: "cyrillic" });
  assert.deepEqual(popup.state.cssInserts, [css]);
  await popup.restore();
  assert.deepEqual(popup.state.cssRemoves, [css]);
});

test("popup injects only what a registered script-only tab is missing", async () => {
  const base = persistence.contentScriptsFor({ targetDialect: "original" });
  const popup = popupHarness({ preloaded: base });
  await popup.opened();
  await popup.choose({ targetScript: "latin", targetDialect: "ekavian" });
  assert.deepEqual(popup.state.injections, [[...DIALECT_FILES, "/src/content.js"]]);
});

test("remembered script-only site later switched to a dialect is re-registered with dialect files", async () => {
  const site = persistence.descriptorForUrl("https://example.com/");
  // Registration written by 1.0.0/1.1.0: the full list, whatever the rule.
  const legacyRegistration = {
    id: site.id, matches: Array.from(site.matches),
    js: [...persistence.contentScriptsFor({ targetDialect: "ijekavian" }), "src/generated/lexicon-pairs.js"]
  };
  const popup = popupHarness({
    rules: { "example.com": { targetScript: "cyrillic", targetDialect: "original", highlightDialectChanges: false } },
    registered: { [site.id]: legacyRegistration }
  });
  await popup.opened();
  // Opening the popup on the remembered site migrates the old registration.
  assert.equal(popup.remember().checked, true);
  assert.deepEqual(popup.registeredJs(), Array.from(persistence.BASE_CONTENT_SCRIPTS));

  await popup.choose({ targetScript: "latin", targetDialect: "ijekavian" });
  assert.deepEqual(popup.storedRule(), {
    targetScript: "latin", targetDialect: "ijekavian", highlightDialectChanges: false
  });
  assert.deepEqual(popup.registeredJs(), persistence.contentScriptsFor({ targetDialect: "ijekavian" }));
  // The tab itself works immediately: dialect files arrived, then apply ran.
  assert.ok(popup.page.PrepisiDialectData);
  assert.equal(popup.state.appliedSettings.at(-1).targetDialect, "ijekavian");

  await popup.choose({ targetScript: "cyrillic", targetDialect: "original" });
  assert.deepEqual(popup.registeredJs(), Array.from(persistence.BASE_CONTENT_SCRIPTS));
  assert.equal(Object.keys(popup.state.registrations).length, 1);
});

test("enabling remember on a dialect choice registers the dialect files; Firefox never registers", async () => {
  const chrome = popupHarness();
  await chrome.opened();
  await chrome.choose({ targetScript: "latin", targetDialect: "ikavian" });
  await chrome.rememberToggle(true);
  assert.deepEqual(chrome.registeredJs(), persistence.contentScriptsFor({ targetDialect: "ikavian" }));
  assert.equal(chrome.storedRule().targetDialect, "ikavian");

  const firefox = popupHarness({ firefox: true });
  await firefox.opened();
  await firefox.choose({ targetScript: "cyrillic" });
  await firefox.rememberToggle(true);
  assert.deepEqual(firefox.state.registrations, {});
  assert.equal(firefox.storedRule().targetScript, "cyrillic");
  await firefox.choose({ targetDialect: "ijekavian" });
  assert.equal(firefox.storedRule().targetDialect, "ijekavian");
});

const hostOf = (origin) => new URL(origin.replace("*", "")).hostname;

test("popup shows the exact host before Remember and requests precisely those origins", async () => {
  for (const url of ["https://example.com/article", "https://www.example.com/a?b=1"]) {
    const hostname = new URL(url).hostname;
    const popup = popupHarness({ url });
    await popup.opened();
    // Visible on open, before the switch is touched, and no permission asked yet.
    assert.deepEqual(popup.scope(), {
      key: "siteScopeExact", hosts: [hostname], hostsHidden: false, hidden: false
    });
    assert.deepEqual(popup.state.permissionRequests, []);
    await popup.rememberToggle(true);
    assert.deepEqual(popup.state.permissionRequests, [{
      origins: [`http://${hostname}/*`, `https://${hostname}/*`]
    }]);
  }
});

test("popup lists a reviewed portal's finite aliases and requests exactly that list", async () => {
  const aliases = Array.from(curated.portalForHostname("www.rts.rs").hosts);
  assert.ok(aliases.length > 2);
  for (const firefox of [false, true]) {
    const popup = popupHarness({ url: "https://oko.rts.rs/story", firefox });
    await popup.opened();
    assert.deepEqual(popup.scope(), {
      key: firefox ? "siteScopeFirefoxCatalog" : "siteScopeCatalog",
      hosts: aliases, hostsHidden: false, hidden: false
    });
    assert.deepEqual(popup.state.permissionRequests, []);
    // The request must start synchronously inside the change event so Firefox
    // still sees a user gesture.
    const checkbox = popup.remember();
    checkbox.checked = true;
    checkbox.listeners.change();
    assert.equal(popup.state.permissionRequests.length, 1);
    await settle();
    const [request] = popup.state.permissionRequests;
    assert.deepEqual(request.origins.map(hostOf), aliases.flatMap((host) => [host, host]));
    assert.deepEqual(new Set(request.origins.map(hostOf)), new Set(popup.scope().hosts));
    assert.ok(!request.origins.some((origin) => /\*\./u.test(origin) || origin === "<all_urls>"));
  }
});

test("popup on a page with no rememberable address shows no host list", async () => {
  const popup = popupHarness({ url: "chrome://extensions/" });
  await popup.opened();
  assert.deepEqual(popup.scope(), { key: "siteScopeNone", hosts: [], hostsHidden: true, hidden: false });
});
