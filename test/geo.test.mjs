// The village lists: every state and district opens, and every place sits inside its own part of India.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync as rd, readdirSync as ls } from 'node:fs';
import { STATES } from '../public/js/state.js'; const J = u => JSON.parse(rd('public/geo/' + u + '.json', 'utf8'));
test('36 states, 785 districts and their villages all open', () => {
  let d = 0, v = 0; assert.equal(STATES.length, 36);
  for (const [s, n] of STATES) { const D = J(s).d; assert.equal(ls('public/geo/' + s).length, D.length, n); D.forEach(([name, la, lo, c, p], i) => { d++; assert.ok(name && p.length && la > 6 && la < 37.5 && lo > 68 && lo < 97.6, n + ' ' + name); const { o, b } = J(s + '/' + i); let m = 0; for (const [t, x] of Object.entries(b)) { assert.ok(t); for (const q of x.split(';')) { const [w, a, e] = q.split(','); m++; if (!(w.length > 1 && Math.abs(a) < 5000 && Math.abs(e) < 5000)) assert.fail(`${n} ${name} ${q}`); } } assert.equal(m, c, name); assert.deepEqual(o, [la, lo]); v += m; }); }
  assert.equal(d, 785); assert.ok(v > 1e6, v);
});
test('a point is placed in the right state, border villages too', async () => {
  const real = globalThis.fetch; globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(rd(new URL(u), 'utf8')) }); const { stateAt } = await import('../public/js/state.js');
  for (const [g, s] of [[[20.2, 73.83], 'maharashtra'], [[30.9, 75.85], 'punjab'], [[15.5, 73.83], 'goa'], [[28.61, 77.21], 'delhi'], [[13.08, 80.27], 'tamilnadu'], [[26.14, 91.74], 'assam'], [[21.17, 72.83], 'gujarat'], [[10, 60], null]]) assert.equal(await stateAt(g), s, s);
  let n = 0, bad = 0; for (const s of ['maharashtra', 'goa', 'telangana', 'punjab']) { const D = J(s).d; for (let i = 0; i < D.length; i += 3) { const { o, b } = J(s + '/' + i), q = Object.values(b)[0]?.split(';')[0].split(','); if (!q) continue; n++; if (await stateAt([o[0] + q[1] / 1000, o[1] + q[2] / 1000]) !== s) bad++; } } assert.ok(bad / n < .06, `${bad} of ${n}`); globalThis.fetch = real;
});
test('insurance is open only where the ministry lists the scheme', async () => {
  const { scheme } = await import('../public/js/state.js'), E = await import('../public/js/engine.js'); assert.equal(STATES.filter(s => scheme(s[0]) === 'yes').length, 24); assert.deepEqual(STATES.filter(s => scheme(s[0]) === 'no').map(s => s[1]), ['Punjab']);
  const d = sc => E.doors({ state: sc === 'maharashtra' ? 'mh' : 'other', scheme: scheme(sc), cause: 'hail', pct: 46, acres: 1.2, hours: 5 }); assert.equal(d('punjab').ins.s, 'closed'); assert.equal(d('punjab').best, 'relief'); assert.equal(d('gujarat').ins.s, 'check'); assert.equal(d('rajasthan').ins.s, 'open'); assert.equal(d('maharashtra').best, 'relief');
});
