// Minimal, dependency-free browser drivers for the repository's browser tests.
//
// Chrome is driven over the Chrome DevTools Protocol through --remote-debugging-pipe
// (no TCP port, so it can never collide with another browser's 9222). Firefox is
// driven over WebDriver BiDi on an ephemeral port. Both expose the same interface:
//
//   const browser = await launchBrowser("chrome" | "firefox");
//   const page    = await browser.newPage(url, { background });
//   await page.navigate(url);   await page.evaluate(expression, { userGesture });
//   await page.waitFor(expression, { timeout });   await page.close();
//   const { id } = await browser.installExtension(dir);   // unpacked/temporary add-on
//   await browser.close();   // always kills the process and removes the temp profile
//
// `evaluate` takes a JavaScript expression string, awaits promises and returns the
// result by value. Errors thrown by the page expression reject the returned promise.

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import http from "node:http";
import path from "node:path";

export const BROWSER_NAMES = ["chrome", "firefox"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms: ${label}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function onPath(names) {
  const dirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  const suffixes = process.platform === "win32" ? [".exe", ".cmd", ""] : [""];
  for (const name of names) {
    for (const dir of dirs) {
      for (const suffix of suffixes) {
        const candidate = path.join(dir, name + suffix);
        try {
          if (fs.statSync(candidate).isFile()) return candidate;
        } catch (_) {
          // Not in this directory.
        }
      }
    }
  }
  return null;
}

function firstExisting(candidates) {
  return candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch (_) {
      return false;
    }
  }) || null;
}

