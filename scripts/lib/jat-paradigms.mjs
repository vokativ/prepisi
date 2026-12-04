// Grammar-driven Ekavian/Ijekavian paradigm generator.
//
// Input: one reference lemma pair (data/rsj-2011/lemmas.json entry) with the
// grammatical hints parsed from the Matica srpska Речник српскога језика
// (2011) head line. Output: aligned inflected Latin surface pairs.
//
// A variety-neutral inflection engine runs twice, once with the Ekavian and
// once with the Ijekavian lemma plus its hints. The jat alternations then come
// from the lemma's own stem, RSJ's second-stem hints (A1 neuter augment, A5/A8
// verbs, `-io` participles), RSJ's `comp.` hint (A3) and rule R2 (A2, short
// masculine `-ov-` plurals). Rule sources: Pravopis srpskoga jezika 2010,
// §§8-10 (pp. 22-29); Stanojčić-Popović §§145-150 (pp. 60-62); Hrvatska
// gramatika §§192-201 (pp. 88-90). See research/GRAMMAR_PARADIGMS.md.
//
// Pure, dependency-free and deterministic. Generated pairs are a
// supplementary source: they must go through the same blocked-pair and
// reviewed-pair filtering as every other generated source.

export const CORE_FAMILIES = Object.freeze([
  "noun",
  "adj",
  "adv",
  "verb-inf",
  "verb-pres",
  "verb-imp",
  "verb-lpart",
]);

// Families that are 25-70 % unattested in the srLex/hrLex backtest; only
// produced when named explicitly in `options.families`.
export const OPTIONAL_FAMILIES = Object.freeze([
  "adj-comp",
  "adj-sup",
  "adv-comp",
  "adv-sup",
  "verb-aor",
  "verb-impf",
  "verb-ger",
  "verb-ppp",
]);

export const ALL_FAMILIES = Object.freeze([...CORE_FAMILIES, ...OPTIONAL_FAMILIES]);

const V = "aeiou";
const PALATAL_END = ["š", "ž", "č", "ć", "đ", "dž", "j", "lj", "nj"];
const SIB = { k: "c", g: "z", h: "s" };
const PAL = { k: "č", g: "ž", h: "š" };
const JOT2 = [["st", "šć"], ["zd", "žđ"], ["sl", "šlj"], ["sn", "šnj"], ["zn", "žnj"], ["šn", "šnj"]];
const JOT1 = {
  t: "ć", d: "đ", s: "š", z: "ž", l: "lj", n: "nj", k: "č", g: "ž", h: "š", c: "č",
  b: "blj", p: "plj", m: "mlj", v: "vlj", f: "flj", r: "r",
};
const PFX = "(?:do|iz|od|pre|na|za|po|u|uz|pod|raz|s|sa|ob|pro|pri|nad|ras)";
const NETI = new RegExp(`^${PFX}neti$`);
const NIJETI = new RegExp(`^${PFX}nijeti$`);

const last = (s, n = 1) => s.slice(-n);
const chop = (s, n) => s.slice(0, Math.max(s.length - n, 0));
const endsAny = (s, list) => list.some((x) => s.endsWith(x));
const isVowel = (c) => V.includes(c); // '' counts as a vowel, as in the research prototype
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function nsyl(w) {
  const vowels = w.replace(/ije|je(?=[^aeiou]|$)/g, "e").match(/[aeiou]/g)?.length ?? 0;
  const syllabicR = /[aeiou]/.test(w) ? 0 : w.replace(/[aeiou]/g, "").includes("r") ? 1 : 0;
  return vowels + syllabicR;
}

function jotate(stem) {
  for (const [k, v] of JOT2) if (stem.endsWith(k)) return chop(stem, k.length) + v;
  if (endsAny(stem, ["dž", "lj", "nj", "č", "ć", "đ", "š", "ž", "j"])) return stem;
  const l = last(stem);
  if (own(JOT1, l)) return chop(stem, 1) + JOT1[l];
  return stem;
}

