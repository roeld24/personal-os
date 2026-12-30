// Google Calendar in sola lettura dai link iCal segreti (GCAL_ICS_URL, anche più di uno separati da spazi).
import { events } from './ics.js';
const base = Deno.env.get('SUPABASE_URL')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...cors, 'content-type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('authorization') || '';
  const o = auth && await fetch(`${base}/rest/v1/rpc/is_owner`, { method: 'POST', headers: { apikey: svc, authorization: auth, 'content-type': 'application/json' }, body: '{}' });
  if (!o || !o.ok || await o.json() !== true) return json({ error: 'forbidden' }, 403);
  const urls = (Deno.env.get('GCAL_ICS_URL') || '').split(/\s+/).filter(u => u.startsWith('https://calendar.google.com/calendar/ical/'));
  if (!urls.length) return json({ configured: false, events: [] });
  const from = Date.now() - 45 * 864e5, to = Date.now() + 200 * 864e5; let bad = 0;
  const all = (await Promise.all(urls.map(async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Error('HTTP ' + r.status); return events(await r.text(), from, to); } catch (e) { bad++; console.error('calendario non letto:', e instanceof Error ? e.message.replaceAll(u, '…') : ''); return []; } }))).flat();
  return json({ configured: true, events: all, error: bad ? 'Un calendario non si legge: controlla il link segreto.' : '' });
});
