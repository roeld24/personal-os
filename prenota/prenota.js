// Pagina pubblica: scelta dell'orario, conferma, spostamento e cancellazione.
import { API } from './config.js';
const $ = q => document.querySelector(q), box = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ERR = {
  taken: 'Questo orario non è più disponibile. Scegline un altro.', name: 'Scrivi nome e cognome usando solo lettere.', email: 'Controlla l’indirizzo email.', subject: 'Scegli la materia.',
  too_many: 'Hai già fatto molte prenotazioni o modifiche. Per altre, contatta il docente.', not_found: 'Questo link non è valido. Controlla di averlo copiato per intero.',
  cancelled: 'Questa lezione è già stata annullata.', past: 'Questa lezione è già iniziata o passata, quindi non si può più modificare.', net: 'Connessione non riuscita. Controlla la rete e riprova.',
};
const msg = e => ERR[e] || 'Qualcosa non ha funzionato. Riprova tra poco.';

async function api(action, p = {}) {
  let r;
  try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...p }) }); } catch { throw 'net'; }
  const j = await r.json().catch(() => ({ error: 'server' })); if (j.error) throw j.error; return j;
}

let I, s = {};         // I = regole del docente, s = scelta in corso
const fmt = (d, o) => new Intl.DateTimeFormat('it-IT', { timeZone: I.tz, ...o }).format(new Date(d));
const time = d => fmt(d, { hour: '2-digit', minute: '2-digit' }), dayOf = d => new Intl.DateTimeFormat('en-CA', { timeZone: I.tz }).format(new Date(d));
const long = d => { const t = fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
const len = m => m === 60 ? '1 ora' : m % 60 ? `${m} minuti` : `${m / 60} ore`;
const mAdd = (m, n) => { const [y, k] = m.split('-').map(Number), d = new Date(Date.UTC(y, k - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const mEnd = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).toISOString().slice(0, 10);
const last = () => dayOf(Date.now() + I.horizon * 864e5).slice(0, 7), first = () => dayOf(Date.now()).slice(0, 7);
const whenBox = (at, min, sub, off) => `<div class="when${off ? ' off' : ''}"><b>${long(at)}</b><span>${time(at)}–${time(+new Date(at) + min * 6e4)}, ${len(min)}${sub ? ', ' + esc(sub) : ''}</span></div>`;

function facts() {
  $('#facts').innerHTML = [I.teacher && `<p>Con <strong>${esc(I.teacher)}</strong></p>`, `<p>${esc(I.subjects.join(', '))}</p>`, I.place && `<p>${esc(I.place)}</p>`,
    I.notice ? `<p>Si prenota con almeno ${I.notice} ore di anticipo.</p>` : '', '<p>Orari in ora italiana.</p>'].filter(Boolean).join('');
}

// ---- calendario (prenotazione nuova o spostamento, se c'è s.token)
let seq = 0;
async function load(jump) {
  const n = ++seq; s.busy = true; draw();
  try {
    for (;;) {
      const r = await api('slots', { from: s.month + '-01', to: mEnd(s.month), minutes: s.minutes, ...(s.token ? { token: s.token } : {}) });
      if (n !== seq) return;
      s.days = {}; for (const x of r.slots) (s.days[dayOf(x)] ||= []).push(x);
      if (jump && !r.slots.length && s.month < last()) { s.month = mAdd(s.month, 1); continue; }
      break;
    }
    s.none = jump && !Object.keys(s.days).length; if (s.none) s.month = first();
    if (!s.days[s.day]) s.day = '';
  } catch (e) { if (n !== seq) return; s.err = msg(e); }
  s.busy = false; draw();
}
function draw() {
  const [y, m] = s.month.split('-').map(Number), lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, n = +mEnd(s.month).slice(8), D = s.days || {};
  const name = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  box.innerHTML = `${s.token ? `<button class="back" data-a="manage">← Torna alla lezione</button><h2>Scegli il nuovo orario</h2>` : `<div class="blk"><h2>Quanto deve durare?</h2><div class="opts">${I.durations.map(x => `<button class="opt" data-a="len" data-v="${+x}" aria-pressed="${x === s.minutes}">${len(x)}</button>`).join('')}</div></div>`}
    ${s.err ? `<p class="err" role="alert">${s.err}</p>` : ''}
    ${s.none ? `<p>Al momento non ci sono orari liberi per ${len(s.minutes)}. ${s.token ? '' : 'Prova un’altra durata o torna più avanti.'}</p>` : `<div class="blk">${s.token ? '' : '<h2>Quando?</h2>'}<div class="pick"><div>
    <div class="mon"><button data-a="mon" data-v="-1" aria-label="Mese precedente" ${s.month <= first() ? 'disabled' : ''}>‹</button><h3>${name}</h3><button data-a="mon" data-v="1" aria-label="Mese successivo" ${s.month >= last() ? 'disabled' : ''}>›</button></div>
    <div class="cal${s.busy ? ' busy' : ''}">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(d => `<span>${d}</span>`).join('')}${'<i></i>'.repeat(lead)}${Array.from({ length: n }, (_, i) => { const d = `${s.month}-${String(i + 1).padStart(2, '0')}`, f = D[d]; return `<button ${f ? `class="free" data-a="day" data-v="${d}" aria-label="${long(f[0])}, ${f.length} orari"` : 'disabled'} aria-pressed="${d === s.day}">${i + 1}</button>`; }).join('')}</div></div>
    <div class="blk">${s.day && D[s.day] ? `<h3>${long(D[s.day][0])}</h3><div class="times">${D[s.day].map(x => `<button data-a="time" data-v="${esc(x)}">${time(x)}</button>`).join('')}</div>` : `<p class="muted">${s.busy ? 'Carico gli orari…' : Object.keys(D).length ? 'Scegli un giorno evidenziato per vedere gli orari.' : 'Nessun orario libero in questo mese.'}</p>`}</div></div></div>`}`;
}
const start = o => { s = { minutes: I.durations[0], month: first(), day: '', ...o }; load(true); };

// ---- dati dello studente
function ask() {
  box.innerHTML = `<button class="back" data-a="cal">← Cambia orario</button>${whenBox(s.at, s.minutes)}
    <form novalidate><div class="blk" role="group" aria-label="Materia"><h3>Materia</h3><div class="opts">${I.subjects.map(x => `<button type="button" class="opt" data-a="sub" data-v="${esc(x)}" aria-pressed="${x === s.subject}">${esc(x)}</button>`).join('')}</div></div>
    <label>Nome e cognome<input id="name" autocomplete="name" maxlength="60" value="${esc(s.name)}"></label>
    <label>Email<input id="email" type="email" inputmode="email" autocomplete="email" maxlength="120" value="${esc(s.email)}"></label>
    <p class="err" role="alert" hidden></p><button class="btn">Conferma la lezione</button></form>`;
  $('form').onsubmit = async e => {
    e.preventDefault(); keep(); const b = $('form .btn'), er = m => { const p = $('form .err'); p.textContent = m; p.hidden = false; };
    if (!s.subject) return er(ERR.subject); if (s.name.trim().length < 2) return er('Scrivi il tuo nome.'); if (!/^\S+@\S+\.\S{2,}$/.test(s.email.trim())) return er(ERR.email);
    b.disabled = true; b.textContent = 'Confermo…';
    try { const r = await api('book', { start: s.at, minutes: s.minutes, subject: s.subject, name: s.name, email: s.email }); done(r); }
    catch (x) { if (x === 'taken') { s.err = msg(x); s.day = ''; return load(true); } b.disabled = false; b.textContent = 'Conferma la lezione'; er(msg(x)); }
  };
}
const keep = () => { if ($('#name')) { s.name = $('#name').value; s.email = $('#email').value; } };
function done(r) {
  const b = r.booking, t = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), g = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `Ripetizione di ${b.subject}`, dates: `${t(b.start)}/${t(+new Date(b.start) + b.minutes * 6e4)}`, location: b.place || '' });
  box.innerHTML = `<h2 tabindex="-1">Lezione prenotata</h2>${whenBox(b.start, b.minutes, b.subject)}<p>${r.mailed ? `Ti ho inviato la conferma a <strong>${esc(s.email.trim())}</strong>. Se non la vedi, guarda nello spam.` : 'La lezione è salvata, ma l’email di conferma non è ancora partita. Conserva il link qui sotto per spostarla o cancellarla.'}</p>
    <div class="opts"><a class="btn sec" href="${esc(g)}" target="_blank" rel="noopener">Aggiungi a Google Calendar</a><a class="btn sec" href="#gestisci=${esc(r.token)}">Sposta o cancella</a></div>`;
  $('h2').focus();
}

