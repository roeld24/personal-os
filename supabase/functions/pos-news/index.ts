// Notizie dai feed delle testate. La chiama il cron (segreto) o il proprietario (sessione).
import { parse, choose } from './news.js';
const FEEDS: [string, string, number, string][] = [
  ['ANSA', 'attualita', 3, 'https://www.ansa.it/sito/ansait_rss.xml'],
  ['ANSA', 'geopolitica', 2, 'https://www.ansa.it/sito/notizie/mondo/mondo_rss.xml'],
  ['ANSA', 'geopolitica', 1.8, 'https://www.ansa.it/sito/notizie/politica/politica_rss.xml'],
  ['ANSA', 'economia', 2, 'https://www.ansa.it/sito/notizie/economia/economia_rss.xml'],
  ['Il Sole 24 Ore', 'economia', 2, 'https://www.ilsole24ore.com/rss/economia.xml'],
  ['ANSA', 'tecnologia', 1.5, 'https://www.ansa.it/sito/notizie/tecnologia/tecnologia_rss.xml'],
  ['Wired', 'tecnologia', 1.5, 'https://www.wired.it/feed/rss'],
  ['AI4Business', 'ai', 1.5, 'https://www.ai4business.it/feed/'],
  ['MIT Technology Review', 'ai', 1.5, 'https://www.technologyreview.com/topic/artificial-intelligence/feed'],
  ['Cybersecurity360', 'cyber', 1.5, 'https://www.cybersecurity360.it/feed/'],
  ['Cybersecurity Italia', 'cyber', 1.5, 'https://www.cybersecitalia.it/feed/'],
  ['ACN', 'cyber', 1.3, 'https://www.acn.gov.it/portale/feedrss/-/journal/rss/20119/723192'],
  ['CERT-AGID', 'cyber', 1.6, 'https://cert-agid.gov.it/feed/'],
  ['Insicurezza Digitale', 'cyber', 1.4, 'https://www.insicurezzadigitale.com/feed/'],
  ['The Hacker News (EN)', 'cyber', 1.4, 'https://feeds.feedburner.com/TheHackersNews'],
  ['BleepingComputer (EN)', 'cyber', 1.4, 'https://www.bleepingcomputer.com/feed/'],
  ['ANSA', 'scienza', 1.8, 'https://www.ansa.it/canale_scienza_tecnica/notizie/scienzaetecnica_rss.xml'],
  ['Media INAF', 'scienza', 1.5, 'https://www.media.inaf.it/feed/'],
];
const base = Deno.env.get('SUPABASE_URL')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...cors, 'content-type': 'application/json' } });
const rpc = (name: string, body: unknown, bearer = svc) => fetch(`${base}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: svc, authorization: `Bearer ${bearer}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });

async function allowed(req: Request) {
  const cron = req.headers.get('x-cron-secret');
  if (cron) { const r = await rpc('pos_check_cron', { secret: cron }); return r.ok && await r.json() === true; }
  const t = req.headers.get('authorization')?.replace(/^Bearer /, ''); if (!t) return false;
  const r = await rpc('is_owner', {}, t); return r.ok && await r.json() === true;
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!await allowed(req)) return json({ error: 'forbidden' }, 403);
  const report: Record<string, number | string> = {};
  const feeds = (await Promise.all(FEEDS.map(async ([source, cat, weight, url]) => {
    try { const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; RSS reader)', accept: 'application/rss+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw Error('HTTP ' + r.status);
      const buf = await r.arrayBuffer(), latin = /iso-8859-1|windows-1252/i.test((r.headers.get('content-type') || '') + new TextDecoder().decode(buf.slice(0, 200))), items = parse(new TextDecoder(latin ? 'windows-1252' : 'utf-8').decode(buf)).slice(0, 25);
      report[url] = items.length; return { source, cat, weight, items };
    } catch (e) { report[url] = String(e).slice(0, 120); return null; }
  }))).filter(Boolean);
  const items = choose(feeds);
  if (items.length < 5) return json({ error: 'too_few', count: items.length, report }, 502); // resta l'edizione precedente
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date());
  const r = await rpc('pos_save', { p_col: 'news', p_id: day, p_data: { items, updatedAt: new Date().toISOString() }, p_replace: true });
  if (!r.ok) return json({ error: 'save', detail: (await r.text()).slice(0, 200) }, 500);
  return json({ count: items.length, report });
});