const sibil = (stem) => (own(SIB, last(stem)) ? chop(stem, 1) + SIB[last(stem)] : stem);

// ---------------------------------------------------------------- jat alignment

// Align the Ekavian lemma with the Ijekavian lemma: every Ekavian `e` maps to
// `e`, `je`, `ije` or `i`; every other character must match itself. Returns
// [[index in ek, reflex], ...] preferring the fewest non-identity choices.
export function alignJat(ek, ij) {
  const n = ek.length;
  const m = ij.length;
  const memo = new Map();
  const go = (a, b) => {
    if (a === n) return b === m ? { cost: 0, sites: [] } : null;
    const key = a * (m + 1) + b;
    if (memo.has(key)) return memo.get(key);
    let res = null;
    const c = ek[a];
    const cands = [];
    if (c === "e") {
      for (const r of ["e", "je", "ije", "i"]) if (ij.startsWith(r, b)) cands.push(r);
    } else if (b < m && ij[b] === c) {
      cands.push(c);
    }
    for (const r of cands) {
      const sub = go(a + 1, b + r.length);
      if (!sub) continue;
      const cost = sub.cost + (r === c ? 0 : 1);
      if (res === null || cost < res.cost) res = { cost, sites: c === "e" ? [[a, r], ...sub.sites] : sub.sites };
    }
    memo.set(key, res);
    return res;
  };
  return go(0, 0)?.sites ?? null;
}

// Copy the jat reflexes of the Ekavian lemma onto an inflected Ekavian form
// that shares a prefix and/or suffix with the lemma.
function projectNaive(ek, sites, form) {
  let p = 0;
  while (p < form.length && p < ek.length && form[p] === ek[p]) p++;
  let s = 0;
  while (s < form.length - p && s < ek.length - p && form[form.length - 1 - s] === ek[ek.length - 1 - s]) s++;
  const mapped = new Map();
  for (const [k, r] of sites) {
    if (k < p) mapped.set(k, r);
    else if (k >= ek.length - s) mapped.set(form.length - (ek.length - k), r);
  }
  let out = "";
  for (let i = 0; i < form.length; i++) out += mapped.has(i) ? mapped.get(i) : form[i];
  return out;
}

// ---------------------------------------------------------------- hints

const hintOf = (hints, key, variety) => hints?.[key]?.[variety] ?? null;

// ---------------------------------------------------------------- nouns

function nounStems(lemma, g, gen, plv) {
  let decl;
  let sg;
  if (g === "f") {
    [decl, sg] = lemma.endsWith("a") ? ["f-a", chop(lemma, 1)] : ["f-c", lemma];
  } else if (g === "m") {
    if (lemma.endsWith("a")) [decl, sg] = ["f-a", chop(lemma, 1)];
    else if (lemma.endsWith("eo")) [decl, sg] = ["m", `${chop(lemma, 2)}el`];
    else if (lemma.endsWith("io")) [decl, sg] = ["m", `${chop(lemma, 2)}ijel`];
    else [decl, sg] = ["m", lemma];
  } else if (lemma.endsWith("o")) {
    [decl, sg] = ["n-o", chop(lemma, 1)];
  } else if (lemma.endsWith("e")) {
    [decl, sg] = ["n-e", chop(lemma, 1)];
  } else {
    [decl, sg] = ["n-o", lemma];
  }
  if (gen) {
    if ((decl === "m" || decl === "n-o" || decl === "n-e") && gen.endsWith("a")) sg = chop(gen, 1);
    else if (decl === "f-a" && gen.endsWith("e")) sg = chop(gen, 1);
    else if (decl === "f-c" && gen.endsWith("i")) sg = chop(gen, 1);
  }
  let pl = sg;
  let ov = null;
  if (decl === "m" && nsyl(lemma) === 1 && !endsAny(lemma, [...V]) && !plv) {
    ov = endsAny(lemma, PALATAL_END) ? "ev" : "ov";
  }
  if (plv) {
    if (decl === "m" && plv.endsWith("ovi")) [pl, ov] = [chop(plv, 3), "ov"];
    else if (decl === "m" && plv.endsWith("evi")) [pl, ov] = [chop(plv, 3), "ev"];
    else if ((decl === "m" || decl === "f-c") && plv.endsWith("i")) pl = chop(plv, 1);
    else if (decl === "f-a" && plv.endsWith("e")) pl = chop(plv, 1);
    else if (decl.startsWith("n") && plv.endsWith("a")) pl = chop(plv, 1);
  }
  return { decl, sg, pl, ov };
}

