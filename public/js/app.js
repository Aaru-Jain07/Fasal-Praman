// Landing wall, sign-in scene, routing and the one render loop. The command centre lives in console.js.
import * as E from './engine.js';
import { createWarli, spot } from './warli.js';
import { icon } from './icons.js';
import { trail } from './state.js';
import { t, apply, setLang, getLang, onLang } from './i18n.js';
import { AU, setSound, ambience, thunder, bell, whoosh, tone, click, setNear } from './sound.js';
import { STORY, openConsole, closeConsole, initConsole, bujji, sid, newVisit } from './console.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], B = document.body;
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, ease = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
export const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let toastT; export function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

/* ---------- world + camera states (camera, look-at, hour) ---------- */
let W = null; export const world = () => W;
const ST = [
  { p: [3, 1.22, 31], l: [-3, 2.0, 0], h: 16.5 }, { p: [-23, 5.2, 43], l: [24, 3.4, -50], h: 18.6 }, { p: [-2, 1.7, 24], l: [1.5, 1.2, 0], h: 26.24 },
  { p: [0, 31, 25], l: [0, 0, 3.5], h: 30.4 }, { p: [70, 2.3, 38.5], l: [48, 1.2, -12], h: 31.4 }, { p: [30, 8.5, 66], l: [13, .5, 12], h: 33.5 }];
const SHOTS = [
  { a: [-95, 34, 96], al: [0, 0, -20], b: [-42, 13, 58], bl: [6, 1, -30], h: 16.5, d: 3.0, w: { en: "Ramesh's wheat field", hi: 'रमेश का गेहूँ का खेत', mr: 'रमेश यांचे गव्हाचे शेत' } },
  { a: [5, 2.3, 28], al: [0, 1.6, 0], b: [0, 1.8, 23], bl: [2, 1.5, 0], h: 26.2, d: 2.8, cut: 1, w: { en: "Hail at 2 am", hi: 'रात 2 बजे ओले', mr: 'रात्री 2 वाजता गारपीट' } },
  { a: [0, 74, 44], al: [0, 0, 0], b: [0, 48, 32], bl: [0, 0, 0], h: 30.5, d: 2.8, w: { en: "Half the wheat is gone", hi: 'आधा गेहूँ ख़राब', mr: 'अर्धा गहू गेला' } },
  { a: [9, 1.5, 33], al: [3, 1.6, 0], b: [3, 1.22, 31], bl: [-3, 2, 0], h: 16.5, d: 2.4, w: { en: "Who will help him?", hi: 'मदद कौन करेगा?', mr: 'मदत कोण करणार?' } }];
const SIGN = { p: [13.6, 1.95, -35.6], l: [17.2, 2.35, -54], h: 27.35 };
const cam = { p: [...ST[0].p], l: [...ST[0].l], h: 16.5 }, tgt = { p: [...ST[0].p], l: [...ST[0].l], h: 16.5 };
let view = 'landing', last = performance.now(), dirty = true, reel = null, dawn = null, mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my, dts = [], q = 1, bolt = 2, filmOn = true, still = 0, sd = 0, idle = false;
export const land = { cells: STORY.slice() };


function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return;
  if (!W) { if (view === 'landing' && dirty) { readScroll(); dirty = false; } return; } const T = now / 1000;
  wallLoop(T, dt);
}
const near = () => view === 'signin' ? 'yard' : view === 'landing' ? (B.dataset.act === '4' ? 'pond' : 'field') : ({ '#rules': 'pond', '#ledger': 'pond', '#papers': 'yard' })[location.hash] || 'field';
let fu = 0; // where we are along the wall, 0 to 5
function wallLoop(T, dt) {
  if (view === 'landing') { if (reel) { const s = W.reelTime(); if (s !== null) { reel.t = T - s; reelFrame(T); } else if ((reel.w = (reel.w || 0) + dt) > 4) endReel(); if (reel) W.S.at = { k: 'reel' }; } if (!reel) { if (dirty) { readScroll(); dirty = false; } if (!filmOn) return; fu = RM ? tgt.u : lerp(fu, tgt.u, 1 - Math.exp(-dt * 4.2)); if (Math.abs(fu - tgt.u) < .002) fu = tgt.u; const i = Math.min(ST.length - 2, fu | 0); cam.h = lerp(ST[i].h, ST[i + 1].h, fu - i); W.S.at = { k: 'land', u: fu }; W.shift((mx / innerWidth - .5), (my / innerHeight - .5)); } }
  else if (view === 'signin') { cam.h = SIGN.h; W.S.at = { k: 'sign' }; W.shift((mx / innerWidth - .5), (my / innerHeight - .5)); } else { sd += dt; if (sd < .031) return; const f = consoleCam && consoleCam(T, sd); sd = 0; if (!f) return; W.shift(0, 0); }
  W.S.h = cam.h; const L = W.light(); if (view === 'landing' && !reel && !RM && L.storm > .8 && L.night > .8 && L.hail > .2 && (bolt -= dt) < 0) { bolt = 2.2 + Math.random() * 4; W.strike(); thunder(.5 + Math.random() * 1.6, .6); }
  setNear(near()); const env = W.render(T, dt, RM); env.h = cam.h; ambience(env, view); if (view === 'landing') hud();
}
let consoleCam = null; export const setConsoleCam = f => { consoleCam = f; idle = false; }; export { cam };

