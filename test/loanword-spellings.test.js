"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const loanwords = require("../src/loanword-spellings.js");

test("exposes frozen lookup and entry tables", () => {
  assert.ok(Object.isFrozen(loanwords.LATIN_TO_CYRILLIC));
  assert.ok(Object.isFrozen(loanwords.ENTRIES));
  assert.ok(loanwords.ENTRIES.length >= 60);
  for (const entry of loanwords.ENTRIES) {
    assert.ok(Object.isFrozen(entry) && Object.isFrozen(entry.forms) && Object.isFrozen(entry.sources), entry.lemma);
    assert.ok(entry.lemma && entry.serbian && entry.forms.length > 0, entry.lemma);
    assert.ok(entry.sources.length > 0 && entry.sources.every((url) => /^https:\/\//.test(url)), entry.lemma);
    assert.ok(entry.forms.some(([latin, cyrillic]) => latin === entry.lemma && cyrillic === entry.serbian), entry.lemma);
  }
});

test("LATIN_TO_CYRILLIC is exactly the union of the ENTRIES forms", () => {
  const fromEntries = new Map(loanwords.ENTRIES.flatMap((entry) => entry.forms));
  assert.equal(fromEntries.size, loanwords.ENTRIES.reduce((total, entry) => total + entry.forms.length, 0));
  assert.deepEqual(
    Object.entries(loanwords.LATIN_TO_CYRILLIC).sort(),
    Array.from(fromEntries).sort()
  );
});

test("keys are lowercase Latin words and values are lowercase Cyrillic", () => {
  for (const [latin, cyrillic] of Object.entries(loanwords.LATIN_TO_CYRILLIC)) {
    assert.match(latin, /^[a-z]+(?:-[a-z]+)*$/u, latin);
    assert.doesNotMatch(cyrillic, /\p{Script=Latin}/u, `${latin} -> ${cyrillic}`);
    assert.match(cyrillic, /^\p{Script=Cyrillic}+(?:-\p{Script=Cyrillic}+)*$/u, `${latin} -> ${cyrillic}`);
    assert.equal(cyrillic, cyrillic.toLowerCase(), `${latin} -> ${cyrillic}`);
  }
});

test("the data is the reviewed Serbian paradigm for summit, jazz and pizza", () => {
  const forms = loanwords.LATIN_TO_CYRILLIC;
  assert.deepEqual(
    ["summit", "summita", "summitu", "summitom", "summiti", "summite", "summitima"].map((key) => forms[key]),
    ["самит", "самита", "самиту", "самитом", "самити", "самите", "самитима"]
  );
  assert.deepEqual(
    ["jazz", "jazza", "jazzu", "jazzom", "online", "e-mail", "e-mailovi"].map((key) => forms[key]),
    ["џез", "џеза", "џезу", "џезом", "онлајн", "имејл", "имејлови"]
  );
  assert.deepEqual(
    ["pizza", "pizze", "pizzi", "pizzu", "pizzom", "pizzama"].map((key) => forms[key]),
    ["пица", "пице", "пици", "пицу", "пицом", "пицама"]
  );
});

test("-i nouns with a -ja genitive and the RSJ spellings keep their reviewed forms", () => {
  const forms = loanwords.LATIN_TO_CYRILLIC;
  assert.deepEqual(
    ["rugby", "rugbyja", "rugbyju", "rugbyjem", "taxijima", "derbyja"].map((key) => forms[key]),
    ["рагби", "рагбија", "рагбију", "рагбијем", "таксијима", "дербија"]
  );
  assert.equal(forms.spaghetti, "шпагети");
  assert.equal(forms.bodybuilding, "боди-билдинг");
});
