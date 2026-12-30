// Server locale: pagina + funzione contro un Postgres di prova, posta in memoria.
import http from 'node:http'; import fs from 'node:fs'; import pg from 'pg'; import nodemailer from 'nodemailer';
import { handle } from '../../supabase/functions/rip-prenota/core.js';
const db = new pg.Pool({ host: '/tmp', port: 5499, user: 'postgres' }), one = (q, a) => db.query(q, a).then(r => Object.values(r.rows[0])[0]);
export const sent = []; const box = nodemailer.createTransport({ streamTransport: true, buffer: true }); const ctl = { mail: true, cal: true };
// lo script di Google, eseguito con un calendario finto
export const events = {}; const props = {}; let n = 0;
const ev = id => ({ getId: () => id, setTime: (a, b) => Object.assign(events[id], { a, b }), setTitle: t => { events[id].t = t; }, setLocation: () => {}, setDescription: d => { events[id].d = d; }, setGuestsCanInviteOthers() {}, getGuestByEmail: g => events[id].g.includes(g) || null, addGuest: g => { events[id].g.push(g); }, deleteEvent: () => { delete events[id]; } });
const cal = { getId: () => 'docente@example.com', getEventById: id => events[id] ? ev(id) : null, createEvent: (t, a, b, o) => { const id = 'e' + ++n + '@google.com'; events[id] = { t, a, b, d: o.description, g: [] }; return ev(id); } };
const doPost = new Function('LockService', 'PropertiesService', 'CalendarApp', 'ContentService', 'Logger', fs.readFileSync(new URL('../../supabase/google-calendar.gs', import.meta.url), 'utf8') + ';return doPost')(
  { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) }, { getDefaultCalendar: () => cal },
  { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) }, {});
const gs = e => { const r = JSON.parse(doPost({ postData: { contents: JSON.stringify(e) } })); if (!r.ok) throw new Error(r.error); return r; };
const deps = () => ({ api: (a, p) => one('select rip_api($1,$2)', [a, p]), claim: () => one('select rip_outbox_claim()'), done: (i, e) => one('select rip_outbox_done($1,$2)', [i, e]),
  calendar: async e => { if (!ctl.cal) throw new Error('script fermo'); return gs(e).id; }, send: async m => { if (!ctl.mail) throw new Error('535 login rifiutato'); const r = await box.sendMail(m); sent.push({ ...m, raw: r.message.toString() }); }, from: 'docente@example.com' });
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/ctl') { for (const [k, v] of u.searchParams) ctl[k] = v !== '0'; return r.end('ok'); }
  if (u.pathname === '/events') return r.end(JSON.stringify(events));
  if (u.pathname === '/gs') return r.end(JSON.stringify(gs(JSON.parse(u.searchParams.get('e')))));
  if (u.pathname === '/sent') return r.end(JSON.stringify(sent));
  if (u.pathname === '/admin') { let b = ''; for await (const c of q) b += c; const { a, p } = JSON.parse(b); return r.end(JSON.stringify(await one('select rip.admin($1,$2)', [a, p]))); }
  if (u.pathname === '/api') { let b = ''; for await (const c of q) b += c; const x = await handle(new Request('http://x/api', { method: q.method, body: ['GET', 'HEAD'].includes(q.method) ? undefined : b || undefined }), deps()); r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(await x.text()); }
  const f = '.' + (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
  try { let t = fs.readFileSync(f); if (f.endsWith('prenota/config.js')) t = "export const API='/api'"; if (f.endsWith('js/store.js')) t = String(t).replace(/export const rpc = .*/, "export const rpc = (n, a) => fetch('/admin', { method: 'POST', body: JSON.stringify({ a: a.p_action, p: a.p }) }).then(r => r.json());"); r.writeHead(200, { 'Content-Type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'text/plain' }); r.end(t); } catch { r.writeHead(404); r.end(); }
}).listen(8123);