function nounPair(ek, ij, g, hints, sites) {
  const gek = hintOf(hints, "gen", "ek");
  let gij = hintOf(hints, "gen", "ij");
  const sEk = nounStems(ek, g, gek, hintOf(hints, "pl", "ek"));
  if (gij === null && gek !== null && sites) gij = projectNaive(ek, sites, gek);
  const pij = hintOf(hints, "pl", "ij");
  const sIj = nounStems(ij, g, gij, pij);
  if (pij === null && sIj.ov && sIj.decl === "m") {
    // R2: monosyllabic masculine with -ov- plural: long ije -> je, not after
    // r and not before -st/-ev/-ež/-eč (Pravopis §9д p. 26; HG §193a p. 88).
    const m = /^(.*[^aeiour])ije([^aeiou]+)$/.exec(sIj.pl);
    if (m && !endsAny(sIj.pl, ["st", "ev", "ež", "eč"])) sIj.pl = `${m[1]}je${m[2]}`;
  }
  return [sEk, sIj];
}

function nounForms(g, lemma, st) {
  const { sg, pl, ov, decl } = st;
  const F = { Nsg: lemma };
  const soft = endsAny(sg, PALATAL_END);
  if (decl === "f-a") {
    F.Gsg = `${sg}e`;
    F.Dsg = `${own(SIB, last(sg)) ? sibil(sg) : sg}i`;
    F.Lsg = F.Dsg;
    F.Asg = `${sg}u`;
    F.Isg = `${sg}om`;
    F.Vsg = `${sg}o`;
    F.Npl = `${pl}e`;
    F.Gpl = `${pl}a`;
    F.Dpl = `${pl}ama`;
    F.Apl = `${pl}e`;
    F.Ipl = `${pl}ama`;
    F.Lpl = `${pl}ama`;
    if (pl.length >= 2 && !isVowel(last(pl)) && !isVowel(last(pl, 2)[0]) && !endsAny(pl, ["lj", "nj", "dž"]) && !["st", "št", "zd"].includes(last(pl, 2))) {
      F.Gpl = `${chop(pl, 1)}a${last(pl)}a`; // A6: inserted a in the genitive plural
    }
  } else if (decl === "f-c") {
    F.Gsg = `${sg}i`;
    F.Dsg = `${sg}i`;
    F.Lsg = `${sg}i`;
    if (lemma.endsWith("st")) F.Isg = `${chop(lemma, 2)}šću`;
    else if (lemma.endsWith("t")) F.Isg = `${chop(lemma, 1)}ću`;
    else if ("bpmvf".includes(last(lemma))) F.Isg = `${lemma}lju`;
    else F.Isg = `${lemma}ju`;
    F.Npl = `${pl}i`;
    F.Gpl = `${pl}i`;
    F.Dpl = `${pl}ima`;
    F.Apl = `${pl}i`;
    F.Ipl = `${pl}ima`;
    F.Lpl = `${pl}ima`;
  } else if (decl === "m") {
    F.Gsg = `${sg}a`;
    F.Dsg = `${sg}u`;
    F.Lsg = `${sg}u`;
    F.Isg = `${sg}${soft || sg.endsWith("c") ? "em" : "om"}`;
    F.Vsg = own(PAL, last(sg)) ? `${chop(sg, 1)}${PAL[last(sg)]}e` : `${sg}${soft ? "u" : "e"}`;
    const p = pl + (ov ?? "");
    const pi = ov ? p : own(SIB, last(p)) ? sibil(p) : p;
    F.Npl = `${pi}i`;
    F.Gpl = `${p}a`;
    F.Dpl = `${pi}ima`;
    F.Apl = `${p}e`;
    F.Ipl = `${pi}ima`;
    F.Lpl = `${pi}ima`;
    if (endsAny(lemma, ["ac", "ak", "ec", "ek", "ar", "an", "en", "ep", "el", "er"]) && sg === chop(lemma, 2) + last(lemma)) {
      F.Gpl = `${lemma}a`; // fleeting a/e: the genitive plural keeps the vowel (belaca)
    }
  } else {
    // n-o / n-e
    F.Gsg = `${sg}a`;
    F.Dsg = `${sg}u`;
    F.Lsg = `${sg}u`;
    F.Isg = decl === "n-e" && soft ? `${sg}em` : `${sg}om`;
    F.Vsg = lemma;
    F.Npl = `${pl}a`;
    F.Gpl = `${pl}a`;
    F.Dpl = `${pl}ima`;
    F.Apl = `${pl}a`;
    F.Ipl = `${pl}ima`;
    F.Lpl = `${pl}ima`;
  }
  return F;
}

