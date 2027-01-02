// Listening, the same way for every phone.
// iPhone: one short spoken prompt first, then one listening turn that is left to end by itself. Newer iPhones go deaf
// after a turn is cut or after other sound (bugs.webkit.org 321436). Android: short turns joined into one. Laptop: one long turn.
// If nothing is heard, or the browser has no voice typing, a box opens where the mic of the phone's own keyboard works.
import { t, getLang } from './i18n.js';
import { hush } from './sound.js';
const LOC = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' }, NAMES = { mr: 'मराठी', hi: 'हिंदी', en: 'English' };
const R = () => window.top === window && (window.SpeechRecognition || window.webkitSpeechRecognition);
const UA = navigator.userAgent, IOS = /iP(hone|ad|od)/.test(UA) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, ANDROID = /Android/.test(UA);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MIC = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
let S = null;
// some phones send "hail", "hail fell", "hail fell last night" as separate results: keep only the longest
export function join(list) { const o = [], n = s => s.toLowerCase().replace(/[\s।.,?!]+/g, ' ').trim(); for (const x of list.map(s => s.trim()).filter(Boolean)) { const l = o.length ? n(o[o.length - 1]) : ''; if (l && (n(x) + ' ').startsWith(l + ' ')) o[o.length - 1] = x; else if (!l || !(l + ' ').startsWith(n(x) + ' ')) o.push(x); } return o.join(' '); }
export function stopVoice() { if (!S) return; const s = S; S = null; s.timers.forEach(clearTimeout); s.el.remove(); drop(s.rec); hush(false); s.from?.isConnected && s.from.focus({ preventScroll: true }); }
function drop(r) { if (!r) return; r.onresult = r.onerror = r.onend = r.onstart = null; try { r.stop(); } catch (e) { } }
// good(text) says if the words are enough, cb(text) gets them
export function hearMe(cb, { host = document.body, from = null, good = () => true, how = 'vo_how' } = {}) {
  stopVoice(); const el = document.createElement('div'); el.id = 'voice'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('mic'));
  const s = S = { el, from, cb, good, lang: getLang(), how, past: [], now: '', rec: null, timers: [], turn: 0 }; host.append(el);
  el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || S !== s) return; e.stopPropagation(); const k = b.dataset.v;
    if (k === 'x') stopVoice(); else if (k === 'done') end(s); else if (k.startsWith('l-')) { s.lang = k.slice(2); el.querySelectorAll('[data-v^=l-]').forEach(q => q.setAttribute('aria-pressed', q === b)); } else if (k === 'again') begin(s);
    else if (k === 'ok') { const v = el.querySelector('textarea').value.trim(); if (v) give(s, v); else el.querySelector('textarea').focus(); } });
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') stopVoice(); else if (e.key === 'Tab') { const q = [...el.querySelectorAll('button,textarea')], i = q.indexOf(document.activeElement), last = q.length - 1; if (e.shiftKey ? i <= 0 : i === last) { e.preventDefault(); q[e.shiftKey ? last : 0].focus(); } } });
  if (R()) begin(s); else box(s, '');
}
const words = s => join([...s.past, s.now]);
const give = (s, v) => { if (S !== s) return; const { cb } = s; stopVoice(); cb(v); };
const later = (s, ms, f) => { const id = setTimeout(() => S === s && f(), ms); s.timers.push(id); return id; };
const clear = s => { s.timers.forEach(clearTimeout); s.timers = []; };
function begin(s) { clear(s); drop(s.rec); s.rec = null; s.past = []; s.now = ''; s.turn = 0; s.over = 0; window.speechSynthesis?.cancel(); hush(true);
  s.el.innerHTML = `<div class="vb"><button class="vx" data-v="x" aria-label="${esc(t('vo_x'))}">✕</button><div class="vm">${MIC}</div><h2 role="status">${esc(t('vo_wait'))}</h2><p class="vw" aria-live="polite">${esc(t(s.how))}</p><button class="vd" data-v="done">${esc(t('vo_done'))}</button></div>`;
  s.el.querySelector('.vd').focus({ preventScroll: true }); IOS ? prompt(s, 'vo_say') : turn(s); }
