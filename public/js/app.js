// Landing film, sign-in scene, routing and the one render loop. The command centre lives in console.js.
import * as E from './engine.js';
import { createFilm, FILM } from './film.js';
import { t, apply, setLang, getLang, onLang } from './i18n.js';
import { AU, setSound, ambience, thunder, bell, whoosh, tone, click, setNear } from './sound.js';
import { STORY, openConsole, closeConsole, initConsole, bujji } from './console.js';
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
  { a: [-95, 34, 96], al: [0, 0, -20], b: [-42, 13, 58], bl: [6, 1, -30], h: 16.5, d: 3.0, w: { en: 'One field.', hi: 'एक खेत.', mr: 'एक शेत.' } },
  { a: [5, 2.3, 28], al: [0, 1.6, 0], b: [0, 1.8, 23], bl: [2, 1.5, 0], h: 26.2, d: 2.8, cut: 1, w: { en: 'One night.', hi: 'एक रात.', mr: 'एक रात्र.' } },
  { a: [0, 74, 44], al: [0, 0, 0], b: [0, 48, 32], bl: [0, 0, 0], h: 30.5, d: 2.8, w: { en: 'Half a crop.', hi: 'आधी फ़सल.', mr: 'अर्धे पीक.' } },
  { a: [9, 1.5, 33], al: [3, 1.6, 0], b: [3, 1.22, 31], bl: [-3, 2, 0], h: 16.5, d: 2.4, w: { en: 'Prove it.', hi: 'साबित करो.', mr: 'सिद्ध करा.' } }];
const SIGN = { p: [13.6, 1.95, -35.6], l: [17.2, 2.35, -54], h: 27.35 };
const cam = { p: [...ST[0].p], l: [...ST[0].l], h: 16.5 }, tgt = { p: [...ST[0].p], l: [...ST[0].l], h: 16.5 };
let view = 'landing', last = performance.now(), dirty = true, reel = null, dawn = null, mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my, dts = [], q = 1, bolt = 2, filmOn = true, still = 0, sd = 0, idle = false;
export const land = { cells: STORY.slice() };

/* ---------- adaptive quality: measured from real frame times ---------- */
function tune(dt) { if (W?.film) return; if (dt >= .1 && !document.hasFocus()) return; dts.push(dt); if (dts.length < 50) return; const m = dts.sort((a, b) => a - b)[25]; dts = []; const n = m > .034 ? Math.max(.42, q * .8) : m < .0145 && q < 1 ? Math.min(1, q * 1.1) : q; if (m > .045 && q < .7 && store.get('fp_view') !== 'live') return toFilm(); if (Math.abs(n - q) > .01) { q = n; W.quality(q); } }

