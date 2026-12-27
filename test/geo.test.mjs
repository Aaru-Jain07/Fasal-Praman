// The village lists: every state and district opens, and every place sits inside its own part of India.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync as rd, readdirSync as ls } from 'node:fs';
import { STATES } from '../public/js/state.js'; const J = u => JSON.parse(rd('public/geo/' + u + '.json', 'utf8'));
test('36 states, 785 districts and their villages all open', () => {
  let d = 0, v = 0; assert.equal(STATES.length, 36);
  for (const [s, n] of STATES) { const D = J(s).d; assert.equal(ls('public/geo/' + s).length, D.length, n); D.forEach(([name, la, lo, c, p], i) => { d++; assert.ok(name && p.length && la > 6 && la < 37.5 && lo > 68 && lo < 97.6, n + ' ' + name); const { o, b } = J(s + '/' + i); let m = 0; for (const [t, x] of Object.entries(b)) { assert.ok(t); for (const q of x.split(';')) { const [w, a, e] = q.split(','); m++; if (!(w.length > 1 && Math.abs(a) < 5000 && Math.abs(e) < 5000)) assert.fail(`${n} ${name} ${q}`); } } assert.equal(m, c, name); assert.deepEqual(o, [la, lo]); v += m; }); }
  assert.equal(d, 785); assert.ok(v > 1e6, v);
});
