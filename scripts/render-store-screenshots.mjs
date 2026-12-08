// Renders the four 1280x800 store screenshots and the 440x280 promo tile in
// docs/images/ and the README hero collage docs/images/preview-conversion.png
// (1600 px wide) from the real browser captures in docs/images/live/. The
// captures are the converter's actual output on the public portal pages; this
// script only frames them.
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

// The captures are cropped to the part of the page worth reading, so every
// frame shows its whole capture, scaled to the frame width.
const STACK = { width: 1160 };
const SIDE = { width: 560 };

const slides = [
  {
    file: "screenshot-1-dialect-danas.png",
    html: page({
      title: "Pretvaranje izgovora • Dialect Conversion",
      subtitle: "Ekavica ↔ ijekavica ↔ ikavica, uz pravila za reči čije značenje zavisi od konteksta",
      body: `<div class="row stack" style="gap:44px">${frame({ image: live("danas-weather-source.png"), address: "danas.rs/vesti/drustvo (Izvorno: ekavica)", badge: "IZVORNO (EKAVICA)", ...STACK })}${frame({ image: live("danas-weather-ijekavian.png"), address: "danas.rs/vesti/drustvo (Prepiši: ijekavica)", badge: "PREPIŠI → IJEKAVICA", accent: true, ...STACK })}</div>`,
      footer: footer("Primer konverzije:", "umeren → umjeren   |   mestimično → mjestimično   |   pre podne → prije podne   |   severu → sjeveru",
        "Oko 29.500 parova oblika (rečnik Matice srpske, srLex/hrLex) • Izmene se po želji ističu • 100% lokalno")
    })
  },
  {
    file: "screenshot-2-script-n1.png",
    html: page({
      title: "Pretvaranje pisma • Script Conversion",
      subtitle: "Dvosmerna transliteracija između latinice i ćirilice uz očuvanje složenih digrafa",
      body: `<div class="row" style="align-items:flex-start">${frame({ image: live("n1-ice-source.png"), address: "n1info.rs/magazin/lifestyle (Izvorna latinica)", badge: "IZVORNO (LATINICA)", ...SIDE })}${frame({ image: live("n1-ice-cyrillic.png"), address: "n1info.rs/magazin/lifestyle (Prepiši: ćirilica)", badge: "PREPIŠI → ĆIRILICA", accent: true, ...SIDE })}</div>`,
      footer: footer("Preslikavanje teksta:", "objašnjava da li je kuhinjska so najbolje rešenje → објашњава да ли је кухињска со најбоље решење",
        "Ispravna pravila za LJ, NJ, DŽ, D+J i crnogorska slova Ś/Ź • Brza konverzija i na dugim stranicama")
    })
  },
  {
    file: "screenshot-3-script-jutarnji.png",
    html: page({
      title: "Čitanje regionalnih portala • Jutarnji.hr",
      subtitle: "Vesti iz Hrvatske na ćirilici uz zaštitu stranih ličnih imena",
      body: `<div class="row stack" style="gap:44px">${frame({ image: live("jutarnji-nasa-source.png"), address: "jutarnji.hr/life/znanost (Izvorno: latinica)", badge: "JUTARNJI.HR (IZVORNO)", ...STACK })}${frame({ image: live("jutarnji-nasa-cyrillic.png"), address: "jutarnji.hr/life/znanost (ćirilica)", badge: "JUTARNJI.HR (ĆIRILICA)", accent: true, ...STACK })}</div>`,
      footer: footer("Zaštita stranih imena:", "NANCY GRACE ROMAN ostaje u izvornom obliku   |   NASA objavila prve snimke → НАСА објавила прве снимке",
        "Strana imena i brendovi ostaju u izvornom obliku • Linkovi, slike i raspored ostaju nepromenjeni")
    })
  },
  {
    file: "screenshot-4-privacy-klix.png",
    html: page({
      title: "Regionalna podrška i privatnost • 100% Offline",
      subtitle: "Prepiši radi isključivo u tvom pregledaču: bez servera, bez registracije, bez telemetrije",
      body: `<div class="row tall">${frame({ image: live("klix-letterboxd-cyrillic.png"), address: "klix.ba/biznis/investicije (ćirilica)", badge: "KLIX.BA (ĆIRILICA)", accent: true, width: 740 })}
        <div class="cards">
          <div class="card"><h2>100% lokalno i privatno</h2><p>Nijedan bajt teksta koji čitaš ne napušta tvoj računar. Nema analitike ni telemetrije.</p></div>
          <div class="card"><h2>Brzo i štedljivo</h2><p>Stranica se pretvara odmah, bez ponovnog učitavanja, uz malo memorije po kartici.</p></div>
          <div class="card"><h2>Pamćenje po portalu</h2><p>„Zapamti na ovom sajtu“ pre odobrenja prikazuje tačne adrese na koje se pristup odnosi.</p></div>
          <div class="card"><h2>Isticanje dijalekatskih izmena</h2><p>Promenjene reči se po želji obeležavaju, bez menjanja HTML-a stranice.</p></div>
        </div></div>`
    })
  }
];

