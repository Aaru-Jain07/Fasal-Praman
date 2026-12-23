// Keeps the README true: its numbers, pictures and file list are checked against the project on every push.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync as rd, existsSync, readdirSync } from 'node:fs';
import * as E from '../public/js/engine.js'; const R = rd('README.md', 'utf8'), n = (re, w) => { const m = R.match(re); assert.ok(m, 'README no longer says: ' + w); return +m[1]; };
test('README matches the project', () => {
  const count = readdirSync('test').filter(f => f.endsWith('.mjs')).reduce((s, f) => s + (rd('test/' + f, 'utf8').match(/^test\(/gm) || []).length, 0);
  assert.equal(n(/rule%20tests-(\d+)/, 'rule tests badge'), count); assert.equal(n(/npm test\s+# (\d+) tests/, 'npm test count'), count);
  const b = E.runBench(); assert.equal(n(/reading test is (\d+) sentences/, 'reading test'), b.rows.length); assert.equal(n(/(\d+) of \d+ facts found/, 'facts found'), b.right); assert.equal(b.extra, 0);
  assert.equal(n(/for (\d+) crops/, 'crops'), Object.keys(E.CROPS).length); assert.equal(n(/crops and (\d+) causes/, 'causes'), Object.keys(E.CAUSES).length); assert.ok(R.includes(E.CHECKED.replace('Dec', 'December')));
  for (const v of Object.values(E.RATES)) assert.ok(R.includes('₹' + v.toLocaleString('en-IN')), 'relief rate ' + v);
  for (const [, f] of R.matchAll(/src="(docs\/[^"]+)"/g)) assert.ok(existsSync(f), f); for (const f of readdirSync('public/js')) assert.ok(R.includes('public/js/' + f), f + ' is missing from the file list');
});
test('film pictures and their address match', async () => { // otherwise a returning visitor sees old pictures under new videos
  const { createRequire } = await import('node:module'), v = createRequire(import.meta.url)('../tools/film/stamp.cjs'); assert.ok(rd('public/js/film.js', 'utf8').includes(`VER = '${v}'`), 'run: node tools/film/stamp.cjs'); assert.ok(rd('public/sw.js', 'utf8').includes('f000.webp?v=' + v));
});