// ---- gestione dal link nell'email
async function manage(token, want) {
  box.innerHTML = '<p class="muted">Carico la lezione…</p>';
  try { const r = await api('get', { token }); s = { token, b: r.booking, role: r.role }; } catch (e) { box.innerHTML = `<h2>Lezione non trovata</h2><p>${msg(e)}</p><a class="btn" style="align-self:flex-start" href="#">Prenota una lezione</a>`; return; }
  const ok = s.b.status === 'confirmed' && !s.b.past;
  if (ok && want === 'sposta') return start({ ...s, minutes: s.b.minutes });
  show(ok && want === 'cancella');
}
function show(ask, note, title) {
  const b = s.b, off = b.status === 'cancelled', who = s.role === 'teacher' ? `Lezione con ${esc(b.name)}` : 'La tua lezione';
  box.innerHTML = `<h2 tabindex="-1">${title || (ask ? 'Vuoi cancellare questa lezione?' : off ? 'Lezione annullata' : who)}</h2>${whenBox(b.start, b.minutes, b.subject, off)}${note ? `<p>${note}</p>` : ''}<p class="err" role="alert" hidden></p>
    <div class="opts">${off ? (s.role === 'teacher' ? '' : '<a class="btn" href="#">Prenota un’altra lezione</a>') : b.past ? `<p>${ERR.past}</p>` : ask ? '<button class="btn del" data-a="kill">Sì, cancella</button><button class="btn sec" data-a="manage">No, tienila</button>' : '<button class="btn" data-a="move">Sposta</button><button class="btn sec" data-a="askKill">Cancella</button>'}</div>`;
}
const mailNote = r => r.mailed ? 'Le email di avviso sono partite.' : 'La modifica è salvata. L’email di avviso non è ancora partita.';