function windowsProgramDirs() {
  return [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
    .filter(Boolean);
}

export function findChrome() {
  if (process.env.PREPISI_CHROME) {
    return fs.existsSync(process.env.PREPISI_CHROME) ? process.env.PREPISI_CHROME : null;
  }
  return onPath(["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) ||
    firstExisting([
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      ...windowsProgramDirs().map((dir) => path.join(dir, "Google", "Chrome", "Application", "chrome.exe")),
      ...windowsProgramDirs().map((dir) => path.join(dir, "Chromium", "Application", "chrome.exe"))
    ]);
}

export function findFirefox() {
  if (process.env.PREPISI_FIREFOX) {
    return fs.existsSync(process.env.PREPISI_FIREFOX) ? process.env.PREPISI_FIREFOX : null;
  }
  return onPath(["firefox", "firefox-esr"]) ||
    firstExisting([
      "/Applications/Firefox.app/Contents/MacOS/firefox",
      ...windowsProgramDirs().map((dir) => path.join(dir, "Mozilla Firefox", "firefox.exe"))
    ]);
}

// Microsoft Edge is the same CDP/extension engine as Chrome; only the binary differs.
export function findEdge() {
  if (process.env.PREPISI_EDGE) {
    return fs.existsSync(process.env.PREPISI_EDGE) ? process.env.PREPISI_EDGE : null;
  }
  return onPath(["microsoft-edge", "microsoft-edge-stable", "microsoft-edge-beta", "microsoft-edge-dev", "msedge"]) ||
    firstExisting([
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      ...windowsProgramDirs().map((dir) => path.join(dir, "Microsoft", "Edge", "Application", "msedge.exe"))
    ]);
}

export function findBrowser(name) {
  return name === "chrome" ? findChrome() : name === "firefox" ? findFirefox() : null;
}

// --- Process and profile lifecycle -----------------------------------------

class ManagedProcess {
  constructor(child) {
    this.child = child;
    this.exited = new Promise((resolve) => {
      child.once("exit", resolve);
      child.once("error", resolve);
    });
    this.log = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream?.on("data", (chunk) => {
        this.log = (this.log + chunk).slice(-8000);
      });
    }
  }

  async kill() {
    if (this.child.exitCode !== null || this.child.signalCode !== null) return;
    this.child.kill("SIGTERM");
    const exited = await Promise.race([this.exited.then(() => true), sleep(4000).then(() => false)]);
    if (!exited) {
      this.child.kill("SIGKILL");
      await Promise.race([this.exited, sleep(2000)]);
    }
  }
}

// Snap-packaged Firefox (Ubuntu) is confined and cannot read the system temp
// directory; its per-user common directory is writable and visible to it.
function firefoxProfileRoot() {
  const snapCommon = path.join(os.homedir(), "snap", "firefox", "common");
  if (process.platform === "linux" && fs.existsSync(snapCommon)) {
    const root = path.join(snapCommon, "prepisi-test-profiles");
    fs.mkdirSync(root, { recursive: true });
    return root;
  }
  return os.tmpdir();
}

// Chrome helper processes can still be flushing files for a moment after the
// main process exits, so retry; a profile that cannot be removed is reported but
// never masks the test result.
async function removeProfile(dir) {
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch (_) {
      await sleep(250);
    }
  }
  console.warn(`Warning: could not remove temporary browser profile ${dir}`);
}

// --- Shared page wrapper ----------------------------------------------------

class BasePage {
  async waitFor(expression, { timeout = 10000, interval = 100 } = {}) {
    const deadline = Date.now() + timeout;
    let lastError = null;
    while (Date.now() < deadline) {
      try {
        const value = await this.evaluate(expression);
        if (value) return value;
      } catch (error) {
        lastError = error;
      }
      await sleep(interval);
    }
    throw new Error(`Timed out waiting for: ${expression}${lastError ? ` (last error: ${lastError.message})` : ""}`);
  }

  // Navigation resolves once the document at `url` has finished loading.
  async navigate(url, { timeout = 15000 } = {}) {
    await this.startNavigation(url);
    await this.waitFor(
      `document.readyState === "complete" && location.href === ${JSON.stringify(new URL(url).href)}`,
      { timeout }
    );
  }
}

// --- Chrome (CDP over a pipe) -----------------------------------------------

class ChromePage extends BasePage {
  constructor(browser, targetId, sessionId) {
    super();
    this.browser = browser;
    this.targetId = targetId;
    this.sessionId = sessionId;
  }

  async startNavigation(url) {
    const result = await this.browser.send("Page.navigate", { url }, this.sessionId);
    if (result.errorText) throw new Error(`Navigation to ${url} failed: ${result.errorText}`);
  }

  async evaluate(expression, { userGesture = false } = {}) {
    const result = await this.browser.send("Runtime.evaluate", {
      expression, awaitPromise: true, returnByValue: true, userGesture
    }, this.sessionId);
    if (result.exceptionDetails) {
      const details = result.exceptionDetails;
      throw new Error(details.exception?.description || details.exception?.value || details.text);
    }
    return result.result.value;
  }

  async close() {
    await this.browser.send("Target.closeTarget", { targetId: this.targetId }).catch(() => {});
  }
}

class ChromeBrowser {
  constructor(process_, profileDir, pipeOut, pipeIn, name = "chrome") {
    this.name = name;
    this.process = process_;
    this.profileDir = profileDir;
    this.pipeIn = pipeIn;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = "";
    pipeOut.setEncoding("utf8");
    pipeOut.on("data", (chunk) => this.receive(chunk));
    process_.exited.then(() => {
      for (const { reject } of this.pending.values()) reject(new Error("Chrome exited"));
      this.pending.clear();
    });
  }

  receive(chunk) {
    this.buffer += chunk;
    let end;
    while ((end = this.buffer.indexOf("\0")) !== -1) {
      const raw = this.buffer.slice(0, end);
      this.buffer = this.buffer.slice(end + 1);
      if (!raw) continue;
      const message = JSON.parse(raw);
      const entry = this.pending.get(message.id);
      if (!entry) continue;
      this.pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${entry.method}: ${message.error.message}`));
      else entry.resolve(message.result);
    }
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    const promise = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject, method }));
    this.pipeIn.write(`${JSON.stringify(payload)}\0`);
    return withTimeout(promise, 30000, method);
  }

  async newPage(url = "about:blank", { background = false } = {}) {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank", background });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    const page = new ChromePage(this, targetId, sessionId);
    await this.send("Page.enable", {}, sessionId);
    if (url !== "about:blank") await page.navigate(url);
    return page;
  }

  // Branded Chrome 137+ ignores --load-extension; Extensions.loadUnpacked needs
  // --enable-unsafe-extension-debugging and the debugging pipe, both set at launch.
  async installExtension(dir) {
    const { id } = await this.send("Extensions.loadUnpacked", { path: path.resolve(dir) });
    return { id, origin: `chrome-extension://${id}` };
  }

  // Clicking the toolbar action is what grants the extension `activeTab` for that
  // tab (a popup page opened by URL alone gets no host access). Chrome 15x+ only.
  async triggerAction(extensionId, page) {
    const { targetInfos } = await this.send("Target.getTargets", { filter: [{ type: "tab" }] });
    const { targetInfo } = await this.send("Target.getTargetInfo", { targetId: page.targetId });
    const tab = targetInfos.find((info) => info.url === targetInfo.url && info.type === "tab");
    if (!tab) throw new Error(`No tab target found for ${targetInfo.url}`);
    await this.send("Extensions.triggerAction", { id: extensionId, targetId: tab.targetId });
  }

  async close() {
    try {
      await this.process.kill();
    } finally {
      await removeProfile(this.profileDir);
    }
  }
}

// `binary` and `name` let other Chromium-based browsers (Edge) reuse the same
// profile, pipe and extension plumbing; the default is Chrome/Chromium.
export async function launchChromium({ headless = true, binary = findChrome(), name = "chrome" } = {}) {
  if (!binary) throw new Error(`${name} not found (install it or set PREPISI_${name.toUpperCase()}).`);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepisi-chrome-"));
  const args = [
    ...(headless ? ["--headless=new"] : []),
    "--remote-debugging-pipe",
    "--enable-unsafe-extension-debugging",
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-sync",
    "--password-store=basic",
    "--use-mock-keychain",
    "about:blank"
  ];
  if (process.platform === "linux" && typeof process.getuid === "function" && process.getuid() === 0) {
    args.unshift("--no-sandbox");
  }
  const child = spawn(binary, args, { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] });
  const managed = new ManagedProcess(child);
  const browser = new ChromeBrowser(managed, profileDir, child.stdio[4], child.stdio[3], name);
  try {
    const version = await browser.send("Browser.getVersion");
    browser.version = version.product;
    return browser;
  } catch (error) {
    await browser.close();
    throw new Error(`${error.message}\n${managed.log}`);
  }
}

export function launchChrome(options = {}) {
  return launchChromium(options);
}

// --- Firefox (WebDriver BiDi over WebSocket) --------------------------------

function deserialize(value) {
  if (!value || typeof value !== "object") return value;
  switch (value.type) {
    case "undefined": return undefined;
    case "null": return null;
    case "string":
    case "boolean": return value.value;
    case "number":
      return { NaN: NaN, Infinity: Infinity, "-Infinity": -Infinity, "-0": -0 }[value.value] ?? value.value;
    case "bigint": return BigInt(value.value);
    case "array": return value.value.map(deserialize);
    case "set": return new Set(value.value.map(deserialize));
    case "map": return new Map(value.value.map(([key, item]) => [deserialize(key), deserialize(item)]));
    case "object":
      return Object.fromEntries(value.value.map(([key, item]) =>
        [typeof key === "string" ? key : String(deserialize(key)), deserialize(item)]));
    default: return value.value ?? `[${value.type}]`;
  }
}

class FirefoxPage extends BasePage {
  constructor(browser, context) {
    super();
    this.browser = browser;
    this.context = context;
  }

  async startNavigation(url) {
    await this.browser.send("browsingContext.navigate", { context: this.context, url, wait: "none" });
  }

  async evaluate(expression, { userGesture = false } = {}) {
    const result = await this.browser.send("script.evaluate", {
      expression,
      target: { context: this.context },
      awaitPromise: true,
      resultOwnership: "none",
      userActivation: userGesture
    });
    if (result.type === "exception") {
      throw new Error(result.exceptionDetails.text || JSON.stringify(result.exceptionDetails));
    }
    return deserialize(result.result);
  }

  // A trusted pointer click on the element (WebDriver actions, not element.click()):
  // Firefox only lets permissions.request run from real input, not from a script click.
  async trustedClick(selector) {
    const point = await this.evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      element.scrollIntoView({ block: "center" });
      const box = element.getBoundingClientRect();
      return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
    })()`);
    await this.browser.send("input.performActions", {
      context: this.context,
      actions: [{
        type: "pointer",
        id: "mouse",
        parameters: { pointerType: "mouse" },
        actions: [
          { type: "pointerMove", x: point.x, y: point.y, origin: "viewport" },
          { type: "pointerDown", button: 0 },
          { type: "pointerUp", button: 0 }
        ]
      }]
    });
  }

  async close() {
    await this.browser.send("browsingContext.close", { context: this.context }).catch(() => {});
  }
}

const FIREFOX_PREFS = {
  "browser.shell.checkDefaultBrowser": false,
  "browser.startup.page": 0,
  "browser.startup.homepage": "about:blank",
  "browser.aboutwelcome.enabled": false,
  "browser.tabs.warnOnClose": false,
  "datareporting.policy.dataSubmissionEnabled": false,
  "datareporting.healthreport.uploadEnabled": false,
  "toolkit.telemetry.reportingpolicy.firstRun": false,
  "app.update.auto": false,
  "app.update.enabled": false,
  "extensions.update.enabled": false,
  "extensions.getAddons.cache.enabled": false,
  "network.captive-portal-service.enabled": false,
  "network.connectivity-service.enabled": false,
  // Optional host permissions are granted without a prompt that headless cannot answer.
  "extensions.webextOptionalPermissionPrompts": false,
  "remote.log.level": "Warn"
};

class FirefoxBrowser {
  constructor(process_, profileDir, socket) {
    this.name = "firefox";
    this.process = process_;
    this.profileDir = profileDir;
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      const entry = this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id);
      if (message.type === "error") {
        entry.reject(new Error(`${entry.method}: ${message.error}: ${message.message}`));
      } else {
        entry.resolve(message.result);
      }
    });
    const failAll = () => {
      for (const { reject } of this.pending.values()) reject(new Error("Firefox connection closed"));
      this.pending.clear();
    };
    socket.addEventListener("close", failAll);
    process_.exited.then(failAll);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    const promise = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject, method }));
    this.socket.send(JSON.stringify({ id, method, params }));
    return withTimeout(promise, 30000, method);
  }

  async newPage(url = "about:blank", { background = false } = {}) {
    const { context } = await this.send("browsingContext.create", { type: "tab", background });
    const page = new FirefoxPage(this, context);
    if (url !== "about:blank") await page.navigate(url);
    return page;
  }

  async installExtension(dir) {
    const { extension } = await this.send("webExtension.install", {
      extensionData: { type: "path", path: path.resolve(dir) }
    });
    // The moz-extension:// host is a per-profile random UUID, not the add-on id.
    // Firefox records the mapping in the profile's prefs.js as soon as it assigns it.
    const prefsFile = path.join(this.profileDir, "prefs.js");
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      try {
        const line = fs.readFileSync(prefsFile, "utf8").split("\n")
          .find((entry) => entry.includes("extensions.webextensions.uuids"));
        const quoted = line?.match(/user_pref\("extensions\.webextensions\.uuids", (".*")\);/);
        const uuid = quoted && JSON.parse(JSON.parse(quoted[1]))[extension];
        if (uuid) return { id: uuid, origin: `moz-extension://${uuid}`, addonId: extension };
      } catch (_) {
        // prefs.js is not written yet.
      }
      await sleep(100);
    }
    throw new Error(`No moz-extension:// UUID recorded for ${extension}`);
  }

  async close() {
    try {
      try {
        this.socket.close();
      } catch (_) {
        // Already closed.
      }
      await this.process.kill();
    } finally {
      await removeProfile(this.profileDir);
    }
  }
}

