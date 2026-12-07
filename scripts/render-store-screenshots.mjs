// Renders the four 1280x800 store screenshots in docs/images/store/ from the
// real browser captures in docs/images/live/. The captures are the converter's
// actual output on the public portal pages; this script only frames them.
//
//   node scripts/render-store-screenshots.mjs
//
// Uses headless Chrome with a temporary profile (scripts/lib/browser-drivers.mjs).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchChrome } from "./lib/browser-drivers.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function live(name) {
  const buffer = fs.readFileSync(path.join(root, "docs/images/live", name));
  return { url: `data:image/png;base64,${buffer.toString("base64")}`, w: buffer.readUInt32BE(16), h: buffer.readUInt32BE(20) };
}
const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);

const LOCK = `<svg width="9" height="10" viewBox="0 0 9 10" aria-hidden="true"><rect x="0.5" y="4" width="8" height="5.5" rx="1" fill="#7f8f88"/><path d="M2.2 4V2.8a2.3 2.3 0 0 1 4.6 0V4" fill="none" stroke="#7f8f88" stroke-width="1.2"/></svg>`;

// `rect` ([x0, y0, x1, y1] in capture pixels) is the part of the capture to
// show; it is scaled to the frame width, never stretched.
function frame({ image, address, badge, accent = false, width = 560, rect = [0, 0, image.w, image.h] }) {
  const scale = width / (rect[2] - rect[0]);
  const px = (value) => `${Math.round(value * scale)}px`;
  return `<figure class="frame" style="width:${width}px">
    <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
      <span class="address">${LOCK}<span>${escape(address)}</span></span>
      <span class="badge${accent ? " accent" : ""}">${escape(badge)}</span></div>
    <div class="shot" style="height:${px(rect[3] - rect[1])};background-image:url(${image.url});background-size:${px(image.w)} ${px(image.h)};background-position:-${px(rect[0])} -${px(rect[1])}"></div>
  </figure>`;
}

