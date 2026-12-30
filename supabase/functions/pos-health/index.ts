// Riceve dal telefono passi, sonno, cibo e sport. Chi chiama prova chi è con una chiave propria, creata dalla dashboard.
import { rows } from './health.js';
const base = Deno.env.get('SUPABASE_URL')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
Deno.serve(async req => {
  if (req.method !== 'POST') return json({ error: 'post' }, 405);
  const key = (req.headers.get('x-pos-key') || '').trim(); if (!/^[0-9a-f]{48}$/.test(key)) return json({ error: 'chiave mancante o non valida' }, 401);
  const text = await req.text(); if (text.length > 6e6) return json({ error: 'troppo grande' }, 413);
  let p; try { p = JSON.parse(text || '{}'); } catch { return json({ error: 'json' }, 400); }
  const { rows: r, gone } = rows(p && typeof p === 'object' ? p : {});
  const x = await fetch(`${base}/rest/v1/rpc/pos_health_ingest`, { method: 'POST', headers: { apikey: svc, authorization: `Bearer ${svc}`, 'content-type': 'application/json' }, body: JSON.stringify({ p_key: key, p_rows: r, p_gone: gone }) });
  if (!x.ok) { console.error('salute non salvata: HTTP', x.status, (await x.text()).slice(0, 200)); return json({ error: 'non salvato' }, 500); }
  const n = await x.json(); return n === null ? json({ error: 'chiave non valida' }, 401) : json({ ok: true, registrazioni: r.length, giorni: n });
});