// ---------------------------------------------------------------- adjectives

function adjForms(stem, mn, definite = true) {
  const F = {
    "m.N": mn, "m.G": `${stem}a`, "m.D": `${stem}u`, "m.I": `${stem}im`, "m.L": `${stem}u`,
    "f.N": `${stem}a`, "f.G": `${stem}e`, "f.D": `${stem}oj`, "f.A": `${stem}u`, "f.I": `${stem}om`, "f.L": `${stem}oj`,
    "n.N": `${stem}o`, "n.G": `${stem}a`, "n.D": `${stem}u`, "n.I": `${stem}im`, "n.L": `${stem}u`,
    "m.pN": `${stem}i`, "m.pG": `${stem}ih`, "m.pD": `${stem}im`, "m.pDa": `${stem}ima`, "m.pA": `${stem}e`,
    "f.pN": `${stem}e`, "n.pN": `${stem}a`,
  };
  if (definite) {
    Object.assign(F, {
      "m.dN": `${stem}i`, "m.dG": `${stem}og`, "m.dGa": `${stem}oga`, "m.dD": `${stem}om`, "m.dDu": `${stem}omu`,
      "m.dDe": `${stem}ome`, "m.dI": `${stem}im`, "m.dL": `${stem}om`, "n.dG": `${stem}og`, "n.dD": `${stem}om`,
    });
  }
  return F;
}

function compForms(cs) {
  return {
    "m.N": `${cs}i`, "m.G": `${cs}eg`, "m.Ga": `${cs}ega`, "m.D": `${cs}em`, "m.Du": `${cs}emu`, "m.I": `${cs}im`,
    "f.N": `${cs}a`, "f.G": `${cs}e`, "f.D": `${cs}oj`, "f.A": `${cs}u`, "f.I": `${cs}om`,
    "n.N": `${cs}e`,
    "m.pN": `${cs}i`, "m.pG": `${cs}ih`, "m.pD": `${cs}im`, "m.pDa": `${cs}ima`, "f.pN": `${cs}e`, "n.pN": `${cs}a`,
  };
}

function adjStem(lemma, fem) {
  if (lemma.endsWith("i")) return ["def", chop(lemma, 1)];
  if (fem && fem.endsWith("a") && fem.slice(0, 2) === lemma.slice(0, 2)) return ["indef", chop(fem, 1)];
  if (endsAny(lemma, ["eo", "ao", "io", "uo"])) return ["indef", `${chop(lemma, 1)}l`];
  return ["indef", lemma];
}

