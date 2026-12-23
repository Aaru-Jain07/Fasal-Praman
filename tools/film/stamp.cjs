// Stamps the film's address with a fingerprint of its files. Run after any change in public/film: node tools/film/stamp.cjs
const fs = require('fs'), path = require('path'), c = require('crypto'), R = path.join(__dirname, '../../public'), h = c.createHash('sha256');
for (const f of fs.readdirSync(path.join(R, 'film')).sort()) h.update(f).update(fs.readFileSync(path.join(R, 'film', f)));
const v = h.digest('hex').slice(0, 8); if (require.main === module) for (const [f, re, to] of [['js/film.js', /VER = '\w+'/, `VER = '${v}'`], ['sw.js', /film\/f000\.webp(\?v=\w+)?/, `film/f000.webp?v=${v}`]]) { const p = path.join(R, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(re, to)); }
module.exports = v; if (require.main === module) console.log(v);
