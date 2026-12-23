// Official disaster warnings from NDMA's SACHET feed. The feed has no CORS headers, so this function reads it for the page.
const URL_ = 'https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml';
const un = s => s.replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const row = (title, date, link) => ({ title: un(title || '').slice(0, 600), at: Date.parse(un(date || '')) || null, link: /^https:\/\/sachet\.ndma\.gov\.in\//.test(link || '') ? un(link) : 'https://sachet.ndma.gov.in/' });
// The feed comes as RSS items or as an HTML list (<dd><a>…</a></dd> <dt>date</dt>), so both are read.
export function parse(x) {
  const g = (s, t) => (s.match(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`, 'i')) || [])[1]?.trim();
  const rss = [...x.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([, i]) => row(g(i, 'title'), g(i, 'pubDate'), un(g(i, 'link') || '')));
  const html = rss.length ? [] : [...x.matchAll(/<dd>\s*<a\s+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>\s*<\/dd>\s*<dt>([\s\S]*?)<\/dt>/gi)].map(([, l, t, d]) => row(t, d, l));
  return [...rss, ...html].filter(i => i.title).slice(0, 200);
}
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try { const r = await fetch(URL_, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'FasalPraman/1.0 (student project)' } }); if (!r.ok) throw new Error('feed ' + r.status); const items = parse((await r.text()).slice(0, 2_000_000)); if (!items.length) throw new Error('feed could not be read'); /* never report "no warnings" because of a format change */ res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800'); res.statusCode = 200; res.end(JSON.stringify({ ok: true, source: 'NDMA SACHET', items })); }
  catch (e) { res.setHeader('Cache-Control', 'no-store'); res.statusCode = 502; res.end(JSON.stringify({ ok: false, items: [] })); }
}
