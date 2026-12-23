// Official disaster warnings from NDMA's SACHET feed. The feed has no CORS headers, so this function reads it for the page.
const URL_ = 'https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml';
const un = s => s.replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
export function parse(xml) { return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0, 150).map(([, x]) => { const g = t => un((x.match(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`, 'i')) || [])[1]?.trim() || ''); const link = g('link'); return { title: g('title').slice(0, 600), at: Date.parse(g('pubDate')) || null, link: /^https:\/\/sachet\.ndma\.gov\.in\//.test(link) ? link : 'https://sachet.ndma.gov.in/', from: g('author').slice(0, 120) }; }).filter(a => a.title); }
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try { const r = await fetch(URL_, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'FasalPraman/1.0 (student project)' } }); if (!r.ok) throw new Error('feed ' + r.status); const items = parse((await r.text()).slice(0, 2_000_000)); res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800'); res.statusCode = 200; res.end(JSON.stringify({ ok: true, source: 'NDMA SACHET', items })); }
  catch (e) { res.setHeader('Cache-Control', 'no-store'); res.statusCode = 502; res.end(JSON.stringify({ ok: false, items: [] })); }
}