/* ---------- HUD + the act 2 ring ---------- */
const STORM = 26 + 14 / 60; let hudT = 0;
function hud() {
  if (++hudT % 5) return; const h = cam.h, x = ((h % 24) + 24) % 24, f = v => `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.floor(v % 1 * 60 + .01)).padStart(2, '0')}`, left = Math.min(72, 72 - (h - STORM));
  $('#htime').textContent = f(x); $('#hleft').textContent = $('#ringt').textContent = f(left); $('#hstate').textContent = t(h < STORM ? 'hud_wait' : 'hud_ok'); const C = 2 * Math.PI * 82; $('#arc').setAttribute('stroke-dasharray', C); $('#arc').setAttribute('stroke-dashoffset', C * (1 - left / 72)); $('#hand').setAttribute('transform', `rotate(${(72 - left) / 72 * 360})`);
}
$('#ticks').innerHTML = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 6.2832, r = i % 6 ? 92 : 88; return `<line x1="${(Math.sin(a) * r).toFixed(1)}" y1="${(-Math.cos(a) * r).toFixed(1)}" x2="${(Math.sin(a) * 98).toFixed(1)}" y2="${(-Math.cos(a) * 98).toFixed(1)}" stroke="#26317f" stroke-width="${i % 6 ? .7 : 1.8}"/>`; }).join('');

