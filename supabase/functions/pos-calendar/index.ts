// Google Calendar in sola lettura dai link iCal segreti (GCAL_ICS_URL, anche più di uno separati da spazi).
import { events } from './ics.js';
const base = Deno.env.get('SUPABASE_URL')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...cors, 'content-type': 'application/json' } });
// Che cosa non va in un link rifiutato, senza mai scriverlo da nessuna parte.
const why = (u: string, status: number) => {
  if (/\/public\//.test(u)) return ['pubblico', 'Questo è l’indirizzo pubblico: serve l’indirizzo segreto in formato iCal, quello che contiene “private-”.'];
  if (!/\/ical\/[^/]+\/private-[^/]+\/basic\.ics$/.test(u)) return ['incompleto', 'Il link sembra incompleto: deve contenere “private-” e finire con “basic.ics”.'];
  if (status === 404) return ['segreto rifiutato', 'Google non riconosce questo link segreto: copialo di nuovo per intero dalle impostazioni del calendario.'];
  return ['altro', status ? `Google ha risposto con un errore (${status}). Riprova tra poco.` : 'Un calendario non si legge. Riprova tra poco.'];
};
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('authorization') || '';
  const o = auth && await fetch(`${base}/rest/v1/rpc/is_owner`, { method: 'POST', headers: { apikey: svc, authorization: auth, 'content-type': 'application/json' }, body: '{}' });
  if (!o || !o.ok || await o.json() !== true) return json({ error: 'forbidden' }, 403);
  const urls = (Deno.env.get('GCAL_ICS_URL') || '').split(/[\s"'<>]+/).filter(u => u.startsWith('https://calendar.google.com/calendar/ical/'));
  if (!urls.length) return json({ configured: false, events: [] });
  const from = Date.now() - 45 * 864e5, to = Date.now() + 200 * 864e5; let bad = '';
  const all = (await Promise.all(urls.map(async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) { const [kind, msg] = why(u, r.status); bad = msg; console.error('calendario non letto: HTTP', r.status, kind); return []; } return events(await r.text(), from, to); } catch (e) { bad ||= why(u, 0)[1]; console.error('calendario non letto:', e instanceof Error ? e.message.replaceAll(u, '…') : ''); return []; } }))).flat();
  return json({ configured: true, events: all, error: bad });
});