function page({ title, subtitle, body, footer = "" }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { width: 1280px; height: 800px; overflow: hidden; background: #0b1713;
      font-family: "Liberation Sans", "Noto Sans", sans-serif; color: #f4efdc; position: relative; }
    .glow { position: absolute; left: 240px; top: -280px; width: 800px; height: 480px;
      border-radius: 0 0 400px 400px; background: #173229; }
    header { position: absolute; left: 60px; top: 40px; right: 60px; }
    h1 { font-size: 33px; font-weight: 700; letter-spacing: -0.2px; }
    .sub { margin-top: 8px; font-size: 17px; color: #a9b8b1; }
    .pill { position: absolute; right: 0; top: 6px; padding: 9px 12px; border: 1px solid #3c6153;
      border-radius: 20px; background: #12271f; color: #e2b13c; font-weight: 700; font-size: 13px; }
    .row { position: absolute; left: 60px; right: 60px; top: 130px; height: 525px; display: flex; justify-content: space-between; align-items: center; }
    .row.tall { height: 580px; }
    .row.stack { flex-direction: column; justify-content: center; gap: 22px; }
    .frame { background: #fff; border-radius: 6px; overflow: hidden; }
    .bar { height: 36px; background: #0e1c17; display: flex; align-items: center; padding: 0 12px; gap: 6px; }
    .dot { width: 11px; height: 11px; border-radius: 50%; } .r { background: #ef5d58; } .y { background: #f0b73a; } .g { background: #4cc248; }
    .address { margin-left: 12px; flex: 1; height: 24px; border: 1px solid #263a33; border-radius: 5px;
      background: #08120f; color: #98a7a1; font-size: 11px; display: flex; align-items: center; gap: 6px; padding: 0 9px; }
    .badge { padding: 5px 8px; border-radius: 4px; background: #234a3c; color: #f4efdc; font-size: 11px; font-weight: 700; }
    .badge.accent { background: #e2b13c; color: #1b1a12; }
    .shot { background-repeat: no-repeat; }
    .foot { position: absolute; left: 60px; right: 60px; top: 672px; height: 70px; border: 1px solid #2c4a3f;
      border-radius: 10px; background: #15291f; padding: 13px 24px; }
    .foot .lead { font-size: 15px; font-weight: 700; } .foot .lead b { color: #e2b13c; margin-right: 14px; }
    .foot .note { margin-top: 8px; font-size: 13px; color: #a9b8b1; }
    .cards { width: 400px; display: flex; flex-direction: column; gap: 20px; }
    .card { height: 130px; border: 1px solid #2c4a3f; border-radius: 10px; background: #15291f; padding: 14px 18px; }
    .card h2 { font-size: 15px; color: #e2b13c; display: flex; align-items: center; gap: 9px; }
    .card h2::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #e2b13c; flex: none; }
    .card p { margin-top: 10px; font-size: 14px; line-height: 1.6; color: #e6e9e3; }
  </style></head><body><div class="glow"></div>
    <header><h1>${escape(title)}</h1><p class="sub">${escape(subtitle)}</p><span class="pill">PREPIŠI • ПРЕПИШИ</span></header>
    ${body}${footer}</body></html>`;
}

function footer(label, example, note) {
  return `<div class="foot"><div class="lead"><b>${escape(label)}</b>${escape(example)}</div><div class="note">${escape(note)}</div></div>`;
}

// The article text of the N1 captures, shown full width so the changed words
// are readable even in the stores' small previews.
const N1_TEXT = { width: 1160, rect: [40, 392, 880, 532] };
const INDEX_RECT = [0, 0, 1130, 760];

const slides = [
  {
    file: "screenshot-1-dialect-n1.png",
    html: page({
      title: "Pretvaranje izgovora • Dialect Conversion",
      subtitle: "Ekavica ↔ ijekavica ↔ ikavica, uz pravila za reči čije značenje zavisi od konteksta",
      body: `<div class="row stack">${frame({ image: live("n1-source.png"), address: "n1info.rs (Izvorno: Ekavica)", badge: "IZVORNO (EKAVICA)", ...N1_TEXT })}${frame({ image: live("n1-dialect.png"), address: "n1info.rs (Prepiši: Ijekavica)", badge: "PREPIŠI → IJEKAVICA", accent: true, ...N1_TEXT })}</div>`,
      footer: footer("Primer konverzije:", "nedeljnu liniju → nedjeljnu liniju   |   Severni morski put → Sjeverni morski put",
        "Oko 29.500 parova oblika (rečnik Matice srpske, srLex/hrLex) • 100% lokalno • Ništa se ne šalje na server")
    })
  },
  {
    file: "screenshot-2-script-n1.png",
    html: page({
      title: "Pretvaranje pisma • Script Conversion",
      subtitle: "Dvosmerna transliteracija između latinice i ćirilice uz očuvanje složenih digrafa",
      body: `<div class="row stack">${frame({ image: live("n1-source.png"), address: "n1info.rs (Izvorna latinica)", badge: "IZVORNO (LATINICA)", ...N1_TEXT })}${frame({ image: live("n1-script.png"), address: "n1info.rs (Prepiši: ćirilica)", badge: "PREPIŠI → ĆIRILICA", accent: true, ...N1_TEXT })}</div>`,
      footer: footer("Preslikavanje teksta:", "Kina se priprema … → Кина се припрема …",
        "Ispravna pravila za LJ, NJ, DŽ, D+J i crnogorska slova Ś/Ź • Brza konverzija i na dugim stranicama")
    })
  },
  {
    file: "screenshot-3-script-index.png",
    html: page({
      title: "Čitanje regionalnih portala • Index.hr",
      subtitle: "Vesti iz Hrvatske na ćirilici uz zaštitu stranih ličnih imena",
      body: `<div class="row">${frame({ image: live("index-source.png"), address: "index.hr/magazin/clanak", badge: "INDEX.HR (IZVORNO)", rect: INDEX_RECT })}${frame({ image: live("index-script.png"), address: "index.hr/magazin/clanak (ćirilica)", badge: "INDEX.HR (ĆIRILICA)", accent: true, rect: INDEX_RECT })}</div>`,
      footer: footer("Zaštita stranih imena:", "Taron Egerton otkrio … → Тарон Егертон открио реакцију Toma Hardyja …",
        "Strana imena i brendovi ostaju u izvornom obliku • Linkovi, slike i raspored ostaju nepromenjeni")
    })
  },
  {
    file: "screenshot-4-privacy-klix.png",
    html: page({
      title: "Regionalna podrška i privatnost • 100% Offline",
      subtitle: "Prepiši radi isključivo u tvom pregledaču: bez servera, bez registracije, bez telemetrije",
      body: `<div class="row tall">${frame({ image: live("klix-script.png"), address: "klix.ba/magazin/kultura (ćirilica)", badge: "KLIX.BA (ĆIRILICA)", accent: true, width: 740 })}
        <div class="cards">
          <div class="card"><h2>100% lokalno i privatno</h2><p>Nijedan bajt teksta koji čitaš ne napušta tvoj računar. Nema analitike ni telemetrije.</p></div>
          <div class="card"><h2>Brzo i štedljivo</h2><p>Stranica se pretvara odmah, bez ponovnog učitavanja, uz malo memorije po kartici.</p></div>
          <div class="card"><h2>Pamćenje po portalu</h2><p>„Zapamti na ovom sajtu“ pre odobrenja prikazuje tačne adrese na koje se pristup odnosi.</p></div>
          <div class="card"><h2>Isticanje dijalekatskih izmena</h2><p>Promenjene reči se po želji obeležavaju, bez menjanja HTML-a stranice.</p></div>
        </div></div>`
    })
  }
];

const outDir = path.join(root, "docs/images/store");
const browser = await launchChrome();
try {
  const tab = await browser.newPage();
  await browser.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, tab.sessionId);
  for (const slide of slides) {
    const htmlFile = path.join(browser.profileDir, "slide.html");
    fs.writeFileSync(htmlFile, slide.html);
    await tab.navigate(`file://${htmlFile}`);
    await tab.evaluate("document.fonts.ready.then(() => true)");
    const { data } = await browser.send("Page.captureScreenshot", {
      format: "png", clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 }
    }, tab.sessionId);
    fs.writeFileSync(path.join(outDir, slide.file), Buffer.from(data, "base64"));
    console.log(`docs/images/store/${slide.file}`);
  }
} finally {
  await browser.close();
}
