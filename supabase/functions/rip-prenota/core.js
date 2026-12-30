// Logica della funzione, senza dipendenze: si prova anche fuori da Supabase.
const PUBLIC = new Set(['info', 'slots', 'get', 'book', 'cancel', 'move']);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization, apikey', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

/** deps: api(action, payload), claim(), done(id, error), send(mail) o null se la posta non è configurata, calendar(evento), from */
export async function handle(req, deps) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ error: 'bad_request' }, 405);
  let b;
  try { const t = await req.text(); if (t.length > 4000) throw 0; b = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'bad_request' }, 400);
  const { action, ...p } = b;
  try {
    if (action === 'flush') { await flush(deps); return json({ ok: true }); }
    if (!PUBLIC.has(action)) return json({ error: 'bad_request' }, 400);
    const r = await deps.api(action, p);
    if (!r.error && ['book', 'cancel', 'move'].includes(action)) {
      // la prenotazione è già salvata: un problema con la posta non la annulla
      const sent = await Promise.race([flush(deps), new Promise(ok => setTimeout(ok, 12000, []))]).catch(e => { console.error('posta', e); return []; });
      r.mailed = sent.some(m => m.role === 'student' && m.ok);
    }
    return json(r, r.error === 'not_found' ? 404 : r.error ? 409 : 200);
  } catch (e) { console.error(action, e); return json({ error: 'server' }, 500); }
}

export async function flush(deps) {
  if (!deps.send) return [];
  const out = [], done = {};
  // lo script è idempotente: l'email allo studente e la riga del calendario usano lo stesso evento
  const calendar = m => done[`${m.uid} ${m.seq} ${m.kind}`] ??= deps.calendar(event(m));
  for (const m of await deps.claim()) {
    let err = null;
    try {
      if (m.role === 'calendar') await calendar(m);
      else {
        // senza l'evento la conferma parte lo stesso, ma senza invito: sarebbe un doppione quando il calendario riprova
        const id = m.role === 'student' && m.calendar ? await calendar(m).catch(e => { console.error('calendario', e); return ''; }) : '';
        await deps.send(mail({ ...m, event: id }, deps.from));
      }
    } catch (e) { err = String(e?.message || e); console.error('invio', m.id, err); }
    await deps.done(m.id, err); out.push({ role: m.role, ok: !err });
  }
  return out;
}

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const line = v => String(v ?? '').replace(/[\r\n]+/g, ' ');
const cap = s => s[0].toUpperCase() + s.slice(1);
export const when = (at, min, tz) => {
  const f = (d, o) => new Intl.DateTimeFormat('it-IT', { timeZone: tz, ...o }).format(d), a = new Date(at), z = new Date(+a + min * 6e4), h = { hour: '2-digit', minute: '2-digit' };
  return { day: f(a, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), short: f(a, { weekday: 'short', day: 'numeric', month: 'short' }), from: f(a, h), to: f(z, h) };
};
export const length = m => m === 60 ? '1 ora' : m % 60 ? `${m} minuti` : `${m / 60} ore`;

const TXT = {
  student: { confirmed: ['Lezione prenotata', m => `Ciao ${m.name}, la tua lezione di ${m.subject} è confermata.`],
    moved: ['Lezione spostata', m => m.actor === 'teacher' ? `Ciao ${m.name}, la tua lezione di ${m.subject} è stata spostata dal docente.` : `Ciao ${m.name}, hai spostato la tua lezione di ${m.subject}.`],
    cancelled: ['Lezione annullata', m => m.actor === 'teacher' ? `Ciao ${m.name}, la tua lezione di ${m.subject} è stata annullata dal docente.` : `Ciao ${m.name}, hai annullato la tua lezione di ${m.subject}.`] },
  teacher: { confirmed: ['Nuova lezione', m => `${m.name} ha prenotato una lezione di ${m.subject}.`],
    moved: ['Lezione spostata', m => m.actor === 'teacher' ? `Hai spostato la lezione di ${m.subject} con ${m.name}.` : `${m.name} ha spostato la lezione di ${m.subject}.`],
    cancelled: ['Lezione annullata', m => m.actor === 'teacher' ? `Hai annullato la lezione di ${m.subject} con ${m.name}.` : `${m.name} ha annullato la lezione di ${m.subject}.`] },
};

// L'evento lo vede anche lo studente: qui vanno solo dati suoi e il suo link.
const title = m => `Ripetizione di ${m.subject} (${m.name})`;
export const event = m => ({ uid: m.uid, seq: m.seq, gone: m.kind === 'cancelled', start: new Date(m.start).toISOString(), end: new Date(+new Date(m.start) + m.minutes * 6e4).toISOString(),
  title: title(m), guest: m.email, place: m.place || '', notes: `Sposta o cancella: ${m.page}#gestisci=${m.token}` });

