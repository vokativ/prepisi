"use strict";

// Chromium/Edge service worker. It only restores remembered-site content-script
// registrations after an extension update; it never requests permissions.
importScripts(
  "platform/webext.js",
  "curated-portals.js",
  "site-persistence.js"
);

(function restoreRegistrationsOnUpdate(global) {
  const webext = global.PrepisiWebExt;
  const persistence = global.PrepisiSitePersistence;

  function exactSite(key) {
    if (typeof key !== "string" || !key || key !== key.toLocaleLowerCase("en-US")) return null;
    let url;
    try {
      url = new URL(`https://${key}/`);
    } catch (_) {
      return null;
    }
    if (url.host !== key || url.hostname !== key) return null;
    const site = persistence.descriptorForUrl(url.href, { curated: true });
    return site && site.hosts.includes(key) ? site : null;
  }

  async function restore() {
    const stored = await webext.storage.local.get({ [persistence.STORAGE_KEY]: {} });
    const rules = stored[persistence.STORAGE_KEY];
    if (!rules || typeof rules !== "object" || Array.isArray(rules)) return;
    const seen = new Set();
    for (const key of Object.keys(rules)) {
      const site = exactSite(key);
      if (!site || seen.has(site.id)) continue;
      seen.add(site.id);
      const rule = persistence.ruleForSite(rules, site);
      if (!rule || typeof rule !== "object") continue;
      try {
        if (!await webext.permissions.contains({ origins: Array.from(site.matches) })) continue;
        for (const id of site.registrationIds) {
          try {
            await webext.scripting.unregisterContentScripts({ ids: [id] });
          } catch (_) {
            // Not registered.
          }
        }
        await webext.scripting.registerContentScripts([persistence.registrationFor(site, rule)]);
      } catch (_) {
        // One failing site must not block the others.
      }
    }
  }

  webext.runtime.onInstalled.addListener((details) => {
    if (details?.reason !== "update") return;
    return restore();
  });
})(globalThis);
