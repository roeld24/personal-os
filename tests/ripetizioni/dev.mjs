// Server locale: pagina + funzione contro un Postgres di prova, posta in memoria.
import http from 'node:http'; import fs from 'node:fs'; import pg from 'pg'; import nodemailer from 'nodemailer';
import { handle } from '../../supabase/functions/rip-prenota/core.js';
const db = new pg.Pool({ host: '/tmp', port: 5499, user: 'postgres' }), one = (q, a) => db.query(q, a).then(r => Object.values(r.rows[0])[0]);
export const sent = []; const box = nodemailer.createTransport({ streamTransport: true, buffer: true }); const ctl = { mail: true };
const deps = () => ({ api: (a, p) => one('select rip_api($1,$2)', [a, p]), claim: () => one('select rip_outbox_claim()'), done: (i, e) => one('select rip_outbox_done($1,$2)', [i, e]),
  send: async m => { if (!ctl.mail) throw new Error('535 login rifiutato'); const r = await box.sendMail(m); sent.push({ ...m, raw: r.message.toString() }); }, from: 'docente@example.com' });
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/ctl') { ctl.mail = u.searchParams.get('mail') !== '0'; return r.end('ok'); }
  if (u.pathname === '/sent') return r.end(JSON.stringify(sent));
  if (u.pathname === '/admin') { let b = ''; for await (const c of q) b += c; const { a, p } = JSON.parse(b); return r.end(JSON.stringify(await one('select rip.admin($1,$2)', [a, p]))); }
  if (u.pathname === '/api') { let b = ''; for await (const c of q) b += c; const x = await handle(new Request('http://x/api', { method: q.method, body: ['GET', 'HEAD'].includes(q.method) ? undefined : b || undefined }), deps()); r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(await x.text()); }
  const f = '.' + (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
  try { let t = fs.readFileSync(f); if (f.endsWith('config.js')) t = "export const API='/api'"; r.writeHead(200, { 'Content-Type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'text/plain' }); r.end(t); } catch { r.writeHead(404); r.end(); }
}).listen(8123);