const act = {
  len: v => { s.minutes = +v; s.err = ''; s.month = first(); load(true); }, mon: v => { s.month = mAdd(s.month, +v); s.day = ''; s.err = ''; load(); },
  day: v => { s.day = v; s.err = ''; draw(); if (innerWidth < 821) $('.times')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  time: async (v, b) => { s.at = v; if (!s.token) return ask();
    if (!b.dataset.ok) { document.querySelectorAll('.times button').forEach(x => { delete x.dataset.ok; x.textContent = time(x.dataset.v); }); b.dataset.ok = 1; b.textContent = `Sposta alle ${time(v)}`; return; }
    b.disabled = true; try { const r = await api('move', { token: s.token, start: v }); s.b = r.booking; show(false, mailNote(r), 'Lezione spostata'); } catch (e) { s.err = msg(e); s.day = ''; load(true); } },
  sub: v => { s.subject = v; $('form .err').hidden = true; document.querySelectorAll('[data-a=sub]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); }, cal: () => { keep(); draw(); },
  manage: () => show(), move: () => start({ token: s.token, b: s.b, role: s.role, minutes: s.b.minutes }), askKill: () => show(true),
  kill: async (v, b) => { b.disabled = true; try { const r = await api('cancel', { token: s.token }); s.b = r.booking; show(false, mailNote(r)); } catch (e) { b.disabled = false; const p = $('.err'); p.textContent = msg(e); p.hidden = false; } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset.v, b); });

function route() {
  const m = /^#(gestisci|sposta|cancella)=([0-9a-f]+)$/.exec(location.hash);
  if (m) return manage(m[2], m[1]);
  if (!I.open) { box.innerHTML = '<h2>Prenotazioni chiuse</h2><p>In questo momento non ci sono orari disponibili. Torna a controllare più avanti.</p>'; return; }
  start({});
}
async function boot() {
  try { I = await api('info'); } catch (e) { box.innerHTML = `<h2>Non riesco a caricare gli orari</h2><p>${msg(e)}</p><button class="btn" style="align-self:flex-start" onclick="location.reload()">Riprova</button>`; return; }
  facts(); route(); addEventListener('hashchange', route);
}
boot();