// README hero collage: a 2x2 grid of before -> after pairs. `rect` is the part
// of each capture to show; panes are `height` px tall at the cell width.
const CELL_WIDTH = 740;
function pane({ image, rect = [0, 0, image.w, image.h], height }) {
  const scale = CELL_WIDTH / (rect[2] - rect[0]);
  const shownHeight = (rect[3] - rect[1]) * scale;
  const top = Math.max(0, (height - shownHeight) / 2);
  const position = `${-Math.round(rect[0] * scale)}px ${-Math.round(rect[1] * scale)}px`;
  return `<div class="pane" style="height:${height}px"><div style="height:${Math.round(shownHeight)}px;margin-top:${Math.round(top)}px;background-image:url(${image.url});background-size:${Math.round(image.w * scale)}px ${Math.round(image.h * scale)}px;background-position:${position}"></div></div>`;
}
function cell({ title, note, source, result, rect, height }) {
  return `<section class="cell"><h2>${escape(title)}${note ? `<span>${escape(note)}</span>` : ""}</h2>
    <div class="tag">IZVOR</div>${pane({ image: live(source), rect, height })}
    <div class="tag accent">PREPIŠI</div>${pane({ image: live(result), rect, height })}</section>`;
}
const collageCells = [
  cell({ title: "Danas · ekavica → ijekavica", source: "danas-weather-source.png", result: "danas-weather-ijekavian.png", rect: [0, 0, 1400, 166], height: 124 }),
  cell({ title: "Jutarnji · latinica → ćirilica", note: "ime ostaje", source: "jutarnji-nasa-source.png", result: "jutarnji-nasa-cyrillic.png", rect: [0, 0, 2360, 380], height: 124 }),
  cell({ title: "N1 · latinica → ćirilica", source: "n1-ice-source.png", result: "n1-ice-cyrillic.png", rect: [0, 0, 1120, 345], height: 228 }),
  cell({ title: "Klix · latinica → ćirilica", note: "brendovi ostaju", source: "klix-letterboxd-source.png", result: "klix-letterboxd-cyrillic.png", rect: [0, 0, 1600, 405], height: 228 })
];
const collageHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1600px; background: #0b1713; font-family: "Liberation Sans", "Noto Sans", sans-serif; color: #f4efdc; padding: 20px; }
  .grid { display: grid; grid-template-columns: ${CELL_WIDTH + 26}px ${CELL_WIDTH + 26}px; gap: 20px; justify-content: center; }
  .cell { border: 1px solid #2c4a3f; border-radius: 10px; background: #15291f; padding: 12px; }
  h2 { font-size: 26px; font-weight: 700; color: #e2b13c; display: flex; justify-content: space-between; align-items: baseline; margin: 2px 0 8px; }
  h2 span { font-size: 17px; font-weight: 700; color: #a9b8b1; }
  .tag { font-size: 16px; font-weight: 700; letter-spacing: 1px; color: #a9b8b1; margin: 6px 0 4px; }
  .tag.accent { color: #e2b13c; }
  .pane { width: ${CELL_WIDTH}px; background-color: #fff; border-radius: 4px; overflow: hidden; }
  .pane div { background-repeat: no-repeat; }
</style></head><body><div class="grid">${collageCells.join("")}</div></body></html>`;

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

  // The 440x280 Chrome Web Store promo tile is slide 2 (script conversion on
  // N1), cropped to (40, 20, 1200, 764) and scaled by 440/1200.
  const tileSlide = slides.find((slide) => slide.file === "screenshot-2-script-n1.png");
  fs.writeFileSync(path.join(browser.profileDir, "slide.html"), tileSlide.html);
  await tab.navigate(`file://${path.join(browser.profileDir, "slide.html")}`);
  await tab.evaluate("document.fonts.ready.then(() => true)");
  const { data: tile } = await browser.send("Page.captureScreenshot", {
    format: "png", clip: { x: 40, y: 20, width: 1200, height: 764, scale: 440 / 1200 }
  }, tab.sessionId);
  fs.writeFileSync(path.join(root, "docs/images/store-promo-tile-440x280.png"), Buffer.from(tile, "base64"));
  console.log("docs/images/store-promo-tile-440x280.png");

  // The collage is 1600 px wide and as tall as its content.
  const collageFile = path.join(browser.profileDir, "collage.html");
  fs.writeFileSync(collageFile, collageHtml);
  await browser.send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 600, deviceScaleFactor: 1, mobile: false }, tab.sessionId);
  await tab.navigate(`file://${collageFile}`);
  await tab.evaluate("document.fonts.ready.then(() => true)");
  const collageHeight = await tab.evaluate("document.documentElement.scrollHeight");
  const { data: collage } = await browser.send("Page.captureScreenshot", {
    format: "png", clip: { x: 0, y: 0, width: 1600, height: collageHeight, scale: 1 }, captureBeyondViewport: true
  }, tab.sessionId);
  fs.writeFileSync(path.join(root, "docs/images/preview-conversion.png"), Buffer.from(collage, "base64"));
  console.log("docs/images/preview-conversion.png");
} finally {
  await browser.close();
}
