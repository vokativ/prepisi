(function initialisePopup() {
  "use strict";

  const webext = globalThis.PrepisiWebExt;
  const persistence = globalThis.PrepisiSitePersistence;
  const firefoxBuild = Boolean(webext.runtime.getManifest().browser_specific_settings?.gecko);

  const DEFAULTS = {
    customProtectedTerms: [],
    respectForeignLanguageSpans: true,
    localizeCapitals: true
  };
  const UI_PREFERENCE = { uiScript: globalThis.PrepisiUI.DEFAULT_SCRIPT };
  const ORIGINAL_PAGE_STATE = Object.freeze({
    targetScript: "original",
    targetDialect: "original",
    highlightDialectChanges: false
  });
  // Marker global each converter input defines, so the popup can inject only
  // what the tab lacks. Load guards make re-injection harmless, not free.
  const PAGE_SCRIPT_GLOBALS = Object.freeze({
    "/src/generated/company-names.js": "PrepisiCompanyNames",
    "/src/generated/dialect-packed.js": "PrepisiPackedDialect",
    "/src/dialect-data.js": "PrepisiDialectData",
    "/src/capital-exonyms.js": "PrepisiCapitalExonyms",
    "/src/loanword-spellings.js": "PrepisiLoanwords",
    "/src/converter.js": "PrepisiConverter"
  });
  const CONTROLLER_SCRIPT = "/src/content.js";

  const restoreButton = document.querySelector("#restore");
  const uiScriptToggle = document.querySelector("#ui-script-toggle");
  const highlightDialect = document.querySelector("#highlight-dialect");
  const rememberSite = document.querySelector("#remember-site");
  const status = document.querySelector("#status");
  const siteScope = document.querySelector("#site-scope");
  const siteScopeIntro = document.querySelector("#site-scope-intro");
  const siteHosts = document.querySelector("#site-hosts");
  const instantControls = Array.from(document.querySelectorAll(
    "input[name='targetScript'], input[name='targetDialect'], #highlight-dialect"
  ));
  let applying = false;
  let uiScript = UI_PREFERENCE.uiScript;
  let currentTab = null;
  let currentSite = null;
  let currentStatus = { key: "initialStatus", values: {}, type: "" };

  function t(key, values) {
    return globalThis.PrepisiUI.translate(uiScript, key, values);
  }

  function renderStatus() {
    const values = { ...currentStatus.values };
    if (currentStatus.key === "conversionDone") {
      values.highlighted = values.highlightedCount
        ? t("highlightedCount", { count: values.highlightedCount }) : "";
    }
    status.textContent = t(currentStatus.key, values);
    status.className = `status ${currentStatus.type}`.trim();
  }

  function setStatus(key, values = {}, type = "") {
    currentStatus = { key, values, type };
    renderStatus();
  }

  // The reviewed host list is shown before the switch is used, so a reader sees
  // exactly which hostnames the browser would be asked about without an extra
  // click. Unknown sites are one exact hostname; reviewed portals are a finite,
  // explicit alias list. Text-only DOM updates keep the popup CSP-safe.
  function renderSiteScope() {
    if (!currentSite) {
      siteScope.hidden = false;
      siteScopeIntro.textContent = t("siteScopeNone");
      siteHosts.replaceChildren();
      siteHosts.hidden = true;
      return;
    }
    if (!supportsSitePersistence()) {
      siteScope.hidden = true;
      return;
    }
    const key = !currentSite.curated ? "siteScopeExact"
      : firefoxBuild ? "siteScopeFirefoxCatalog" : "siteScopeCatalog";
    siteScopeIntro.textContent = t(key);
    siteHosts.replaceChildren(...currentSite.hosts.map((host) => {
      const item = document.createElement("li");
      item.textContent = host;
      return item;
    }));
    siteHosts.hidden = false;
    siteScope.hidden = false;
  }

  function renderInterface() {
    globalThis.PrepisiUI.applyStaticText(document, uiScript);
    uiScriptToggle.textContent = uiScript === "cyrillic" ? "L" : "Ћ";
    renderStatus();
    if (currentTab) renderSiteScope();
  }

  function setBusy(busy) {
    for (const control of [...instantControls, restoreButton]) control.disabled = busy;
    if (rememberSite.dataset.unsupported !== "true") rememberSite.disabled = busy;
  }

  function selected(name) {
    return document.querySelector(`input[name='${name}']:checked`)?.value;
  }

  function readForm() {
    return {
      targetScript: selected("targetScript") || ORIGINAL_PAGE_STATE.targetScript,
      targetDialect: selected("targetDialect") || ORIGINAL_PAGE_STATE.targetDialect,
      highlightDialectChanges: highlightDialect.checked
    };
  }

  function fillForm(settings) {
    for (const name of ["targetScript", "targetDialect"]) {
      const input = document.querySelector(`input[name='${name}'][value='${settings[name]}']`);
      if (input) input.checked = true;
    }
    highlightDialect.checked = settings.highlightDialectChanges === true;
  }

  async function activeTab() {
    const [tab] = await webext.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error(t("noActivePage"));
    return tab;
  }

  // Inspect the document's controller, converter inputs and CSS ownership in
  // one call. A registered sheet can be reused but not removed via removeCSS.
  async function inspectPage(tab) {
    const results = await webext.scripting.executeScript({
      target: { tabId: tab.id },
      func: (globalNames, cssMarker) => ({
        status: globalThis.__PREPISI__?.getStatus?.() || null,
        programmaticCss: globalThis[cssMarker] === true,
        registeredCss: globalThis.__PREPISI_REGISTERED_HIGHLIGHT_CSS__ === true,
        loaded: Object.fromEntries(globalNames.map((name) => [name, Boolean(globalThis[name])]))
      }),
      args: [Object.values(PAGE_SCRIPT_GLOBALS), persistence.PROGRAMMATIC_HIGHLIGHT_MARKER]
    });
    return results[0]?.result || { status: null, loaded: {} };
  }

  // Files the tab still lacks for these settings, in load order. The
  // controller always runs: it replaces an older controller version and
  // returns at once when the current one is already installed.
  function missingPageScripts(settings, loaded) {
    // Extension-root paths with a leading slash: Firefox resolves relative
    // ones against the popup page.
    return persistence.contentScriptsFor(settings).map((file) => `/${file}`)
      .filter((file) => file === CONTROLLER_SCRIPT ||
        (file in PAGE_SCRIPT_GLOBALS && !loaded[PAGE_SCRIPT_GLOBALS[file]]));
  }

  function supportsSitePersistence() {
    if (firefoxBuild) return Boolean(webext.permissions?.request && webext.permissions?.contains);
    return Boolean(webext.permissions?.request && webext.permissions?.contains &&
      webext.scripting?.registerContentScripts && webext.scripting?.unregisterContentScripts);
  }

  async function unregisterSite(site) {
    if (firefoxBuild) return;
    if (!site || !webext.scripting?.unregisterContentScripts) return;
    for (const id of site.registrationIds || [site.id]) {
      try {
        await webext.scripting.unregisterContentScripts({ ids: [id] });
      } catch (_) {
        // The script was not registered in this extension session. Trying
        // every reviewed legacy ID cleans up exact-host registrations created
        // before portal aliases were shared across browser builds.
      }
    }
  }

  async function registerSite(site, rule) {
    if (!supportsSitePersistence()) throw new Error(t("sitePersistenceUnsupported"));
    if (firefoxBuild) return;
    await unregisterSite(site);
    await webext.scripting.registerContentScripts([persistence.registrationFor(site, rule)]);
  }

  // The registered file list depends on the rule (script-only sites skip the
  // dialect files), so every stored change is registered again.
  async function saveSiteRule(settings) {
    if (!currentSite || !rememberSite.checked) return;
    const stored = await webext.storage.local.get({ [persistence.STORAGE_KEY]: {} });
    const rules = { ...stored[persistence.STORAGE_KEY] };
    for (const key of currentSite.legacyKeys) delete rules[key];
    const rule = persistence.targetSettings(settings);
    await webext.storage.local.set({
      [persistence.STORAGE_KEY]: { ...rules, [currentSite.key]: rule }
    });
    await registerSite(currentSite, rule);
  }

  async function forgetSite(site) {
    if (!site) return;
    const stored = await webext.storage.local.get({ [persistence.STORAGE_KEY]: {} });
    const rules = { ...stored[persistence.STORAGE_KEY] };
    for (const key of new Set([site.key, ...site.legacyKeys])) delete rules[key];
    await webext.storage.local.set({ [persistence.STORAGE_KEY]: rules });
    await unregisterSite(site);
    if (!(firefoxBuild && site.curated)) {
      await webext.permissions?.remove?.({ origins: Array.from(site.matches) });
    }
  }

  async function loadPageSettings() {
    const [preferences, tab] = await Promise.all([
      webext.storage.local.get({ ...DEFAULTS, [persistence.STORAGE_KEY]: {} }),
      activeTab()
    ]);
    currentTab = tab;
    currentSite = persistence.descriptorForUrl(tab.url);
    renderSiteScope();
    let rememberedRule = currentSite
      ? persistence.ruleForSite(preferences[persistence.STORAGE_KEY], currentSite) : null;
    let isRemembered = false;
    if (!supportsSitePersistence()) {
      rememberSite.dataset.unsupported = "true";
      rememberSite.disabled = true;
    } else if (rememberedRule && currentSite) {
      isRemembered = await webext.permissions.contains({ origins: Array.from(currentSite.matches) });
      if (isRemembered) {
        rememberSite.checked = true;
        await registerSite(currentSite, rememberedRule);
      } else {
        await forgetSite(currentSite);
        rememberedRule = null;
      }
    }
    let current = null;
    try {
      current = (await inspectPage(tab)).status;
    } catch (_) {
      // Restricted browser pages cannot be inspected. They still show the
      // neutral controls instead of leaking the choice from another tab.
    }
    const settings = {
      customProtectedTerms: preferences.customProtectedTerms,
      respectForeignLanguageSpans: preferences.respectForeignLanguageSpans,
      localizeCapitals: preferences.localizeCapitals,
      ...ORIGINAL_PAGE_STATE,
      ...(isRemembered ? rememberedRule : {}),
      ...(current?.options || {})
    };
    fillForm(settings);
    setStatus(current?.active ? "tabConfigured" :
      isRemembered ? "siteRemembered" : "tabOriginal",
    isRemembered ? { site: currentSite.hostname } : {});
    const needsApply = isRemembered && !current?.active &&
      (settings.targetScript !== "original" || settings.targetDialect !== "original");
    return { settings, needsApply };
  }

  async function settingsFromForm() {
    return { ...await webext.storage.local.get(DEFAULTS), ...readForm() };
  }

  async function applyToPage(settings) {
    const tab = await activeTab();
    const wantsHighlightCss = persistence.needsHighlightCss(settings);
    const { loaded, programmaticCss, registeredCss } = await inspectPage(tab);
    const keepProgrammaticCss = wantsHighlightCss && !registeredCss;
    await webext.scripting.executeScript({
      target: { tabId: tab.id },
      files: missingPageScripts(settings, loaded)
    });
    if (keepProgrammaticCss !== Boolean(programmaticCss)) {
      const injection = persistence.highlightCssInjection(tab.id);
      if (keepProgrammaticCss) await webext.scripting.insertCSS(injection);
      else await webext.scripting.removeCSS(injection);
    }
    const results = await webext.scripting.executeScript({
      target: { tabId: tab.id },
      func: (pageSettings, cssMarker, programmaticCss) => {
        globalThis[cssMarker] = programmaticCss;
        return globalThis.__PREPISI__.apply(pageSettings);
      },
      args: [settings, persistence.PROGRAMMATIC_HIGHLIGHT_MARKER, keepProgrammaticCss]
    });
    return results[0]?.result;
  }

  async function runApply(settings) {
    setStatus("rewriting");
    const result = await applyToPage(settings);
    if (result?.active) {
      setStatus("conversionDone", {
        count: result.changedTextNodes,
        highlightedCount: settings.highlightDialectChanges ? result.highlightedWords : 0
      }, "success");
    } else {
      setStatus("restoredDone", { count: result?.restoredTextNodes || 0 }, "success");
    }
  }

  async function requestApply(settingsOverride, { persistSiteRule = true } = {}) {
    if (applying) return;
    applying = true;
    setBusy(true);
    try {
      const settings = settingsOverride || await settingsFromForm();
      await runApply(settings);
      if (persistSiteRule) await saveSiteRule(settings);
    } catch (error) {
      const restricted = /Cannot access|extensions gallery|chrome:\/\/|edge:\/\/|Missing host permission/i.test(error.message);
      setStatus(restricted ? "restrictedPage" : "applyFailed",
        restricted ? {} : { message: error.message }, "error");
    } finally {
      applying = false;
      setBusy(false);
    }
  }

  rememberSite.addEventListener("change", () => {
    const enabling = rememberSite.checked;
    if (!currentSite || !supportsSitePersistence()) {
      rememberSite.checked = false;
      setStatus(currentSite ? "sitePersistenceUnsupported" : "restrictedPage", {}, "error");
      return;
    }

    if (!enabling) {
      applying = true;
      setBusy(true);
      forgetSite(currentSite).then(() => {
        setStatus("siteForgotten", { site: currentSite.hostname }, "success");
      }).catch((error) => {
        rememberSite.checked = true;
        setStatus("applyFailed", { message: error.message }, "error");
      }).finally(() => {
        applying = false;
        setBusy(false);
      });
      return;
    }

    // Request must begin directly inside the user's change gesture, especially
    // in Firefox; do not put an awaited operation before this call.
    const permissionRequest = webext.permissions.request({ origins: Array.from(currentSite.matches) });
    applying = true;
    setBusy(true);
    Promise.resolve(permissionRequest).then(async (granted) => {
      if (!granted) {
        rememberSite.checked = false;
        setStatus("sitePermissionDenied", {}, "error");
        return;
      }
      const settings = await settingsFromForm();
      await saveSiteRule(settings);
      await runApply(settings);
      setStatus("siteRemembered", { site: currentSite.hostname }, "success");
    }).catch(async (error) => {
      rememberSite.checked = false;
      await forgetSite(currentSite).catch(() => {});
      setStatus("applyFailed", { message: error.message }, "error");
    }).finally(() => {
      applying = false;
      setBusy(false);
    });
  });

  for (const control of instantControls) control.addEventListener("change", () => requestApply());
  uiScriptToggle.addEventListener("click", async () => {
    uiScript = uiScript === "cyrillic" ? "latin" : "cyrillic";
    renderInterface();
    await webext.storage.local.set({ uiScript });
  });
  restoreButton.addEventListener("click", async () => {
    const settings = {
      ...await webext.storage.local.get(DEFAULTS),
      ...ORIGINAL_PAGE_STATE,
      // Restore changes this document only. With no dialect conversion there
      // are no visible ranges, but keeping the preference avoids a surprising
      // toggle reset when the reader chooses a dialect again.
      highlightDialectChanges: highlightDialect.checked
    };
    fillForm(settings);
    await requestApply(settings, { persistSiteRule: false });
  });
  document.querySelector("#settings").addEventListener("click", () => webext.runtime.openOptionsPage());

  fillForm(ORIGINAL_PAGE_STATE);
  webext.storage.local.get(UI_PREFERENCE).then((stored) => {
    uiScript = globalThis.PrepisiUI.normaliseScript(stored.uiScript);
    renderInterface();
    return loadPageSettings();
  }).then((loaded) => loaded?.needsApply ? requestApply(loaded.settings) : null)
    .catch((error) => setStatus("settingsLoadFailed", { message: error.message }, "error"));
})();
