// Real-world logic for farmers and officers. Pure functions, no network, all covered by tests.
export const km = (a, b) => { const R = 6371, r = Math.PI / 180, dy = (b[0] - a[0]) * r, dx = (b[1] - a[1]) * r, q = Math.sin(dy / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dx / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); };

/* hail risk for one forecast hour. Our own simple rule, shown to the user as such. Codes are WMO weather codes. */
export function hailRisk(h) { // {code, cape, mm, gust}
  if (h.code === 96 || h.code === 99) return { s: 2, why: 'r_code' };
  if (h.code === 95 && (h.cape || 0) >= 1500) return { s: 2, why: 'r_cape' };
  if (h.code === 95 || ((h.cape || 0) >= 1200 && (h.mm || 0) >= 2)) return { s: 1, why: 'r_storm' };
  if ((h.gust || 0) >= 55 && (h.mm || 0) >= 5) return { s: 1, why: 'r_gust' };
  return { s: 0, why: 'r_none' };
}
export function daily(hours) { const m = new Map(); for (const h of hours) { const d = new Date(h.t), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (!m.has(k)) m.set(k, { k, t: h.t, mm: 0, gust: 0, s: 0, why: 'r_none', at: null, max: -99, min: 99, hours: [] }); const x = m.get(k), r = hailRisk(h); x.mm += h.mm || 0; x.gust = Math.max(x.gust, h.gust || 0); if (h.temp != null) { x.max = Math.max(x.max, h.temp); x.min = Math.min(x.min, h.temp); } if (r.s > x.s) Object.assign(x, { s: r.s, why: r.why, at: h.t }); x.hours.push(h); } return [...m.values()]; }

/* neighbours: do other farms nearby tell the same story? */
const SKY = { hail: 'storm', rain: 'storm', cloudburst: 'storm', flood: 'storm', fire: 'fire', landslide: 'storm', animal: 'animal' };
export function witness(r, all, maxKm = 5, maxH = 3) { const near = all.filter(o => o.id !== r.id && o.gps && r.gps && o.event && r.event && SKY[o.cause] === SKY[r.cause] && km(o.gps, r.gps) <= maxKm && Math.abs(o.event - r.event) <= maxH * 36e5); return { n: near.length, ids: near.map(o => o.id), s: near.length >= 3 ? 'strong' : near.length ? 'some' : 'alone' }; }

/* who to visit first, with the reasons on show */
export function priority({ left = 72, pct = 0, acres = 0, sealed = false }) { const u = Math.round(50 * (1 - Math.min(72, Math.max(0, left)) / 72)), d = Math.round(30 * pct / 100), a = Math.round(15 * Math.min(5, acres) / 5), s = sealed ? 5 : 0; return { score: u + d + a + s, parts: [['pr_time', u], ['pr_dmg', d], ['pr_area', a], ['pr_seal', s]] }; }

/* visit order: nearest neighbour, then 2-opt swaps until nothing improves */
export function route(start, stops) {
  if (!stops.length) return { order: [], km: 0 }; const pts = [start, ...stops.map(s => s.gps)], D = pts.map(a => pts.map(b => km(a, b))), o = [0], left = new Set(stops.map((_, i) => i + 1));
  while (left.size) { const c = o.at(-1); let b = null; for (const i of left) if (b === null || D[c][i] < D[c][b]) b = i; o.push(b); left.delete(b); }
  const len = p => p.reduce((s, x, i) => i ? s + D[p[i - 1]][x] : 0, 0); let best = len(o), go = true; while (go) { go = false; for (let i = 1; i < o.length - 1; i++) for (let j = i + 1; j < o.length; j++) { const n = [...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)], l = len(n); if (l < best - 1e-9) { o.splice(0, o.length, ...n); best = l; go = true; } } }
  return { order: o.slice(1).map(i => stops[i - 1]), km: best, legs: o.slice(1).map((x, i) => D[o[i]][x]) };
}
export const mapsLink = (start, order) => { const f = p => p.map(x => x.toFixed(5)).join(','), l = order.slice(0, 10); return `https://www.google.com/maps/dir/?api=1&origin=${f(start)}&destination=${f(l.at(-1).gps)}${l.length > 1 ? `&waypoints=${l.slice(0, -1).map(s => f(s.gps)).join('%7C')}` : ''}&travelmode=driving`; };

/* what the loss is worth to the farmer, next to what relief may pay */
export const lossValue = (acres, pct, quintalPerAcre, rupeePerQuintal) => Math.round(acres * pct / 100 * quintalPerAcre * rupeePerQuintal);
/* officer and farmer counts agree when they are within 10 points */
export const agree = (a, b) => ({ diff: Math.abs(a - b), ok: Math.abs(a - b) <= 10, same33: (a > 33) === (b > 33) });

/* reminders for any calendar app */
export function ics(event, title, now = Date.now()) { const f = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ''), e = s => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'), end = event + 72 * 36e5; return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fasal Praman//EN', 'BEGIN:VEVENT', `UID:${event}@fasal-praman`, `DTSTAMP:${f(now)}`, `DTSTART:${f(end - 36e5)}`, `DTEND:${f(end)}`, `SUMMARY:${e(title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT24H', `DESCRIPTION:${e(title)}`, 'END:VALARM', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT6H', `DESCRIPTION:${e(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); }
export const csv = rows => '\ufeff' + rows.map(r => r.map(c => { let s = String(c ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');

/* ---------- proof card: signed on the farmer's phone, checkable by anyone with the QR code ---------- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), AL = { name: 'ECDSA', namedCurve: 'P-256' }, SG = { name: 'ECDSA', hash: 'SHA-256' };
export const newKey = (ex = false) => crypto.subtle.generateKey(AL, ex, ['sign', 'verify']);
export const cellsHex = c => { let o = ''; for (let i = 0; i < 100; i += 4) o += (c[i] * 8 + c[i + 1] * 4 + c[i + 2] * 2 + c[i + 3] * 1).toString(16); return o; };
export const hexCells = h => [...h].flatMap(x => { const v = parseInt(x, 16); return [v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1]; });
export async function signCard(data, key) { const body = new TextEncoder().encode(JSON.stringify(data)), pub = await crypto.subtle.exportKey('raw', key.publicKey), sig = await crypto.subtle.sign(SG, key.privateKey, body); return `${b64(body)}.${b64(pub)}.${b64(sig)}`; }
export async function readCard(s) { try { const [b, p, g] = s.split('.').map(un), k = await crypto.subtle.importKey('raw', p, AL, false, ['verify']), ok = await crypto.subtle.verify(SG, k, g, b), id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', p))].slice(0, 4).map(x => x.toString(16).padStart(2, '0')).join(''); return { ok, key: id, data: JSON.parse(new TextDecoder().decode(b)) }; } catch (e) { return { ok: false, data: null }; } }

/* how strong is this report? Six parts, each with its own points, so the farmer sees what still helps */
export function strength({ facts = 0, count = 0, photos = 0, weather = null, sealed = false, docket = false }) { const p = [['facts', Math.round(facts / 5 * 25), 25, 1], ['count', count > 0 ? 15 : 0, 15, 2], ['photos', Math.round(photos / 4 * 25), 25, 3], ['weather', weather === 'hail' || weather === 'storm' ? 10 : weather ? 4 : 0, 10, 3], ['seal', sealed ? 15 : 0, 15, 3], ['docket', docket ? 10 : 0, 10, 5]]; return { score: p.reduce((s, x) => s + x[1], 0), parts: p }; }
