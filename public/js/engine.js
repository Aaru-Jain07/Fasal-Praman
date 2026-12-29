// Fasal Praman engine: plain rules, no AI. Every fact keeps the exact words it came from; nothing is guessed.
// Pure functions, shared by the landing page, the command centre and the tests.
export const CHECKED = '23 Dec 2026';
export const SOURCES = {
  og: { t: 'PMFBY Revised Operational Guidelines', by: 'Ministry of Agriculture', u: 'https://pmfby.gov.in/pdf/Revised_Operational_Guidelines.pdf', k: 'official' },
  wild: { t: 'Committee report: wild animal attack and paddy inundation', by: 'PMFBY portal', u: 'https://pmfby.amnex.co.in/pmfby/pdf/committee_report_for_defining_modalities_of_croploss_by_wild_animal_attack.pdf', k: 'official' },
  mh: { t: 'Maharashtra crop insurance, order of 3 July 2026', by: 'The Wire, 21 Dec 2026', u: 'https://m.thewire.in/article/agriculture/maharashtras-crop-insurance-who-paid-who-gained-and-who-carries-the-drought', k: 'news' },
  ls: { t: 'Lok Sabha reply 1451, 28 July 2026', by: 'Ministry of Agriculture', u: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU1451_UUgaV5.pdf', k: 'official' },
  pib: { t: 'PMFBY factsheet, 29 August 2026', by: 'Press Information Bureau', u: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc_9735_20260829_18493301.pdf', k: 'official' },
  nat: { t: 'National relief rates for 2026-31, set on 26 October 2026', by: 'Vartha Bharati', u: 'https://english.varthabharati.in/karnataka/karnataka-seeks-rs-22400-cr-drought-relief-from-centre-urges-early-release-2287835', k: 'news' },
  guj: { t: 'Gujarat Kisan Sahay Yojana, checked 24 November 2026', by: 'Katyayani Organics', u: 'https://www.katyayaniorganics.com/blog/mukhyamantri-kisan-sahay-yojana-gujarat', k: 'guide' },
  tel: { t: 'Telangana not listed for this rabi season, checked 24 December 2026', by: 'BhumiAI', u: 'https://bhumiai.in/crop-insurance', k: 'guide' },
  del: { t: 'Delhi order of 18 July 2026', by: 'Revenue Department, Delhi', u: 'https://revenue.delhi.gov.in/sites/default/files/revenue/important-news/order.pdf', k: 'official' },
  nag: { t: 'Nagaland prepares to start PMFBY', by: 'Morung Express', u: 'https://morungexpress.com/agri-dept-conducts-awareness-programme-on-pmfby', k: 'news' },
  forest: { t: 'Maharashtra rules on wild animal damage, 30 January 2024, rule 8, checked 29 December 2026', by: 'Revenue and Forest Department, copy on LegitQuest', u: 'https://www.legitquest.com/act/maharashtra-payment-of-compensation-for-loss-injury-or-damage-caused-by-wild-animals-rules-2023/f301', k: 'guide' },
  rates: { t: 'Revised relief rates, 7 Dec 2026', by: 'Prahaar, also reported by Sakal and News18 Marathi', u: 'https://www.prahaar.in/2026/12/07/maharashtra-farmer-crop-damage-compensation-new-rates-2026/', k: 'news' },
  sdrf: { t: 'New relief rates, Maharashtra GR of 7 Dec 2026', by: 'HumAinOne (independent guide)', u: 'https://humainone.in/maharashtra/nuksan-bharpai-new-rates-2026/', k: 'guide' }
};
// usual size of a bigha and a kattha in acres, by state. They differ even inside a state, so the app shows the acres and asks the farmer to check
const SQ = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v / 43560 * 1e6) / 1e6]));
export const LAND = { bigha: SQ({ uttarpradesh: 27225, bihar: 27225, jharkhand: 27225, rajasthan: 27225, gujarat: 17424, madhyaprades: 12000, westbengal: 14400, assam: 14400, haryana: 9070, punjab: 9070, himachalprad: 8712, uttarakhand: 6804 }), kattha: SQ({ bihar: 1361.25, jharkhand: 1361.25, westbengal: 720, assam: 2880 }) };
export const RATES = { rainfed: 11000, irrigated: 22000, perennial: 30000 };   // rupees per hectare, loss above 33%
export const CROPS = {
  wheat: { n: ['Wheat', 'गेहूँ', 'गहू'], w: 'irrigated', re: /गहू|गव्हाच|गव्हाचं|गेहूँ|गेहूं|गेंहू|wheat|gehu|gahu/i },
  onion: { n: ['Onion', 'प्याज', 'कांदा'], w: 'irrigated', re: /कांद[ाेय]|कांद्या|प्याज़?|onion|kanda|pyaj/i },
  grapes: { n: ['Grapes', 'अंगूर', 'द्राक्ष'], w: 'perennial', re: /द्राक्ष[^\s,.।]*|अंगूर|grapes?|draksh\w*|angoor/i },
  soybean: { n: ['Soybean', 'सोयाबीन', 'सोयाबीन'], w: 'rainfed', re: /सोयाबीन|soya? ?bean|soyabin/i },
  gram: { n: ['Gram', 'चना', 'हरभरा'], w: 'rainfed', re: /हरभर[^\s,.।]*|चना|चने|gram|chana|harbhara/i },
  cotton: { n: ['Cotton', 'कपास', 'कापूस'], w: 'rainfed', re: /काप(?:ूस|सा)[^\s,.।]*|कपास|cotton|kapus|kapas/i },
  tomato: { n: ['Tomato', 'टमाटर', 'टोमॅटो'], w: 'irrigated', re: /टोमॅटो|टमाटर|tomato(?:es)?/i },
  paddy: { n: ['Paddy', 'धान', 'भात'], w: 'irrigated', re: /भात|धान|paddy|rice/i }
};
export const CAUSES = {
  hail: { n: ['Hail', 'ओले', 'गारपीट'], re: /गार(?:पीट|ा|पिट)[^\s,.।]*|ओले|ओलावृष्टि|hail\w*|garpit|gaar ?peet/i },
  flood: { n: ['Water-logging', 'जलभराव', 'पाणी साचले'], re: /पाणी (?:साच|शिर|भर)[^\s,.।]*|पूर आला|पुरात|जलभराव|पानी भर[^\s,.।]*|बाढ़|flood\w*|water.?logg\w*|inundat\w*/i },
  cloudburst: { n: ['Cloudburst', 'बादल फटना', 'ढगफुटी'], re: /ढगफुटी|बादल फट[^\s,.।]*|cloud ?burst/i },
  fire: { n: ['Lightning fire', 'बिजली से आग', 'विजेमुळे आग'], re: /वीज पड[^\s,.।]*|विजे[^\s,.।]*|बिजली गिर[^\s,.।]*|lightning/i },
  landslide: { n: ['Landslide', 'भूस्खलन', 'दरड'], re: /दरड[^\s,.।]*|भूस्खलन|landslide/i },
  animal: { n: ['Wild animals', 'जंगली जानवर', 'वन्यप्राणी'], re: /रानडुक[^\s,.।]*|डुक्कर[^\s,.।]*|नीलगाय|वन्यप्राणी|जंगली|हत्ती|सूअर|wild (?:boar|animal|pig)s?|nilgai|elephants?/i },
  rain: { n: ['Unseasonal rain', 'बेमौसम बारिश', 'अवकाळी पाऊस'], re: /अवकाळी|पाऊस|पावसा[^\s,.।]*|बारिश|बरसात|rain\w*/i }
};
const LOCAL = ['hail', 'flood', 'cloudburst', 'fire', 'landslide'];
const L = { en: 0, hi: 1, mr: 2 };
export const nm = (o, l) => o ? o.n[L[l] ?? 0] : '';

