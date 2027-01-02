<div align="center">

<a href="https://fasal-praman.vercel.app"><img src="docs/banner.svg" width="100%" alt="Fasal Praman. Crop damaged? Have a report by morning."></a>

**Live site: https://fasal-praman.vercel.app**

<a href="https://fasal-praman.vercel.app"><img src="docs/landing.jpg" width="92%" alt="First page of Fasal Praman, a village painted in the Warli style"></a>

### Hail damaged your crop at night? Tell the app what happened, mark the damage, take four photos, and your report is ready by morning.

![Dependencies](https://img.shields.io/badge/npm%20dependencies-0-1f6f43?style=for-the-badge)
![Rule tests](https://img.shields.io/badge/rule%20tests-40-b8410e?style=for-the-badge)
![Browser checks](https://img.shields.io/badge/browser%20checks-309-b8410e?style=for-the-badge)
![Languages](https://img.shields.io/badge/languages-मराठी%20·%20हिंदी%20·%20English-e0ae4a?style=for-the-badge)
![Keys](https://img.shields.io/badge/API%20keys%20needed-0-1f6f43?style=for-the-badge)

**Team Mariners** · Aaradhya Jain (leader) · Aaditya Kore · Vivan Chheda · Vivaan Bhimani


</div>

---

## ⚡ 60-second summary for judges

| | |
|---|---|
| **What it is** | A website for farmers whose crop is damaged by hail, rain or animals. The farmer tells what happened, marks the damaged squares, takes four photos and gets a report. The village officer (talathi) can check the reports, plan visits and see who is still waiting. |
| **Try it** | Open https://fasal-praman.vercel.app → **Open the demo**. No sign-up. A [guided tour](https://fasal-praman.vercel.app/#tour) starts every time, and a second one starts when you switch to **Village officer**. |
| **Why we made it** | In 2026-27 Maharashtra pays crop insurance once, on the average yield of the area, so a claim for one field may not be paid. Government relief can pay, but it needs a panchnama and more than 33% loss. In other states the rules differ again. Many farmers do not know this, and some do not get the money because e-KYC or Farmer ID is not done. |
| **What is different** | It checks what could stop the money, like e-KYC, Farmer ID or the name on the 7/12 · It tells the farmer whether to ask for insurance or relief in his own state, and shows the rule · It keeps track until the money comes and writes reminder letters · The officer can call everyone with missing papers to one camp |
| **Real connections** | Open-Meteo weather · live hail risk for all 785 districts · NASA satellite pictures · NDMA official alerts · OpenStreetMap · Google Maps routes · WhatsApp |
| **Runs on** | Any laptop or phone. The pictures are drawn as lines on a plain 2D canvas, so no graphics card is needed. The site itself is under 1 MB. The photo checker is 8.8 MB, loaded once when a farmer starts a report and then kept on the phone. A village list loads only when its district is chosen (180 KB at most). |
| **Honest limits** | It prepares a claim and does not file one. Officers do not have an official sign-in yet. [Full list ↓](#-what-is-real-and-what-is-not-yet) |

## ▶ Judge's 5-minute tour

**Short on time?** Press **Report crop damage** on the first screen, even while the short film is playing. It opens the farmer's first question.

1. **The night.** Scroll the landing page: one field, from 16:30 through the 02:14 hail to the finished report at 09:30. Click once for sound.
2. **Open the demo.** Bujji the scarecrow explains the sample village: 14 steps as the farmer, then 13 steps as the village officer. Switching the menu to **Village officer** starts the officer tour directly. Press **Next**, or **Play by itself** to watch both sides without pressing anything. [Start it here](https://fasal-praman.vercel.app/#tour). To explore alone, press **Skip** and follow the steps below.
3. **Replay the night.** Drag through the storm hour by hour.
4. **Continue → Count.** Drag over the squares. The wheat goes down under your pointer and the percentage follows.
5. **Photos.** Use the four sample photos, press **seal**, then **secretly edit photo 2**. The app shows that the photo was changed.
6. **Where to ask.** Above 33% loss it says to ask for government relief, with the amount and the rule. Change the state to Punjab, Gujarat or West Bengal and the answer changes.
   Then open **State map** and pick any state, district, taluka and village.
7. **Report.** Open the signed QR card, the letter to the tahsildar and the print view.
8. **Switch to Village officer** in the top bar: Village, Queue, Pending, Board, Route, Storm proof, Summary, Ledger. Open a sealed farm, tick the checklist and enter your own count.
9. Press **Ctrl K** to jump to any farm, or ask **Bujji**, the scarecrow, how many hours are left.

## 📸 Pictures

<table>
<tr><td width="50%"><img src="docs/hail.jpg" alt="The storm at 02:14, on the first page"><br>The storm at 02:14, on the first page</td><td width="50%"><img src="docs/count.jpg" alt="Count: mark the flattened squares"><br>Count: mark the flattened squares</td></tr>
<tr><td width="50%"><img src="docs/where.jpg" alt="Where to ask first, with the amount and the rule"><br>Where to ask first, with the amount and the rule</td><td width="50%"><img src="docs/money.jpg" alt="Will the money reach me?"><br>Will the money reach me?</td></tr>
<tr><td width="50%"><img src="docs/questions.jpg" alt="21 questions farmers ask"><br>21 questions farmers ask</td><td width="50%"><img src="docs/tour.jpg" alt="The guided tour"><br>The guided tour</td></tr>
<tr><td width="50%"><img src="docs/village.jpg" alt="Village officer: the village after the storm"><br>Village officer: the village after the storm</td><td width="50%"><img src="docs/pending.jpg" alt="Village officer: pending work"><br>Village officer: pending work</td></tr>
<tr><td width="50%"><img src="docs/statemap.jpg" alt="State map with state, district, taluka and village lists"><br>State map: pick any state, district, taluka and village</td><td width="50%"><img src="docs/punjab.jpg" alt="Where to ask, for a farmer in Punjab"><br>Where to ask, for a farmer in Punjab</td></tr>
</table>

![Ledger: a step changed after sealing shows in red](docs/ledger.jpg)

## 🎨 The look

The whole site is one painted village wall in the manner of **Warli painting**, the wall art of the Warli people of Palghar and Dahanu in Maharashtra: circles, triangles, squares and lines, with stick figures at work.

- **Two colours at a time.** Neel (indigo) lines and rice white on one flat wall colour. Haldi yellow is the main one. Red marks turbans, buns and warnings.
- **The landing page is one long wall.** Scroll moves along it from 16:30 to 09:30: reaping, covering the crop, the hail, counting, the pond, and the tarpa dance when the report is ready.
- **It moves.** People reap, carry, sweep and walk to the pond. The wheat leans away from your pointer. On the sign-in page more dancers join the tarpa dance as you type.
- **Bujji the scarecrow is the helper bot.** He says so beside his picture and has his own place in the bottom bar. The painting measures the words on every screen and stays clear of them.
- **The app is laid out like a phone app.** Big icon tabs at the bottom, the painting on top, one page below. Map pages show the painted village beside the list.
- **Type:** Baloo 2 for headings and Mukta for reading, both made for Devanagari and Latin, served from this site.

The artists of this tradition are the Warli people. We are students who drew these pictures in code, and we say so on the page.

## 🧰 What it does

| For the farmer | |
|---|---|
| 🗣️ **Tell** | Speak or type in Marathi, Hindi, English or a mix. The app picks out the crop, cause, time, area and survey number, and asks for anything that is missing. |
| 🌾 **Count** | The field is 100 squares. Tap or drag the flattened ones. |
| 📷 **Photos** | Four guided photos, each with a picture of what to take. Each is checked for blur, darkness, repeats and location, then sealed. |
| 🔎 **Right photo only** | A small ready-made model on the phone looks at what is in the photo. A tree, a house, a person or a room is not taken as a field. After two tries the farmer can say the photo is right, and the officer is told. No photo is sent anywhere for this check. |
| 🚪 **Where to ask** | Insurance or relief for the farmer's own state, with the reason, an estimate and a link to the rule. Also what the loss is worth at your own yield and price. |
| 📄 **Report** | Report, letter to the tahsildar, WhatsApp, print or PDF, calendar reminder, read aloud, signed QR card. |
| ⛈️ **Sky watch** | Hail risk for seven days, official alerts, and notifications while the site is open. |
| 🗺️ **State map** | Choose a state, district, taluka and village: 36 states and union territories, 785 districts and about 10.3 lakh villages and hamlets. The map colours every district by live hail risk. Sky watch and From space use the same lists. |
| 💪 **Proof strength** | A score out of 100 that shows what would still help, plus a spoken brief, alerts and a log of what happened. |
| 🛰️ **From space** | NASA pictures of the area before and after the storm. If there has been no clear pass yet, it says so. |
| 💰 **Will the money reach me?** | Five questions (Farmer ID, e-KYC, bank link, crop entry, name on the 7/12) show what could stop the payment and what to fix first. |
| 📬 **After the report** | Tracks told, panchnama, list and money. If a step is stuck, it writes a reminder with the dates. If the panchnama shows less damage than the farmer counted, it writes a letter asking to count again, and the officer sees the request under Pending. It also notices when the payment is lower than the estimate. |
| ❓ **Questions farmers ask** | 21 short answers, read aloud on request, each marked with its source or as our advice. Bujji uses the same answers. |
| 👴 **Guided on the phone** | The front page asks one thing: farmer or village officer? Bujji then asks one question at a time, reads it aloud and a small hand shows where to press. The farmer marks 25 big squares and ends with one clear answer. The officer picks a farm, sees the farmer's count, makes his own count, ticks nine checks and sees if both agree. Both finish back on the front page. No sign-in on the phone in this round. |
| ✅ **Plan of action** | After the report, a big blue button opens the full report and the guided tour starts by itself. The farmer gets seven steps (photos, send, talathi or 14447, money check, papers, weather, follow up). The officer gets five (visits, recounts, visit day, papers camp, summary). When a step is finished it gets a green tick and the next feature opens by itself. |
| 📨 **Submit only when complete** | The farmer can send his report to the officer only after crop, cause, time, area, the field count, four photos and the seal. The survey number can be added later, because 72 hours are short. The officer can send his part to the farmer only after nine checks and his own count. Until then the app shows what is left. |
| 🐗 **Wild animals** | In Maharashtra the forest department pays for this under a separate law. The app sends the farmer to the Range Forest Officer within 72 hours and writes that letter. For other states it says the rule is not checked yet. |
| 🔁 **One photo again** | The officer presses the photo that is not clear and asks for it on WhatsApp. The farmer opens the link and takes only that photo. The first photo and its seal stay, and the new one is added as its own step. |
| 🌾 **Healthy crop photo** | Before any damage, the farmer can keep a photo of the good crop, with a reminder after 30 days. If damage comes later, the report asks if it is the same field and adds it. Only photos older than the damage are offered. The date comes from the phone. |
| 📍 **Distance and screen check** | If two photos were taken more than 500 m apart, or one looks like a photo of a screen, the farmer and the officer see a line about it. It is a warning only and never stops a report. |
| ⚖️ **Two counts differ** | If the officer's count and the farmer's count fall on two sides of 33%, the farmer's plan shows it first and opens a ready letter asking to count again together. |
| 🗣️ **Local names** | Outside Maharashtra the app says lekhpal, patwari, talati or village officer instead of talathi, and land record instead of 7/12. |
| 🎙️ **Speaking** | Words show on screen while the farmer speaks, and a pause in the middle is fine. If the phone does not pass on the voice, a box opens where the keyboard's own mic works. |
| 📶 **No network** | After the first visit the app opens and makes a full report with photos without any network. The report stays on the phone, the first page shows it is not sent yet, and a locked copy is sent by itself when the app is open and the network is back. The officer opens it with the farmer's link or code. |
| 📐 **Bigha and kattha** | Land can be given in acre, bigha or kattha. The size changes with the state (12 states), the app shows the acres, and the farmer is asked to check the land paper. |
| 🔍 **Careful near 33%** | When the big squares give 28 to 40%, the 100 small squares open for one more check. The same photo twice is not accepted, and a sealed report cannot be edited. |
| 🗑️ **Delete and fresh start** | Both sides can delete a report; the app asks first. Without an account every new visit starts empty, and older reports open from a small link in Reports. |
| 🤝 **For a neighbour** | One phone can make reports for others, with their name and permission in the sealed record. |
| 🐄 **Other losses** | Animals, a collapsed house, or a crop that was already cut go into the same report. |
| 🗂️ **Papers** | What to keep ready, with links to the official sites. |

| For the village officer | |
|---|---|
| 🗺️ **Village** | All reports on the painted village or OpenStreetMap, with area and relief totals. |
| 💰 **Money warning** | Shows which farms may not get their money, and why. |
| ⏱️ **Queue** | Ordered by time left, damage and area. The points for each are shown. CSV download. |
| 📋 **Pending** | Who asked for a panchnama and how long ago. Also who has no Farmer ID, e-KYC or bank link, with a message to call them all to one camp. |
| 📅 **Visit date** | Pick a date on the Route page. The farmer sees it in the app, and there is a message to send on WhatsApp. |
| ☑️ **Panchnama checklist** | Nine things to check in the field, saved with the visit. |
| 💬 **Update the farmer** | Mark panchnama done, name on list or money received, and leave a note. The farmer sees it. |
| 📲 **Report by code** | The farmer sends a sealed report and gives the officer a 12-letter code or link. The report, the count and four photos open on the officer's own phone, and his count and note go back to the farmer. |
| 📊 **Summary** | Farms, damaged acres and relief estimate for each crop, ready to send to the tahsil office. |
| 🗂️ **Board** | Every report by stage: draft, ready, reported, visited. |
| 🧭 **Route** | The shortest round between waiting farms. Opens in Google Maps. |
| 🤝 **Storm proof** | Farms within 5 km reporting the same kind of storm within 3 hours support each other. |
| ⚖️ **Second count** | The officer's count beside the farmer's, with a flag when they fall on different sides of 33%. |
| 🧪 **Test it yourself** | Runs the reading test, a tamper test, the 33% rule and a forged card on your own device (Rules page). |
| 🔗 **Ledger and card check** | Each report's steps with their codes, checked again when the page opens. **Try it: change an old entry** shows what an edited report looks like. The box below it accepts a proof card link or a step code; **Try a sample card** fills one in. |

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Browser
    L[Landing wall] --> S[Sign-in] --> C[The app<br>farmer · officer]
    C --> EN[engine.js<br>facts · clock · where to ask · seal]
    C --> FD[field.js<br>risk · neighbours · queue · route · card]
    C --> PH[photo.js, sight.js<br>blur · repeats · GPS · right photo]
    EN --> ST[(This browser's storage)]
    C --> SM[state.js<br>states, districts, villages]
    SM --> GEO[(public/geo<br>one file per district)]
    C --> W[warli.js<br>the painted village]
    L --> W
  end
  C --> OM[Open-Meteo]
  C --> GI[NASA GIBS]
  C --> OS[OpenStreetMap]
  C --> AL[api/alerts.js] --> SA[NDMA SACHET]
  C --> SY[sync.js<br>locks the report with a code] --> AS[api/sync.js] --> UP[(Upstash Redis<br>locked text only)]
```

<img src="docs/easy.jpg" width="100%" alt="Phone screens: choose farmer or village officer, Bujji asks what damaged the crop, the officer counts the field, and the result">

<img src="docs/plan.jpg" width="100%" alt="Phone screens: view my full report, the plan of action, the money questions, the officer plan and the village totals, each with the guided tour card">

### From damage to report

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
  P->>F: where to ask, report, letter, signed QR card
  O->>P: check the seal, visit, count again
  P->>O: do the two counts agree?
```

### From the farmer's phone to the officer's

```mermaid
sequenceDiagram
  participant F as Farmer's phone
  participant S as Server
  participant O as Officer's phone
  F->>F: make a code, lock the report with it (AES-256)
  F->>S: locked report and photos
  F-->>O: the code, by hand or WhatsApp
  O->>S: ask for that report
  S->>O: locked report
  O->>O: unlock, check the seal and every photo
  O->>S: his count and note, locked
  S->>F: count and note come back
```

- The server never gets the code, so it cannot read a report.
- Each phone writes only its own part. Nobody else can change that part, and an older copy cannot replace a newer one.
- A report that was changed after sealing is refused.
- Without signal, changes wait on the phone and go later. Reports leave the server after 60 days, or when the farmer removes them.

<img src="docs/sync.jpg" width="100%" alt="The farmer's code, and the officer's box for typing it">

### The life of a report

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Ready: facts, count and photos sealed
  Ready --> Reported: docket number saved
  Ready --> Visited: officer's count
  Reported --> Visited: officer's count
  Visited --> Recount: counts disagree
  Recount --> Agreed: counted together
  Visited --> Agreed: counts agree
  Agreed --> [*]: money received
```

### Insurance or relief?

```mermaid
flowchart TD
  A[Crop loss] --> S{State}
  S -->|Maharashtra| M[Insurance: ask first.<br>Paid once, on area yield]
  M --> D{Loss above 33%?}
  D -->|yes| R[Relief: open.<br>Ask the talathi for a panchnama]
  D -->|no| N[Relief: closed.<br>Still report to 14447]
  S -->|25 states and territories<br>with national crop insurance| T{Hail, flood on fields, cloudburst,<br>landslide or lightning fire?}
  T -->|yes| I[Insurance: open, if the state has<br>notified this cover. Report in 72 hours]
  T -->|no| Q[Insurance: ask first]
  S -->|The other states| O[That state's own scheme if we found one,<br>such as Gujarat, or the right office to ask]
  I --> X{Loss above 33%?}
  Q --> X
  O --> X
  X -->|yes| Y[Relief: ask for it.<br>National rate shown, 2 hectares at most]
  X -->|no| Z[Relief: closed.<br>Still report the loss]
```

No AI decides the damage, the money or where to ask. A small vision model only checks that each photo shows what was asked, and the farmer can overrule it. `public/js/engine.js` is plain rules, and the same file runs on the landing page, in the app and in the tests.

## 🌐 Live connections

| Source | Used for | If it does not answer |
|---|---|---|
| [Open-Meteo](https://open-meteo.com) | Hourly weather, 7-day risk, village search, ten years of rain for the same week | The page says so. A real account never gets sample weather |
| [Open-Meteo](https://open-meteo.com), all districts of a state in one call | State map | Says it could not be reached |
| [NASA GIBS](https://earthdata.nasa.gov/gibs) | 30 m satellite pictures, 375 m daily view as backup | Says no clear picture was found |
| [NDMA SACHET](https://sachet.ndma.gov.in) | Official warnings, through `api/alerts.js` | Links to the official site. Never reports "no warnings" when the feed fails |
| [Upstash Redis](https://upstash.com) | Carries locked reports between two phones, through `api/sync.js` | The report waits on the phone. With no database connected, the option is hidden |
| [OpenStreetMap](https://www.openstreetmap.org) | The real map | Farm positions still show |

## 🚀 Run it

```bash
git clone https://github.com/Aaru-Jain07/Fasal-Praman.git
cd Fasal-Praman
python dev_server.py     # http://localhost:8000, nothing to install
npm test                 # 40 tests, Node 22
```

The official alerts and sending to an officer need the Vercel functions, so they only appear on the deployed site.

**Deploy:** import the repo in Vercel and press Deploy. `vercel.json` has every setting.

**Turn on sending between phones (free):** in Vercel, open the project, then Storage, choose Upstash for Redis, create a database and connect it to this project. Vercel adds the keys by itself. Then redeploy.

**Browser walk-through (optional):** `node test/e2e.cjs` clicks through the whole site, 309 checks, including a farmer and an officer on two separate phones. It needs Playwright and Chrome.

## ✅ What is real, and what is not yet

| Works now | Not yet |
|---|---|
| Reading Marathi, Hindi, English and mixed text with exact quotes, for 8 crops and 7 causes | Other Indian languages |
| Damage count, photo checks, seal, report, letter, signed QR card | Filing the claim. The farmer gives it to the Crop Insurance app, 14447 or the talathi |
| Insurance or relief answer for every state, with the source. It uses the state of the chosen village, or asks for it | Detailed state rules outside Maharashtra. There we show the general insurance rule and the national relief rate, which a state may change |
| Village lists for 34 of the 36 states and territories | Lists for Andaman & Nicobar and Lakshadweep. Search by name works there |
| Live weather, satellite, official alerts and map | Official IMD station data |
| A sealed report goes from the farmer's phone to the officer's, and the count comes back | An official sign-in for officers. Today anyone with the code can open that report and answer as the officer |
| Sign-in by phone code or email, kept in one browser. The code is shown on screen | Real SMS and accounts that follow you to a new phone |
| Officer desk with eight sample farms | A pilot with real farmers and officers |

- The seal shows a record was not changed **after** sealing. It does not prove where a photo was taken.
- The screen check looks for the fine grid of a display. We tested it on made-up screen photos (80 of 80 found) and 32 normal pictures (1 wrong, a brick wall). It has not been tested on many real phones and laptops yet.
- Bigha and kattha sizes differ even inside one state. The app uses the common size, so the land paper decides.
- Our reading test is 26 sentences we wrote ourselves: 85 of 85 facts found, none invented. It guards against mistakes in new versions. It is not field accuracy.
- The hail risk level is our own simple rule on forecast data. Official warnings come first.
- "Storm proof" shows whether neighbours agree. A farm that stands alone is marked for a closer look, never as false.
- Village lists come from the PMGSY habitation data. Some places are missing or spelled differently, so search by name also works. District borders are from December 2023.
- The photo checker can be wrong. On 155 mixed photos the phone version made the same decisions as the full model. In a wider test it took 0 of 10 tree photos, 0 of 19 houses and 0 of 200 rooms as a field, and all 5 farmers' maize field photos we had. We have not tested it on photos from Indian fields yet.
- Voice typing in the browser is unreliable on newer iPhones because of an open Safari fault (bugs.webkit.org 321436). The keyboard mic is the backup.
- Reading aloud and speaking depend on the voices installed on the phone. If there is no Marathi voice, the Hindi one is used.
- Names, fields and the demo weather are sample data.

## 📚 Rules and sources

Maharashtra rules checked on 23 December 2026, other states on 27 December 2026. Confirm with 14447 or the taluka agriculture office before relying on them.

| Rule | Source |
|---|---|
| Report a local calamity within 72 hours | [PMFBY Revised Operational Guidelines](https://pmfby.gov.in/pdf/Revised_Operational_Guidelines.pdf) (official) |
| Wild-animal damage and paddy inundation | [Committee report](https://pmfby.amnex.co.in/pmfby/pdf/committee_report_for_defining_modalities_of_croploss_by_wild_animal_attack.pdf) (official) |
| Maharashtra pays insurance once, on area yield | [The Wire, 21 Dec 2026](https://m.thewire.in/article/agriculture/maharashtras-crop-insurance-who-paid-who-gained-and-who-carries-the-drought) (news) |
| Maharashtra relief per hectare above 33% loss, 2 hectares at most: ₹11,000 rain-fed, ₹22,000 irrigated, ₹30,000 perennial | [Guide to the GR of 7 Dec 2026](https://humainone.in/maharashtra/nuksan-bharpai-new-rates-2026/) and [Prahaar](https://www.prahaar.in/2026/12/07/maharashtra-farmer-crop-damage-compensation-new-rates-2026/) (independent site and news, not the GR itself) |
| National relief rate for 2026-31: the same three amounts, 2 hectares at most. A state may change them | [Vartha Bharati, Oct 2026](https://english.varthabharati.in/karnataka/karnataka-seeks-rs-22400-cr-drought-relief-from-centre-urges-early-release-2287835) (news) |
| Which states run the national crop insurance | [Lok Sabha reply 1451, 28 July 2026](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU1451_UUgaV5.pdf) and [PIB factsheet, Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc_9735_20260829_18493301.pdf) (official) |
| Delhi's own help | [Delhi Revenue Department order](https://revenue.delhi.gov.in/sites/default/files/revenue/important-news/order.pdf) (official) |
| Gujarat's Kisan Sahay Yojana | [Katyayani Organics](https://www.katyayaniorganics.com/blog/mukhyamantri-kisan-sahay-yojana-gujarat) (a company's guide, not official) |
| Telangana not listed this rabi season | [BhumiAI](https://bhumiai.in/crop-insurance) (independent site) |
| Nagaland preparing to start | [Morung Express](https://morungexpress.com/agri-dept-conducts-awareness-programme-on-pmfby) (news) |

### Why these features

| Real problem | Source |
|---|---|
| About ₹161 crore of relief for Konkan was reported stuck because some 83,000 farmers had no Farmer ID or e-KYC | [Urban Acres, citing Loksatta, Sept 2026](https://urbanacres.in/konkan-farmer-aid-shows-the-limits-of-digital-relief-delivery/) |
| Farmers in Beed said they were still waiting in 2026 for their full 2025 payout | [ETV Bharat](https://www.etvbharat.com/en/state/2026-drought-is-here-but-2025-assistance-is-yet-to-come-maharashtra-farmers-doubt-fadnavis-promises-enn26092800794) |
| Women who farm face problems when the 7/12 is not in their name | [BehanBox](https://behanbox.com/?p=19548) |
| Agents and fraudsters target farmers in distress | [Moneylife](https://www.moneylife.in/article/fraud-alert-drought-debt-and-the-mule-account-trap-facing-maharashtras-farmers/81899.html) |

The money check is our own list of common reasons, not an official test. We have not checked it with a tahsil office yet.

<details><summary><b>🗃️ Files</b></summary>

```
public/js/engine.js    rules, 72-hour clock, text reading, hash chain
public/js/field.js     hail risk, neighbour check, queue, route, signed card
public/js/live.js      weather, satellite, alerts, map tiles
public/js/photo.js     blur, darkness, repeat-photo, GPS, distance and screen checks
public/js/qr.js        QR maker
public/js/console.js   the app: farmer and officer pages
public/js/app.js       landing, sign-in, routing
public/js/warli.js     the painted village: people, animals, weather, map, all on a 2D canvas
public/js/after.js     money check, tracker, reminder, farmer questions, officer lists and totals
public/js/icons.js     line icons
public/js/state.js     state map, and loading of districts and villages
public/js/easy.js      the guided phone way for farmers and village officers
public/js/sync.js      locks a report and sends it between two phones
public/geo/            borders and village lists, one small file per district
public/js/daylight.js  light for every hour of the day
public/js/sound.js     breeze, birds, bells, pump, rain, hail and clicks, made in code
public/js/sight.js     what is in the photo: runs the small vision model in its own thread, with a short WebAssembly part for speed
public/model/sight.bin TinyCLIP ViT-8M/16 image weights in 8-bit numbers, and about a hundred sentences already turned into numbers
public/js/voice.js     listening to the farmer on every kind of phone, with the keyboard mic as backup
public/js/i18n.js      Marathi, Hindi, English
public/sw.js           offline use after the first visit
api/alerts.js          Vercel function for SACHET alerts
api/sync.js            Vercel function that carries locked reports
test/                  rule tests and the browser walk-through
```

</details>

## 🤝 How AI was used

We used Claude (Anthropic) to write much of the code, check rules and prepare drafts. Our team chose the problem, directed the features and tested the result. This working prototype was made before the 24-hour finale. No AI decides money in the app: every amount comes from a fixed rule with its source.

**Privacy:** photos and reports stay in the farmer's browser. The live pages send only a location or village name to their sources.

**Credits:** TinyCLIP by Microsoft (MIT), Baloo 2 and Mukta by Ek Type (SIL OFL 1.1), villages from PMGSY open data (Ministry of Rural Development, GODL-India). Full list in [THIRD_PARTY.md](THIRD_PARTY.md).
