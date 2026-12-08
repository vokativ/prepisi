# Testing

Commands, the browser drivers, and the manual matrix. The runtime and the
ordinary tests and builds need only Node.js and no `npm install`; see
[`../CONTRIBUTING.md`](../CONTRIBUTING.md) for setup and the pull-request
checklist.

## Automated

```text
npm run check                 # syntax checks plus the offline test suite
npm run build:all             # unpacked chromium, edge, firefox, safari in build/
node scripts/verify-build-outputs.mjs   # structural check of build/
npm run test:browser-dom      # fixture checks in headless Chrome and Firefox
npm run test:extension-smoke  # installs the built extension and drives popup/options
npm run bench                 # converter load time and throughput
```

Two automated browser commands drive Chrome and Firefox headless (written for
Linux, macOS and Windows; verified on Linux). Each run uses a fresh temporary
profile and ephemeral ports and never attaches to a browser you already have open:

- `npm run test:browser-dom` serves `test/fixture.html` and runs the fixture checks
  in each browser. Because the fixture imports repository source directly, it does
  not validate extension installation, popup controls, the manifest, or browser
  permissions.
- `npm run test:extension-smoke` rebuilds `build/chromium` and `build/firefox`,
  installs each unpacked into its browser, and drives the real options page and
  popup against `test/smoke-page.html`: the capitals toggle
  (Washington → Вашингтон, Bruxelles → Брисел; off keeps them Latin while
  `summit` → самит still converts), protected text, and exact Restore. The
  scripts' header comments list the automation compromises (toolbar click via the
  DevTools `Extensions.triggerAction` in Chrome; a curated-portal hostname for
  the Firefox page).

Both accept `--browser=chrome|firefox|all` (default `all`); a missing browser is
skipped with a message and the command fails only if no browser is found. Browser
discovery: `PREPISI_CHROME` / `PREPISI_FIREFOX` (full path to the binary), else
`google-chrome`, `google-chrome-stable`, `chromium`, `chromium-browser` /
`firefox` on `PATH`, else the standard macOS and Windows install locations. Chrome
137+ ignores `--load-extension`, so the smoke test installs through the DevTools
pipe with `--enable-unsafe-extension-debugging`; Firefox is driven over WebDriver
BiDi. On Ubuntu's snap Firefox the temporary profile is created under
`~/snap/firefox/common/` because the snap cannot read `/tmp`.

## Manual

For a controlled installed-extension test, serve `test/fixture.html` from a
local HTTP server, load the extension, and exercise the matrix below through the
extension popup, not the fixture's development buttons.

| Source | Target script | Target pronunciation | Expected sample |
|---|---|---|---|
| `mleko` | Latin | Ijekavian | `mlijeko` |
| `млијеко` | Latin | Ekavian | `mleko` |
| `Njegoš` | Cyrillic | Original | `Његош` |
| `ЉУБЉАНА` | Latin | Original | `LJUBLJANA` |
| `vrijeme` | Cyrillic | Ikavian | `ВРИМЕ` only when source is uppercase; otherwise `вриме` |

Also check restoration, dynamically added text, protected brands, custom protected
terms, English `lang` spans, and skipped `code` content. For the pre-release
real-site pass, follow [`../HUMAN_TEST.md`](../HUMAN_TEST.md). Human-test the
remember-this-site prompt and navigation flow in every release browser, and test
shadow DOM, frames, very large pages and accessibility.