function adjAll(lemma, fem, comp, withComp = true) {
  const [kind, st] = adjStem(lemma, fem);
  const F = {};
  if (kind === "indef") {
    for (const [k, v] of Object.entries(adjForms(st, lemma, true))) F[`A.${k}`] = v;
  } else {
    const d = adjForms(st, `${st}i`, true);
    F["A.m.N"] = `${st}i`;
    for (const k of ["f.N", "f.G", "f.D", "f.A", "f.I", "f.L", "n.N", "m.pN", "m.pG", "m.pD", "m.pDa", "m.pA", "f.pN", "n.pN"]) F[`A.${k}`] = d[k];
    Object.assign(F, {
      "A.m.G": `${st}og`, "A.m.Ga": `${st}oga`, "A.m.D": `${st}om`, "A.m.Du": `${st}omu`, "A.m.De": `${st}ome`,
      "A.m.I": `${st}im`, "A.n.G": `${st}og`, "A.n.D": `${st}om`,
    });
  }
  if (kind === "indef" && withComp) {
    let cs = null;
    if (comp && (comp.endsWith("i") || comp.endsWith("e"))) cs = chop(comp, 1);
    if (cs === null) cs = st + (isVowel(last(st)) ? "j" : "ij"); // regular -iji / -ji (HG §193c)
    for (const [k, v] of Object.entries(compForms(cs))) {
      F[`C.${k}`] = v;
      F[`S.${k}`] = `naj${v}`;
    }
  }
  return F;
}

// ---------------------------------------------------------------- adverbs

function advAll(lemma, comp) {
  const F = { "R.p": lemma };
  if (lemma.endsWith("o")) {
    const cform = comp && comp.endsWith("e") ? comp : `${chop(lemma, 1)}ije`;
    F["R.c"] = cform;
    F["R.s"] = `naj${cform}`;
  }
  return F;
}

// ---------------------------------------------------------------- verbs

function presClass(inf, pres1) {
  if (pres1 && pres1.length > 3) {
    for (const [end, t] of [["im", "i"], ["am", "a"], ["em", "e"]]) {
      if (pres1.endsWith(end)) return [t, chop(pres1, 2)];
    }
  }
  if (/[^aeiou]r(?:e|ije)ti$/.test(inf)) return ["e", inf.endsWith("reti") ? chop(inf, 3) : chop(inf, 5)]; // umreti -> umrem
  if (NETI.test(inf)) return ["e", `${chop(inf, 3)}s`]; // doneti -> donesem
  if (NIJETI.test(inf)) return ["e", `${chop(inf, 5)}s`]; // donijeti -> donesem
  if (inf.endsWith("ovati") || inf.endsWith("ivati")) return ["e", `${chop(inf, 5)}uj`];
  if (inf.endsWith("ati")) return ["a", chop(inf, 3)];
  if (inf.endsWith("iti")) return ["i", chop(inf, 3)];
  if (inf.endsWith("ijeti")) return ["i", chop(inf, 5)];
  if (inf.endsWith("jeti")) return ["i", chop(inf, 4)];
  if (inf.endsWith("eti")) return ["i", chop(inf, 3)];
  if (inf.endsWith("nuti")) return ["e", chop(inf, 2)];
  return [null, null];
}

const PERSONS6 = ["1sg", "2sg", "3sg", "1pl", "2pl", "3pl"];
const PERSONS5 = ["1sg", "2sg", "3sg", "1pl", "2pl"];
const LP_ENDINGS = [["f.sg", "la"], ["n.sg", "lo"], ["m.pl", "li"], ["f.pl", "le"], ["n.pl", "la"]];

function setList(F, prefix, keys, endings, stem) {
  keys.forEach((k, i) => {
    F[`${prefix}.${k}`] = stem + endings[i];
  });
}