export async function launchFirefox({ headless = true, prefs = {} } = {}) {
  const binary = findFirefox();
  if (!binary) throw new Error("Firefox not found (install it or set PREPISI_FIREFOX).");
  const profileDir = fs.mkdtempSync(path.join(firefoxProfileRoot(), "prepisi-firefox-"));
  fs.writeFileSync(path.join(profileDir, "user.js"), Object.entries({ ...FIREFOX_PREFS, ...prefs })
    .map(([key, value]) => `user_pref(${JSON.stringify(key)}, ${JSON.stringify(value)});`).join("\n"));
  const child = spawn(binary, [
    ...(headless ? ["-headless"] : []),
    "-no-remote", "-profile", profileDir, "--remote-debugging-port", "0", "about:blank"
  ], {
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      MOZ_CRASHREPORTER_DISABLE: "1",
      // Without this BiDi refuses to navigate to moz-extension:// pages.
      MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1"
    }
  });
  const managed = new ManagedProcess(child);
  try {
    const listening = new Promise((resolve, reject) => {
      const check = () => {
        const match = managed.log.match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/);
        if (match) resolve(match[1]);
      };
      for (const stream of [child.stdout, child.stderr]) stream.on("data", check);
      child.once("error", reject);
      managed.exited.then(() => reject(new Error("Firefox exited before BiDi was ready")));
    });
    const baseUrl = await withTimeout(listening, 60000, "Firefox BiDi endpoint");
    const socket = new WebSocket(`${baseUrl.replace(/\/$/, "")}/session`);
    await withTimeout(new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", () => reject(new Error("Firefox BiDi socket failed")), { once: true });
    }), 15000, "Firefox BiDi socket");
    const browser = new FirefoxBrowser(managed, profileDir, socket);
    try {
      const session = await browser.send("session.new", { capabilities: {} });
      browser.version = session.capabilities?.browserVersion;
      return browser;
    } catch (error) {
      await browser.close();
      throw error;
    }
  } catch (error) {
    await managed.kill();
    await removeProfile(profileDir);
    throw new Error(`${error.message}\n${managed.log}`);
  }
}