function prompt(s, key) { const Y = window.speechSynthesis; let on = 0; const go = () => { if (on || S !== s || s.over) return; on = 1; turn(s); }; if (!Y) return go(); const u = new SpeechSynthesisUtterance(t(key, s.lang)); s.u = u; u.lang = LOC[s.lang]; u.onend = u.onerror = go; try { Y.speak(u); } catch (e) { go(); } later(s, 2800, go); }
const head = (s, k, on) => { const h = s.el.querySelector('h2'); if (h) h.textContent = t(k); s.el.querySelector('.vm')?.classList.toggle('on', !!on); };
function turn(s) { const C = R(); let r, err = '', quiet = 0, heard = 0, shut = 0; try { r = new C(); } catch (e) { return box(s, ''); }
  s.rec = r; s.turn++; r.lang = LOC[s.lang]; r.interimResults = true; r.continuous = !IOS && !ANDROID; r.maxAlternatives = 1;
  const mine = () => S === s && s.rec === r, wait = ms => { clearTimeout(quiet); quiet = later(s, ms, () => mine() && close()); };
  // the words are taken at once, the mic is closed after them
  const close = () => { if (shut) return; shut = 1; s.past.push(s.now); s.now = ''; clearTimeout(quiet); s.rec = null; drop(r); finish(s, err); };
  r.onstart = () => { if (!mine()) return; head(s, 'mic_on', 1); wait(s.turn > 1 ? IOS ? 5500 : 3500 : 10000); };
  r.onresult = e => { if (!mine()) return; s.now = join([...e.results].map(q => q[0].transcript)); if (!s.now) return; heard = 1; head(s, 'mic_on', 1); const w = s.el.querySelector('.vw'); w.textContent = words(s); w.classList.add('got'); wait(IOS ? 4500 : 3500); };
  r.onerror = e => { if (e.error !== 'aborted') err = e.error; };
  r.onend = () => { if (!mine()) return; if (heard && (IOS || ANDROID) && s.turn < 10 && !s.over && (!err || err === 'no-speech')) { clearTimeout(quiet); s.past.push(s.now); s.now = ''; s.rec = null; r.onend = r.onresult = null; IOS ? prompt(s, 'vo_more') : later(s, 120, () => s.over || turn(s)); return; } close(); };
  later(s, 25000, () => mine() && !heard && s.turn === 1 && close()); // covers the time the phone asks for permission
  try { r.start(); } catch (e) { later(s, 500, () => { try { mine() && r.start(); } catch (x) { mine() && close(); } }); } }
function end(s) { s.over = 1; const r = s.rec; if (!r) return finish(s, ''); s.past.push(s.now); s.now = ''; if (words(s)) { s.rec = null; drop(r); finish(s, ''); } else { head(s, 'vo_wait'); const f = () => S === s && s.rec === r && (s.rec = null, s.past.push(s.now), s.now = '', finish(s, '')); r.onend = f; try { r.stop(); } catch (e) { } later(s, 1500, f); } }
function finish(s, err) { clear(s); window.speechSynthesis?.cancel(); const w = words(s); if (w && s.good(w)) { head(s, 'vo_got'); s.el.querySelector('.vw').textContent = `“${w}”`; s.el.querySelector('.vd').hidden = true; later(s, 900, () => give(s, w)); } else box(s, w, err); }
function box(s, w, err = '') { hush(false); const why = w ? 'vo_less' : /not-allowed/.test(err) ? 'ez_nomic' : /service/.test(err) ? IOS ? 'vo_dict' : 'ez_nomic' : err === 'network' || !navigator.onLine ? 'ez_nonet' : R() ? 'vo_deaf' : '';
  s.el.innerHTML = `<div class="vb"><button class="vx" data-v="x" aria-label="${esc(t('vo_x'))}">✕</button>${why ? `<p class="vy" role="status">${esc(t(why))}</p>` : ''}<h2>${esc(t('vo_key'))}</h2><textarea rows="3" maxlength="600" lang="${s.lang}" aria-label="${esc(t('vo_key'))}" placeholder="${esc(t('vo_ph'))}">${esc(w)}</textarea><button class="vd" data-v="ok">${esc(t('vo_ok'))}</button>${R() ? `<div class="vl"><span>${esc(t('vo_lang'))}</span>${Object.keys(NAMES).map(l => `<button data-v="l-${l}" aria-pressed="${l === s.lang}">${NAMES[l]}</button>`).join('')}</div><button class="va" data-v="again">${esc(t('vo_again'))}</button>` : ''}</div>`;
  s.el.querySelector('textarea').focus(); }