function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return;
  if (B.classList.contains('cin')) { cx += (mx - cx) * .3; cy += (my - cy) * .3; $('#cur').style.transform = `translate(${cx}px,${cy}px)`; }
  if (!W) { if (view === 'landing' && dirty) { readScroll(); dirty = false; } return; } const T = now / 1000;
  if (W.film) { filmLoop(T, dt); return; }
  if (view === 'landing') {
    if (reel) reelFrame(T); else { if (dirty) { readScroll(); dirty = false; } if (!filmOn) return; const k = RM ? 1 : 1 - Math.exp(-dt * 3.4), kh = RM ? 1 : 1 - Math.exp(-dt * 2.6); for (let j = 0; j < 3; j++) { cam.p[j] = lerp(cam.p[j], tgt.p[j], k); cam.l[j] = lerp(cam.l[j], tgt.l[j], k); } cam.h = lerp(cam.h, tgt.h, kh); }
  } else if (view === 'signin') {
    if (dawn) { const k = clamp((T - dawn.t) / 3, 0, 1), e = ease(k); cam.h = lerp(SIGN.h, 30.5, e); for (let j = 0; j < 3; j++) { cam.p[j] = lerp(SIGN.p[j], [4, 5.5, -30][j], e); cam.l[j] = lerp(SIGN.l[j], [0, 1, 6][j], ss(.1, .95, k)); } W.torch(.8 * (1 - e)); if (k >= 1) { const f = dawn.f; dawn = null; f(); return; } }
    else { const px = RM ? 0 : mx / innerWidth - .5, py = RM ? 0 : my / innerHeight - .5; const g = [SIGN.p[0] + px * .9, SIGN.p[1] - py * .35, SIGN.p[2]], m = [SIGN.l[0] + px * 1.6, SIGN.l[1] - py * .5, SIGN.l[2]]; for (let j = 0; j < 3; j++) { cam.p[j] = lerp(cam.p[j], g[j], .08); cam.l[j] = lerp(cam.l[j], m[j], .08); } cam.h = SIGN.h; W.torch(.8); }
  } else { still += dt; if (still < (idle ? .031 : 0) || RM && (loop.n = ((loop.n | 0) + 1) % 12)) return; sd = still; still = 0; const f = consoleCam && consoleCam(T, sd); if (!f) return; idle = f === 1; }
  W.S.pos = cam.p; W.S.look = cam.l; W.S.h = cam.h;
  const L = W.light(); if (view !== 'console' && !RM && L.storm > .8 && L.night > .8 && L.hail > .2 && (bolt -= dt) < 0) { bolt = 2.2 + Math.random() * 4; W.strike(); thunder(.5 + Math.random() * 1.6, .6); }
  const env = W.render(T, view === 'console' ? sd : dt, RM); env.h = cam.h; setNear(near()); ambience(env, view); if (view !== 'console' || !idle) tune(dt); if (view === 'landing') hud();
}
const near = () => view === 'signin' ? 'yard' : view === 'landing' ? (B.dataset.act === '4' ? 'pond' : 'field') : ({ '#rules': 'pond', '#ledger': 'pond', '#papers': 'yard' })[location.hash] || 'field';
let fu = 0; // film mode: the same scenes, pre-rendered at full quality, for laptops and phones with a small graphics chip
function filmLoop(T, dt) {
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
$('#ticks').innerHTML = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 6.2832, r = i % 6 ? 92 : 88; return `<line x1="${(Math.sin(a) * r).toFixed(1)}" y1="${(-Math.cos(a) * r).toFixed(1)}" x2="${(Math.sin(a) * 98).toFixed(1)}" y2="${(-Math.cos(a) * 98).toFixed(1)}" stroke="#1f1608" stroke-width="${i % 6 ? .7 : 1.8}"/>`; }).join('');

