<div align="center">

<img src="docs/hero.svg" alt="Fasal Praman: Hail hit your crop? Get your proof ready." width="100%">

**Live:** https://fasal-praman.vercel.app · **Code:** https://github.com/Aaru-Jain07/Fasal-Praman

### A hailstorm flattens the crop at 2 a.m. By morning the farmer has sealed photos, a damage count, a finished report, and knows which door to knock on.

[![CI](https://github.com/Aaru-Jain07/Fasal-Praman/actions/workflows/ci.yml/badge.svg)](https://github.com/Aaru-Jain07/Fasal-Praman/actions/workflows/ci.yml)
![Dependencies](https://img.shields.io/badge/npm%20dependencies-0-1f6f43?style=for-the-badge)
![Rule tests](https://img.shields.io/badge/rule%20tests-23-b8410e?style=for-the-badge)
![Browser checks](https://img.shields.io/badge/browser%20checks-91-b8410e?style=for-the-badge)
![Languages](https://img.shields.io/badge/languages-मराठी%20·%20हिंदी%20·%20English-e0ae4a?style=for-the-badge)
![Keys](https://img.shields.io/badge/API%20keys%20needed-0-1f6f43?style=for-the-badge)

**Team Mariners** · Aaradhya Jain (leader) · Aaditya Kore · Vivan Chheda · Vivaan Bhimani

<img src="docs/demo.webp" alt="Walk-through: the opening film, one night of hail, sign-in, the farmer's report and the village officer's desk" width="88%">

</div>

---

## ⚡ 60-second summary for judges

| | |
|---|---|
| **What it is** | A website that turns the first hours after a crop loss into proof. The farmer says what happened in their own words, marks the flattened squares, takes four photos and gets a sealed report. The village officer gets a desk to check and visit those reports. |
| **Try it** | https://fasal-praman.vercel.app → **Open the demo**. No sign-up. A [guided tour](https://fasal-praman.vercel.app/#tour) starts every time, and a second one starts when you switch to **Village officer**. |
| **Why now** | In 2026-27 Maharashtra pays crop insurance once, on the final yield of the area. A claim for one hail-hit field may not be paid. Disaster relief can pay, but it needs a panchnama and a loss above 33%. Farmers need to know which door is open, and arrive with proof. |
| **What is new** | It answers **"which door?"** with the rule and its source beside the answer · the seal catches any later edit · neighbouring farms back each other up · anyone can check the signed QR card without a login |
| **Real connections** | Open-Meteo weather · live hail risk for 35 district towns · NASA satellite pictures · NDMA official alerts · OpenStreetMap · Google Maps routes · WhatsApp |
| **Runs on** | Any laptop or phone. Strong graphics cards get live 3D, everything else gets the same scenes pre-rendered. |
| **Honest limits** | It prepares a claim and does not file one. Accounts stay in one browser for now. [Full list ↓](#-what-is-real-and-what-is-not-yet) |

## ▶ Judge's 5-minute tour

1. **The night.** Scroll the landing page: one field, from 16:30 through the 02:14 hail to the finished report at 09:30. Click once for sound.
2. **Open the demo.** Bujji the scarecrow explains the sample village: 9 steps as the farmer, then 9 steps as the village officer. Switching the menu to **Village officer** starts the officer tour directly. Press **Next**, or **Play by itself**. [Start it here](https://fasal-praman.vercel.app/#tour). To explore alone, press **Skip** and follow the steps below.
3. **Replay the night.** Drag through the storm hour by hour.
4. **Continue → Count.** Drag over the squares. The wheat goes down under your pointer and the percentage follows.
5. **Photos.** Use the four sample photos, press **seal**, then **secretly edit photo 2**. The seal catches it.
6. **Door.** Above 33% the relief door opens, with the amount and the rule. Change the state and the answer changes.
7. **Report.** Open the signed QR card, the letter to the tahsildar and the print view.
8. **Switch to Village officer** in the top bar: Village, Queue, Route, Storm proof, Ledger. Open a sealed farm and enter your own count.
9. Press **Ctrl K** to jump to any farm, or ask **Bujji**, the scarecrow, how many hours are left.

## 📸 Inside

The look comes from the farmhouse in the film: white limewash walls, a teal painted base and a marigold line. The type is Anek, drawn in Mumbai for Indian scripts and served from this site, so it also works offline.

| Farmer | Village officer |
|---|---|
| <img src="docs/today.jpg" alt="Today: next step, 72-hour clock and reports over the field"> **Today.** The next step and the hours left | <img src="docs/village.jpg" alt="Village: eight farms pinned on the 3D village"> **Village.** Every farm, in 3D or on the real map |
| <img src="docs/count.jpg" alt="Count: a ten by ten grid on the wheat, 46 percent flattened"> **Count.** 100 squares, one percent each | <img src="docs/queue.jpg" alt="Queue: farms ordered by score with the reasons shown"> **Queue.** Who to visit first, and why |
| <img src="docs/tamper.jpg" alt="Photo 2 marked red after a secret edit"> **Photos.** An edited photo is caught | <img src="docs/stormproof.jpg" alt="Storm proof: which farms agree with each other"> **Storm proof.** Do nearby farms agree? |
| <img src="docs/door.jpg" alt="Door: insurance says ask first, government relief is open"> **Door.** Which one can pay, with the source | <img src="docs/ledger.jpg" alt="Ledger: every step in order with its hash"> **Ledger.** Every step, locked to the one before |

<details><summary><b>More pictures: the landing film, sign-in, sky watch, replay, route, report</b></summary>

| | |
|---|---|
| <img src="docs/storm.jpg" alt="Landing: hail at 02:14 with the 72-hour clock"> | <img src="docs/land-count.jpg" alt="Landing: counting the damage at first light"> |
| <img src="docs/signin.jpg" alt="Sign-in: lamps on the farmhouse light up as you type"> | <img src="docs/sky.jpg" alt="Sky watch: seven days of hail risk"> |
| <img src="docs/replay.jpg" alt="Replay of the storm night at 02:14"> | <img src="docs/route.jpg" alt="Route: the shortest round for the officer"> |
| <img src="docs/photos.jpg" alt="Four photos sealed"> | <img src="docs/report.jpg" alt="The finished report"> |

</details>

## 🧰 What it does

| For the farmer | |
|---|---|
| 🗣️ **Tell** | Speak or type in Marathi, Hindi, English or a mix. Every fact is lifted with the farmer's exact words. What was not said is asked, one question at a time, and never guessed. |
| 🌾 **Count** | The field is 100 squares. Tap or drag the flattened ones. |
| 📷 **Photos** | Four guided photos. Each is checked for blur, darkness, repeats and location, then sealed. |
| 🚪 **Door** | Insurance or relief, with the reason, an estimate and a link to the rule. Also what the loss is worth at your own yield and price. |
| 📄 **Report** | Report, letter to the tahsildar, WhatsApp, print or PDF, calendar reminder, read aloud, signed QR card. |
| ⛈️ **Sky watch** | Hail risk for seven days, official alerts, and notifications while the site is open. |
| 🗺️ **State map** | Live hail risk for 35 district towns of Maharashtra. Tap one for three days, or make it your place. |
| 💪 **Proof strength** | A score out of 100 that shows what would still help, plus a spoken brief, alerts and a log of what happened. |
| 🛰️ **From space** | NASA pictures of the area before and after the storm. If there has been no clear pass yet, it says so. |
| 🗂️ **Papers** | What to keep ready, with links to the official sites. |

| For the village officer | |
|---|---|
| 🗺️ **Village** | All reports on the 3D village or OpenStreetMap, with area and relief totals. |
| ⏱️ **Queue** | Ordered by time left, damage and area. The points for each are shown. CSV download. |
| 🗂️ **Board** | Every report by stage: draft, ready, reported, visited. |
| 🧭 **Route** | The shortest round between waiting farms. Opens in Google Maps. |
| 🤝 **Storm proof** | Farms within 5 km reporting the same kind of storm within 3 hours support each other. |
| ⚖️ **Second count** | The officer's count beside the farmer's, with a flag when they fall on different sides of 33%. |
| 🧪 **Test it yourself** | Runs the reading test, a tamper test, the 33% rule and a forged card on your own device (Rules page). |
| 🔗 **Ledger and card check** | Every sealed step in order, and a checker for signed cards. |

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Browser
    L[Landing film] --> S[Sign-in] --> C[Command centres<br>farmer · officer]
    C --> EN[engine.js<br>facts · clock · doors · seal]
    C --> FD[field.js<br>risk · neighbours · queue · route · card]
    C --> PH[photo.js<br>blur · repeats · GPS]
    EN --> ST[(This browser's storage)]
    V{Graphics chip?} -->|strong| W[world.js<br>live 3D]
    V -->|everything else| F[film.js<br>same scenes, pre-rendered]
  end
  C --> OM[Open-Meteo]
  C --> GI[NASA GIBS]
  C --> OS[OpenStreetMap]
  C --> AL[api/alerts.js] --> SA[NDMA SACHET]
```

### How a loss becomes proof

```mermaid
sequenceDiagram
  participant F as Farmer
  participant P as Fasal Praman
  participant O as Village officer
  F->>P: "काल रात्री 2 वाजता गारपीट, गहू आडवा झाला"
  P->>F: crop, cause, time found. How many acres?
  F->>P: 100 squares, four photos
  P->>P: compare with the village's hourly weather
  P->>P: seal every step (SHA-256 chain)
  P->>F: which door, report, letter, signed QR card
  O->>P: check the seal, visit, count again
  P->>O: do the two counts agree?
```

### The life of a report

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Ready: facts, count and photos sealed
  Ready --> Reported: docket number saved
  Ready --> Visited: officer's count
  Reported --> Visited: officer's count
  Visited --> [*]
```

### Which door?

```mermaid
flowchart TD
  A[Crop loss] --> S{State}
  S -->|Maharashtra| M[Insurance: ask first.<br>Paid once, on area yield]
  M --> D{Loss above 33%?}
  D -->|yes| R[Relief: open.<br>Ask the talathi for a panchnama]
  D -->|no| N[Relief: closed.<br>Still report to 14447]
  S -->|Other states| T{Hail, flood on fields, cloudburst,<br>landslide or lightning fire?}
  T -->|yes, within 72 hours| I[Insurance: open, if the state<br>has notified this cover]
  T -->|no| Q[Ask first]
```

No AI decides anything here. `public/js/engine.js` is plain rules, and the same file runs on the landing page, in the app and in the tests.

## 🎬 One farm, drawn two ways

The farm is at work. Farmers cut and tie wheat, a woman sweeps the yard, bullocks drink at the pond, a tractor crosses the field and smoke rises from the kitchen. The bodies start from MakeHuman's free data. Cotton creases, faded dye, dusty hems and the checked gamcha are drawn by the shader, and the film is rendered in Full HD. We made the clothes, tools, bullocks, cart and every movement in code (`tools/people`, `public/js/people.js`). The village sounds are made in code too: koel, sparrows, crows, cowbells, a far temple bell, the water pump, and frogs at night.

- **Live 3D** on strong graphics cards: three.js with wind, wheat that parts under the pointer, and 12 realism techniques: procedural noise, normal maps, roughness, ambient occlusion, soft shadows, light through leaves, planar reflection, water caustics, rim light, volumetric mist, bloom and ACES tone mapping.
- **Film mode** everywhere else: the same scenes, rendered ahead of time by the same engine at full quality and played on a plain 2D canvas, with short loops for everything that moves. Marked squares still flatten the wheat, because each picture exists standing and flattened.

The site chooses from the graphics chip. To choose by hand, add `?view=live` or `?view=film`, or use the link in the footer. `tools/film/render.cjs` makes the pictures again, and `tools/film/stamp.cjs` gives them a new address so browsers never mix old and new ones.

## 🌐 Live connections

| Source | Used for | If it does not answer |
|---|---|---|
| [Open-Meteo](https://open-meteo.com) | Hourly weather, 7-day risk, village search, ten years of rain for the same week | The page says so. A real account never gets sample weather |
| [Open-Meteo](https://open-meteo.com), 35 towns in one call | State map | Says it could not be reached |
| [NASA GIBS](https://earthdata.nasa.gov/gibs) | 30 m satellite pictures, 375 m daily view as backup | Says no clear picture was found |
| [NDMA SACHET](https://sachet.ndma.gov.in) | Official warnings, through `api/alerts.js` | Links to the official site. Never reports "no warnings" when the feed fails |
| [OpenStreetMap](https://www.openstreetmap.org) | The real map | Farm positions still show |

## 🚀 Run it

```bash
git clone https://github.com/Aaru-Jain07/Fasal-Praman.git
cd Fasal-Praman
python dev_server.py     # http://localhost:8000, nothing to install
npm test                 # 23 tests, Node 22
```

The official alerts need the Vercel function, so they only appear on the deployed site.

**Deploy:** import the repo in Vercel and press Deploy. `vercel.json` has every setting, and there are no keys to add.

**Browser walk-through (optional):** `node test/e2e.cjs` clicks through the whole site, 91 checks. It needs Playwright and Chrome.

## ✅ What is real, and what is not yet

| Works now | Not yet |
|---|---|
| Reading Marathi, Hindi, English and mixed text with exact quotes, for 8 crops and 7 causes | Other Indian languages |
| Damage count, photo checks, seal, report, letter, signed QR card | Filing the claim. The farmer gives it to the Crop Insurance app, 14447 or the talathi |
| Door check with sources and the date we checked them | A rule table for every state. Outside Maharashtra it gives the general PMFBY rule |
| Live weather, satellite, official alerts and map | Official IMD station data |
| Sign-in by phone code or email, kept in one browser. The code is shown on screen | Real SMS, a server, and sync between a farmer's phone and the officer's desk |
| Officer desk with eight sample farms | A pilot with real farmers and officers |

- The seal shows a record was not changed **after** sealing. It does not prove where a photo was taken.
- Our reading test is 26 sentences we wrote ourselves: 85 of 85 facts found, none invented. It guards against mistakes in new versions. It is not field accuracy.
- The hail risk level is our own simple rule on forecast data. Official warnings come first.
- "Storm proof" shows whether neighbours agree. A farm that stands alone is marked for a closer look, never as false.
- Names, fields and the demo weather are sample data.

## 📚 Rules and sources

Checked on 23 December 2026. Confirm with 14447 or the taluka agriculture office before relying on them.

| Rule | Source |
|---|---|
| Report a local calamity within 72 hours | [PMFBY Revised Operational Guidelines](https://pmfby.gov.in/pdf/Revised_Operational_Guidelines.pdf) (official) |
| Wild-animal damage and paddy inundation | [Committee report](https://pmfby.amnex.co.in/pmfby/pdf/committee_report_for_defining_modalities_of_croploss_by_wild_animal_attack.pdf) (official) |
| Maharashtra pays insurance once, on area yield | [The Wire, 21 Dec 2026](https://m.thewire.in/article/agriculture/maharashtras-crop-insurance-who-paid-who-gained-and-who-carries-the-drought) (news) |
| Relief per hectare above 33% loss: ₹11,000 rain-fed, ₹22,000 irrigated, ₹30,000 perennial | [Guide to the GR of 7 Dec 2026](https://humainone.in/maharashtra/nuksan-bharpai-new-rates-2026/) and [Prahaar](https://www.prahaar.in/2026/12/07/maharashtra-farmer-crop-damage-compensation-new-rates-2026/) (independent site and news, not the GR itself) |

<details><summary><b>🗃️ Files</b></summary>

```
public/js/engine.js    rules, 72-hour clock, text reading, hash chain
public/js/field.js     hail risk, neighbour check, queue, route, signed card
public/js/live.js      weather, satellite, alerts, map tiles
public/js/photo.js     blur, darkness, repeat-photo and GPS checks
public/js/qr.js        QR maker
public/js/console.js   both command centres
public/js/app.js       landing, sign-in, routing
public/js/film.js      film mode: scenes on a 2D canvas
public/js/brush.js     wheat that bends under the pointer in film mode
public/js/world.js     live 3D farm (three.js)
public/js/post.js      ambient occlusion, mist, bloom, ACES tone mapping
public/js/people.js    farmers, bullocks, cart, birds: who is where and how they move
public/js/state.js     Maharashtra outline and district towns
public/js/daylight.js  light for every hour of the day
public/js/sound.js     breeze, birds, bells, pump, rain, hail and clicks, made in code
public/js/i18n.js      Marathi, Hindi, English
public/sw.js           offline use after the first visit
api/alerts.js          Vercel function for SACHET alerts
test/                  rule tests and the browser walk-through
tools/                 how the wheat, textures and film were made
```

</details>

**Privacy:** photos and reports stay in the farmer's browser. The live pages send only a location or village name to their sources.

**Credits:** three.js and EZ-Tree (MIT), body data from MakeHuman (CC0), state outline from @svg-maps/india (CC BY 4.0), grass texture from OpenGameArt (CC BY 3.0). Full list in [THIRD_PARTY.md](THIRD_PARTY.md).