function verbAll(inf, hints, v) {
  const F = { inf };
  const [t, P] = presClass(inf, hintOf(hints, "pres", v));
  const IS = inf.endsWith("ti") ? chop(inf, 2) : null;
  let stem = P;
  const pres1 = hintOf(hints, "pres", v);
  if (t && pres1 !== null && pres1.endsWith("ujem") && endsAny(inf, ["ovati", "ivati"])) stem = `${chop(inf, 5)}uj`;
  if (t === "a") {
    setList(F, "pres", PERSONS6, ["am", "aš", "a", "amo", "ate", "aju"], stem);
    F["imp.2sg"] = `${stem}aj`;
    F["imp.1pl"] = `${stem}ajmo`;
    F["imp.2pl"] = `${stem}ajte`;
    F["ger.pres"] = `${stem}ajući`;
  } else if (t === "e") {
    setList(F, "pres", PERSONS5, ["em", "eš", "e", "emo", "ete"], stem);
    F["pres.3pl"] = `${stem}${isVowel(last(stem)) ? "ju" : "u"}`;
    const j = stem.endsWith("j");
    F["imp.2sg"] = j ? stem : `${stem}i`;
    F["imp.1pl"] = j ? `${stem}mo` : `${stem}imo`;
    F["imp.2pl"] = j ? `${stem}te` : `${stem}ite`;
    F["ger.pres"] = `${stem}ući`;
  } else if (t === "i") {
    setList(F, "pres", PERSONS5, ["im", "iš", "i", "imo", "ite"], stem);
    F["pres.3pl"] = `${stem}e`;
    F["imp.2sg"] = `${stem}i`;
    F["imp.1pl"] = `${stem}imo`;
    F["imp.2pl"] = `${stem}ite`;
    F["ger.pres"] = `${stem}eći`;
    setList(F, "impf", PERSONS6, ["ah", "aše", "aše", "asmo", "aste", "ahu"], jotate(stem));
  }
  const lp = hintOf(hints, "lpart", v);
  if (/[^aeiou]r(?:e|ije)ti$/.test(inf)) {
    const st = inf.endsWith("reti") ? chop(inf, 3) : chop(inf, 5);
    F["lp.m.sg"] = `${st}o`;
    for (const [k, e] of LP_ENDINGS) F[`lp.${k}`] = st + e;
  } else if (IS && isVowel(last(IS))) {
    F["lp.m.sg"] = `${IS}o`.replace(/i?jeo$/, "io"); // R4: ije/je + o(<l) -> io (Pravopis §8г p. 24, HG §196)
    for (const [k, e] of LP_ENDINGS) F[`lp.${k}`] = IS + e;
    setList(F, "aor", PERSONS6, ["h", "", "", "smo", "ste", "še"], IS);
  } else if (lp && lp.endsWith("ao") && lp.length > 3) {
    F["lp.m.sg"] = lp;
    for (const [k, e] of LP_ENDINGS) F[`lp.${k}`] = chop(lp, 2) + e;
  }
  const imf = hintOf(hints, "impf", v);
  if (imf && imf.endsWith("ah")) {
    setList(F, "impf", PERSONS6, ["ah", "aše", "aše", "asmo", "aste", "ahu"], chop(imf, 2));
  } else if (IS && IS.endsWith("a")) {
    setList(F, "impf", PERSONS6, ["h", "še", "še", "smo", "ste", "hu"], IS);
  }
  if (IS && isVowel(last(IS))) F["ger.past"] = `${IS}vši`;
  let pp = hintOf(hints, "ppp", v);
  if (!pp && IS) {
    if (inf.endsWith("ati")) pp = `${IS}n`;
    else if (NETI.test(inf) || NIJETI.test(inf)) pp = `${IS}t`;
    else if (inf.endsWith("iti") || inf.endsWith("eti")) pp = stem ? `${jotate(stem)}en` : null;
    else if (inf.endsWith("nuti")) pp = `${IS}t`;
  }
  if (pp && (pp.endsWith("n") || pp.endsWith("t"))) {
    for (const [k, val] of Object.entries(adjAll(pp, null, null, false))) F[`pp.${k}`] = val;
  }
  return F;
}

// ---------------------------------------------------------------- driver

