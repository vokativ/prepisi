# Launch status, review reminders, and social posts

Last updated: 2026-12-08. Source version: 1.1.0; published version on all three stores: **1.1.0** (approved and live, verified 2026-12-08; 1.0.0 superseded).
Publisher display name and store mailbox: intentionally not recorded in this public repository.

Promo lines below were produced by `src/converter.js`, not invented by hand.

## Current publication status

| Store | Submitted | Status (live check 2026-12-07) | Where to check |
| --- | --- | --- | --- |
| Chrome Web Store | 2026-08-27 (1.0.0: 2026-12-04) | **Live, v1.0.0** (listing "Updated December 4, 2026") | [Public Store Listing](https://chromewebstore.google.com/detail/prepi%C5%A1i/lgcbhfgbbjdhglmomlgkbeikcngjhikb) |
| Firefox AMO (desktop + Android) | 2026-08-25 (1.0.0: 2026-12-04) | **Approved & Live**, v1.0.0 (AMO API `current_version`; last updated 2026-12-04) | [Public AMO Listing](https://addons.mozilla.org/firefox/addon/prepisi-converter/) |
| Microsoft Edge Add-ons | 2026-08-25 (1.0.0: 2026-12-04) | **Approved & Live**, v1.0.0, Productivity (last update 2026-12-04) | [Public Edge Listing](https://microsoftedge.microsoft.com/addons/detail/prepi%C5%A1i/idgdmkmmdemdhdkenlodijkljpbckool) |
| Apple Safari / App Store | Not submitted | Paid Developer Program postponed | [developer.apple.com/account](https://developer.apple.com/account) |

All three browser-store targets are published at 1.0.0 (verified 2026-12-07 via the
public listing page / AMO API / Edge listing endpoint, no login); 0.9.3 is superseded.
Version 1.0.0 was submitted on 2026-12-04 and approved on all three stores (see [`RELEASE_1.0.0.md`](RELEASE_1.0.0.md)). The remaining release gate
for Firefox is regression testing the exact signed XPI on desktop and Android;
Safari is not a submitted store target.

Already live for reviewers and the public repo:

- Project / support: <https://github.com/vokativ/prepisi>
- Privacy: <https://github.com/vokativ/prepisi/blob/main/PRIVACY.md>

Chrome item ID: `lgcbhfgbbjdhglmomlgkbeikcngjhikb` (Live: <https://chromewebstore.google.com/detail/prepi%C5%A1i/lgcbhfgbbjdhglmomlgkbeikcngjhikb>).
Firefox slug: `prepisi-converter`.
Edge Store ID: `0RDCK9XMTNZC`; Edge product: `0575918a-bf45-4fee-9f26-f28fcdf02398`; public listing ID: `idgdmkmmdemdhdkenlodijkljpbckool`.
## When to go look

Do not poll dashboards hourly. Check the dedicated project mailbox first, including Spam
and Promotions.

1. Download the Mozilla-signed XPI and retest Firefox desktop plus Android
   remembered navigation before calling the signed package fully supported.
2. Watch the three published listings for rejection, update, or user feedback.
3. If a store asks for more information, reply from the dedicated project mailbox with
   the same reviewer note used at submit: 100% offline, no remote code, source
   at the GitHub URL above.

## Promo graphics

RTS already has its own Latin/Cyrillic switch, so launch images do not lead
with RTS.

What each panel must show:

- **Croatian and Bosnian portals:** Latin → Cyrillic. Dialect is optional.
- **Serbian portals:** dialect (Ekavian → Ijekavian) and script
  (Latin → Cyrillic), each on a Latin-script article.

The four store slides are framed from the `docs/images/live/` captures by
`node scripts/render-store-screenshots.mjs` (headless Chrome, temporary
profile). They were re-rendered for 1.1.0 on 2026-12-08 from fresh captures of
articles published 2026-12-07/08 on four different portals (Danas, N1,
Jutarnji, Klix.ba), converted by the built `build/chromium` extension 1.1.0
loaded into a temporary headless Chrome profile; the vocabulary figure is
about 29,500 form pairs. Each capture is a crop of the 1280-px-wide page at 2×
device pixel ratio (N1 and Klix are scaled down to 1120/1600 px wide).
n1info.rs answers headless Chrome with a Cloudflare challenge, so the N1 page
was saved as an MHTML snapshot from the owner's own Chrome session and replayed
offline (scripts and iframes removed, no network) at its real URL in the
temporary profile, where the extension converted it.

| File | Size | Use |
| --- | --- | --- |
| `docs/images/badges/badge-chrome.svg` | Vector SVG | README & web store badge (Chrome) |
| `docs/images/badges/badge-firefox.svg` | Vector SVG | README & web store badge (Firefox) |
| `docs/images/badges/badge-edge.svg` | Vector SVG | README & web store badge (Edge) |
| `docs/images/store/screenshot-1-dialect-danas.png` | 1280×800 | Store Slide 1: Dialect Conversion (Ekavica → Ijekavica, Danas) |
| `docs/images/store/screenshot-2-script-n1.png` | 1280×800 | Store Slide 2: Script Conversion (Latinica → Ćirilica, N1) |
| `docs/images/store/screenshot-3-script-jutarnji.png` | 1280×800 | Store Slide 3: Regional Reading & Name Protection (Jutarnji.hr, Latinica → Ćirilica) |
| `docs/images/store/screenshot-4-privacy-klix.png` | 1280×800 | Store Slide 4: Regional Coverage & 100% Privacy (Klix.ba, Latinica → Ćirilica) |
| `docs/images/live/danas-weather-source.png` | 1400×166 | Danas weather lead, Latin/Ekavian |
| `docs/images/live/danas-weather-ijekavian.png` | 1400×166 | Same lead after Ekavian → Ijekavian, with the optional change highlight on |
| `docs/images/live/n1-ice-source.png` | 1120×985 | N1 headline, byline, Google-source button and photo, Latin |
| `docs/images/live/n1-ice-cyrillic.png` | 1120×985 | Same after Latinica → Ćirilica (`N1`, `Google`, `LIFESTYLE` unchanged) |
| `docs/images/live/jutarnji-nasa-source.png` | 2360×380 | Jutarnji headline with the `NANCY GRACE ROMAN` kicker, Latin |
| `docs/images/live/jutarnji-nasa-cyrillic.png` | 2360×380 | Same after Latinica → Ćirilica (kicker unchanged) |
| `docs/images/live/klix-letterboxd-source.png` | 1600×779 | Klix.ba headline and photo, Latin |
| `docs/images/live/klix-letterboxd-cyrillic.png` | 1600×779 | Same after Latinica → Ćirilica (`The New York Times`, `Letterboxd` unchanged) |
| `docs/images/preview-conversion.png` | 1600×998 | README hero collage: 2×2 before → after pairs (Danas ekavica → ijekavica, Jutarnji, N1, Klix script conversion) from the `live/` captures; rendered by `scripts/render-store-screenshots.mjs` |
| `docs/images/social-card-1200x630.png` | 1200×630 | Compact overview only |
| `docs/images/store-promo-tile-440x280.png` | 440×280 | Chrome Web Store small promo tile (N1 script slide, rendered by `scripts/render-store-screenshots.mjs`) |

Use the individual files as a **four-image carousel** on LinkedIn or X: Danas
source → Danas Ijekavian, then Jutarnji source → Jutarnji Cyrillic; make N1
and Klix a second carousel or a later post. Actual side-by-side screenshots are
clearer than an illustrated explainer on a phone.

These are actual browser screenshots made (after accepting each portal's cookie
banner where one appeared) by applying the shipped converter. They show ordinary
public portal layout and advertising; no account UI, comments, or private
content is present. Danas, Jutarnji, Klix.ba, RTS, N1, Index.hr, NSPM, and
Vijesti.me are **not partners**, have not endorsed Prepiši, and were not asked
for permission to depict their public page layout. Any caption or post using
these images must say so explicitly (e.g. "unaffiliated example, no
endorsement implied") and must not be phrased as a joint announcement. Do not
pitch these outlets' editorial desks about Prepiši while their screenshots
remain unlabeled this way — see "Outreach: who to inform" below.

Captured 2026-12-08 (source URLs; all public, no login):

- **Danas (Srbija), dialect.** *"Danas mešovite padavine, ujutro mraz i poledica"* (`https://www.danas.rs/vesti/drustvo/danas-mesovite-padavine-ujutro-mraz-i-poledica/`), Beta weather report, first paragraph.
  - `umeren` → `umjeren`, `mestimično` → `mjestimično`, `pre podne` → `prije podne`, `severu` → `sjeveru`, `posle podne` → `poslije podne`.
- **N1 (Srbija), script.** *"Kako najefikasnije ukloniti led: Profesor Hemijskog fakulteta objašnjava da li je kuhinjska so najbolje rešenje"* (`https://n1info.rs/magazin/lifestyle/ukloniti-led-profesor-hemijskog-fakulteta-kuhinjska-so/`), headline and photo (the right-hand ad column is cropped out).
  - `Kako najefikasnije ukloniti led` → `Како најефикасније уклонити лед`, `objašnjava da li je kuhinjska so najbolje rešenje` → `објашњава да ли је кухињска со најбоље решење`, `Dodajte N1 u omiljeni Google izvor` → `Додајте N1 у омиљени Google извор`.
- **Jutarnji (Hrvatska), script and name protection.** *"FOTO: NASA objavila prve snimke novog svemirskog teleskopa. Senzacionalne su"* (`https://www.jutarnji.hr/life/znanost/nasa-objavila-prve-snimke-novog-svemirskog-teleskopa-senzacionalne-su-15772653`).
  - `FOTO: NASA objavila prve snimke …` → `ФОТО: НАСА објавила прве снимке …`; the `NANCY GRACE ROMAN` kicker stays Latin.
- **Klix.ba (BiH), script and name protection.** *"The New York Times kupuje filmsku platformu Letterboxd za 330 miliona dolara"* (`https://www.klix.ba/biznis/investicije/the-new-york-times-kupuje-filmsku-platformu-letterboxd-za-330-miliona-dolara/261207278`).
  - `kupuje filmsku platformu … za 330 miliona dolara` → `купује филмску платформу … за 330 милиона долара`; `The New York Times` and `Letterboxd` stay Latin.

## Social drafts

Write the public post in Serbian or BCMS in your own voice. Keep paragraphs
short for phone clients. Put the GitHub link on its own line.

### Talking points

- Danas, N1, Jutarnji i Klix ne pišu istim pismom. Na srpskom portalu Prepiši
  menja i izgovor (ekavica ↔ ijekavica) i pismo (latinica → ćirilica). Na
  hrvatskom i bosanskom portalu prvo se vidi prelaz latinica → ćirilica.
- Radi u tabu, bez naloga, bez slanja teksta na server.
- Firefox i na Androidu, čim AMO potpiše paket.
- Otvoren kod, GPL-3.0.

### LinkedIn scaffold

```text
Čitaj kako ti odgovara.

Prepiši pretvara tekst na stranici koju već čitaš.

Danas: ekavica → ijekavica
N1: latinica → ćirilica
Jutarnji i Klix.ba: latinica → ćirilica

100% offline. Nema telemetrije. GPL-3.0.

https://github.com/vokativ/prepisi
```

Attach the individual Danas source and Danas Ijekavian screenshots first; add
the Jutarnji source/Cyrillic pair as the next carousel items. They remain
legible on a phone. The 1200×630 card is only a compact alternative.

### X / Twitter scaffold

```text
Prepiši: ekavica → ijekavica na Danasu, latinica → ćirilica na Novi,
Jutarnjem i Klixu.

https://github.com/vokativ/prepisi
```

After the first store publishes, make a second post with that install URL. Do
not claim every browser until Chrome, Firefox, and Edge have all listed. Do
not claim Safari until the paid Apple program is enrolled.

## Outreach: who to inform

Researched 2026-08-24 with live web verification (URLs/emails confirmed
reachable, not invented). No paid marketing; every channel below is free or
organic. Prioritized by fit and risk, not chronology — work top-down, do not
do all tiers in one day, and space out subreddit/press pitches.

All verified **own websites** named below are catalogued in source v0.9.3's
distinct `outreach` tier (or already covered as editorial portals). The three
language-project Wikipedia sites are intentionally included as the exact,
community-editable homes of the named communities; no broad `wikipedia.org` is
included. Reddit, Discord, Google Groups, and the CLASSLA mailing list are not
entity-owned sites and remain excluded. This is exact-host coverage only; it
does not imply endorsement or grant access to a parent, social, ad, account, or
unrelated user-content domain. The audited host list and exceptions are in
[`research/CURATED_EDITORIAL_PORTALS.md`](../research/CURATED_EDITORIAL_PORTALS.md).

### Tier 1 — language & Wikipedia communities (best fit, do first)

These groups will recognize the corpus-based, reviewed-lexicon approach as
real work, not a toy. Post/email once, plainly, invite scrutiny of edge
cases; do not claim any affiliation.

- **Wikimedia Serbia** — `kancelarija@vikimedija.org`, <https://wikimedia.rs/kontakt/>. Free-knowledge/digital-literacy NGO; equal-access mission overlaps directly.
- **Serbian Wikipedia village pump (Трг)** — <https://sr.wikipedia.org/wiki/Википедија:Трг>. Editors hit mixed Latin/Cyrillic and Ekavian/Ijekavian sourcing constantly.
- **Croatian Wikipedia (Kafić)** — <https://hr.wikipedia.org/wiki/Wikipedija:Kafić>.
- **Bosnian Wikipedia (Čaršija / Discord)** — <https://bs.wikipedia.org/wiki/Wikipedia:Čaršija>, <https://bs.wikipedia.org/wiki/Wikipedia:Discord>.
- **CLASSLA (CLARIN Knowledge Centre for South Slavic Languages)** — `helpdesk.classla@clarin.si`; mailing list <https://mailman.ijs.si/mailman/listinfo/classla>; Discord <https://discord.com/invite/vQDRpGMU7C>. Direct fit: reviewed BCMS corpora/lexicons is their core subject.
- **SIGSLAV (ACL Slavic NLP)** — <https://sigslav.cs.helsinki.fi/contact.html>, Google Group via <https://sigslav.cs.helsinki.fi/>. **SlavNLP/BSNLP workshop** — `bsnlp@cs.helsinki.fi`, <https://bsnlp.cs.helsinki.fi/>. Worth a short write-up: rule-based script/dialect conversion plus name-recognition protection is a citable applied case.
- **University of Zagreb FFZG NLP/Lexicography section** — <https://inf.ffzg.unizg.hr/index.php/en/department-profile/department-sections/natural-language-processing-lexicography-and-encyclopedic-science>.
- **University of Rijeka AIRI speech/language lab** — contact via the lab URL.

### Tier 2 — reader communities (need prior mod permission; one post, no repeats)

Every subreddit below treats an extension link as self-promotion even though
it is free/GPL. Read the rules, engage normally first, then ask via modmail
before posting; expect exactly one allowed post, ever, per subreddit.

- **r/AskBalkans** — <https://www.reddit.com/r/AskBalkans/>; modmail <https://www.reddit.com/message/compose?to=/r/AskBalkans>. No-advertising rule; ask first.
- **r/serbia** — <https://www.reddit.com/r/serbia/>; rules <https://www.reddit.com/r/serbia/wiki/rules-srp/> explicitly cap self-content at one post ever, then no further promotion.
- **r/croatia** — <https://www.reddit.com/r/croatia/>; self-promo policy <https://www.reddit.com/r/croatia/wiki/subreddit_rules/self_promo-policy/> (200 comment-karma threshold, max 2 promo posts/month, non-commercial exception is discretionary and does not clearly cover a product).

### Tier 3 — regional technology press (now covered in source 0.9.3)

The outlets below are in the same curated catalog that powers remembered-site
behavior. They are fair demo surfaces after 0.9.3 ships; state that the
extension works on their public pages, never that they endorse it.

- **Startit.rs** — `kontakt@startit.rs` / `komunikacije@startit.rs`, <https://startit.rs/kontakt/>. Has covered domestic OSS projects (Mainflux, Superplane); closest precedent match.
- **Netokracija** — Croatian: `info@netokracija.com`; Serbian edition is now browser-verified at `netokracija.rs`, but contact research is still required for it.
- **BUG.hr** — `pisma@bug.hr`, <https://www.bug.hr/kontakt>. **Mreža** (BUG's IT-professional title) — `mreza@bug.hr`; use a technical/architecture-angle pitch.
- **PC Press** (Serbia) — `pc@pcpress.rs`. Local Chrome completed the bot challenge and confirmed current, bylined Business & ICT News, so it is now a valid 0.9.3 demo surface.
- **Additional catalog candidates for later regional outreach:** Svet Kompjutera (`sk.rs`), BuffGaming, PC CHIP, VIDI, HCL, PC Ekspert, Mob.hr, Bosnia-targeted IT Portal, ITNetwork, Sajber Sfera, and ICT Business. Contact research is still required before pitching them.
- **Still deferred:** Benchmark — Cloudflare blocked even the local Chrome session; do not say Prepiši supports it.

### Tier 4 — regional privacy / open-source outreach

- **SHARE Foundation (Serbia)** — `info@sharedefense.org`, <https://sharefoundation.info/en/about-us/>. Digital-rights NGO; pitch as a resource/newsletter item, not a review request.

English-language press and launch venues are intentionally out of scope for this
campaign: no TechRadar, PCWorld, Hacker News, Product Hunt, Privacy Guides, or
English-language “awesome” directories.

### Tier 5 — script/language advocacy and standardization bodies (highest symbolic value, most sensitive)

Script and dialect choice is politically and culturally loaded in the region.
Frame Prepiši strictly as a neutral, optional, reader-side accessibility
tool that supports every direction (Latin↔Cyrillic, Ekavian↔Ijekavian↔Ikavian)
equally — never as advocacy for one script or standard over another, and
never implying institutional endorsement.

- **Institut za srpski jezik SANU** — <https://www.isj.sanu.ac.rs/>.
- **Matica srpska, Odeljenje za književnost i jezik** — contact via the institution's website.
- **Fakultet za crnogorski jezik i književnost (FCJK)** — `info@fcjk.me`, <https://fcjk.ac.me/>. Best point of contact for the Montenegrin ś/ź handling specifically.
- **Udruženje za odbranu ćirilice „Dobrica Erić"** — `info@cirilica-beograd.rs`. Cyrillic-preservation association; likely receptive but the most politically loaded single contact on this list — lead with "supports both scripts equally," not "helps Cyrillic."

### Deliberately deferred — the portals shown in screenshots

**Do not contact Danas, Jutarnji, N1, Index.hr, Klix.ba, RTS, NSPM, or Vijesti.me yet.**
Their pages appear unlabeled in Prepiši's own screenshots; reaching out to
their web desks (`webredakcija@n1info.com`, `desk@index.hr`,
`redakcija@klix.ba`, `webdesk@rts.rs`, `nspm@tsbest.net`, `portal@vijesti.me`;
no desk address has been collected yet for Danas or Jutarnji)
before that is fixed risks reading as an unsolicited endorsement claim. Add
the disclaimer above (done, see "Promo graphics") to every place a screenshot
is posted publicly first, then treat these as low-priority general-desk tips,
not partnership pitches — none has a confirmed dedicated tech desk.