/* ---------- scroll drives the story ---------- */
// where the words sit once a section is pinned, so the painting can stay clear of them
function textRoom() { if (!W || view !== 'landing') return; const mob = innerWidth < 900; W.S.text = films.map(s => { const e = s.firstElementChild, top = parseFloat(getComputedStyle(e).top) || 0, ks = [...e.children].map(c => ({ l: c.offsetLeft + e.offsetLeft, w: c.offsetWidth, b: top + c.offsetTop + c.offsetHeight })); const a = ks[0], z = ks.at(-1); return { b: Math.max(...ks.map(k => k.b)), l: mob ? 1e4 : a.l + a.w, r: mob ? 0 : z.l }; }); }
document.fonts?.ready.then(textRoom); setInterval(textRoom, 1200);
const films = $$('section.film'), dock = $$('#dock a');
function readScroll() {
  const vh = innerHeight; let i = 0, f = 0; films.forEach((s, k) => { const r = s.getBoundingClientRect(); if (r.top <= vh * .5) { i = k; f = clamp((vh * .5 - r.top) / r.height, 0, 1); } });
  const j = Math.min(i + 1, ST.length - 1), k = RM ? +(f > .8) : ss(.58, 1, f), a = ST[i], b = ST[j]; for (let n = 0; n < 3; n++) { tgt.p[n] = lerp(a.p[n], b.p[n], k); tgt.l[n] = lerp(a.l[n], b.l[n], k); } tgt.h = lerp(a.h, b.h, k); tgt.u = Math.min(ST.length - 1, i + k);
  const end = films.at(-1).getBoundingClientRect().bottom; filmOn = end > 0; B.classList.toggle('offfilm', end < vh * .5); B.classList.toggle('cin', end > vh * .35 && view === 'landing');
  films.forEach(s => { const r = s.getBoundingClientRect(), o = RM ? 1 : Math.min(1 - clamp((r.top - vh * .06) / (vh * .3), 0, 1), clamp((r.bottom - vh * .62) / (vh * .28), 0, 1)), e = s.firstElementChild; e.style.opacity = o.toFixed(2); e.style.pointerEvents = o < .4 ? 'none' : ''; });
  B.dataset.act = k > .5 ? j : i; dock.forEach((d, n) => d.classList.toggle('on', n === (k > .5 ? j : i)));
}
addEventListener('scroll', () => { dirty = true; if (reel && scrollY > 4) endReel(); }, { passive: true });
addEventListener('resize', () => { if (W && view !== 'console') W.resize(innerWidth, innerHeight); textRoom(); dirty = true; });
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; W?.pointer(mx, my); }, { passive: true });
$$('.mag').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .22}px)`; }); b.addEventListener('pointerleave', () => { b.style.transform = ''; }); });
// headings decode in; Indic text is left whole so conjuncts never break
const scr = e => { e.textContent = t(e.dataset.t); };
const scrO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !reel && !B.classList.contains('booting')) { scr(e.target); scrO.unobserve(e.target); } }), { threshold: .4 });

/* ---------- opening film: four pictures that paint themselves ---------- */
const seen = () => { try { return sessionStorage.getItem('fp_reel'); } catch (e) { return 1; } };
function startReel() { W.reelPlay?.(); try { sessionStorage.setItem('fp_reel', 1); } catch (e) { } reel = { t: null, i: -1 }; B.classList.add('reel'); if (navigator.userActivation?.hasBeenActive && store.get('fp_snd') !== 0) setSound(true); }
// the word always fits the screen, also after the Marathi and Hindi letters have loaded
const fitWord = () => { const e = $('#rw'); e.style.fontSize = ''; let s = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > innerWidth * .88 && s > 20) e.style.fontSize = (s *= .93) + 'px'; }; document.fonts?.addEventListener?.('loadingdone', () => reel && fitWord());
function word(w) { const e = $('#rw'); e.className = 'out'; setTimeout(() => { e.textContent = w; fitWord(); e.className = ''; void e.offsetWidth; e.className = 'in' + (reel?.i === 1 ? ' w' : ''); }, reel.i ? 190 : 0); }
function reelFrame(T) {
  reel.t ??= T; let e = T - reel.t; for (let i = 0; i < SHOTS.length; i++) { const s = SHOTS[i]; if (e < s.d) { const k = e / s.d, m = i === 3 ? ease(k) : .5 * ease(k) + .5 * (1 - (1 - k) ** 2); for (let j = 0; j < 3; j++) { cam.p[j] = lerp(s.a[j], s.b[j], m); cam.l[j] = lerp(s.al[j], s.bl[j], m); } cam.h = s.h; if (reel.i !== i) { reel.i = i; word(s.w[getLang()]); if (s.cut) { W.strike(); thunder(.05, .9); } else if (i) whoosh(); } return; } e -= s.d; }
  if (reel.i !== 9) { reel.i = 9; $('#rw').className = 'out'; $('#endcard').classList.add('on'); bell(); } if (e > 3.2) endReel();
}
function endReel() { if (!reel) return; W.reelStop?.(); fu = 0; reel = null; B.classList.remove('reel'); $('#endcard').classList.remove('on'); cam.p = [...ST[0].p]; cam.l = [...ST[0].l]; cam.h = 16.5; dirty = true; setTimeout(() => $$('.scr').forEach(e => scrO.observe(e)), 200); }
$('#skip').onclick = endReel; $('#rgo').onclick = () => endReel(); $('#rsnd').onclick = () => setSound(!AU.on); $$('#reelui [data-l]').forEach(b => { b.onclick = () => { setLang(b.dataset.l); if (reel && reel.i < 9 && reel.i >= 0) { $('#rw').textContent = SHOTS[reel.i].w[b.dataset.l]; fitWord(); } }; });
addEventListener('wheel', () => reel && endReel(), { passive: true }); addEventListener('touchmove', () => reel && endReel(), { passive: true }); addEventListener('keydown', e => { if (reel && ['Escape', ' ', 'ArrowDown', 'PageDown', 'Enter'].includes(e.key) && !e.target.closest('button')) endReel(); });
AU.cb.push(on => { const r = $('#rsnd'); r.dataset.t = on ? 'sndon' : 'tapsound'; r.textContent = t(r.dataset.t); r.classList.toggle('on', on); r.setAttribute('aria-pressed', on); $$('.snd').forEach(b => b.setAttribute('aria-pressed', on)); }); $$('.snd').forEach(b => { b.onclick = () => setSound(!AU.on); });

/* ---------- breeze from the first touch (unless muted before), and a small click for every control ---------- */
const wake = e => { if (AU.ctx || e.target.closest?.('.snd,#rsnd')) return; if (store.get('fp_snd') !== 0) setSound(true); }; addEventListener('pointerdown', wake, { capture: true }); addEventListener('keydown', wake, { capture: true });
addEventListener('click', e => { const x = e.target.closest?.('a,button,select,summary,input,label'); if (x && !x.closest('.sq')) click(x.matches('input,select,label,textarea') ? 'soft' : x.matches('nav a,.links a,.logo') ? 'nav' : ''); }, { capture: true, passive: true });
if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

/* ---------- landing demos, all on the real engine ---------- */
export function squares(el, cells, onChange) { // drag to paint; keyboard works because every square is a button
  el.innerHTML = Array.from({ length: 100 }, (_, i) => `<button type="button" aria-pressed="${!!cells[i]}" aria-label="${(i / 10 | 0) + 1}, ${i % 10 + 1}"></button>`).join(''); let v = null, at = null; const set = (b, x) => { const i = [...el.children].indexOf(b); if (i < 0 || !!cells[i] === x) return; cells[i] = x ? 1 : 0; b.setAttribute('aria-pressed', x); tone(x ? 300 : 440, .04); onChange(cells); };
  el.onpointerdown = e => { const b = e.target.closest('button'); if (!b) return; v = b.getAttribute('aria-pressed') !== 'true'; at = { x: e.clientX, y: e.clientY }; el.dispatchEvent(new Event('stroke')); set(b, v); try { el.setPointerCapture(e.pointerId); } catch (x) { } }; el.onpointermove = e => { if (v === null) return; const q = { x: e.clientX, y: e.clientY }; trail(at || q, q, (x, y) => { const b = document.elementFromPoint(x, y)?.closest?.('.sq button'); if (b && el.contains(b) && (b.getAttribute('aria-pressed') === 'true') !== v) set(b, v); }); at = q; }; el.onpointerup = el.onpointercancel = () => { v = null; }; el.onclick = e => { if (e.detail === 0) { const b = e.target.closest('button'); if (b) { el.dispatchEvent(new Event('stroke')); set(b, b.getAttribute('aria-pressed') !== 'true'); } } };
}
function sqText() { const n = land.cells.filter(Boolean).length; $('#sqn').textContent = n + '%'; $('#sqv').textContent = t(n > 33 ? 'over33' : 'under33'); $('#sqv').className = 'verdict' + (n > 33 ? '' : ' warn'); slip(n); }
squares($('#sqL'), land.cells, c => { W?.setDamage(c); sqText(); });
const R24 = [0, 0, 1, 0, 2, 1, 0, 0, 0, 1, 3, 5, 2, 1, 0, 3, 9, 14, 38, 12, 6, 3, 1, 0]; $('#rainL').innerHTML = R24.map((v, i) => `<i class="${i === 18 ? 'hit' : ''}" style="height:${v / 38 * 100}%"></i>`).join('');
export const rupee = n => '₹' + Math.round(n).toLocaleString('en-IN');
function slip(n) { const d = E.doors({ pct: n, acres: 1.2 }), l = getLang(); $('#slip').innerHTML = `<h3>${t('c_reports')}, 142/3</h3>` + [['f_crop', E.nm(E.CROPS.wheat, l)], ['f_cause', E.nm(E.CAUSES.hail, l) + ', 02:14'], ['f_area', '1.2 ' + t('acre')], ['d_pct', n + '%'], ['wx', '38 mm'], ['docket', `<i class="tbc">${t('tbc')}</i>`], ['est', d.rel.amount ? rupee(d.rel.amount) : '—']].map(([k, v]) => `<div><span>${t(k)}</span><b>${v}</b></div>`).join('') + `<small class="mono dim">${t('sample')}</small>`; }
const TRY = [E.BENCH[1][0], E.BENCH[9][0], E.BENCH[16][0], E.BENCH[20][0]];
export const val = (k, v) => k === 'crop' ? E.nm(E.CROPS[v], getLang()) : k === 'cause' ? E.nm(E.CAUSES[v], getLang()) : k === 'area' ? `${v} ${t('acre')}` : v;
export function marks(s, f) { let o = '', i = 0; for (const x of [...f].sort((a, b) => a.at - b.at)) { if (x.at < i) continue; o += esc(s.slice(i, x.at)) + '<mark>' + esc(x.quote) + '</mark>'; i = x.at + x.quote.length; } return o + esc(s.slice(i)); }
function say() { const s = $('#sayin').value, f = E.extract(s); $('#saymark').innerHTML = marks(s, f); $('#sayfacts').innerHTML = E.NEED.map(k => { const x = f.find(y => y.k === k); return `<div><dt>${t('f_' + k)}</dt><dd>${x ? `${esc(val(k, x.v))} <q>${esc(x.quote)}</q>` : `<span class="tbc">${t('tbc')}</span>`}</dd></div>`; }).join(''); }
$('#sayin').value = TRY[0]; $('#sayin').oninput = say; $('#saytry').innerHTML = ['मराठी', 'हिंदी', 'English', 'Wild boar'].map((x, i) => `<button type="button" class="chip" data-i="${i}">${x}</button>`).join(''); $('#saytry').onclick = e => { const b = e.target.closest('button'); if (b) { $('#sayin').value = TRY[b.dataset.i]; say(); } };
const DF = { state: 'mh', cause: 'hail', crop: 'wheat', pct: 46, acres: 1.2, hours: 9, insured: true };
export function doorCards(d) { return [['ins', 'insurance', 'door_ins'], ['rel', 'relief', 'door_rel']].map(([k, id, n]) => { const x = d[k]; return `<article class="dr ${x.s} ${d.best === id ? 'best' : ''}"><div class="leaf"></div><div>${d.best === id ? `<span class="kn">${t('knock')}</span>` : ''}<h3>${t(x.forest ? 'door_for' : n)}</h3><span class="st">${t('s_' + x.s)}</span><p>${t('w_' + x.why)}</p>${x.amount ? `<div class="amt">${rupee(x.amount)}</div><small>${t('est')}: ${x.ha} ha × ${rupee(x.rate)} ${t('per_ha')}. ${t('est_note')}</small>` : ''}${x.src.length ? `<small>${t('src')}: ${x.src.map(s => `<a href="${E.SOURCES[s].u}" target="_blank" rel="noopener">${E.SOURCES[s].t}</a>`).join(', ')}</small>` : ''}</div></article>`; }).join(''); }
function doorForm() {
  const l = getLang(), sel = (n, o) => `<label>${t('d_' + (n === 'state' ? 'state' : n))}<select name="${n}" id="d-${n}">${o.map(([v, x]) => `<option value="${v}" ${DF[n] === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
  $('#doorf').innerHTML = sel('state', [['mh', t('st_mh')], ['other', t('st_other')]]) + sel('cause', Object.entries(E.CAUSES).map(([k, c]) => [k, E.nm(c, l)])) + sel('crop', Object.entries(E.CROPS).map(([k, c]) => [k, E.nm(c, l)])) + `<label for="d-pct"><span>${t('d_pct')} <output>${DF.pct}%</output></span><input type="range" name="pct" id="d-pct" min="0" max="100" value="${DF.pct}"></label><label for="d-hours"><span>${t('d_hrs')} <output>${DF.hours}</output></span><input type="range" name="hours" id="d-hours" min="0" max="120" value="${DF.hours}"></label><label>${t('d_acre')}<input type="number" name="acres" id="d-acres" min="0.1" max="100" step="0.1" value="${DF.acres}"></label><label>${t('d_ins')}<input type="checkbox" name="insured" id="d-insured" ${DF.insured ? 'checked' : ''}></label>`; $('#doors').innerHTML = doorCards(E.doors(DF));
}
$('#doorf').oninput = e => { const x = e.target; DF[x.name] = x.type === 'checkbox' ? x.checked : ['range', 'number'].includes(x.type) ? clamp(+x.value || 0, 0, 120) : x.value; const o = x.parentElement.querySelector('output'); if (o) o.textContent = x.value + (x.name === 'pct' ? '%' : ''); const nw = document.createElement('div'); nw.innerHTML = doorCards(E.doors(DF));[...nw.children].forEach((c, i) => { const old = $('#doors').children[i]; old.className = c.className; old.lastElementChild.innerHTML = c.lastElementChild.innerHTML; }); }; $('#doorf').onsubmit = e => e.preventDefault();
const FE = [['tr_go', 'tr8b', '#tour'], ['s1_t', 'say_b', '#demo'], ['s2_t', 's2_b', '#demo'], ['s3_t', 'p2b', '#seal'], ['door_t', 'd_state', '#door'], ['sk_t', 'sk_b', '#sky'], ['wx', 'b4', '#demo'], ['st_h', 'st_hb', '#state'], ['sp_t', 'sp_b', '#space'], ['sc_t', 'sk_do', '#today'], ['replay', 'p1b', '#today'], ['qr_t', 'qr_b', '#demo'], ['letter', 'b5', '#demo'], ['pa_t', 'pa_b', '#papers'], ['vm_t', 'vm_b', '#village'], ['q_t', 'q_b', '#queue'], ['rt_t', 'rt_b', '#route'], ['sf_t', 'sf_b', '#storm'], ['in_t', 'in_b', '#queue'], ['bd_t', 'bd_b', '#board'], ['lg_t', 'lg_b', '#ledger'], ['td_t', 'td_b', '#todo'], ['su_t', 'su_b', '#sum'], ['lab_t', 'lab_b', '#rules'], ['r_t', 'a4', '#rules'], ['bj_ph', 'bj_hi', '#bujji-open'], ['mo_t', 'mo_b', '#money'], ['tk_t', 'tk_b', '#money'], ['he_t', 'he_b', '#help'], ['fo_nb', 'qb_read', '#help']].map((x, i) => [...x, ['bot', '1', '2', 'seal', '4', 'sky', 'clock', 'state', 'space', 'gauge', 'clock', 'qr', '5', 'papers', 'village', 'queue', 'route', 'storm', '2', 'board', 'ledger', 'todo', 'sum', 'rules', 'rules', 'bot', 'money', 'clock', 'help', 'people'][i]]);
// a sealed sample anyone can try to cheat
let chain = [], orig = []; const CF = [['f_crop', 'crop', 0], ['f_area', 'area', 0], ['d_pct', 'damage', 1], ['f_time', 'time', 0], ['wx', 'rain', 2]];
async function cheatInit() { chain = []; for (const [ty, d] of [['facts', { crop: 'Wheat', area: '1.2', time: '02:14' }], ['damage', { damage: '46%' }], ['weather', { rain: '38 mm' }]]) chain = await E.link(chain, ty, d, 1); orig = structuredClone(chain); cheatDraw(); }
function cheatDraw(bad = -1) { $('#cheatf').innerHTML = CF.map(([l, k, i]) => `<label><span>${t(l)}</span><input id="ch-${k}" value="${esc(chain[i].data[k])}" data-k="${k}" data-i="${i}"></label>`).join(''); links(bad); }
const links = bad => { $('#chain').innerHTML = chain.map((c, i) => `<div class="${bad >= 0 && i >= bad ? 'x' : ''}"><b>${c.n}</b><span>${[t('st1'), t('d_pct'), t('wx')][i]}</span><code>${c.hash}</code></div>`).join(''); };
$('#cheatf').oninput = e => { chain[e.target.dataset.i].data[e.target.dataset.k] = e.target.value; $('#cheatv').textContent = ''; }; $('#cheatf').onsubmit = e => { e.preventDefault(); $('#cheatc').click(); };
$('#cheatc').onclick = async () => { const v = await E.verify(chain); links(v.at); $('#cheatv').textContent = v.ok ? t('seal_ok') : `${t('seal_bad')} ${v.at + 1}`; $('#cheatv').className = 'verdict' + (v.ok ? '' : ' bad'); tone(v.ok ? 660 : 150, .08, .3); }; $('#cheatr').onclick = () => { chain = structuredClone(orig); $('#cheatv').textContent = ''; cheatDraw(); };
$('#benchb').onclick = () => { const b = E.runBench(); $('#benchn').innerHTML = `<b>${b.ok}/${b.rows.length}</b>, ${b.right}/${b.facts} ✓, ${b.extra} ✗`; $('#bench').innerHTML = b.rows.map((r, i) => `<p class="${r.ok ? '' : 'no'}" style="animation-delay:${i * 35}ms">${esc(r.s)}</p>`).join(''); };
const FIVE = [['s1_t', 'to1b'], ['s2_t', 's2_b'], ['s3_t', 'p2b'], ['door_t', 'door_b'], ['st5', 'b5']];
// back on the painted village after a report or a visit
function drawFin() { const f = store.get('fp_fin'), b = $('#fin'); b.hidden = !f; if (!f) return; const o = f.who === 'officer', fl = (k, v) => Object.entries(v).reduce((s, [a, x]) => s.replace(`{${a}}`, x), t(k)); b.innerHTML = `<b>${esc(fl(f.part ? 'fn_part' : o ? 'fn_o' : 'fn_f', { n: f.n || t(o ? 'officer' : 'farmer') }))}</b><p>${esc(f.part ? t(o ? 'fn_partbo' : 'fn_partb') : o ? fl('fn_ob', { c: f.c }) : t('fn_' + (f.k || 'rel')))}</p><div><a class="btn sm" href="${f.part ? o ? '#visit' : '#easy' : o ? '#village' : '#reports'}">${t(f.part ? 'fn_parts' : o ? 'fn_os' : 'fn_fs')}</a><button type="button" class="link" id="finx">${t('close')}</button></div>`; $('#finx').onclick = () => { store.del('fp_fin'); drawFin(); }; }
// a report made earlier on this phone, and whether it has gone to the officer
function drawLast() { const me = store.get('fp_me'), k = me?.role === 'farmer' && !me.demo ? me.id : 'guest', r = (store.get('fp_reports_' + k) || []).find(x => x.mine && x.sealed && !x.demo && Date.now() - x.created < 10 * 864e5), a = $('#last'); a.hidden = !r; if (r) a.textContent = t(r.room || r.keep ? 'ls_open' : 'ls_wait'); }
addEventListener('hashchange', () => setTimeout(drawLast, 300));
function drawLanding() { drawLast(); drawFin(); $('#fiveb').innerHTML = FIVE.map(([a, b], i) => `<li>${icon(i + 1)}<b>${t(a)}</b><p>${t(b)}</p></li>`).join(''); sqText(); say(); doorForm(); if (chain.length) cheatDraw(); $('#fg').innerHTML = [['farmer', [...FE.slice(0, 5), ...FE.slice(26), ...FE.slice(5, 14), FE[25]]], ['officer', FE.slice(14, 25)]].map(([w, l]) => `<div><h3>${t(w)}</h3>${l.map(([a, b, h, ic]) => `<a href="${h}">${icon(ic)}<b>${t(a)}</b><p>${t(b === 'd_state' ? 'door_b' : b)}</p></a>`).join('')}</div>`).join(''); $('#faqs').innerHTML = [1, 2, 3, 4].map(i => `<details ${i === 1 ? 'open' : ''}><summary>${t('q' + i)}</summary><p>${t('a' + i)}</p></details>`).join(''); $('#fsrc').innerHTML = `${t('r_t')}: ` + Object.values(E.SOURCES).map(s => `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>`).join(', ') + `. ${t('r_b')} ${E.CHECKED}.`; }

/* ---------- sign in: a night yard. Your pointer is the torch, every key lights a diya ---------- */
let SI = { mode: 'phone', make: false, role: 'farmer', code: null, exp: 0, tries: 0, phone: '', reset: null }, lit = 0;
const enc = new TextEncoder(), hx = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hash(p, salt) { const k = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']); return hx(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 }, k, 256)); }
const strength = p => Math.min(4, (p.length >= 8) + (p.length >= 12) + /\d/.test(p) + (/[^\w\s]/.test(p) || /[A-Z]/.test(p) && /[a-z]/.test(p)));
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
function sheet(err = '') {
  const s = $('#sheet'), S = SI, pw = (id, l, ac) => `<label for="${id}">${t(l)}<span class="pw"><input id="${id}" type="password" autocomplete="${ac}"><button type="button" data-a="eye">${t('show')}</button></span><span class="note" data-caps hidden>${t('caps')}</span>${ac === 'new-password' ? '<span class="meter"><i></i></span>' : ''}</label>`, codeBox = `<div class="code">${t('democode')} <b>${S.code}</b></div><label for="si-code">${t('code')}<input id="si-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>`;
  const roles = `<div class="seg">${['farmer', 'officer'].map(r => `<button type="button" class="chip ${S.role === r ? 'on' : ''}" data-role="${r}" aria-pressed="${S.role === r}">${t(r)}</button>`).join('')}</div>`;
  let h = `<h1>${t(S.make && S.mode === 'email' ? 'si_new' : 'si_t')}</h1>`;
  if (S.reset) h += `<form>${codeBox}${pw('si-np', 'newpass', 'new-password')}<p class="err" role="alert">${err}</p><button class="btn">${t('save')}</button></form><button class="link" data-a="back">${t('back')}</button>`;
  else { h += `<div class="seg">${['phone', 'email'].map(m => `<button type="button" class="chip ${S.mode === m ? 'on' : ''}" data-m="${m}" aria-pressed="${S.mode === m}">${t(m)}</button>`).join('')}</div>`;
    if (S.mode === 'phone') h += S.code ? `<form>${codeBox}<label for="si-name">${t('name')}<input id="si-name" autocomplete="name" maxlength="60"></label>${roles}<p class="err" role="alert">${err}</p><button class="btn">${t('enter')}</button></form><button class="link" data-a="back">${t('back')}</button>` : `<form><label for="si-ph">${t('mobile')}<input id="si-ph" type="tel" inputmode="tel" autocomplete="tel" value="${esc(S.phone)}"></label><p class="err" role="alert">${err}</p><button class="btn">${t('sendcode')}</button></form>`;
    else h += `<form>${S.make ? `<label for="si-name">${t('name')}<input id="si-name" autocomplete="name" maxlength="60"></label>` : ''}<label for="si-em">${t('email')}<input id="si-em" type="email" autocomplete="email"></label>${pw('si-pw', 'pass', S.make ? 'new-password' : 'current-password')}${S.make ? roles : ''}<p class="err" role="alert">${err}</p><button class="btn">${t(S.make ? 'create' : 'enter')}</button></form><button class="link" data-a="make">${t(S.make ? 'have' : 'neednew')}</button>${S.make ? '' : ` <button class="link" data-a="forgot">${t('forgot')}</button>`}`; }
  s.innerHTML = h + `<div class="or"><a class="link" href="#demo">${t('demo1')}</a><p class="note">${t('si_note')}</p></div>`; s.querySelector('form').onsubmit = submitSI;
}
const keep = f => { const v = {}; $$('#sheet input').forEach(i => { v[i.id] = i.value; }); f(); for (const k in v) { const e = document.getElementById(k); if (e) e.value = v[k]; } };
const fail = m => { keep(() => sheet(t(m))); tone(150, .07, .25); };
async function submitSI(e) {
  e.preventDefault(); const S = SI, v = id => (document.getElementById(id)?.value || '').trim(), us = store.get('fp_users') || {};
  const okCode = () => { if (Date.now() > S.exp || ++S.tries > 5) { S.code = null; S.reset = null; return 'e_codex'; } return v('si-code') === S.code ? null : 'e_code'; };
  if (S.reset) { const c = okCode(); if (c) return fail(c); if (v('si-np').length < 8) return fail('e_pass'); const u = us[S.reset]; u.h = await hash(document.getElementById('si-np').value, u.salt); store.set('fp_users', us); S.reset = S.code = null; return enter({ id: u.id, name: u.name, role: u.role }); }
  if (S.mode === 'phone') { if (!S.code) { const p = v('si-ph').replace(/\D/g, '').slice(-10); S.phone = v('si-ph'); if (!/^[6-9]\d{9}$/.test(p)) return fail('e_mobile'); Object.assign(S, { code: newCode(), exp: Date.now() + 6e5, tries: 0 }); sheet(); return document.getElementById('si-code').focus(); } const c = okCode(); if (c) return fail(c); const p = S.phone.replace(/\D/g, '').slice(-10), key = 'p' + p, old = us[key]; if (!old && !v('si-name')) return fail('e_name'); const u = old || { id: key, name: v('si-name'), role: S.role }; us[key] = u; store.set('fp_users', us); S.code = null; return enter(u, !old); }
  const em = v('si-em').toLowerCase(), pw = document.getElementById('si-pw').value; if (!/^\S+@\S+\.\S{2,}$/.test(em)) return fail('e_email');
  if (S.make) { if (!v('si-name')) return fail('e_name'); if (pw.length < 8) return fail('e_pass'); if (us[em]) return fail('e_dup'); const salt = newCode() + em, u = { id: em, name: v('si-name'), role: S.role, salt, h: await hash(pw, salt) }; us[em] = u; store.set('fp_users', us); return enter({ id: u.id, name: u.name, role: u.role }, true); }
  const u = us[em]; if (!u || !u.h || await hash(pw, u.salt) !== u.h) return fail('e_no'); enter({ id: u.id, name: u.name, role: u.role });
}
function enter(u, fresh) { const usr = { id: u.id, name: u.name, role: u.role }; store.set('fp_me', usr); if (fresh) { store.del('fp_papers'); store.del('fp_place'); } // only what was made in this visit moves into the account; older reports wait for round 2
  const G = store.get('fp_reports_guest') || [], gr = usr.role === 'farmer' ? G.filter(r => r.sid === sid()) : []; if (gr.length) { store.set('fp_reports_' + usr.id, [...gr, ...(store.get('fp_reports_' + usr.id) || [])]); store.set('fp_reports_guest', G.filter(r => r.sid !== sid())); } 
  // reports made without an account move in
 
  const go = () => { $('#sheet').classList.remove('gone'); openConsole(usr, fresh); const l = store.get('fp_link'); store.del('fp_link'); location.hash = l && usr.role === 'officer' ? '#s-' + l : '#today'; }; bell(); if (W && !RM && view === 'signin') { W.diyas(14); setTimeout(go, 1100); } else go(); }
$('#sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const S = SI; if (b.dataset.m) { S.mode = b.dataset.m; S.code = null; sheet(); } else if (b.dataset.role) keep(() => { S.role = b.dataset.role; sheet(); }); else if (b.dataset.a === 'eye') { const i = b.previousElementSibling, h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.textContent = t(h ? 'hide' : 'show'); } else if (b.dataset.a === 'make') keep(() => { S.make = !S.make; sheet(); }); else if (b.dataset.a === 'back') { S.code = S.reset = null; sheet(); } else if (b.dataset.a === 'forgot') { const em = $('#si-em').value.trim().toLowerCase(), u = (store.get('fp_users') || {})[em]; if (!u) return fail('e_no'); Object.assign(S, { reset: em, code: newCode(), exp: Date.now() + 6e5, tries: 0 }); sheet(); } });
$('#sheet').addEventListener('input', e => { lit = Math.min(14, lit + 1); W?.diyas(lit); $('#sheet').style.setProperty('--lit', lit / 14); tone(392 * [1, 1.125, 1.25, 1.5, 1.667][lit % 5], .05, .3); const m = e.target.closest('label')?.querySelector('.meter i'); if (m) m.style.width = strength(e.target.value) * 25 + '%'; });
$('#sheet').addEventListener('keyup', e => { const c = e.target.closest('label')?.querySelector('[data-caps]'); if (c && e.getModifierState) c.hidden = !e.getModifierState('CapsLock'); });

/* ---------- routing on the hash ---------- */
const CV = ['todo', 'sum', 'today', 'money', 'help', 'sky', 'state', 'board', 'reports', 'space', 'papers', 'rules', 'village', 'queue', 'route', 'storm', 'ledger', 'report', 'new', 'easy', 'visit', 'before', 'again', 'mine'];
function route() {
  let h = location.hash.slice(1); if (h === 'bujji-open') { history.replaceState(null, '', '#features'); return bujji(true); }
  if (h === 'demo' || h === 'tour') { openConsole({ id: 'demo', name: 'Ramesh Patil', role: 'farmer', demo: true }, false, h === 'tour'); h = 'today'; history.replaceState(null, '', '#today'); }
  let nv = CV.includes(h) || h.startsWith('v-') || h.startsWith('s-') || h.startsWith('a-') ? 'console' : h === 'signin' ? 'signin' : 'landing';
  const me = store.get('fp_me');
  // no sign-in is needed: the first question (farmer or village officer) gives a place of their own on this phone
  const need = ['easy', 'before', 'again', 'mine'].includes(h) || h.startsWith('a-') ? 'farmer' : h === 'visit' || h.startsWith('s-') ? 'officer' : '', now = openConsole.user;
  if (need && (!now || now.role !== need || now.id === 'demo')) { const f = me?.role === need ? me : need === 'farmer' ? { id: 'guest', name: '', role: 'farmer' } : { id: 'guesto', name: '', role: 'officer', demo: true }; if (!me || /^guest/.test(me.id)) store.set('fp_me', f); openConsole(f, false, 'no'); }
  if (nv === 'console' && !openConsole.user) me ? openConsole(me, false, me.id === 'guesto' ? 'no' : undefined) : openConsole({ id: 'demo', name: 'Ramesh Patil', role: 'farmer', demo: true });
  const ch = nv !== view || route.first; route.first = false; view = nv; B.dataset.view = nv; B.classList.toggle('cin', nv !== 'console'); if (nv !== 'landing' && reel) endReel(); dawn = null;
  if (nv === 'console') { if (ch && W) { W.resize(innerWidth, innerHeight); if (route.n) { cam.p = [120, 70, 150]; cam.l = [0, 0, -20]; } } route.n = 1; openConsole.show(h); scrollTo(0, 0); return; }
  route.n = 1; if (ch) { closeConsole(); if (W) { W.S.over = null; W.torch(0); W.diyas(0); W.setDamage(land.cells); W.resize(innerWidth, innerHeight); } }
  if (nv === 'landing') drawFin();
  if (nv === 'signin') { lit = 0; if (ch) { cam.p = [...SIGN.p]; cam.l = [...SIGN.l]; cam.h = SIGN.h; } W?.diyas(0); sheet(); scrollTo(0, 0); } else { dirty = true; const el = h && document.getElementById(h); if (el && ch) el.scrollIntoView(); if (ch && !h) scrollTo(0, 0); if (ch) { readScroll(); cam.p = [...tgt.p]; cam.l = [...tgt.l]; cam.h = tgt.h; } }
}
route.first = true; addEventListener('hashchange', route);
$$('select.lang').forEach(s => { s.onchange = () => setLang(s.value); }); onLang(() => { drawLanding(); if (view === 'signin') keep(() => sheet()); if (view === 'console') openConsole.show(); });

/* ---------- boot ---------- */
const bar = p => { $('#bn').textContent = Math.round(p * 100) + '%'; $('#bb').style.width = p * 100 + '%'; };
async function boot() {
  newVisit(); initConsole({ land }); document.documentElement.lang = getLang(); apply(); $$('select.lang').forEach(s => { s.value = getLang(); }); drawLanding(); cheatInit(); route(); requestAnimationFrame(loop);
  const done = () => { if (!B.classList.contains('booting')) return; B.classList.remove('booting'); if (W && view === 'landing' && !RM && !seen() && !location.hash) startReel(); else $$('.scr').forEach(e => scrO.observe(e)); };
  B.classList.add('filmed'); W = await createWarli($('#fl'), { onProgress: bar }); W.setDamage(land.cells); W.resize(innerWidth, innerHeight); textRoom(); if (view === 'console') openConsole.show(); done(); spots();
}
const spots = () => $$('canvas.spot').forEach(c => spot(c, c.dataset.w)); addEventListener('resize', () => { if (view === 'landing') spots(); });
boot(); window.__fp = { get W() { return W; }, cam, E, ST, SHOTS, SIGN, end: endReel };