function familyOf(kind, slot) {
  if (kind === "noun") return "noun";
  if (kind === "adj") return slot.startsWith("C.") ? "adj-comp" : slot.startsWith("S.") ? "adj-sup" : "adj";
  if (kind === "adv") return slot === "R.c" ? "adv-comp" : slot === "R.s" ? "adv-sup" : "adv";
  if (slot === "inf") return "verb-inf";
  if (slot.startsWith("pres.")) return "verb-pres";
  if (slot.startsWith("imp.")) return "verb-imp";
  if (slot.startsWith("lp.")) return "verb-lpart";
  if (slot.startsWith("aor.")) return "verb-aor";
  if (slot.startsWith("impf.")) return "verb-impf";
  if (slot.startsWith("ger.")) return "verb-ger";
  return "verb-ppp";
}

function defaultGender(ek) {
  if (ek.endsWith("a")) return "f";
  if (ek.endsWith("o") || ek.endsWith("e")) return "n";
  return "m";
}

function isPluralTantum(g, ek) {
  return (g === "f" && ek.endsWith("e")) || (g === "n" && ek.endsWith("a")) || (g === "m" && endsAny(ek, ["i", "e"]));
}

function slotPairs(entry, ek, ij) {
  const hints = entry.hints;
  switch (entry.pos) {
    case "noun": {
      const g = hints?.gender ?? defaultGender(ek);
      if (isPluralTantum(g, ek)) return { kind: "noun", pairs: [] };
      const sites = alignJat(ek, ij);
      const [sEk, sIj] = nounPair(ek, ij, g, hints, sites);
      const a = nounForms(g, ek, sEk);
      const b = nounForms(g, ij, sIj);
      return { kind: "noun", pairs: Object.keys(a).map((k) => [k, a[k], b[k]]) };
    }
    case "adj": {
      const a = adjAll(ek, hintOf(hints, "fem", "ek"), hintOf(hints, "comp", "ek"));
      const b = adjAll(ij, hintOf(hints, "fem", "ij"), hintOf(hints, "comp", "ij"));
      return { kind: "adj", pairs: Object.keys(a).filter((k) => own(b, k)).map((k) => [k, a[k], b[k]]) };
    }
    case "adv": {
      const a = advAll(ek, hintOf(hints, "comp", "ek"));
      const b = advAll(ij, hintOf(hints, "comp", "ij"));
      return { kind: "adv", pairs: Object.keys(a).filter((k) => own(b, k)).map((k) => [k, a[k], b[k]]) };
    }
    case "verb": {
      const a = verbAll(ek, hints, "ek");
      const b = verbAll(ij, hints, "ij");
      return { kind: "verb", pairs: Object.keys(a).filter((k) => own(b, k)).map((k) => [k, a[k], b[k]]) };
    }
    default:
      return { kind: "other", pairs: [] };
  }
}

/**
 * Generate aligned Ekavian/Ijekavian surface pairs for one reference lemma pair.
 *
 * @param {{ek: string, ij: string, pos: string, hints?: object}} entry
 *   entry of data/rsj-2011/lemmas.json (Latin lowercase lemmas).
 * @param {{families?: readonly string[], includeUnchanged?: boolean}} [options]
 *   families: subset of ALL_FAMILIES; default CORE_FAMILIES. Pairs where both
 *   varieties are identical are omitted unless includeUnchanged is set.
 * @returns {{ek: string, ij: string, family: string}[]} distinct pairs in generation order.
 */
export function generateParadigm(entry, { families = CORE_FAMILIES, includeUnchanged = false } = {}) {
  const wanted = new Set(families);
  const ek = String(entry.ek).toLowerCase();
  const ij = String(entry.ij).toLowerCase();
  const { kind, pairs } = slotPairs(entry, ek, ij);
  const seen = new Set();
  const out = [];
  for (const [slot, e, i] of pairs) {
    if (!includeUnchanged && e === i) continue;
    const family = familyOf(kind, slot);
    if (!wanted.has(family)) continue;
    const key = `${e}\u0000${i}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ek: e, ij: i, family });
  }
  return out;
}