export function launchBrowser(name, options) {
  if (name === "chrome") return launchChrome(options);
  if (name === "firefox") return launchFirefox(options);
  throw new Error(`Unknown browser: ${name}`);
}

// Resolves --browser=chrome|firefox|all to the list of browsers to run.
export function parseBrowserFlag(argv) {
  const flag = argv.find((arg) => arg.startsWith("--browser="));
  const value = flag ? flag.slice("--browser=".length) : "all";
  if (value === "all") return [...BROWSER_NAMES];
  if (!BROWSER_NAMES.includes(value)) {
    throw new Error(`--browser must be one of ${BROWSER_NAMES.join(", ")}, all (got "${value}")`);
  }
  return [value];
}

// Runs `task(browserName)` per requested browser, skipping browsers that are not
// installed, and returns { ran, skipped }.
export async function forEachBrowser(names, task, log = console.log) {
  const ran = [];
  const skipped = [];
  for (const name of names) {
    if (!findBrowser(name)) {
      skipped.push(name);
      log(`SKIP ${name}: binary not found (set PREPISI_${name.toUpperCase()} to its path).`);
      continue;
    }
    ran.push(name);
    await task(name);
  }
  return { ran, skipped };
}

// --- Local static server ----------------------------------------------------

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

// Serves files below `root` on an ephemeral 127.0.0.1 port. Resolves to
// { server, origin, close }.
export async function startStaticServer(root) {
  const base = path.resolve(root);
  const server = http.createServer((request, response) => {
    let filePath;
    try {
      filePath = path.resolve(base, `.${decodeURIComponent(new URL(request.url, "http://localhost").pathname)}`);
    } catch (_) {
      filePath = null;
    }
    if (!filePath || (filePath !== base && !filePath.startsWith(base + path.sep))) {
      response.writeHead(403, { "Content-Type": "text/plain" });
      response.end("Forbidden");
      return;
    }
    fs.readFile(filePath, (error, data) => {
      if (error) {
        response.writeHead(404, { "Content-Type": "text/plain" });
        response.end("Not Found");
        return;
      }
      response.writeHead(200, { "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream" });
      response.end(data);
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    server,
    port: server.address().port,
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => {
      server.closeAllConnections?.();
      server.close(resolve);
    })
  };
}
