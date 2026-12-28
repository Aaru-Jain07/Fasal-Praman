// The link between the farmer's phone and the officer's desk: locking, ownership, order and joining.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
import { make, upstash } from '../api/sync.js'; import * as Y from '../public/js/sync.js'; import * as E from '../public/js/engine.js'; import { fakeStore } from './store.mjs';
const st = fakeStore(), srv = http.createServer(make(() => st.run)); await new Promise(r => srv.listen(0, r)); test.after(() => srv.close());
const base = `http://localhost:${srv.address().port}`, real = globalThis.fetch; globalThis.fetch = (u, o) => real(String(u).startsWith('/') ? base + u : u, o);
const bad = (p, s) => assert.rejects(p, e => e.status === s);
test('a report goes to the officer and his count comes back, and the server only sees locked text', async () => {
  const c = Y.newCode(), f = Y.token(), o = Y.token(); assert.equal(c.length, 12); await Y.push(c, f, 'f', 1, { farmer: 'Ramesh Patil', cells: [1, 0] });
  const a = await Y.pull(c, { f: 0 }); assert.equal(a.f.farmer, 'Ramesh Patil'); await Y.push(c, o, 'o', 1, { inspect: { pct: 41 } }); assert.equal((await Y.pull(c, { o: 0 })).o.inspect.pct, 41);
  assert.deepEqual((await Y.pull(c, { o: 1 })).o, undefined); const raw = JSON.stringify([...st.data.entries()].map(([k, v]) => [k, v instanceof Map ? [...v] : v])); assert.ok(!raw.includes('Ramesh') && !raw.includes(c) && !raw.includes(f));
});
test('nobody else can change a part, and an old copy never replaces a new one', async () => {
  const c = Y.newCode(), f = Y.token(); await bad(Y.push(c, Y.token(), 'o', 1, {}), 404); await Y.push(c, f, 'f', 2, { a: 2 }); await bad(Y.push(c, Y.token(), 'f', 3, { a: 9 }), 403); await bad(Y.push(c, f, 'f', 2, { a: 1 }), 409); await bad(Y.push(c, Y.token(), 'p', 1, []), 403);
  assert.equal((await Y.pull(c, { f: 0 })).f.a, 2); await bad(Y.remove(c, Y.token()), 403); await Y.remove(c, f); await bad(Y.pull(c, { f: 0 }), 404);
});
test('a wrong code finds nothing, and moved or edited text does not open', async () => {
  const c = Y.newCode(), { key } = await Y.open(c), b = await Y.lock(key, 'f', 1, { a: 1 }); await assert.rejects(Y.unlock(key, 'o', 1, b)); await assert.rejects(Y.unlock(key, 'f', 2, b)); await assert.rejects(Y.unlock(key, 'f', 1, 'AAAA' + b.slice(4))); await bad(Y.pull(Y.newCode(), { f: 0 }), 404);
  assert.equal(Y.tidy(' ' + Y.show(c).toLowerCase() + ' '), c); assert.equal(Y.tidy('https://x.app/#s-' + c), c); assert.equal(Y.tidy('hello'), null);
});
test('bad calls are refused, and without a database it says so', async () => {
  const g = (q, o) => real(base + '/api/sync' + q, o), post = b => g('', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }); assert.equal((await g('?id=zz')).status, 400); assert.equal((await post('{')).status, 400); assert.equal((await post({ id: 'a'.repeat(32), token: 'b'.repeat(32), slot: 'x', v: 1, box: 'AA' })).status, 400); assert.equal((await post({ id: 'a'.repeat(32), token: 'b'.repeat(32), slot: 'f', v: 1, box: 'A'.repeat(130000) })).status, 400);
  assert.equal(upstash({}), null); let body; await make(() => null)({ method: 'GET', url: '/api/sync', headers: {} }, { setHeader() { }, end: s => { body = JSON.parse(s); } }); assert.deepEqual(body, { on: false });
});
test('joining keeps both sides: steps are added together and the sealed chain can only grow', async () => {
  const chain = await E.link(await E.link([], 'facts', { a: 1 }), 'damage', { cells: '1' }), r = { farmer: 'R', chain, photos: [], track: { told: 100 }, room: {}, recount: 5 };
  Y.join(r, 'o', { inspect: { pct: 40, at: 9 }, track: { pan: 200 }, opened: 7 }); assert.deepEqual(r.track, { told: 100, pan: 200 }); assert.equal(r.recount, undefined); assert.equal(r.room.seen, 7); assert.deepEqual(Y.part(r, 'f').track, { told: 100 });
  Y.join(r, 'o', { inspect: { pct: 40, at: 9 }, track: {} }); assert.deepEqual(r.track, { told: 100 }); const more = await E.link(chain, 'docket', { no: 'X' }); assert.ok(Y.grows(chain, more)); assert.ok(!Y.grows(more, chain)); assert.ok(!Y.grows(chain, await E.link(await E.link([], 'facts', { a: 2 }), 'damage', { cells: '1' })));
});
