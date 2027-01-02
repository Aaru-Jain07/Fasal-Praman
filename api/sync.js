// Carries a sealed report between the farmer's phone and the officer's desk. The phones lock the data before sending,
// so this server only ever holds unreadable text. Three parts per report: f (farmer), o (officer), p (photos).
// The first phone to write a part owns it. Nobody else can change that part, and an older copy can never replace a newer one.
import { createHash } from 'node:crypto';
const KEEP = 60 * 86400, MAX = { f: 120_000, o: 60_000, p: 4_000_000 }, sha = s => createHash('sha256').update(s).digest('hex');

// Upstash Redis over plain HTTPS: pipeline([['HGET', …], …]) -> results in order
export function upstash(env = process.env) {
  // Vercel may put a prefix of its own before these names, and the address and the key must come from the same database
  const all = Object.keys(env), hit = [['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'], ['KV_REST_API_URL', 'KV_REST_API_TOKEN']].flatMap(([x, y]) => all.filter(n => n === x || n.endsWith('_' + x)).map(n => [env[n], env[n.slice(0, -x.length) + y]])).find(([x, y]) => x && y); if (!hit) return null; const [u, k] = hit.map(x => x.trim());
  return async cmds => { const r = await fetch(u.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds), signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error('store ' + r.status); return (await r.json()).map(x => { if (x.error) throw new Error('store'); return x.result; }); };
}
async function body(req) { if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body; let s = '', n = 0; for await (const c of req) { n += c.length; if (n > 4_400_000) throw new RangeError('big'); s += c; } return JSON.parse(s); }

export const make = getStore => async function handler(req, res) {
  const out = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
  const db = getStore(); if (!db) return out(200, { on: false });
  const q = new URL(req.url, 'http://x').searchParams, good = id => /^[0-9a-f]{32}$/.test(id || '');
  try {
    if (req.method === 'GET' && !q.get('id')) return out(200, { on: true });
    // at most 90 calls a minute from one address
    const ip = sha(String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim()).slice(0, 16), rl = `fp:rl:${ip}:${Math.floor(Date.now() / 6e4)}`, [n] = await db([['INCR', rl], ['EXPIRE', rl, 90]]); if (n > 90) return out(429, { error: 'slow' });
    if (req.method === 'GET') {
      const id = q.get('id'); if (!good(id)) return out(400, { error: 'id' }); const k = 'fp:s:' + id, [[fv, ov, pv]] = await db([['HMGET', k, 'fv', 'ov', 'pv']]); if (!fv) return out(404, { error: 'none' });
      const v = { f: +fv || 0, o: +ov || 0, p: +pv || 0 }, want = ['f', 'o', 'p'].filter(s => q.has(s) && v[s] > (+q.get(s) || 0)), got = want.length ? (await db([['HMGET', k, ...want]]))[0] : [];
      return out(200, { v, box: Object.fromEntries(want.map((s, i) => [s, got[i]])) });
    }
    if (req.method !== 'POST') return out(405, { error: 'method' });
    const b = await body(req), k = 'fp:s:' + b?.id; if (!good(b?.id) || !/^[0-9a-f]{32}$/.test(b.token || '') || !MAX[b.slot]) return out(400, { error: 'bad' });
    const own = b.slot === 'o' ? 'ot' : 'ft', me = sha(b.token);
    if (b.slot === 'o' || b.del) { const [e] = await db([['HGET', k, 'fv']]); if (!e) return out(404, { error: 'none' }); }
    if (b.del) { const [o] = await db([['HGET', k, 'ft']]); if (o !== me) return out(403, { error: 'owner' }); await db([['DEL', k]]); return out(200, { ok: true }); }
    if (typeof b.box !== 'string' || b.box.length > MAX[b.slot] || !/^[A-Za-z0-9+/=]+$/.test(b.box) || !Number.isSafeInteger(b.v) || b.v < 1) return out(400, { error: 'bad' });
    const [, o, old] = await db([['HSETNX', k, own, me], ['HGET', k, own], ['HGET', k, b.slot + 'v'], ['EXPIRE', k, KEEP]]); if (o !== me) return out(403, { error: 'owner' });
    if (b.v <= (+old || 0)) return out(409, { error: 'old', v: +old });
    await db([['HSET', k, b.slot, b.box, b.slot + 'v', String(b.v)], ['EXPIRE', k, KEEP]]); return out(200, { ok: true, v: b.v });
  } catch (e) { return out(e instanceof RangeError ? 413 : e instanceof SyntaxError ? 400 : 502, { error: e instanceof RangeError ? 'big' : 'store' }); }
};
export default make(() => upstash());