/* ---------- reading a farmer's words ---------- */
const digits = s => s.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966));      // same length, so positions still match
const W = [[/^(?:दीड|डेढ़|डेढ|did|dedh|one and a half)$/i, 1.5], [/^(?:अडीच|ढाई|adich|dhai|two and a half)$/i, 2.5], [/^(?:सव्वा|सवा|savva|sava)$/i, 1.25], [/^(?:पाऊण|पौन|paun)$/i, .75], [/^(?:अर्धा|आधा|ardha|aadha|half an?|half)$/i, .5], [/^(?:एक|one|ek|an?)$/i, 1], [/^(?:दोन|दो|two|don)$/i, 2], [/^(?:तीन|three|teen)$/i, 3], [/^(?:चार|four|char)$/i, 4], [/^(?:पाच|पाँच|पांच|five|paach)$/i, 5], [/^(?:दहा|दस|ten)$/i, 10], [/^(?:वीस|बीस|twenty)$/i, 20]];
const num = w => { const v = parseFloat(w); if (!isNaN(v)) return v; const h = W.find(([r]) => r.test(w.trim())); return h ? h[1] : null; };
const NUM = '\\d+(?:\\.\\d+)?|दीड|डेढ़|डेढ|अडीच|ढाई|सव्वा|सवा|पाऊण|पौन|अर्धा|आधा|एक|दोन|दो|तीन|चार|पाच|पाँच|पांच|दहा|दस|वीस|बीस|one and a half|two and a half|half an?|half|one|two|three|four|five|ten|twenty|dedh|did|dhai|adich|ek|don|do|teen|char';
const UNITS = [[/एकर|एकड़|acre/i, 1], [/हेक्टर|हेक्टेयर|hectare|\bha\b/i, 2.4711], [/गुंठे|गुंठा|guntha/i, .025]];
export function extract(text) {
  const s = digits(text), f = [], put = (k, v, m, extra) => f.push({ k, v, quote: text.slice(m.index, m.index + m[0].length), at: m.index, ...extra });
  const no = i => /(?:नाही|नहीं|no|not|didn'?t)\s*$/i.test(s.slice(Math.max(0, i - 8), i));
  let best = null; for (const [k, c] of Object.entries(CROPS)) { const m = c.re.exec(s); if (m && (!best || m.index < best[1].index)) best = [k, m]; } if (best) put('crop', best[0], best[1]);
  for (const [k, c] of Object.entries(CAUSES)) { const m = c.re.exec(s); if (!m || no(m.index)) continue; if (/^\s*(?:झाली नाही|झाला नाही|नाही|नहीं)/.test(s.slice(m.index + m[0].length))) continue; put('cause', k, m); break; }
  let m = new RegExp(`(${NUM})\\s*(एकर|एकड़|acres?|हेक्टर|हेक्टेयर|hectares?|ha\\b|गुंठे|गुंठा|gunthas?)`, 'i').exec(s);
  if (m) { const v = num(m[1]), u = UNITS.find(([r]) => r.test(m[2])); if (v != null) put('area', Math.round(v * u[1] * 100) / 100, m); }
  m = /(?:सर्व्हे|सर्वे|गट|खसरा|survey|gat|khasra)\s*(?:नंबर|क्रमांक|नं\.?|number|no\.?|#)?\s*:?\s*(\d+(?:\s*\/\s*\d+[A-Za-zअ-ह]?)*)/i.exec(s); if (m) put('survey', m[1].replace(/\s/g, ''), m);
  // time: only an hour that was actually said
  const nightRe = /रात्री|रात को|रात में|रात|night|मध्यरात्री/i, mornRe = /सकाळी|पहाटे|सुबह|भोर|morning|dawn/i, eveRe = /संध्याकाळी|सायंकाळी|शाम|evening/i, noonRe = /दुपारी|दोपहर|afternoon/i;
  m = /(\d{1,2})[:.](\d{2})(?:\s*(am|pm))?/i.exec(s) || /(\d{1,2})\s*(?:()(am|pm)|वाजता|वाजण्याच्या|वाजून|वाजले|बजे)/i.exec(s) || /\bat (\d{1,2})()()\b/i.exec(s);
  if (m && +m[1] < 24 && !/एकर|acre/i.test(s.slice(m.index, m.index + m[0].length + 5))) { let h = +m[1], mi = +(m[2] || 0); const ap = (m[3] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; else if (ap === 'am' && h === 12) h = 0; else if (!ap && h <= 12) { if (nightRe.test(s)) h = h >= 7 && h < 12 ? h + 12 : h % 12; else if (eveRe.test(s) && h < 12 || noonRe.test(s) && h < 6) h += 12; else if (!mornRe.test(s) && !m[2]) mi = NaN; } if (!isNaN(mi)) put('time', `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`, m); }
  return f.sort((a, b) => a.at - b.at);
}
export const NEED = ['crop', 'cause', 'time', 'area', 'survey'];
export const missing = facts => NEED.filter(k => !facts.some(f => f.k === k));
export function lastAt(hhmm, now = Date.now()) { const [h, m] = hhmm.split(':').map(Number), d = new Date(now); d.setHours(h, m, 0, 0); if (d.getTime() > now) d.setDate(d.getDate() - 1); return d.getTime(); }

/* ---------- the 72-hour clock ---------- */
export function clock(event, now = Date.now()) { const ms = 72 * 36e5 - (now - event), left = Math.max(0, ms), h = Math.floor(left / 36e5), m = Math.floor(left % 36e5 / 6e4); return { left: left / 36e5, txt: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, state: ms <= 0 ? 'over' : left < 12 * 36e5 ? 'red' : left < 36 * 36e5 ? 'amber' : 'ok' }; }

/* ---------- which door: insurance or relief ---------- */
export function doors({ state = 'mh', cause = 'hail', pct = 0, acres = 0, crop = 'wheat', hours = 0, insured = true, water, harvested = null, scheme = null }) {
  const ins = { id: 'insurance', src: ['og'] }, rel = { id: 'relief', src: ['sdrf'] };
  const local = LOCAL.includes(cause) || (cause === 'flood' && crop === 'paddy'), late = hours > 72;
  // scheme: set only where the national crop insurance does not run or is not confirmed: { s, why, src }
  if (scheme?.s === 'closed') Object.assign(ins, scheme);
  else if (!insured) Object.assign(ins, { s: 'closed', why: 'noPolicy' });
  else if (state === 'mh') Object.assign(ins, { s: 'check', why: late ? 'mhLate' : 'mhYield', src: ['mh', 'og'] });
  else if (scheme) Object.assign(ins, scheme);
  else if (harvested != null) Object.assign(ins, harvested > 14 ? { s: 'closed', why: 'post14' } : late ? { s: 'late', why: 'late' } : { s: 'open', why: 'post' });
  else if (cause === 'animal') Object.assign(ins, late ? { s: 'late', why: 'late', src: ['wild'] } : { s: 'check', why: 'animal', src: ['wild'] });
  else if (local) Object.assign(ins, late ? { s: 'late', why: 'late' } : { s: 'open', why: 'local' });
  else Object.assign(ins, { s: 'check', why: 'area' });
  const ha = Math.min(2, acres * .404686), // relief is paid for 2 hectares at most
    w = water || CROPS[crop]?.w || 'irrigated';
  if (state !== 'mh' && pct > 33 && (LOCAL.includes(cause) || cause === 'flood')) Object.assign(rel, { s: 'check', why: 'relNat', amount: Math.round(ha * RATES[w]), rate: RATES[w], ha: Math.round(ha * 100) / 100, water: w, src: ['nat'] });
  else if (state !== 'mh' && cause === 'animal') Object.assign(rel, { s: 'check', why: 'relForestO', src: [], forest: 2 });
  else if (state !== 'mh') Object.assign(rel, { s: pct > 33 ? 'check' : 'closed', why: pct > 33 ? 'relOther' : 'under33' });
  else if (cause === 'animal') Object.assign(rel, { s: 'open', why: late ? 'relForestLate' : 'relForest', src: ['forest'], forest: 1 }); // a separate law: the forest department pays, with no 33% line
  else if (pct > 33) Object.assign(rel, { s: 'open', why: 'over33', amount: Math.round(ha * RATES[w]), rate: RATES[w], ha: Math.round(ha * 100) / 100, water: w });
  else Object.assign(rel, { s: 'closed', why: 'under33' });
  const best = scheme && rel.s !== 'closed' ? 'relief' : ins.s === 'open' ? 'insurance' : rel.s === 'open' ? 'relief' : ins.s === 'check' ? 'insurance' : rel.s === 'check' ? 'relief' : 'none';
  return { ins, rel, best };
}

/* ---------- sealing: SHA-256 hash chain ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const canon = o => o === null || typeof o !== 'object' ? JSON.stringify(o) : Array.isArray(o) ? '[' + o.map(canon).join(',') + ']' : '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
export async function sha(x) { return hex(await crypto.subtle.digest('SHA-256', typeof x === 'string' ? new TextEncoder().encode(x) : x)); }
export async function link(chain, type, data, at = Date.now()) { const prev = chain.length ? chain.at(-1).hash : '0'.repeat(64), body = { n: chain.length + 1, at, type, data, prev }; return [...chain, { ...body, hash: await sha(canon(body)) }]; }
export async function verify(chain) { let prev = '0'.repeat(64); for (let i = 0; i < chain.length; i++) { const { hash, ...b } = chain[i]; if (b.prev !== prev || b.n !== i + 1 || await sha(canon(b)) !== hash) return { ok: false, at: i }; prev = hash; } return { ok: true, at: -1 }; }

/* ---------- weather: what the hourly record says about the hour the farmer gave ---------- */
export function weatherCheck(hours, event) { // hours: [{t, mm, gust, code}]
  const near = hours.filter(h => Math.abs(h.t - event) <= 90 * 6e4); if (!near.length) return { s: 'none' };
  const top = near.reduce((a, b) => b.mm > a.mm ? b : a), hail = near.some(h => h.code === 96 || h.code === 99); return { s: hail ? 'hail' : top.mm >= 5 ? 'storm' : top.mm > 0 ? 'light' : 'dry', mm: top.mm, gust: Math.max(...near.map(h => h.gust || 0)), t: top.t };
}

/* ---------- 26 labelled farmer sentences: run in the page, in the tests and in CI ---------- */
export const BENCH = [
  ['रात्री गारपीट झाली, कांदा पूर्ण खराब झाला. दीड एकर.', { crop: 'onion', cause: 'hail', area: 1.5 }],
  ['काल रात्री 2 वाजता गारा पडल्या. गहू आडवा झाला, 1.2 एकर, सर्वे नंबर 142/3.', { crop: 'wheat', cause: 'hail', time: '02:00', area: 1.2, survey: '142/3' }],
  ['द्राक्षांच्या बागेत गारपीट, अडीच एकर, गट नंबर ८७', { crop: 'grapes', cause: 'hail', area: 2.5, survey: '87' }],
  ['पहाटे ४ वाजता अवकाळी पाऊस, हरभरा भिजला, सव्वा एकर', { crop: 'gram', cause: 'rain', time: '04:00', area: 1.25 }],
  ['शेतात पाणी साचले, सोयाबीन गेले, २० गुंठे', { crop: 'soybean', cause: 'flood', area: .5 }],
  ['रानडुकरांनी भात खाल्ला, अर्धा एकर', { crop: 'paddy', cause: 'animal', area: .5 }],
  ['ढगफुटी झाली रात्री ११ वाजता, कापूस वाहून गेला', { crop: 'cotton', cause: 'cloudburst', time: '23:00' }],
  ['गारपीट झाली नाही, पण पाऊस झाला. कांदा एक एकर', { crop: 'onion', cause: 'rain', area: 1 }],
  ['टोमॅटोचे नुकसान, गारपीट, एक हेक्टर', { crop: 'tomato', cause: 'hail', area: 2.47 }],
  ['रात को 2 बजे ओले गिरे, गेहूँ बर्बाद, डेढ़ एकड़', { crop: 'wheat', cause: 'hail', time: '02:00', area: 1.5 }],
  ['खसरा नंबर 211/4 में प्याज, पानी भर गया, ढाई एकड़', { crop: 'onion', cause: 'flood', area: 2.5, survey: '211/4' }],
  ['सुबह 5 बजे बारिश हुई, चना खराब, तीन एकड़', { crop: 'gram', cause: 'rain', time: '05:00', area: 3 }],
  ['नीलगाय ने गेहूं खा लिया, आधा एकड़', { crop: 'wheat', cause: 'animal', area: .5 }],
  ['बिजली गिरने से कपास जल गई, 2 एकड़', { crop: 'cotton', cause: 'fire', area: 2 }],
  ['अंगूर के बाग में ओलावृष्टि, 0.8 हेक्टेयर', { crop: 'grapes', cause: 'hail', area: 1.98 }],
  ['शाम 6 बजे ओले पड़े, टमाटर, एक एकड़', { crop: 'tomato', cause: 'hail', time: '18:00', area: 1 }],
  ['Hail at 2:14 am flattened my wheat, 1.2 acre, survey no 142/3', { crop: 'wheat', cause: 'hail', time: '02:14', area: 1.2, survey: '142/3' }],
  ['Hailstorm last night, onion crop gone, two acres', { crop: 'onion', cause: 'hail', area: 2 }],
  ['Field is flooded, paddy under water, half an acre, gat number 55', { crop: 'paddy', cause: 'flood', area: .5, survey: '55' }],
  ['Wild boars destroyed my soybean, 3 acres', { crop: 'soybean', cause: 'animal', area: 3 }],
  ['Unseasonal rain at 4 pm, grapes cracked, 40 guntha', { crop: 'grapes', cause: 'rain', time: '16:00', area: 1 }],
  ['Raat ko garpit, gahu gaya, did acre', { crop: 'wheat', cause: 'hail', area: 1.5 }],
  ['kanda kharab, hail, survey number 19/2', { crop: 'onion', cause: 'hail', survey: '19/2' }],
  ['Landslide on the slope, tomato, one acre', { crop: 'tomato', cause: 'landslide', area: 1 }],
  ['माझे पीक गेले', {}],
  ['काल रात्री गारपीट झाली', { cause: 'hail' }]
];
export function runBench() { let facts = 0, right = 0, extra = 0; const rows = BENCH.map(([s, want]) => { const got = Object.fromEntries(extract(s).map(f => [f.k, f.v])); let ok = true; for (const k of NEED) { if (want[k] !== undefined) { facts++; if (got[k] === want[k]) right++; else ok = false; } else if (got[k] !== undefined) { extra++; ok = false; } } return { s, want, got, ok }; }); return { rows, facts, right, extra, ok: rows.filter(r => r.ok).length }; }
