(function initialisePrepisiPageController(root) {
  "use strict";

  const CONTROLLER_VERSION = "0.9.1";
  if (root.__PREPISI__?.version === CONTROLLER_VERSION) return;
  if (root.__PREPISI__) {
    try { root.__PREPISI__.apply({ targetScript: "original", targetDialect: "original" }); } catch (_) {}
    try { delete root.__PREPISI__; } catch (_) { root.__PREPISI__ = undefined; }
  }
  if (!root.PrepisiConverter) throw new Error("Prepiši converter is not loaded.");

  const EXCLUDED_SELECTOR = [
    "script", "style", "noscript", "textarea", "input", "select", "option",
    "code", "pre", "kbd", "samp", "svg", "math", "canvas", "iframe",
    "[contenteditable]:not([contenteditable='false'])", "[translate='no']",
    ".notranslate", "[data-prepisi-ignore]"
  ].join(",");
  const SUPPORTED_LANGUAGES = new Set(["sr", "hr", "bs", "cnr", "sh", "hbs"]);
  const originalText = new WeakMap();
  const lastOutput = new WeakMap();
  const nodeHighlightRanges = new WeakMap();
  // Weak on purpose: nothing here may keep a node the page removed alive.
  const HIGHLIGHT_NAME = "prepisi-dialect-change";
  let dialectHighlight = null;
  let active = false;
  let currentOptions = {
    targetScript: "original",
    targetDialect: "original",
    highlightDialectChanges: false,
    customProtectedTerms: [],
    respectForeignLanguageSpans: true,
    localizeCapitals: true
  };

  function isSupportedLanguage(language) {
    return SUPPORTED_LANGUAGES.has(String(language).toLocaleLowerCase("en").split("-")[0]);
  }

  function isEligibleParent(parent) {
    if (parent.closest(EXCLUDED_SELECTOR)) return false;

    if (currentOptions.respectForeignLanguageSpans) {
      const languageElement = parent.closest("[lang]");
      // A root language is often wrong on news sites; explicit nested spans are
      // much stronger evidence and are therefore preserved.
      if (languageElement && languageElement !== document.documentElement &&
          !isSupportedLanguage(languageElement.getAttribute("lang"))) return false;
    }
    return true;
  }

  function isEligible(node, parentVerdicts) {
    const parent = node.parentElement;
    if (!parent || !node.nodeValue || !node.nodeValue.trim()) return false;

    // Sibling text nodes share the ancestor checks within a synchronous batch.
    let eligible = parentVerdicts.get(parent);
    if (eligible === undefined) {
      eligible = isEligibleParent(parent);
      parentVerdicts.set(parent, eligible);
    }
    return eligible;
  }

  function remember(node) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
  }

  // 32-bit FNV-1a over the UTF-16 code units, packed with the length (mod 2^21)
  // into one safe-integer number. Stands in for the converted string, which
  // would otherwise stay in memory for every text node. Used only to tell
  // "the page wrote our own output back" from "the page wrote something new".
  // A collision (same length and same 32-bit hash, about 2^-32 per pair of
  // different strings) would make the observer treat a genuinely new page text
  // as our own output, leaving that one node unconverted until its next change.
  function fingerprint(text) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) {
      hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    }
    return (text.length % 0x200000) * 0x100000000 + (hash >>> 0);
  }

  function canHighlight() {
    return Boolean(root.CSS?.highlights && typeof root.Highlight === "function" &&
      typeof document.createRange === "function");
  }

  function ensureHighlight() {
    if (!canHighlight()) return null;
    if (!dialectHighlight) {
      dialectHighlight = new root.Highlight();
      root.CSS.highlights.set(HIGHLIGHT_NAME, dialectHighlight);
    }
    return dialectHighlight;
  }

  function clearNodeHighlights(node) {
    const ranges = nodeHighlightRanges.get(node) || [];
    if (dialectHighlight) {
      for (const range of ranges) dialectHighlight.delete(range);
    }
    nodeHighlightRanges.delete(node);
  }

  function highlightNode(node, offsets) {
    clearNodeHighlights(node);
    if (!currentOptions.highlightDialectChanges || offsets.length === 0) return 0;
    const highlight = ensureHighlight();
    if (!highlight) return 0;
    const ranges = [];
    for (const offset of offsets) {
      const range = document.createRange();
      range.setStart(node, offset.start);
      range.setEnd(node, offset.end);
      highlight.add(range);
      ranges.push(range);
    }
    nodeHighlightRanges.set(node, ranges);
    return ranges.length;
  }

  function renderNode(node, stats, parentVerdicts) {
    if (!isEligible(node, parentVerdicts)) return;
    remember(node);
    const original = originalText.get(node);
    const converted = root.PrepisiConverter.convertTextDetailed(original, currentOptions);
    clearNodeHighlights(node);
    lastOutput.set(node, fingerprint(converted.text));
    stats.visitedTextNodes += 1;
    if (node.nodeValue !== converted.text) {
      node.nodeValue = converted.text;
      stats.changedTextNodes += 1;
    }
    stats.highlightedWords += highlightNode(node, converted.dialectRanges);
  }

  function walk(startNode, stats, parentVerdicts) {
    if (!startNode) return;
    if (startNode.nodeType === Node.TEXT_NODE) {
      renderNode(startNode, stats, parentVerdicts);
      return;
    }
    if (startNode.nodeType !== Node.ELEMENT_NODE && startNode.nodeType !== Node.DOCUMENT_NODE) return;
    const walker = document.createTreeWalker(startNode, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) renderNode(node, stats, parentVerdicts);
  }

  function restoreOriginal() {
    let restoredTextNodes = 0;
    observer.disconnect();
    // No strong list of converted nodes is kept (it would pin every node the
    // page later removes). A node was converted exactly when originalText has
    // it, so walk the live document, the superset of everything walk() visits,
    // and restore those. Detached nodes are unreachable here and simply die
    // with the page's own references; moved nodes are found at their new place.
    const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const original = originalText.get(node);
      if (original === undefined) continue;
      clearNodeHighlights(node);
      if (node.nodeValue !== original) {
        node.nodeValue = original;
        restoredTextNodes += 1;
      }
      // Forget the node: a later apply must capture whatever text the page
      // holds then, not this stale original.
      originalText.delete(node);
      lastOutput.delete(node);
    }
    if (dialectHighlight) dialectHighlight.clear();
    active = false;
    return restoredTextNodes;
  }

  function observe() {
    const rootNode = document.documentElement;
    if (rootNode) observer.observe(rootNode, { subtree: true, childList: true, characterData: true });
  }

  const observer = new MutationObserver((mutations) => {
    if (!active) return;
    observer.disconnect();
    const stats = { visitedTextNodes: 0, changedTextNodes: 0, highlightedWords: 0 };
    const parentVerdicts = new WeakMap();
    for (const mutation of mutations) {
      if (mutation.type === "characterData") {
        const node = mutation.target;
        if (fingerprint(node.nodeValue) !== lastOutput.get(node)) originalText.set(node, node.nodeValue);
        renderNode(node, stats, parentVerdicts);
      }
      for (const addedNode of mutation.addedNodes || []) walk(addedNode, stats, parentVerdicts);
    }
    observe();
  });

  function apply(suppliedOptions = {}) {
    const normalised = root.PrepisiConverter.normaliseOptions(suppliedOptions);
    currentOptions = {
      ...normalised,
      highlightDialectChanges: suppliedOptions.highlightDialectChanges === true,
      respectForeignLanguageSpans: suppliedOptions.respectForeignLanguageSpans !== false
    };

    if (currentOptions.targetScript === "original" && currentOptions.targetDialect === "original") {
      return {
        active: false,
        changedTextNodes: 0,
        restoredTextNodes: restoreOriginal(),
        options: currentOptions
      };
    }

    observer.disconnect();
    active = true;
    const stats = { visitedTextNodes: 0, changedTextNodes: 0, highlightedWords: 0 };
    walk(document.body || document.documentElement, stats, new WeakMap());
    observe();
    return { active: true, ...stats, restoredTextNodes: 0, options: currentOptions };
  }

  function getStatus() {
    return { active, options: currentOptions };
  }

  root.__PREPISI__ = Object.freeze({ version: CONTROLLER_VERSION, apply, getStatus });
})(globalThis);
