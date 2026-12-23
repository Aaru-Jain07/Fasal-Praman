// The film: every scene of the 3D farm, rendered ahead of time at full quality and drawn on a plain 2D canvas.
// It has the same methods as world.js, so the rest of the site does not care which one is running.
import { light } from './daylight.js';
const DIR = 'film/', clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// The renderer (tools/film/render.cjs) reads this table too, so pins and squares always land on the right spot.
export const FILM = {
  per: 30, acts: 6, w: 1280, h: 720, fov: 44, loop: { storm: 24 }, moving: ['today', 'reports', 'sky', 'storm', 'papers', 'pond'], fps: 12, secs: 10, nudge: { today: [-.10, -.07], papers: [-.09, -.08], sky: [-.12, -.10], pond: [-.03, -.05], storm: [-.04, -.05], reports: [0, -.03] },
  stills: { today: [[14, 7, 61], [16, .6, 14]], sky: [[-6, 2.4, 40], [-14, 13, -40]], reports: [[-25, 6.5, 45], [-4, 0, 10]], queue: [[-90, 62, 118], [0, 0, 0]], storm: [[-18, 3.6, 42], [-4, 3.6, -30]], village: [[24, 262, 214], [14, 0, -14]], route: [[14, 345, 70], [14, 0, -14]], papers: [[10, 3.1, -36], [21, 2.2, -54]], pond: [[70, 2.4, 38.5], [48, 1.2, -12]] },
  single: ['papers', 'pond'], sfov: 57, sw: 1600, sh: 900, light: { dawn: 30.8, day: 33.5, gold: 17.3, night: 21 }, count: { m: 240, w: 1920, h: 1080, fov: 30 }, act4: [[0, 31, 25], [0, 0, 3.5]]
};
const cls = c => c >= 5 && c < 8.5 ? 'dawn' : c >= 8.5 && c < 16 ? 'day' : c >= 16 && c < 18.7 ? 'gold' : 'night';
export function projector([p, l], fov, asp) { // same camera as three.js: returns 0..1 across the picture
  const sub = (a, b) => a.map((v, i) => v - b[i]), nrm = a => { const n = Math.hypot(...a); return a.map(v => v / n); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = nrm(sub(l, p)), r = nrm(x(f, [0, 1, 0])), u = x(r, f), k = 1 / Math.tan(fov * Math.PI / 360);
  return (X, Y, Z) => { const d = sub([X, Y, Z], p), z = dot(d, f); return [.5 + dot(d, r) / z * k / asp / 2, .5 - dot(d, u) / z * k / 2, z]; };
}
export async function createFilm(cv, { onProgress = () => { }, reel = false } = {}) {
  const g = cv.getContext('2d', { alpha: false }), imgs = new Map(), blobs = new Map(), bits = new Map(), S = { pos: [0, 0, 0], look: [0, 0, 0], h: 16.5, over: null, at: { k: 'land', u: 0 } };
  let still_ = false, W = 1, H = 1, dpr = 1, dx = 0, dy = 0, sx = 0, sy = 0, lamps = 0, lit = 0, flash = 0, cells = Array(100).fill(0), rect = { x: 0, y: 0, w: 1, h: 1 }, shown = null, old = null, fade = 1, key = '', dead = false;
  const N = FILM.per * (FILM.acts - 1), name = i => 'f' + String(i).padStart(3, '0');
  const pic = n => { let p = imgs.get(n); if (!p) { p = { im: null }; imgs.set(n, p); const i = new Image(); i.decoding = 'async'; p.ready = new Promise(ok => { i.onload = () => i.decode().catch(() => { }).then(() => { p.im = i; ok(i); }); i.onerror = () => { imgs.delete(n); ok(null); }; }); i.src = DIR + n + '.webp'; } return p; };
  // moving pictures: files are kept packed, and only the ones near the current place are unpacked
  const blob = n => { let b = blobs.get(n); if (!b) { b = { v: null }; b.p = fetch(DIR + n + '.webp').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(v => b.v = v).catch(() => { blobs.delete(n); }); blobs.set(n, b); } return b; };
  const bit = n => { const b = bits.get(n); if (b) { bits.delete(n); bits.set(n, b); return b.v; } const f = blob(n); if (f.v) { const e = { v: null }; bits.set(n, e); createImageBitmap(f.v).then(v => { if (bits.get(n) === e) e.v = v; else v.close(); }).catch(() => bits.delete(n)); if (bits.size > 64) { const [k, o] = bits.entries().next().value; bits.delete(k); o.v?.close(); } } return null; };
  async function loadAll() { const q = []; for (const s of [15, 5, 1]) for (let i = 0; i <= N; i += s) if (!q.includes(i)) q.push(i); const names = q.map(name); names.splice(14, 0, ...Array.from({ length: FILM.loop.storm }, (_, i) => 's' + String(i).padStart(2, '0'))); const work = async () => { while (names.length) await blob(names.shift()).p; }; await Promise.all([1, 2, 3, 4, 5, 6].map(work)); }
  // moving parts: short silent loops of the people and animals, laid exactly over the still picture
  let mv = {}; const loops = new Map(), mvReady = fetch(DIR + 'moving.json').then(r => r.json()).then(j => { mv = j; }).catch(() => { });
  const loop = n => { if (!mv[n]) return null; let l = loops.get(n); if (!l) { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = `${DIR}m-${n}.mp4`; l = { v, r: mv[n], a: 0, c: document.createElement('canvas'), used: 0 }; loops.set(n, l); if (loops.size > 7) { const [k, o] = [...loops].filter(([k]) => k !== n).sort((a, b) => a[1].used - b[1].used)[0]; o.v.pause(); o.v.removeAttribute('src'); o.v.load(); loops.delete(k); } } return l; };
  const live = new Set(); let frame = 0;
  function play(n, R, dt, max = 1) { // R is where the whole picture sits on the screen
    const l = loop(n); if (!l) return; l.used = ++frame; live.add(n); const v = l.v; if (v.paused) { if (l.a === 0 && v.readyState > 1) v.currentTime = 0; v.play().catch(() => { }); } if (v.readyState < 2 || !v.videoWidth) return; l.a = Math.min(max, l.a + dt * 2.4); const [x, y, w, h] = l.r;
    if (w > .99 && h > .99) { put(v, R, l.a); return; } const c = l.c, g2 = c.getContext('2d'); if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; const m = l.m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const q = m.getContext('2d'), F = 22; q.fillStyle = '#000'; q.fillRect(0, 0, m.width, m.height); q.globalCompositeOperation = 'destination-out'; const e = (x0, y0, x1, y1, a, b, w, h) => { const G = q.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, '#000'); G.addColorStop(1, 'transparent'); q.fillStyle = G; q.fillRect(a, b, w, h); }; if (x > .002) e(0, 0, F, 0, 0, 0, F, m.height); if (x + w < .998) e(m.width, 0, m.width - F, 0, m.width - F, 0, F, m.height); if (y > .002) e(0, 0, 0, F, 0, 0, m.width, F); if (y + h < .998) e(0, m.height, 0, m.height - F, 0, m.height - F, m.width, F); }
    g2.globalCompositeOperation = 'copy'; g2.drawImage(v, 0, 0); g2.globalCompositeOperation = 'destination-in'; g2.drawImage(l.m, 0, 0); put(c, { x: R.x + x * R.w, y: R.y + y * R.h, w: w * R.w, h: h * R.h }, l.a);
  }
  const rest = () => { for (const [n, l] of loops) if (!live.has(n)) { l.a = 0; if (!l.v.paused) l.v.pause(); } live.clear(); };
  const vid = document.createElement('video'); vid.muted = true; vid.playsInline = true; vid.preload = reel ? 'auto' : 'none'; if (reel) vid.src = DIR + 'reel.mp4';
  const ask = [pic(name(0)).ready]; if (reel) ask.push(new Promise(ok => { vid.oncanplay = vid.onerror = ok; setTimeout(ok, 4000); vid.load(); }));
  let n = 0; onProgress(.15); await Promise.all(ask.map(p => p.then(() => onProgress(.15 + .85 * ++n / ask.length)))); blob(name(0)); setTimeout(loadAll, reel ? 2500 : 60);

  const cover = (iw, ih, cx = W / 2, cy = H / 2, grow = 1) => { const w = Math.max(2 * Math.max(cx, W - cx), 2 * Math.max(cy, H - cy) * iw / ih) * grow; return { x: cx - w / 2, y: cy - w * ih / iw / 2, w, h: w * ih / iw }; };
  const put = (im, r, a = 1) => { g.globalAlpha = a; g.drawImage(im, r.x, r.y, r.w, r.h); g.globalAlpha = 1; };
  // healthy picture + the flattened picture clipped to the marked squares
  function blend(a, b, pr, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(a, 0, 0, w, h); x.beginPath(); cells.forEach((v, i) => { if (!v) return; const X = i % 10 * 7 - 35, Z = (i / 10 | 0) * 7 - 35; [[X, Z], [X + 7, Z], [X + 7, Z + 7], [X, Z + 7]].forEach(([p, q], k) => { const [u, t] = pr(p, 0, q); x[k ? 'lineTo' : 'moveTo'](u * w, t * h); }); x.closePath(); }); x.clip(); x.drawImage(b, 0, 0, w, h); return c; }
  const hash = () => cells.map(v => v ? 1 : 0).join('');
  const swap = (k, c, quick) => { if (k === key) return; key = k; old = quick ? null : shown; shown = c; fade = old && !still_ ? 0 : 1; };
  const asp = FILM.w / FILM.h, sasp = FILM.sw / FILM.sh, pA4 = projector(FILM.act4, FILM.fov, asp); let story = null, a4 = null;
  const drops = Array.from({ length: 190 }, () => ({ x: Math.random(), y: Math.random(), z: .4 + Math.random() * .6 }));
  function rain(dt, a, hail) { g.save(); g.lineCap = 'round'; for (const d of drops) { const v = d.z * 2.1 * dt; d.y += v; d.x -= v * .13; if (d.y > 1.05) { d.y = -.1; d.x = Math.random() * 1.15; } const L = 26 * d.z + 12; g.strokeStyle = `rgba(205,218,240,${(a * .42 * d.z).toFixed(3)})`; g.lineWidth = 1.5 * d.z; g.beginPath(); g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W + L * .13, d.y * H - L); g.stroke(); } if (hail) { g.fillStyle = 'rgba(240,246,255,.85)'; for (const d of drops) if (d.z > .8) { g.beginPath(); g.arc((d.x * 7 % 1) * W, (d.y * 1.4 % 1) * H, 2.6 * d.z, 0, 7); g.fill(); } } g.restore(); }

  // over the pictures: cloud shadows and road traffic seen from above, fireflies after dark, and the loops themselves
  const HILL = new Set(['village', 'route', 'queue']); let storyKey = null;
  function alive(F, cl, R, dt, T) {
    const pr = projector(FILM.stills[F], FILM.sfov, sasp), at = (x, y, z) => { const [u, v, d] = pr(x, y, z); return d > 0 ? [R.x + u * R.w, R.y + v * R.h, d] : null; };
    if (HILL.has(F) && cl !== 'night') { g.save(); for (let i = 0; i < 4; i++) { const x = ((T * 7 + i * 170) % 680) - 330, z = [-90, 30, -210, 120][i] + Math.sin(i * 3) * 20, p = at(x, 0, z); if (!p) continue; const k = R.h * 1.05 / p[2], G = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 62 * k); G.addColorStop(0, 'rgba(24,26,38,.26)'); G.addColorStop(.6, 'rgba(24,26,38,.15)'); G.addColorStop(1, 'rgba(24,26,38,0)'); g.fillStyle = G; g.setTransform(dpr, 0, 0, dpr * .62, 0, dpr * p[1] * .38); g.fillRect(p[0] - 70 * k, p[1] - 70 * k, 140 * k, 140 * k); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.restore();
      const road = z => -50 - Math.sin(z * .021) * 2.5; for (const [k, sp, len, wd, hue, off] of [[1, 9, 9.5, 2.5, '#b3261c', 0], [-1, 7, 4.2, 1.8, '#e9e4d6', 210], [1, 5.5, 3.4, 1.7, '#d9a21b', 390], [-1, 11, 2.1, .8, '#20242c', 90]]) { const L = 560, q = ((T * sp + off) % L), z = k > 0 ? 210 - q : q - 350, x = road(z) + k * 1.1, dz = len / 2, box = (h, a) => [[-wd / 2, -dz], [wd / 2, -dz], [wd / 2, dz], [-wd / 2, dz]].map(([a1, b1]) => at(x + a1 + a, h, z + b1 + a * .5)); const draw = (P, c) => { if (P.some(v => !v)) return; g.beginPath(); P.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](v[0], v[1])); g.closePath(); g.fillStyle = c; g.fill(); }; draw(box(0, 1.2), 'rgba(20,14,8,.35)'); draw(box(0, 0), 'rgba(20,14,8,.7)'); draw(box(len > 3 ? 2 : 1, 0), hue); }
      for (let i = 0; i < 9; i++) { const a = T * .22 + i * .7 + (i % 3), p = at(20 + Math.cos(a) * (70 + i * 6) + (T * 2 % 40), 60 + i * 2, -30 + Math.sin(a) * 60); if (!p) continue; const f = Math.sin(T * 9 + i * 2) * 3.2, s = R.h / 560; g.strokeStyle = 'rgba(28,24,22,.75)'; g.lineWidth = 1.3 * s; g.beginPath(); g.moveTo(p[0] - 5 * s, p[1] - f * s); g.quadraticCurveTo(p[0] - 2 * s, p[1] - 1.5 * s, p[0], p[1]); g.quadraticCurveTo(p[0] + 2 * s, p[1] - 1.5 * s, p[0] + 5 * s, p[1] - f * s); g.stroke(); } }
    if (cl === 'night') for (let i = 0; i < 26; i++) { const p = at(-30 + (i * 37 % 66) + Math.sin(T * .5 + i) * 1.5, 1.3 + Math.sin(T * .8 + i * 2) * .5, -30 + (i * 23 % 62)); if (!p) continue; const b = Math.max(0, Math.sin(T * 1.7 + i * 1.9)) ** 3; if (b < .03) continue; const r = Math.max(2.5, R.h * .13 / p[2] * 3), G = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); G.addColorStop(0, `rgba(222,255,130,${b * .9})`); G.addColorStop(1, 'rgba(200,255,90,0)'); g.fillStyle = G; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }
    if (!FILM.moving.includes(F)) return; const n = `${F}-${cl === 'dawn' ? 'gold' : cl}`; if (cl === 'dawn' || !mv[n]) return; play(n, R, dt); const l = loops.get(n); if (!l || l.a < .05 || cl === 'night') return; storyKey ??= STORY_; const mine = hash(); if (mine === storyKey) return;
    // this farm was hit differently from the filmed one: put its own squares back, except where somebody is standing
    const diff = []; for (let i = 0; i < 100; i++) if (mine[i] !== storyKey[i] && !BUSY.has(i)) diff.push(i); if (!diff.length) return; g.save(); g.beginPath(); for (const i of diff) { const X = i % 10 * 7 - 35, Z = (i / 10 | 0) * 7 - 35, P = [[X, Z], [X + 7, Z], [X + 7, Z + 7], [X, Z + 7]].map(([a, b]) => at(a, 0, b)); if (P.some(v => !v)) continue; P.forEach((v, k) => g[k ? 'lineTo' : 'moveTo'](v[0], v[1])); g.closePath(); } g.clip(); put(shown, R, l.a); g.restore();
  }
  let STORY_ = null; const BUSY = new Set(); for (const [x, z] of [[3, 22], [5, 21], [7, 20], [9, 20], [-14, 29], [-11, 27], [-13, 26], [-2, 5], [1, 6], [-4, 32]]) for (const [a, b] of [[0, 0], [0, -3], [2, 0], [-2, 0]]) { const i = Math.floor((x + a + 35) / 7), j = Math.floor((z + b + 35) / 7); if (i >= 0 && i < 10 && j >= 0 && j < 10) BUSY.add(j * 10 + i); }
  const api = {
    film: true, S, light: () => light(S.h), quality() { }, pointer() { }, ground: () => null, torch() { }, fovNow: () => FILM.sfov,
    resize(w, h) { W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = w * dpr; cv.height = h * dpr; }, center(a, b) { dx = a; dy = b; }, shift(a, b) { sx = a; sy = b; },
    setDamage(c) { cells = [...c]; story ??= hash(); STORY_ ??= story; }, diyas(n) { lamps = n; if (!n) lit = 0; }, strike() { flash = 1; },
    reelPlay() { vid.currentTime = 0; vid.play().catch(() => { dead = true; }); }, reelStop() { vid.pause(); }, reelTime: () => vid.readyState > 1 && (vid.currentTime > 0 || vid.ended) ? (vid.ended ? vid.duration + (performance.now() - (api.end ??= performance.now())) / 1000 : vid.currentTime) : null,
    render(T, dt, calm) { still_ = calm;
      const E = Object.assign(light(S.h), S.over || {}), at = S.at; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high'; flash = Math.max(0, flash - dt * (flash > .55 ? 5 : 2.2)); const par = () => { const r = cover(FILM.w, FILM.h, W / 2, H / 2, calm ? 1 : 1.025); r.x -= sx * r.w * .02; r.y -= sy * r.h * .02; return r; };
      if (at.k === 'reel') { if (vid.readyState > 1) put(vid, cover(FILM.w, FILM.h)); else pic(name(0)).im && put(pic(name(0)).im, cover(FILM.w, FILM.h)); return E; }
      if (at.k === 'land') {
        const u = at.u, i = clamp(Math.round(u * FILM.per), 0, N), r = par(); let im = null;
        const lp = !calm && Math.abs(u - 2) < .004 ? ['s', FILM.loop.storm] : null; if (lp) { const m = lp[1], c = T * 15 | 0, z = c % m; im = bit(lp[0] + String(z).padStart(2, '0')); bit(lp[0] + String((z + 1) % m).padStart(2, '0')); }
        if (!im && Math.abs(u - 3) < .004 && hash() !== story) { const a = pic('a4H'), b = pic('a4L'); if (a.im && b.im) { if (a4?.k !== hash()) a4 = { k: hash(), c: blend(a.im, b.im, pA4, FILM.w, FILM.h) }; im = a4.c; } }
        for (let k = -8; k <= 8; k++) bit(name(clamp(i + k, 0, N))); for (let k = 0; k < 40 && !im; k++) im = (i - k >= 0 && bits.get(name(i - k))?.v) || (i + k <= N && bits.get(name(i + k))?.v) || null; im ||= api.last || pic(name(0)).im; if (im) { api.last = im instanceof ImageBitmap ? null : im; put(im, r); }
        const ui = Math.round(u), same = hash() === story; if (!calm && ui !== 2 && (ui !== 3 || same)) { if (Math.abs(u - ui) < .004) play(ui ? 'act' + ui : 'hero', r, dt); else { const l = loops.get(ui ? 'act' + ui : 'hero'); if (l && l.a > 0 && Math.abs(u - ui) < .06) { l.a = Math.max(0, l.a - dt * 6); live.add(ui ? 'act' + ui : 'hero'); } loop(ui ? 'act' + ui : 'hero'); } }
      } else if (at.k === 'sign') { const a = pic('sign0').im, b = pic('sign1').im, r = par(); lit += (lamps / 14 - lit) * Math.min(1, dt * 5); if (a) put(a, r); if (b && lit > .01) put(b, r, lit * (.95 + .05 * Math.sin(T * 9))); }
      else {
        const c = cls(((S.h % 24) + 24) % 24), nm = at.n, cx = W / 2 + dx, cy = H / 2 + dy;
        if (nm === 'count') { // straight down, so metres map to pixels directly and every square sits exactly on its wheat
          const a = pic('countH').im, b = pic('countL').im, C = FILM.count, k = 'count' + hash(), w = C.m * at.ppm; if (a && b && key !== k) swap(k, blend(a, b, (X, Y, Z) => [.5 + X / C.m, .5 + Z / C.m * C.w / C.h], C.w, C.h), key.startsWith('count')); rect = { x: cx - w / 2, y: cy - w * C.h / C.w / 2, w, h: w * C.h / C.w };
          g.fillStyle = '#4a4130'; g.fillRect(0, 0, W, H); if (shown && key.startsWith('count')) put(shown, rect); return E;
        }
        const one = FILM.single.includes(nm), F = FILM.stills[nm] ? nm : 'today', cl = c === 'night' || S.replay || !FILM.moving.includes(F) || calm ? c : mv[`${F}-${c}`] ? c : mv[`${F}-gold`] ? 'gold' : mv[`${F}-day`] ? 'day' : c, /* prefer the light in which people have been filmed */ a = pic(`${F}-${cl}${one ? '' : 'H'}`), b = one ? a : pic(`${F}-${cl}L`), k = F + cl + (one ? '' : E.flat > .5 ? hash() : 'up'); if (a.im && b.im && k !== key) swap(k, one || !E.flat || E.flat < .5 ? a.im : blend(a.im, b.im, projector(FILM.stills[F], FILM.sfov, sasp), FILM.sw, FILM.sh));
        fade = Math.min(1, fade + dt * 1.8); const [ox, oy] = W < 900 || cx < W * .56 ? [0, 0] : FILM.nudge[F] || [0, 0]; rect = cover(FILM.sw, FILM.sh, cx + ox * W, cy + oy * H, calm ? 1 : 1.02 + .02 * Math.sin(T * .13)); if (old && fade < 1) put(old, rect); if (shown) { put(shown, rect, fade); if (!calm && !S.replay && fade > .5) alive(F, cl, rect, dt, T); } else { g.fillStyle = '#b99a63'; g.fillRect(0, 0, W, H); }
        rect.F = F; if (E.storm > .3) { g.fillStyle = `rgba(16,20,32,${Math.min(E.night > .5 ? .2 : .5, (E.storm - .3) * .7)})`; g.fillRect(0, 0, W, H); } if (E.storm > .45 && !calm) rain(dt, E.storm, E.hail);
      }
      rest(); if (flash > .02) { g.fillStyle = `rgba(214,226,255,${(flash * .34).toFixed(3)})`; g.fillRect(0, 0, W, H); } return E;
    },
    project(x, y, z) { const F = FILM.stills[rect.F] || FILM.stills.today, [u, v, d] = projector(F, FILM.sfov, sasp)(x, y, z); return { x: rect.x + u * rect.w, y: rect.y + v * rect.h, on: d > 0 && u > 0 && u < 1 && v > 0 && v < 1 }; }
  };
  return api;
}
