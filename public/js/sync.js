// Sends one report between two phones. Everything is locked with the code before it leaves the phone (AES-256-GCM),
// and the server is only told a number made from the code, never the code itself.
const AB = '23456789ABCDEFGHJKMNPQRSTVWXYZ', enc = new TextEncoder(), dec = new TextDecoder(), hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
export const newCode = () => { let s = ''; while (s.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 256 - 256 % AB.length && s.length < 12) s += AB[x % AB.length]; return s; };
export const tidy = s => { const x = (String(s).match(/#s-([\w-]+)/) || [, String(s)])[1].toUpperCase().replace(/[\s-]/g, ''); return x.length === 12 && [...x].every(c => AB.includes(c)) ? x : null; };
export const show = c => c.match(/.{4}/g).join('-');
export const token = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const memo = new Map();
export const open = code => { if (!memo.has(code)) memo.set(code, (async () => { const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('fasal-praman-sync-1'), iterations: 150000 }, k, 384)); return { id: hex(b.slice(0, 16)), key: await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) }; })()); return memo.get(code); };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// the part's name and number are locked in too, so one part can not be passed off as another
const tag = (slot, v) => enc.encode(slot + ':' + v);
export async function lock(key, slot, v, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: tag(slot, v) }, key, enc.encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return b64(u); }
export async function unlock(key, slot, v, box) { const u = un64(box); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: tag(slot, v) }, key, u.slice(12)))); }
async function call(q, o) { const r = await fetch('/api/sync' + q, { cache: 'no-store', signal: AbortSignal.timeout(20000), ...(o ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) } : {}) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || r.status), { status: r.status, v: j.v }); return j; }
let up = null; export const ready = () => up === true;
export async function check() { try { up = (await call('')).on === true; } catch (e) { up ??= null; } return up === true; }
export async function push(code, tk, slot, v, o) { const { id, key } = await open(code); return call('', { id, token: tk, slot, v, box: await lock(key, slot, v, o) }); }
export async function pull(code, have) { const { id, key } = await open(code), j = await call(`?id=${id}&` + new URLSearchParams(have)), o = { v: j.v }; for (const [s, b] of Object.entries(j.box)) o[s] = await unlock(key, s, j.v[s], b); return o; }
export const remove = async (code, tk) => { const { id } = await open(code); return call('', { id, token: tk, slot: 'f', del: true }); };

/* ---------- what each side sends, and how the two parts are joined ---------- */
const FK = ['farmer', 'village', 'gps', 'sc', 'state', 'insured', 'created', 'event', 'text', 'facts', 'cells', 'chain', 'wx', 'docket', 'money', 'more', 'helper', 'nb', 'okd', 'demo', 'panp', 'recount', 'ua', 'own'], OK_ = ['inspect', 'visited', 'note', 'visitOn', 'chk', 'och', 'again'];
// the pictures themselves travel in their own slot; here only what is known about them
const bare = p => { if (!p) return null; const { src, org, ...m } = p; return m; };
const pick = (r, K) => Object.fromEntries(K.filter(k => r[k] !== undefined && r[k] !== null).map(k => [k, r[k]]));
// steps this side marked itself, without the ones that came from the other phone
const ownTrack = r => Object.fromEntries(Object.entries(r.track || {}).filter(([k, v]) => r.peer?.[k] !== v));
export const part = (r, side) => side === 'f' ? { ...pick(r, FK), ...(r.id ? { rid: r.id } : {}), ...(r.extra ? { extra: Object.fromEntries(Object.entries(r.extra).map(([k, p]) => [k, bare(p)])) } : {}), ...(r.before ? { before: bare(r.before) } : {}), track: ownTrack(r), photos: r.photos.map(bare) } : { ...pick(r, OK_), track: ownTrack(r), opened: r.room.opened };
export function join(r, side, o) { // side = whose part arrived
  if (side === 'o' && o.inspect && o.inspect.at !== r.inspect?.at) { delete r.panp; delete r.recount; } // a new count by the officer answers the old question
  const own = ownTrack(r), K = side === 'f' ? FK : OK_; for (const k of K) if (k !== 'chain') { if (o[k] === undefined) delete r[k]; else r[k] = o[k]; }
  if (side === 'f') { const X = r.extra || {}, B = r.before; r.rid = o.rid; r.extra = o.extra && Object.fromEntries(Object.entries(o.extra).map(([k, p]) => [k, X[k]?.sha === p.sha ? { ...p, src: X[k].src } : p])); r.before = o.before && (B?.sha === o.before.sha ? { ...o.before, src: B.src } : o.before); if (!r.extra) delete r.extra; if (!r.before) delete r.before; }
  r.peer = o.track || {}; r.track = { ...r.peer, ...own }; for (const k in r.peer) if (own[k]) r.track[k] = Math.min(own[k], r.peer[k]); if (side === 'o') r.room.seen = o.opened || r.room.seen; return r;
}
// slot p: 0 to 3 the sealed photos, 4 to 7 photos taken again, 8 the healthy crop. pics gives the list, and place puts arrived pictures back
export const pics = r => { const a = r.photos.map(p => p?.org || p?.src || null); if (r.extra || r.before) { for (let i = 0; i < 4; i++) a[4 + i] = r.extra?.[i]?.src || null; a[8] = r.before?.src || null; } return a; };
export const picsKey = r => [0, 1, 2, 3].map(i => r.extra?.[i]?.sha || '').join() + '|' + (r.before?.sha || '');
// a sealed record may grow, but the steps already there must stay the same
export const grows = (a, b) => b.length >= a.length && a.every((c, i) => c.hash === b[i].hash);
