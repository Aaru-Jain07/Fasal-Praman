// One hour in, the whole light out. Shared by the live 3D and the pre-rendered film.
const lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- the day: hour -> light (26.2 = 02:12 next morning) ---------- */
const DAY = [
  { h: 16.5, top: [.10, .24, .56], hor: [.80, .52, .27], sun: [4.8, 2.9, 1.4], el: .155, az: -2.72, storm: .06, night: 0, hail: 0, wet: 0, exp: 1 },
  { h: 18.6, top: [.10, .125, .20], hor: [.46, .27, .19], sun: [2.3, 1.05, .5], el: .035, az: -2.6, storm: .66, night: .12, hail: 0, wet: 0, exp: 1.55 },
  { h: 20.6, top: [.030, .038, .066], hor: [.10, .09, .115], sun: [.16, .20, .32], el: .8, az: 1.0, storm: .85, night: .85, hail: 0, wet: .1, exp: 1.7 },
  { h: 24.6, top: [.022, .028, .046], hor: [.062, .072, .10], sun: [.20, .25, .40], el: .8, az: 1.0, storm: 1, night: 1, hail: .3, wet: .6, exp: 3.6 },
  { h: 26.2, top: [.022, .028, .046], hor: [.066, .076, .105], sun: [.22, .27, .42], el: .8, az: 1.0, storm: 1, night: 1, hail: 1, wet: 1, exp: 4.2 },
  { h: 27.6, top: [.020, .028, .050], hor: [.060, .070, .10], sun: [.24, .30, .46], el: .8, az: 1.0, storm: .55, night: 1, hail: 0, wet: 1, exp: 2.7 },
  { h: 29.6, top: [.13, .18, .32], hor: [.62, .40, .36], sun: [.7, .40, .32], el: .03, az: .55, storm: .30, night: .30, hail: 0, wet: 1, exp: 1.35 },
  { h: 30.4, top: [.13, .27, .55], hor: [.76, .53, .38], sun: [3.4, 2.1, 1.3], el: .17, az: .6, storm: .16, night: 0, hail: 0, wet: .85, exp: 1.3 },
  { h: 33.5, top: [.075, .22, .56], hor: [.50, .60, .70], sun: [4.6, 4.0, 3.2], el: .62, az: .8, storm: .05, night: 0, hail: 0, wet: .3, exp: 1.12 }];
export function light(h) {
  let i = 0; while (i < DAY.length - 2 && h > DAY[i + 1].h) i++;
  const a = DAY[i], b = DAY[i + 1], f = sst(a.h, b.h, h), m = k => a[k].map((v, j) => lerp(v, b[k][j], f)), n = k => lerp(a[k], b[k], f);
  const el = n('el'), az = n('az');
  return { top: m('top'), hor: m('hor'), sun: m('sun'), dir: [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], storm: n('storm'), night: n('night'), hail: n('hail'), wet: n('wet'), exp: n('exp'), flat: sst(24.8, 26.9, h), ice: sst(25.6, 26.6, h) * (1 - sst(30.6, 32.4, h)) };
}