export function mail(m, from) {
  const w = when(m.start, m.minutes, m.tz), old = m.old && when(m.old, m.minutes, m.tz), [title, intro] = TXT[m.role][m.kind], gone = m.kind === 'cancelled', stu = m.role === 'student';
  const link = k => `${m.page}#${k}=${m.token}`, rows = [['Quando', `${cap(w.day)}, ${w.from}–${w.to}`], ...(old ? [['Prima era', `${cap(old.day)}, ${old.from}`]] : []), ['Durata', length(m.minutes)], ['Materia', m.subject], ...(m.place && !gone ? [['Dove', m.place]] : []), ...(stu ? [] : [['Studente', `${m.name}, ${m.email}`]])];
  const btn = (href, t, c) => `<a href="${esc(href)}" style="display:inline-block;padding:13px 20px;margin:0 8px 8px 0;background:${c};color:#ffffff;text-decoration:none;font-weight:bold">${t}</a>`;
  const acts = gone ? (stu ? [[m.page, 'Prenota un’altra lezione', '#B3202E']] : []) : [[link('sposta'), 'Sposta', '#B3202E'], [link('cancella'), 'Cancella', '#55262F']];
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;background:#F1E4D0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#2A0E14;font-size:16px;line-height:1.5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff"><tr><td style="background:#2A0E14;color:#ffffff;padding:26px 28px"><div style="font-size:26px;font-weight:bold;line-height:1.2">${title}</div><div style="color:#BFD7EA;font-size:18px;font-weight:bold;padding-top:6px">${esc(cap(w.short))}, ${w.from}</div></td></tr><tr><td style="padding:24px 28px"><p style="margin:0 0 18px">${esc(intro(m))}</p><table role="presentation" cellpadding="0" cellspacing="0" width="100%">${rows.map(([k, v]) => `<tr><td style="padding:7px 14px 7px 0;color:#75544D;vertical-align:top;width:84px">${k}</td><td style="padding:7px 0;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>${acts.length ? `<div style="padding-top:22px">${acts.map(a => btn(...a)).join('')}</div>` : ''}${stu ? `<p style="margin:18px 0 0;color:#75544D;font-size:14px">${m.event && !gone ? 'Se la lezione non compare da sola nel tuo calendario, rispondi Sì all’invito in questa email. ' : ''}Orari in ora italiana. Per qualsiasi cosa puoi rispondere a questa email.</p>` : ''}</td></tr></table></td></tr></table></body></html>`;
  const text = [intro(m), '', ...rows.map(([k, v]) => `${k}: ${line(v)}`), '', ...acts.map(([u, t]) => `${t}: ${u}`)].join('\n');
  return {
    from: { name: `Ripetizioni${m.teacher ? ' con ' + line(m.teacher) : ''}`, address: from }, to: stu ? m.email : from, replyTo: stu ? from : m.email,
    subject: line(`${title}: ${m.subject}, ${w.short} ${w.from}${stu ? '' : ` (${m.name})`}`), html, text,
    // se il calendario del docente è collegato l'invito in allegato creerebbe un doppione
    ...(!m.calendar || (stu && m.event) ? { icalEvent: { method: gone ? 'CANCEL' : 'REQUEST', filename: 'lezione.ics', content: ics(m, from, gone, stu) } } : {}),
  };
}

function ics(m, from, gone, stu) {
  const t = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), x = s => line(s).replace(/([\\;,])/g, '\\$1');
  const fold = l => { const o = []; let c = '', n = 0; for (const ch of l) { const k = new TextEncoder().encode(ch).length; if (n + k > 73) { o.push(c); c = ' '; n = 1; } c += ch; n += k; } o.push(c); return o.join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ripetizioni//IT', `METHOD:${gone ? 'CANCEL' : 'REQUEST'}`, 'BEGIN:VEVENT', `UID:${m.event || m.uid + '@ripetizioni'}`, `SEQUENCE:${m.seq}`, `DTSTAMP:${t(Date.now())}`,
    `DTSTART:${t(m.start)}`, `DTEND:${t(+new Date(m.start) + m.minutes * 6e4)}`, `SUMMARY:${x(title(m))}`, ...(m.place ? [`LOCATION:${x(m.place)}`] : []),
    `DESCRIPTION:${x(`Sposta o cancella: ${m.page}#gestisci=${m.token}`)}`, `ORGANIZER:mailto:${from}`, `ATTENDEE;ROLE=REQ-PARTICIPANT;${stu ? 'PARTSTAT=NEEDS-ACTION;RSVP=TRUE' : 'PARTSTAT=ACCEPTED;RSVP=FALSE'}:mailto:${stu ? m.email : from}`, `STATUS:${gone ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
