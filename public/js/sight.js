// What is in the photo? Runs on the phone, in its own thread. No photo is sent anywhere for this.
// Model: TinyCLIP ViT-8M/16 (Microsoft, MIT licence), stored as 8-bit numbers in model/sight.bin, 8.8 MB, kept on the phone after the first time.
// The picture is compared with about a hundred short sentences ("a wheat field flattened by wind and rain", "a tree trunk"), already turned into numbers.
const KERNEL = 'AGFzbQEAAAABCgFgBn9/f39/fwACCAEBZQFtAgABAwIBAAcGAQJtbQAACsMCAcACAgZ/BHsgBEECdCELA0BBACEGIAAhCANAIAIhCSACIAtqIQr9DAAAAAAAAAAAAAAAAAAAAAAhDP0MAAAAAAAAAAAAAAAAAAAAACEN/QwAAAAAAAAAAAAAAAAAAAAAIQ79DAAAAAAAAAAAAAAAAAAAAAAhDwNAIAwgCP0ABAAgCf0ABAD95gH95AEhDCANIAj9AAQQIAn9AAQQ/eYB/eQBIQ0gDiAI/QAEICAJ/QAEIP3mAf3kASEOIA8gCP0ABDAgCf0ABDD95gH95AEhDyAIQcAAaiEIIAlBwABqIgkgCkkNAAsgDCAN/eQBIA4gD/3kAf3kASEMIAUgBiADbCAHakECdGogDP0fACAM/R8BkiAM/R8CIAz9HwOSkjgCACAGQQFqIgYgAUkNAAsgAiALaiECIAdBAWoiByADSQ0ACws='; // matrix product, 4 numbers at a time
const PAGE = 65536;
export async function load(buf) {
  const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, size = H.t.reduce((s, [, , r, c]) => s + r * c * 4, 0), room = 24 << 20;
  const mem = new WebAssembly.Memory({ initial: Math.ceil((size + room) / PAGE) }), f = new Float32Array(mem.buffer), at = {}; let p = 16, mm;
  for (const [k, q, r, c, o] of H.t) { at[k] = p; if (q) { const s = new Float32Array(buf.slice(base + o, base + o + r * 4)), d = new Int8Array(buf, base + o + r * 4, r * c); for (let i = 0, z = 0; i < r; i++) for (let j = 0; j < c; j++, z++) f[p + z] = d[z] * s[i]; } else f.set(new Float32Array(buf.slice(base + o, base + o + r * c * 4)), p); p += r * c; p = p + 15 & ~15; }
  const slow = (a, m, b, n, k, o) => { for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { let s = 0; for (let z = 0, x = a + i * k, y = b + j * k; z < k; z++) s += f[x + z] * f[y + z]; f[o + i * n + j] = s; } };
  try { const w = (await WebAssembly.instantiate(Uint8Array.from(atob(KERNEL), c => c.charCodeAt(0)), { e: { m: mem } })).instance.exports.mm; mm = (a, m, b, n, k, o) => w(a * 4, m, b * 4, n, k, o * 4); } catch (e) { mm = slow; } // phones without SIMD take the plain road
  return { f, at, H, mm, free: p };
}
const G = new Float32Array(4097); for (let i = 0; i <= 4096; i++) { const x = i / 4096 * 12 - 6, z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + .3275911 * z), e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z); G[i] = x * (1 + (x < 0 ? -e : e)) / 2; }
// rgba: 224 x 224 picture. Gives the share of each kind: field, crop, leaf, tree, build, land, inside, person, animal, thing, paper
export function look(M, rgba) {
  const { f, at, H, mm } = M, N = 197, W = 256, h = 4, d = 64; let q = M.free; const room = n => { const o = q; q += n + 15 & ~15; return o; }, pt = room(196 * 768), x = room(N * W), y = room(N * W), z = room(N * 1024), qkv = room(N * 768), part = room(3 * h * N * d), att = room(N * N), out = room(N * d), e = room(512);
  const mean = [.48145466, .4578275, .40821073], sd = [.26862954, .26130258, .27577711]; for (let g = 0; g < 196; g++) for (let c = 0; c < 3; c++) for (let i = 0; i < 256; i++) f[pt + g * 768 + c * 256 + i] = (rgba[(((g / 14 | 0) * 16 + (i >> 4)) * 224 + g % 14 * 16 + (i & 15)) * 4 + c] / 255 - mean[c]) / sd[c];
  const norm = (a, k, o, n = N) => { const w = at[k + '.w'], b = at[k + '.b']; for (let i = 0; i < n; i++) { let m = 0, v = 0; for (let j = 0; j < W; j++) m += f[a + i * W + j]; m /= W; for (let j = 0; j < W; j++) v += (f[a + i * W + j] - m) ** 2; v = 1 / Math.sqrt(v / W + 1e-5); for (let j = 0; j < W; j++) f[o + i * W + j] = (f[a + i * W + j] - m) * v * f[w + j] + f[b + j]; } };
  const full = (a, k, n, c, o) => { mm(a, N, at[k + '.w'], n, c, o); const b = at[k + '.b']; for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) f[o + i * n + j] += f[b + j]; };
  mm(pt, 196, at['conv1.w'], W, 768, x + W); f.copyWithin(x, at.class_embedding, at.class_embedding + W); for (let i = 0; i < N * W; i++) f[x + i] += f[at.positional_embedding + i]; norm(x, 'ln_pre', x);
  for (let l = 0; l < 10; l++) {
    norm(x, l + '.ln_1', y); full(y, l + '.attn', 768, W, qkv);
    for (let i = 0; i < N; i++) for (let s = 0; s < 3; s++) for (let a = 0; a < h; a++) for (let j = 0; j < d; j++) { const v = f[qkv + i * 768 + s * W + a * d + j]; f[part + (s * h + a) * N * d + i * d + j] = v; }
    for (let a = 0; a < h; a++) { mm(part + a * N * d, N, part + (h + a) * N * d, N, d, att); const V = part + (2 * h + a) * N * d;
      for (let i = 0; i < N; i++) { const r = att + i * N; let t = -1e9, s = 0; for (let j = 0; j < N; j++) t = Math.max(t, f[r + j]); for (let j = 0; j < N; j++) s += f[r + j] = Math.exp((f[r + j] - t) / 8); const o = y + i * W + a * d; f.fill(0, o, o + d); for (let j = 0; j < N; j++) { const k = f[r + j] / s; if (k > 1e-5) for (let c = 0, u = V + j * d; c < d; c++) f[o + c] += k * f[u + c]; } } }
    full(y, l + '.attn.out_proj', W, W, z); for (let i = 0; i < N * W; i++) f[x + i] += f[z + i];
    norm(x, l + '.ln_2', y); full(y, l + '.mlp.c_fc', 1024, W, z); for (let i = z; i < z + N * 1024; i++) { const v = f[i]; if (v <= -6) f[i] = 0; else if (v < 6) { const g = (v + 6) * (4096 / 12), k = g | 0; f[i] = G[k] + (G[k + 1] - G[k]) * (g - k); } }
    full(z, l + '.mlp.c_proj', W, 1024, y); for (let i = 0; i < N * W; i++) f[x + i] += f[y + i];
  }
  norm(x, 'ln_post', y, 1); mm(y, 1, at.proj, 512, W, e); let s = 0; for (let i = 0; i < 512; i++) s += f[e + i] ** 2; s = 50 / Math.sqrt(s); let t = at.text, top = 0; const o = {};
  for (const [k, n] of H.k) { let u = 0; for (let j = 0; j < n; j++, t += 512) { let v = 0; for (let i = 0; i < 512; i++) v += f[e + i] * f[t + i]; u += Math.exp(v * s); } o[k] = u / n; top += u / n; } for (const k in o) o[k] /= top; return o;
}
// photo 1 whole field, 2 damaged crop, 3 good crop, 4 something people know. The bars are low on purpose: a real field must not be refused
export function fits(n, o) { const g = (...k) => k.reduce((s, x) => s + o[x], 0); return n === 0 ? g('field', 'crop') >= .3 && o.leaf < .45 : n < 3 ? g('field', 'crop', 'leaf') >= .3 : g('tree', 'build', 'land', 'field') >= .35; }
export const kind = o => Object.keys(o).reduce((a, k) => o[k] > o[a] ? k : a);
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let M = null; const URL_ = new URL('../model/sight.bin', import.meta.url).href;
  const get = async () => { let c = null; try { c = await caches.open('fp-model-1'); const r = await c.match(URL_); if (r) return await r.arrayBuffer(); } catch (e) { } const r = await fetch(URL_); if (!r.ok) throw Error('model'); const k = r.clone(), b = await r.arrayBuffer(); try { await c?.put(URL_, k); } catch (e) { } return b; };
  const ready = () => M ||= get().then(load).catch(e => { M = null; throw e; });
  self.onmessage = async e => { const { id, rgba } = e.data; try { const m = await ready(); self.postMessage({ id, o: rgba ? look(m, rgba) : 1 }); } catch (x) { self.postMessage({ id, err: 1 }); } };
}
