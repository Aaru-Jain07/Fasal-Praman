<div align="center">
<img src="public/favicon.svg" width="76" alt="">

# Fasal Praman

**Hail at night. Proof by morning.**

Sealed photos, a damage count and a finished crop-loss report, and which door to knock on: insurance or government relief.

![CI](https://github.com/Aaru-Jain07/Fasal-Praman/actions/workflows/ci.yml/badge.svg) ![Zero dependencies](https://img.shields.io/badge/dependencies-0-1f6f43) ![Languages](https://img.shields.io/badge/मराठी-हिंदी-b8410e)

<img src="docs/hero.jpg" width="100%" alt="Golden wheat below the Sahyadri hills with the headline Hail at night, proof by morning">
</div>

## The problem

A hailstorm can flatten a season in minutes. What follows is paperwork: what was lost, when, how much, with what proof, and to whom. The rules also changed. In 2026-27 Maharashtra pays PMFBY insurance once, on the final yield of the area, so a claim for one hail-hit field may not be paid. The route that can pay is disaster relief, and it needs a panchnama and a loss above 33%.

Fasal Praman gets the proof ready in the first hours and shows the right door, with the rule behind it.

## See it in 60 seconds

1. Scroll the landing page: one field, from 16:30 to the 02:14 hailstorm to the 09:30 report.
2. Press **Open the demo**. No sign-up.
3. Press **Continue** on Ramesh's report. Go to **Count** and drag over squares: the wheat goes down in 3D.
4. **Photos**: use the four sample photos, seal, then press *secretly edit photo 2*. The seal catches it.
5. **Door**: relief opens above 33%. Change the state and watch the answer change.
6. Switch to **Village officer** and open **Village**.

| | |
|---|---|
| <img src="docs/storm.jpg" alt="Hail at night with the 72-hour clock"> | <img src="docs/signin.jpg" alt="Sign-in scene: a farmhouse at night lit by lamps"> |
| <img src="docs/today.jpg" alt="Command centre, Today page"> | <img src="docs/photos.jpg" alt="Photo step with village weather and seal"> |

## How it works

```mermaid
flowchart LR
  A[Farmer's own words<br>Marathi, Hindi, English] --> B[Rules engine<br>facts + exact quote]
  B -->|missing fact| Q[One question at a time] --> B
  B --> C[100 squares<br>damage %]
  C --> D[4 photos]
  W[Open-Meteo hourly weather] --> E
  D --> E[SHA-256 hash chain]
  E --> F{Which door?}
  F -->|insurance| G[Crop Insurance app / 14447]
  F -->|relief, loss above 33%| H[Talathi panchnama]
  E --> V[Officer checks the seal]
```

No AI decides anything here. `public/js/engine.js` is plain rules, and the same file runs on the landing page, in the app and in the tests.

## What is real, and what is not yet

| Works now | Not yet |
|---|---|
| Reading Marathi, Hindi, English and mixed text with exact quotes | Other Indian languages |
| Damage count, photo sealing, tamper check, report, docket | Sending a claim. The farmer gives it to the app, 14447 or the talathi |
| Door check with sources and the date we checked them | A rule table for every state. Outside Maharashtra it gives the general PMFBY rule |
| Live hourly weather when location is allowed | Official IMD station data |
| Phone-code and email sign-in, stored in one browser | Real SMS, a server, sync between devices |
| Runs without WebGL, using still images | Hail warnings by SMS (shown in the film, marked as planned) |

- The seal shows a record was not changed **after** sealing. It does not prove where a photo was taken.
- The 26-sentence test is a regression set we wrote ourselves, not field accuracy.
- Names, fields and the demo weather are sample data.

## Run it

```bash
python dev_server.py     # http://localhost:8000, nothing to install
npm test                 # engine tests
```

Deploy: import the repo in Vercel and press Deploy. `vercel.json` has the settings, and there are no keys to add.

## Rules and sources

Checked on 23 December 2026. Confirm with 14447 or the taluka agriculture office before relying on them.

- [PMFBY Revised Operational Guidelines](https://pmfby.gov.in/pdf/Revised_Operational_Guidelines.pdf): 72 hours for local calamities
- [Committee report on wild animal attack and paddy inundation](https://pmfby.amnex.co.in/pmfby/pdf/committee_report_for_defining_modalities_of_croploss_by_wild_animal_attack.pdf)
- [The Wire, 21 Dec 2026](https://m.thewire.in/article/agriculture/maharashtras-crop-insurance-who-paid-who-gained-and-who-carries-the-drought): Maharashtra's order of 3 July 2026
- [Guide to the Maharashtra relief GR of 7 Dec 2026](https://humainone.in/maharashtra/nuksan-bharpai-new-rates-2026/): relief rates (independent site, not the GR itself)

## Files

```
public/js/engine.js    rules, 72-hour clock, text reading, hash chain
public/js/console.js   command centre
public/js/app.js       landing, sign-in, routing
public/js/world.js     the 3D district (three.js)
public/js/i18n.js      Marathi, Hindi, English
test/                  engine tests and a browser walk-through
tools/                 how the wheat and textures were made
```

**Team Mariners:** Aaradhya Jain, Aaditya Kore, Vivan Chheda. Credits for borrowed work are in [THIRD_PARTY.md](THIRD_PARTY.md).