/* ---------- scroll drives the story ---------- */
const films = $$('section.film'), dock = $$('#dock a');
function readScroll() {
  const vh = innerHeight; let i = 0, f = 0; films.forEach((s, k) => { const r = s.getBoundingClientRect(); if (r.top <= vh * .5) { i = k; f = clamp((vh * .5 - r.top) / r.height, 0, 1); } });
  const j = Math.min(i + 1, ST.length - 1), k = RM ? +(f > .8) : ss(.58, 1, f), a = ST[i], b = ST[j]; for (let n = 0; n < 3; n++) { tgt.p[n] = lerp(a.p[n], b.p[n], k); tgt.l[n] = lerp(a.l[n], b.l[n], k); } tgt.h = lerp(a.h, b.h, k); tgt.u = Math.min(ST.length - 1, i + k);
  const end = films.at(-1).getBoundingClientRect().bottom; filmOn = end > 0; B.classList.toggle('offfilm', end < vh * .5); B.classList.toggle('cin', end > vh * .35 && view === 'landing');
  B.dataset.act = k > .5 ? j : i; dock.forEach((d, n) => d.classList.toggle('on', n === (k > .5 ? j : i)));
}
addEventListener('scroll', () => { dirty = true; if (reel && scrollY > 4) endReel(); }, { passive: true });
addEventListener('resize', () => { if (W && view !== 'console') W.resize(innerWidth, innerHeight); dirty = true; });
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!W || view === 'console') return; if (W.film) { if (view === 'landing' && filmOn) W.pointer(mx, my); $('#cur').classList.toggle('big', !!e.target.closest?.('a,button,select')); return; } W.pointer(mx / innerWidth * 2 - 1, 1 - my / innerHeight * 2); const g = B.classList.contains('cin') && W.ground(); $('#cur span').textContent = g && Math.abs(g[0]) < 36 && Math.abs(g[1]) < 36 ? `${(19.9975 - g[1] * 9e-6).toFixed(5)} N, ${(73.7898 + g[0] * 9.6e-6).toFixed(5)} E` : ''; $('#cur').classList.toggle('big', !!e.target.closest?.('a,button,select')); }, { passive: true });
$$('.mag').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .22}px)`; }); b.addEventListener('pointerleave', () => { b.style.transform = ''; }); });
// headings decode in; Indic text is left whole so conjuncts never break
const CH = '0123456789ABCDEF#%'; const scr = e => { const x = t(e.dataset.t); clearInterval(e._i); e.textContent = x; if (RM || getLang() !== 'en') return; let p = 0; e.setAttribute('aria-label', x); e._i = setInterval(() => { p += 1.6; if (p >= x.length) { clearInterval(e._i); e.textContent = x; return; } e.textContent = [...x].map((c, i) => i < p || c === ' ' ? c : CH[Math.random() * CH.length | 0]).join(''); }, 24); };
const scrO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !reel && !B.classList.contains('booting')) { scr(e.target); scrO.unobserve(e.target); } }), { threshold: .4 });

/* ---------- opening film: a camera tour over the same farm ---------- */
const seen = () => { try { return sessionStorage.getItem('fp_reel'); } catch (e) { return 1; } };
function startReel() { W.reelPlay?.(); try { sessionStorage.setItem('fp_reel', 1); } catch (e) { } reel = { t: null, i: -1 }; B.classList.add('reel'); if (navigator.userActivation?.hasBeenActive && store.get('fp_snd') !== 0) setSound(true); }
function word(w) { const e = $('#rw'); e.className = 'out'; setTimeout(() => { e.textContent = w; e.style.fontSize = ''; let s = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > innerWidth * .92 && s > 26) e.style.fontSize = (s *= .93) + 'px'; e.className = ''; void e.offsetWidth; e.className = 'in'; }, reel.i ? 190 : 0); }
function reelFrame(T) {
  reel.t ??= T; let e = T - reel.t; for (let i = 0; i < SHOTS.length; i++) { const s = SHOTS[i]; if (e < s.d) { const k = e / s.d, m = i === 3 ? ease(k) : .5 * ease(k) + .5 * (1 - (1 - k) ** 2); for (let j = 0; j < 3; j++) { cam.p[j] = lerp(s.a[j], s.b[j], m); cam.l[j] = lerp(s.al[j], s.bl[j], m); } cam.h = s.h; if (reel.i !== i) { reel.i = i; word(s.w[getLang()]); if (s.cut) { W.strike(); thunder(.05, .9); } else if (i) whoosh(); } return; } e -= s.d; }
  if (reel.i !== 9) { reel.i = 9; $('#rw').className = 'out'; $('#endcard').classList.add('on'); bell(); } if (e > 3.2) endReel();
}
function endReel() { if (!reel) return; W.reelStop?.(); fu = 0; reel = null; B.classList.remove('reel'); $('#endcard').classList.remove('on'); cam.p = [...ST[0].p]; cam.l = [...ST[0].l]; cam.h = 16.5; dirty = true; setTimeout(() => $$('.scr').forEach(e => scrO.observe(e)), 200); }
$('#skip').onclick = endReel; $('#rsnd').onclick = () => setSound(!AU.on); $$('#reelui [data-l]').forEach(b => { b.onclick = () => { setLang(b.dataset.l); if (reel && reel.i < 9 && reel.i >= 0) $('#rw').textContent = SHOTS[reel.i].w[b.dataset.l]; }; });
addEventListener('wheel', () => reel && endReel(), { passive: true }); addEventListener('touchmove', () => reel && endReel(), { passive: true }); addEventListener('keydown', e => { if (reel && ['Escape', ' ', 'ArrowDown', 'PageDown', 'Enter'].includes(e.key) && !e.target.closest('button')) endReel(); });
AU.cb.push(on => { $$('.snd').forEach(b => b.setAttribute('aria-pressed', on)); }); $$('.snd').forEach(b => { b.onclick = () => setSound(!AU.on); });

/* ---------- breeze from the first touch (unless muted before), and a small click for every control ---------- */
const wake = e => { if (AU.ctx || e.target.closest?.('.snd,#rsnd')) return; if (store.get('fp_snd') !== 0) setSound(true); }; addEventListener('pointerdown', wake, { capture: true }); addEventListener('keydown', wake, { capture: true });
addEventListener('click', e => { const x = e.target.closest?.('a,button,select,summary,input,label'); if (x && !x.closest('.sq')) click(x.matches('input,select,label,textarea') ? 'soft' : x.matches('nav a,.links a,.logo') ? 'nav' : ''); }, { capture: true, passive: true });
if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

/* ---------- landing demos, all on the real engine ---------- */
export function squares(el, cells, onChange) { // drag to paint; keyboard works because every square is a button
  el.innerHTML = Array.from({ length: 100 }, (_, i) => `<button type="button" aria-pressed="${!!cells[i]}" aria-label="${(i / 10 | 0) + 1}, ${i % 10 + 1}"></button>`).join(''); let v = null; const set = (b, x) => { const i = [...el.children].indexOf(b); if (i < 0 || !!cells[i] === x) return; cells[i] = x ? 1 : 0; b.setAttribute('aria-pressed', x); tone(x ? 300 : 440, .04); onChange(cells); };
  el.onpointerdown = e => { const b = e.target.closest('button'); if (!b) return; v = b.getAttribute('aria-pressed') !== 'true'; el.dispatchEvent(new Event('stroke')); set(b, v); try { el.setPointerCapture(e.pointerId); } catch (x) { } }; el.onpointermove = e => { if (v === null) return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.sq button'); if (b && el.contains(b)) set(b, v); }; el.onpointerup = el.onpointercancel = () => { v = null; }; el.onclick = e => { if (e.detail === 0) { const b = e.target.closest('button'); if (b) { el.dispatchEvent(new Event('stroke')); set(b, b.getAttribute('aria-pressed') !== 'true'); } } };
}
function sqText() { const n = land.cells.filter(Boolean).length; $('#sqn').textContent = n + '%'; $('#sqv').textContent = t(n > 33 ? 'over33' : 'under33'); $('#sqv').className = 'verdict' + (n > 33 ? '' : ' warn'); slip(n); }
squares($('#sqL'), land.cells, c => { W?.setDamage(c); sqText(); });
const R24 = [0, 0, 1, 0, 2, 1, 0, 0, 0, 1, 3, 5, 2, 1, 0, 3, 9, 14, 38, 12, 6, 3, 1, 0]; $('#rainL').innerHTML = R24.map((v, i) => `<i class="${i === 18 ? 'hit' : ''}" style="height:${v / 38 * 100}%"></i>`).join('');
export const rupee = n => '₹' + Math.round(n).toLocaleString('en-IN');
function slip(n) { const d = E.doors({ pct: n, acres: 1.2 }), l = getLang(); $('#slip').innerHTML = `<h3>${t('c_reports')} · 142/3</h3>` + [['f_crop', E.nm(E.CROPS.wheat, l)], ['f_cause', E.nm(E.CAUSES.hail, l) + ' · 02:14'], ['f_area', '1.2 ' + t('acre')], ['d_pct', n + '%'], ['wx', '38 mm'], ['docket', `<i class="tbc">${t('tbc')}</i>`], ['est', d.rel.amount ? rupee(d.rel.amount) : '—']].map(([k, v]) => `<div><span>${t(k)}</span><b>${v}</b></div>`).join('') + `<small class="mono dim">${t('sample')}</small>`; }
const TRY = [E.BENCH[1][0], E.BENCH[9][0], E.BENCH[16][0], E.BENCH[20][0]];
export const val = (k, v) => k === 'crop' ? E.nm(E.CROPS[v], getLang()) : k === 'cause' ? E.nm(E.CAUSES[v], getLang()) : k === 'area' ? `${v} ${t('acre')}` : v;
export function marks(s, f) { let o = '', i = 0; for (const x of [...f].sort((a, b) => a.at - b.at)) { if (x.at < i) continue; o += esc(s.slice(i, x.at)) + '<mark>' + esc(x.quote) + '</mark>'; i = x.at + x.quote.length; } return o + esc(s.slice(i)); }
function say() { const s = $('#sayin').value, f = E.extract(s); $('#saymark').innerHTML = marks(s, f); $('#sayfacts').innerHTML = E.NEED.map(k => { const x = f.find(y => y.k === k); return `<div><dt>${t('f_' + k)}</dt><dd>${x ? `${esc(val(k, x.v))} <q>${esc(x.quote)}</q>` : `<span class="tbc">${t('tbc')}</span>`}</dd></div>`; }).join(''); }
$('#sayin').value = TRY[0]; $('#sayin').oninput = say; $('#saytry').innerHTML = ['मराठी', 'हिंदी', 'English', 'Wild boar'].map((x, i) => `<button type="button" class="chip" data-i="${i}">${x}</button>`).join(''); $('#saytry').onclick = e => { const b = e.target.closest('button'); if (b) { $('#sayin').value = TRY[b.dataset.i]; say(); } };
const DF = { state: 'mh', cause: 'hail', crop: 'wheat', pct: 46, acres: 1.2, hours: 9, insured: true };
export function doorCards(d) { return [['ins', 'insurance', 'door_ins'], ['rel', 'relief', 'door_rel']].map(([k, id, n]) => { const x = d[k]; return `<article class="dr ${x.s} ${d.best === id ? 'best' : ''}"><div class="leaf"></div><div>${d.best === id ? `<span class="kn">${t('knock')}</span>` : ''}<h3>${t(n)}</h3><span class="st">${t('s_' + x.s)}</span><p>${t('w_' + x.why)}</p>${x.amount ? `<div class="amt">${rupee(x.amount)}</div><small>${t('est')}: ${x.ha} ha × ${rupee(x.rate)} ${t('per_ha')}. ${t('est_note')}</small>` : ''}<small>${t('src')}: ${x.src.map(s => `<a href="${E.SOURCES[s].u}" target="_blank" rel="noopener">${E.SOURCES[s].t}</a>`).join(', ')}</small></div></article>`; }).join(''); }
function doorForm() {
  const l = getLang(), sel = (n, o) => `<label>${t('d_' + (n === 'state' ? 'state' : n))}<select name="${n}" id="d-${n}">${o.map(([v, x]) => `<option value="${v}" ${DF[n] === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
  $('#doorf').innerHTML = sel('state', [['mh', t('st_mh')], ['other', t('st_other')]]) + sel('cause', Object.entries(E.CAUSES).map(([k, c]) => [k, E.nm(c, l)])) + sel('crop', Object.entries(E.CROPS).map(([k, c]) => [k, E.nm(c, l)])) + `<label><span>${t('d_pct')} <output>${DF.pct}%</output></span><input type="range" name="pct" id="d-pct" min="0" max="100" value="${DF.pct}"></label><label><span>${t('d_hrs')} <output>${DF.hours}</output></span><input type="range" name="hours" id="d-hours" min="0" max="120" value="${DF.hours}"></label><label>${t('d_acre')}<input type="number" name="acres" id="d-acres" min="0.1" max="100" step="0.1" value="${DF.acres}"></label><label>${t('d_ins')}<input type="checkbox" name="insured" id="d-insured" ${DF.insured ? 'checked' : ''}></label>`; $('#doors').innerHTML = doorCards(E.doors(DF));
}
$('#doorf').oninput = e => { const x = e.target; DF[x.name] = x.type === 'checkbox' ? x.checked : ['range', 'number'].includes(x.type) ? clamp(+x.value || 0, 0, 120) : x.value; const o = x.parentElement.querySelector('output'); if (o) o.textContent = x.value + (x.name === 'pct' ? '%' : ''); const nw = document.createElement('div'); nw.innerHTML = doorCards(E.doors(DF));[...nw.children].forEach((c, i) => { const old = $('#doors').children[i]; old.className = c.className; old.lastElementChild.innerHTML = c.lastElementChild.innerHTML; }); }; $('#doorf').onsubmit = e => e.preventDefault();
const FE = [['tr_go', 'tr8b', '#tour'], ['s1_t', 'say_b', '#demo'], ['s2_t', 's2_b', '#demo'], ['s3_t', 'p2b', '#seal'], ['door_t', 'd_state', '#door'], ['sk_t', 'sk_b', '#sky'], ['wx', 'b4', '#demo'], ['st_h', 'st_hb', '#state'], ['sp_t', 'sp_b', '#space'], ['sc_t', 'sk_do', '#today'], ['replay', 'p1b', '#today'], ['qr_t', 'qr_b', '#demo'], ['letter', 'b5', '#demo'], ['pa_t', 'pa_b', '#papers'], ['vm_t', 'vm_b', '#village'], ['q_t', 'q_b', '#queue'], ['rt_t', 'rt_b', '#route'], ['sf_t', 'sf_b', '#storm'], ['in_t', 'in_b', '#queue'], ['bd_t', 'bd_b', '#board'], ['lg_t', 'lg_b', '#ledger'], ['lab_t', 'lab_b', '#rules'], ['r_t', 'a4', '#rules'], ['bj_ph', 'bj_hi', '#bujji-open']];
// a sealed sample anyone can try to cheat
let chain = [], orig = []; const CF = [['f_crop', 'crop', 0], ['f_area', 'area', 0], ['d_pct', 'damage', 1], ['f_time', 'time', 0], ['wx', 'rain', 2]];
async function cheatInit() { chain = []; for (const [ty, d] of [['facts', { crop: 'Wheat', area: '1.2', time: '02:14' }], ['damage', { damage: '46%' }], ['weather', { rain: '38 mm' }]]) chain = await E.link(chain, ty, d, 1); orig = structuredClone(chain); cheatDraw(); }
function cheatDraw(bad = -1) { $('#cheatf').innerHTML = CF.map(([l, k, i]) => `<label><span>${t(l)}</span><input id="ch-${k}" value="${esc(chain[i].data[k])}" data-k="${k}" data-i="${i}"></label>`).join(''); links(bad); }
const links = bad => { $('#chain').innerHTML = chain.map((c, i) => `<div class="${bad >= 0 && i >= bad ? 'x' : ''}"><b>${c.n}</b><span>${[t('st1'), t('d_pct'), t('wx')][i]}</span><code>${c.hash}</code></div>`).join(''); };
$('#cheatf').oninput = e => { chain[e.target.dataset.i].data[e.target.dataset.k] = e.target.value; $('#cheatv').textContent = ''; }; $('#cheatf').onsubmit = e => { e.preventDefault(); $('#cheatc').click(); };
$('#cheatc').onclick = async () => { const v = await E.verify(chain); links(v.at); $('#cheatv').textContent = v.ok ? t('seal_ok') : `${t('seal_bad')} ${v.at + 1}`; $('#cheatv').className = 'verdict' + (v.ok ? '' : ' bad'); tone(v.ok ? 660 : 150, .08, .3); }; $('#cheatr').onclick = () => { chain = structuredClone(orig); $('#cheatv').textContent = ''; cheatDraw(); };
$('#benchb').onclick = () => { const b = E.runBench(); $('#benchn').innerHTML = `<b>${b.ok}/${b.rows.length}</b> · ${b.right}/${b.facts} ✓ · ${b.extra} ✗`; $('#bench').innerHTML = b.rows.map((r, i) => `<p class="${r.ok ? '' : 'no'}" style="animation-delay:${i * 35}ms">${esc(r.s)}</p>`).join(''); };
function drawLanding() { sqText(); say(); doorForm(); if (chain.length) cheatDraw(); $('#fg').innerHTML = FE.map(([a, b, h]) => `<a href="${h}"><b>${t(a)}</b><p>${t(b === 'd_state' ? 'door_b' : b)}</p></a>`).join(''); $('#faqs').innerHTML = [1, 2, 3, 4].map(i => `<details ${i === 1 ? 'open' : ''}><summary>${t('q' + i)}</summary><p>${t('a' + i)}</p></details>`).join(''); $('#fsrc').innerHTML = `${t('r_t')}: ` + Object.values(E.SOURCES).map(s => `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>`).join(', ') + `. ${t('r_b')} ${E.CHECKED}.`; }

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
function enter(u, fresh) { const usr = { id: u.id, name: u.name, role: u.role }; store.set('fp_me', usr); const go = () => { $('#sheet').classList.remove('gone'); openConsole(usr, fresh); location.hash = '#today'; }; bell(); if (W && !W.film && !RM && view === 'signin') { $('#sheet').classList.add('gone'); W.diyas(14); dawn = { t: performance.now() / 1000, f: go }; } else go(); }
$('#sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const S = SI; if (b.dataset.m) { S.mode = b.dataset.m; S.code = null; sheet(); } else if (b.dataset.role) keep(() => { S.role = b.dataset.role; sheet(); }); else if (b.dataset.a === 'eye') { const i = b.previousElementSibling, h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.textContent = t(h ? 'hide' : 'show'); } else if (b.dataset.a === 'make') keep(() => { S.make = !S.make; sheet(); }); else if (b.dataset.a === 'back') { S.code = S.reset = null; sheet(); } else if (b.dataset.a === 'forgot') { const em = $('#si-em').value.trim().toLowerCase(), u = (store.get('fp_users') || {})[em]; if (!u) return fail('e_no'); Object.assign(S, { reset: em, code: newCode(), exp: Date.now() + 6e5, tries: 0 }); sheet(); } });
$('#sheet').addEventListener('input', e => { lit = Math.min(14, lit + 1); W?.diyas(lit); $('#sheet').style.setProperty('--lit', lit / 14); tone(392 * [1, 1.125, 1.25, 1.5, 1.667][lit % 5], .05, .3); const m = e.target.closest('label')?.querySelector('.meter i'); if (m) m.style.width = strength(e.target.value) * 25 + '%'; });
$('#sheet').addEventListener('keyup', e => { const c = e.target.closest('label')?.querySelector('[data-caps]'); if (c && e.getModifierState) c.hidden = !e.getModifierState('CapsLock'); });

/* ---------- routing on the hash ---------- */
const CV = ['today', 'sky', 'state', 'board', 'reports', 'space', 'papers', 'rules', 'village', 'queue', 'route', 'storm', 'ledger', 'report', 'new'];
function route() {
  let h = location.hash.slice(1); if (h === 'bujji-open') { history.replaceState(null, '', '#features'); return bujji(true); }
  if (h === 'demo' || h === 'tour') { openConsole({ id: 'demo', name: 'Ramesh Patil', role: 'farmer', demo: true }, false, h === 'tour'); h = 'today'; history.replaceState(null, '', '#today'); }
  let nv = CV.includes(h) || h.startsWith('v-') ? 'console' : h === 'signin' ? 'signin' : 'landing'; const me = store.get('fp_me'); if (nv === 'console' && !openConsole.user) me ? openConsole(me) : openConsole({ id: 'demo', name: 'Ramesh Patil', role: 'farmer', demo: true });
  const ch = nv !== view || route.first; route.first = false; view = nv; B.dataset.view = nv; B.classList.toggle('cin', nv !== 'console'); if (nv !== 'landing' && reel) endReel(); dawn = null;
  if (nv === 'console') { if (ch && W) { W.resize(innerWidth, innerHeight); if (route.n) { cam.p = [120, 70, 150]; cam.l = [0, 0, -20]; } } route.n = 1; openConsole.show(h); scrollTo(0, 0); return; }
  route.n = 1; if (ch) { closeConsole(); if (W) { W.S.over = null; W.torch(0); W.diyas(0); W.setDamage(land.cells); W.resize(innerWidth, innerHeight); } }
  if (nv === 'signin') { lit = 0; if (ch) { cam.p = [...SIGN.p]; cam.l = [...SIGN.l]; cam.h = SIGN.h; } W?.diyas(0); sheet(); scrollTo(0, 0); } else { dirty = true; const el = h && document.getElementById(h); if (el && ch) el.scrollIntoView(); if (ch && !h) scrollTo(0, 0); if (ch) { readScroll(); cam.p = [...tgt.p]; cam.l = [...tgt.l]; cam.h = tgt.h; } }
}
route.first = true; addEventListener('hashchange', route);
$$('select.lang').forEach(s => { s.onchange = () => setLang(s.value); }); onLang(() => { drawLanding(); if (view === 'signin') keep(() => sheet()); if (view === 'console') openConsole.show(); });

/* ---------- boot ---------- */
// which picture: live 3D on a strong graphics chip, the film everywhere else. ?view=live or ?view=film decides by hand and is remembered.
function pickView() {
  const u = new URLSearchParams(location.search).get('view'); if (u === 'live' || u === 'film') store.set('fp_view', u); const s = store.get('fp_view'); if (s === 'live' || s === 'film') return s;
  if (RM || matchMedia('(hover:none) and (pointer:coarse)').matches) return 'film';
  try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /NVIDIA|GeForce|Radeon RX|Radeon Pro|Arc|Apple M\d/i.test(n) ? 'live' : 'film'; } catch (e) { return 'film'; }
}
const bar = (p) => { $('#bn').textContent = Math.round(p * 100) + '%'; $('#bb').style.width = p * 100 + '%'; };
async function toFilm() { if (toFilm.on) return; toFilm.on = 1; const w = await createFilm($('#fl'), {}); const o = W; W = w; B.classList.add('filmed'); w.setDamage(land.cells); w.resize(innerWidth, innerHeight); dirty = true; if (view === 'console') openConsole.show(); try { o.renderer.dispose(); } catch (e) { } }
$('#viewsw').onclick = () => { const n = W?.film ? 'live' : 'film'; store.set('fp_view', n); location.href = location.pathname; };
async function boot() {
  initConsole({ land }); document.documentElement.lang = getLang(); apply(); $$('select.lang').forEach(s => { s.value = getLang(); }); drawLanding(); cheatInit(); route(); requestAnimationFrame(loop);
  const done = () => { if (!B.classList.contains('booting')) return; B.classList.remove('booting'); if (W && view === 'landing' && !RM && !seen() && !location.hash) startReel(); else $$('.scr').forEach(e => scrO.observe(e)); };
  const fs = setTimeout(done, 20000);
  try {
    if (pickView() === 'film') { B.classList.add('filmed'); W = await createFilm($('#fl'), { onProgress: bar, reel: !location.hash && !RM && !seen() }); W.setDamage(land.cells); W.resize(innerWidth, innerHeight); if (view === 'console') openConsole.show(); clearTimeout(fs); return done(); }
    const { createWorld } = await import('./world.js'); const w = await createWorld($('#gl'), { onProgress: (p, k) => { $('#bn').textContent = Math.round(p * 100) + '%'; $('#bb').style.width = p * 100 + '%'; } });
    w.setDamage(land.cells); W = w; W.resize(innerWidth, innerHeight); if (view !== 'console') { W.S.pos = cam.p; W.S.look = cam.l; W.S.h = cam.h; W.render(0, 0); } else openConsole.show(); if ((navigator.hardwareConcurrency || 8) <= 4) { q = .75; W.quality(q); }
  } catch (e) { console.warn('3D is off, using photos instead:', e.message); W = null; B.classList.add('nogl'); }
  clearTimeout(fs); done();
}
boot(); window.__fp = { get W() { return W; }, cam, E, ST, SHOTS, SIGN, FILM, end: endReel };
