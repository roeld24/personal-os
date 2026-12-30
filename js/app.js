// Avvio, navigazione, azioni.
import { h, $, ic, today, nowTime, addDays, addMonths, monday, uid, parseNum, by, money, rel, setCurrency, cap, iso, safeUrl, fdl, diff } from './lib.js';
import * as S from './store.js';
import * as L from './logic.js';
import { act, toast, modal, close, dhead, form, dlg, openForm, check } from './ui.js';
import { fn, signOut } from './api.js';
import { gate } from './login.js';
import { mountCharts, showTip, hideTip } from './charts.js';
import { T, edit } from './schema.js';
import home, { tick } from './pages/home.js';
import planner from './pages/planner.js';
import finanze from './pages/finance.js';
import salute from './pages/health.js';
import { abitudini, obiettivi, statistiche, recap, archivio } from './pages/growth.js';
import { carriera, personale, digitale, diario, knowledge, news, impostazioni } from './pages/life.js';
import { hevy, twins } from './hevy.js';
import { URL_ } from './config.js';
import cyber from './pages/cyber.js';
import { PILLS } from './pills.js';
import ripetizioni from './pages/ripetizioni.js';
import { moodIcon, MOODS, NCAT } from './pages/parts.js';

const NAV = [['home', 'Home', 'home', home], ['planner', 'Planner', 'cal', planner], ['abitudini', 'Abitudini', 'bolt', abitudini], ['obiettivi', 'Obiettivi', 'target', obiettivi], 0,
  ['finanze', 'Finanze', 'wallet', finanze], ['salute', 'Salute', 'heart', salute], ['carriera', 'Studio e carriera', 'cap', carriera], ['ripetizioni', 'Ripetizioni', 'user', ripetizioni], 0,
  ['diario', 'Diario', 'note', diario], ['knowledge', 'Knowledge', 'book', knowledge], ['personale', 'Vita personale', 'user', personale], ['viaggi', 'Viaggi', 'plane', 'https://roeld24.github.io/Travel_quest/'], ['digitale', 'Vita digitale', 'chip', digitale], ['news', 'News', 'news', news], ['cyber', 'Cybersecurity', 'shield', cyber], 0,
  ['recap', 'Recap settimanale', 'review', recap], ['statistiche', 'Statistiche', 'stats', statistiche], ['archivio', 'Archivio', 'box', archivio], ['impostazioni', 'Impostazioni', 'gear', impostazioni]];
const ext = n => typeof n[3] === 'string'; // voce che apre un altro sito
const PAGES = Object.fromEntries(NAV.filter(n => n && !ext(n)).map(n => [n[0], n]));
const st = {};           // stato dell'interfaccia: schede, filtri, mese scelto
let page = 'home', lastPage = '', dayShown = today();
const route = () => PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home';

// ---- render
function render() {
  setCurrency(L.settings().currency); page = route();
  const v = $('#view'), top = v.scrollTop, act_ = document.activeElement, keep = v.contains(act_) && act_.id ? { id: act_.id, s: act_.selectionStart } : null, fresh = page !== lastPage;
  const wait = S.status.mode === 'loading' || S.status.mode !== 'none' && !S.isReady() && !S.COLS.some(c => S.all(c).length);
  let html;
  try { html = wait && !S.status.error ? h`<p class="boot">Carico i tuoi dati…</p>` : PAGES[page][3](st); } catch (e) { console.error(e); html = h`<p class="banner">Questa pagina ha avuto un problema. I tuoi dati sono al sicuro: prova a cambiare sezione.</p>`; }
  v.innerHTML = String(h`<div class="page ${fresh ? 'in' : ''}">${S.status.error ? h`<p class="banner">${S.status.error}</p>` : ''}${html}</div>`);
  v.scrollTop = fresh ? 0 : top; mountCharts(v); hideTip();
  if (keep) { const e = document.getElementById(keep.id); if (e) { e.focus(); try { e.setSelectionRange(keep.s, keep.s); } catch { /* non testuale */ } } }
  if (fresh) { lastPage = page; shell(); } else bell();
  if (page === 'salute' && Date.now() - pAt > 60000) loadPhone();
}
const logo = h`<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 4h32v24l-8 8H4z" fill="#B3202E"/><path d="M11 12l18 17M28 11 12 30" stroke="#F1E4D0" stroke-width="5" stroke-linecap="round"/><circle cx="29" cy="12" r="4" fill="#F2686C"/></svg>`;
function shell() {
  $('#side').innerHTML = String(h`<div class="logo">${logo}Personal OS</div>${NAV.map(n => n ? ext(n) ? h`<a href="${n[3]}" target="_blank" rel="noopener" aria-label="${n[1]}, si apre in una nuova scheda">${ic(n[2])}${n[1]}${ic('link')}</a>` : h`<a href="#${n[0]}"${n[0] === page ? h` aria-current="page"` : ''}>${ic(n[2])}${n[1]}</a>` : h`<hr>`)}`);
  $('#top').innerHTML = String(h`<button class="find" data-a="search">${ic('search')}Cerca o vai a…<kbd>Ctrl K</kbd></button><button class="btn pri add" data-a="menuAdd">${ic('plus')}Aggiungi</button><button class="icon bell" id="bell" data-a="bell" aria-label="Promemoria">${ic('bell')}</button>`);
  $('#dock').innerHTML = String(h`${[['home', 'Home', 'home'], ['planner', 'Planner', 'cal']].map(d)}<button class="plus" data-a="menuAdd" aria-label="Aggiungi">${ic('plus')}</button>${[['finanze', 'Finanze', 'wallet']].map(d)}<button data-a="drawer">${ic('menu')}Menu</button>`);
  bell(); drawer(false);
}
const d = ([p, l, i]) => h`<a href="#${p}"${p === page ? h` aria-current="page"` : ''}>${ic(i)}${l}</a>`;
const drawer = on => { $('#side').classList.toggle('open', on); $('#scrim').hidden = !on; };
function bell() { const n = S.isReady() ? L.reminders().length : 0, b = $('#bell'); if (!b) return; b.querySelector('b')?.remove(); if (n) { const x = document.createElement('b'); x.textContent = n; b.append(x); } b.setAttribute('aria-label', `Promemoria: ${n}`); }

// ---- azioni comuni
const setSt = o => { Object.assign(st, o); render(); };
act.tab = d => setSt({ [d.n]: d.v }); act.mon = d => setSt({ month: d.v }); act.week = d => setSt({ week: d.v });
act.day = d => setSt({ date: d.d, planner: 'giorno' });
act.shift = ({ v }) => { const c = st.date || today(), n = +v.replace(/[dm]/, ''); setSt({ date: v === '0' ? today() : v.includes('m') ? addMonths(c.slice(0, 8) + '01', n) : addDays(c, n) }); };
act.add = d => { close(); edit(d.col, '', d.p ? JSON.parse(d.p) : {}); };
act.edit = d => { if (d.col !== 'gcal') return edit(d.col, d.id); const e = S.gcal.items.find(x => x.id === d.id); if (e) modal(h`<div>${dhead(e.title)}<div class="db"><p>${cap(fdl(e.date))}${e.time ? `, ${e.time}${e.end ? ` – ${e.end}` : ''}` : ''}</p>${e.place ? h`<p>${e.place}</p>` : ''}${e.note ? h`<p class="muted" style="white-space:pre-line;overflow-wrap:anywhere">${e.note}</p>` : ''}<p class="muted small">Da Google Calendar, in sola lettura.</p></div></div>`); };
act.drawer = () => drawer(true); $('#scrim').onclick = () => drawer(false);
act.toggle = d => { const t = S.get('tasks', d.id); if (!t) return; const on = L.taskDone(t, d.d); L.toggleTask(t, d.d); if (!on) toast(`Fatto. +${L.taskPoints(t)} punti`, { undo: () => L.toggleTask(S.get('tasks', d.id), d.d) }); };
act.habit = d => { const x = S.get('habits', d.id); if (x) L.toggleHabit(x, d.d); };
act.sub = d => { const x = S.get(d.col, d.id); if (x) S.save(d.col, d.id, { [d.f]: x[d.f].map((s, i) => i === +d.i ? { ...s, done: !s.done } : s) }); };
act.step = d => { const g = S.get('goals', d.id); S.save('goals', d.id, { progress: Math.max(0, Math.min(100, (+g.progress || 0) + +d.v)) }); };
act.reach = async d => { if (await S.save('goals', d.id, { status: 'raggiunto', doneAt: today() })) toast('Obiettivo raggiunto!'); };
act.did = d => { const x = S.get('lists', d.id); S.save('lists', d.id, { done: !x.done }); };
act.read = d => S.save('books', d.id, d.v === 'letto' ? { status: 'letto', finished: today() } : { status: d.v }).then(ok => { if (ok && d.v === 'letto') edit('books', d.id); });
act.pill = d => { const on = L.settings().pills?.[d.id]; S.save('settings', 'main', { pills: { [d.id]: on ? null : today() } }); };
act.copy = async d => { try { await navigator.clipboard.writeText(d.v); toast('Copiato'); } catch { toast('Copia non riuscita: seleziona il testo a mano.', { bad: true }); } };
act.openPill = d => { close(); setSt({ cyb: 'pillole', pcat: 'tutte', pq: d.v }); location.hash = 'cyber'; };
act.backup = d => { S.save('digital', d.id, { last: today() }); toast('Backup segnato come fatto'); };
act.post = async d => { const r = S.get('recurring', d.id); if (await L.postRecurring(r, r.next)) toast('Movimento registrato'); };
act.postpone = async d => { const e = addDays(d.w, 6), to = addDays(monday(today()), 7), x = S.live('tasks').filter(t => (!t.repeat || t.repeat === 'no') && t.status !== 'fatto' && t.date && t.date <= e), was = x.map(t => [t.id, t.date]);
  for (const t of x) await S.save('tasks', t.id, { date: to }); toast(`${x.length} attività spostate a ${fdl(to)}`, { undo: () => was.forEach(([id, date]) => S.save('tasks', id, { date })) }); };

act.menuAdd = () => modal(h`<div>${dhead('Aggiungi')}<div class="db"><div class="pick">${[...['tasks', 'tx', 'events', 'notes', 'goals', 'habits', 'books', 'lists', 'career', 'recurring', 'routines', 'accounts', 'digital'].map(c => h`<button data-a="add" data-col="${c}">${ic(T[c].icon)}${c === 'tx' ? 'Spesa o entrata' : T[c].name}</button>`), h`<button data-a="workout">${ic('gym')}Allenamento</button>`, h`<button data-a="recap">${ic('m4')}Recap di oggi</button>`, h`<button data-a="weigh">${ic('scale')}Misure del corpo</button>`, h`<button data-a="daily">${ic('heart')}Passi, sonno, cibo</button>`]}</div></div></div>`);
act.bell = () => { const r = L.reminders(); modal(h`<div>${dhead('Promemoria')}<div class="db">${r.length ? h`<ul class="list">${r.map(x => h`<li><i class="dot" style="--c:${x.tone === 'late' ? 'var(--pink)' : 'var(--acid)'}"></i><button class="t" data-a="edit" data-col="${x.col}" data-id="${x.id}">${x.text}</button><time class="${x.tone === 'late' ? 'neg' : ''}">${x.tone === 'late' ? 'in ritardo, ' : ''}${rel(x.when)}</time></li>`)}</ul>` : h`<p class="muted">Nessuna scadenza vicina.</p>`}</div></div>`); };

// ---- moduli giornalieri
act.recap = (d, el) => { const id = d.d || today(), v = L.day(id); form({ title: id === today() ? 'Com’è andata oggi?' : cap(fdl(id)), value: { ...v, mood: d.m || v.mood || '', acts: v.acts || (S.all('workouts').some(w => w.date === id) ? ['Palestra'] : []) }, cta: 'Salva recap', fields: [
  { k: 'mood', l: 'Giornata', t: 'chips', o: [1, 2, 3, 4, 5].map(n => [String(n), MOODS[n]]) }, { k: 'acts', l: 'Che cosa ho fatto', t: 'multi', o: L.actNames().slice(0, 24).map(a => [a, a]) }, { k: 'more', l: 'Altre attività', ph: 'Una o più, separate da virgola' }, { k: 'did', l: 'Racconta', t: 'area' }, { k: 'felt', l: 'Come mi sentivo', t: 'area' }],
  save: async ({ more, ...x }) => { const known = L.actNames(); for (const a of more.split(',').map(s => cap(s.trim().slice(0, 30))).filter(Boolean)) { const n = known.find(k => k.toLowerCase() === a.toLowerCase()) || a; if (!x.acts.includes(n)) x.acts.push(n); }
    if (!await S.save('days', id, { ...x, mood: +x.mood || null })) return 'Non salvato, riprova.'; toast('Recap salvato'); } }); };
const nums = (ks, id) => ks.map(k => ({ k, l: `${L.METRICS[k][0]}${L.METRICS[k][1] ? ` (${L.METRICS[k][1]})` : ''}`, t: 'num', half: 1, ph: L.last(k) ? 'Ultimo: ' + String(L.last(k).y).replace('.', ',') : '' }));
const LIM = L.LIMITS;
const saveDay = async (id, x, msg) => { const f = Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'day')); for (const k in f) if (f[k] != null && LIM[k] && (f[k] < LIM[k][0] || f[k] > LIM[k][1]) || f[k] < 0) return `Controlla il valore di ${L.METRICS[k][0].toLowerCase()}.`; if (Object.values(f).every(v => v == null)) return 'Inserisci almeno un valore.'; if (!await S.save('days', id, f)) return 'Non salvato, riprova.'; toast(msg); };
act.weigh = d => { const id = d.d || today(); form({ title: L.weighInDue() && !d.d ? 'Check della domenica' : 'Misure del ' + rel(id), value: L.day(id), fields: [...nums(['weight', 'waist']), ...nums(['chest', 'arm', 'hips', 'thigh']).map(f => ({ ...f, adv: !d.d }))], save: x => saveDay(id, x, 'Misure salvate') }); };
act.daily = d => { const id = d.d || today(); form({ title: 'Passi, sonno, cibo: ' + rel(id), value: L.day(id), fields: nums(['steps', 'sleep', 'kcal', 'prot', 'carb', 'fat']), save: x => saveDay(id, x, 'Dati salvati') }); };
act.reflect = d => form({ title: 'Riflessione della settimana', value: S.get('weeks', d.w) || {}, fields: [{ k: 'good', l: 'Che cosa ha funzionato', t: 'area' }, { k: 'next', l: 'Su cosa punto adesso', t: 'area' }], save: async x => { if (!await S.save('weeks', d.w, x)) return 'Non salvato, riprova.'; } });
act.adjust = d => { const a = S.get('accounts', d.id), b = L.balance(a); form({ title: 'Saldo di ' + a.name, value: { v: +b.toFixed(2) }, cta: 'Aggiorna', fields: [{ k: 'v', l: 'Saldo reale di oggi', t: 'num', req: 1, hint: 'La differenza viene registrata come rettifica: non conta tra entrate e uscite.' }], save: async x => { const df = +(x.v - b).toFixed(2); if (!df) return; if (!await S.save('tx', uid(), { kind: 'adj', amount: df, account: a.id, date: today(), note: 'Aggiornamento saldo', createdAt: today() })) return 'Non salvato, riprova.'; toast('Saldo aggiornato'); } }); };
act.budget = () => { const B = L.settings().budgets || {}; form({ title: 'Budget mensile per categoria', value: B, fields: L.CATS.map(c => ({ k: c, l: c, t: 'num', half: 1, ph: 'Nessun limite' })), save: async x => { if (!await S.save('settings', 'main', { budgets: x })) return 'Non salvato, riprova.'; } }); };
act.profile = () => form({ title: 'Profilo', value: { currency: 'EUR', ...L.settings() }, fields: [{ k: 'name', l: 'Come ti chiamo?' }, { k: 'currency', l: 'Valuta', t: 'chips', o: [['EUR', 'Euro'], ['CHF', 'Franco svizzero'], ['USD', 'Dollaro'], ['GBP', 'Sterlina']] }], save: async x => { if (!await S.save('settings', 'main', x)) return 'Non salvato, riprova.'; } });

// ---- allenamento: serie precompilate con l'ultima seduta
let W = null;
act.workout = d => {
  const old = d.id && S.get('workouts', d.id), r = d.r && S.get('routines', d.r);
  W = old ? structuredClone(old) : { title: r?.title || 'Allenamento libero', date: today(), min: '', ex: (r?.ex || []).map(e => ({ name: e.name, sets: (L.lastSets(e.name) || Array.from({ length: e.sets }, () => ({ r: e.reps, w: e.w }))).map(s => ({ ...s })) })) };
  if (!W.ex.length) W.ex.push({ name: '', sets: [{ r: 10, w: 0 }] }); drawW();
};
function drawW() {
  const old = W.id, top = $('.db', dlg)?.scrollTop || 0;
  modal(h`<form novalidate>${dhead(W.title)}<div class="db"><label class="fld half"><span>Data</span><input type="date" id="w-date" data-w="date" value="${W.date}"></label><label class="fld half"><span>Durata in minuti</span><input id="w-min" data-w="min" inputmode="numeric" value="${W.min || ''}"></label>
  ${W.ex.map((e, i) => h`<div class="stack" style="gap:8px;background:#1E0A0F;padding:12px"><input id="w-n${i}" data-w="name" data-i="${i}" value="${e.name}" placeholder="Esercizio" aria-label="Esercizio" list="w-ex"><div class="set small muted"><span></span><span class="muted">Ripetizioni</span><span></span><span class="muted">Kg</span><span></span></div>${e.sets.map((s, j) => h`<div class="set"><span class="muted">${j + 1}</span><input id="w-r${i}-${j}" data-w="r" data-i="${i}" data-j="${j}" inputmode="numeric" value="${s.r}" aria-label="Ripetizioni serie ${j + 1}"><span class="muted">×</span><input id="w-w${i}-${j}" data-w="w" data-i="${i}" data-j="${j}" inputmode="decimal" value="${String(s.w).replace('.', ',')}" aria-label="Kg serie ${j + 1}"><button type="button" class="icon" data-a="wDel" data-i="${i}" data-j="${j}" aria-label="Togli serie">${ic('x')}</button></div>`)}<button type="button" class="btn ghost sm" data-a="wSet" data-i="${i}" style="align-self:flex-start">${ic('plus')}Serie</button></div>`)}
  <datalist id="w-ex">${L.exercises().map(x => h`<option value="${x}">`)}</datalist><button type="button" class="btn sm" data-a="wEx" style="justify-self:start">${ic('plus')}Esercizio</button><p class="err" role="alert" hidden></p></div>
  <div class="df"><button class="btn pri">Salva allenamento</button><span class="end"></span>${old ? h`<button type="button" class="btn ghost sm" data-a="wKill">Elimina</button>` : ''}</div></form>`);
  $('.db', dlg).scrollTop = top; const f = $('form', dlg);
  f.oninput = e => { const { w, i, j } = e.target.dataset; if (!w) return; W.dirty = true; if (w === 'date' || w === 'min') W[w] = e.target.value; else if (w === 'name') W.ex[i].name = e.target.value; else W.ex[i].sets[j][w] = e.target.value; };
  f.onsubmit = async e => { e.preventDefault(); const ex = W.ex.map(x => ({ name: x.name.trim(), sets: x.sets.map(s => ({ ...s, r: parseNum(s.r) || 0, w: parseNum(s.w) || 0 })).filter(s => s.r || s.sec || s.km) })).filter(x => x.name && x.sets.length); const err = m => { const p = $('.err', f); p.textContent = m; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); };
    if (!ex.length) return err('Aggiungi almeno un esercizio con una serie.'); if (!W.date) return err('Scegli la data.');
    if (await S.save('workouts', W.id || uid(), { title: W.title, date: W.date, min: parseNum(W.min) || '', ex })) { W = null; close(); toast('Allenamento salvato'); } else err('Non salvato. Riprova: le serie sono ancora qui.'); };
}
act.wSet = d => { const s = W.ex[d.i].sets; s.push({ ...(s.at(-1) || { r: 10, w: 0 }) }); drawW(); };
act.wDel = d => { W.ex[d.i].sets.splice(d.j, 1); if (!W.ex[d.i].sets.length) W.ex.splice(d.i, 1); drawW(); };
act.wEx = () => { W.ex.push({ name: '', sets: [{ r: 10, w: 0 }] }); drawW(); $(`#w-n${W.ex.length - 1}`).focus(); };
act.wKill = () => { const doc = S.get('workouts', W.id); close(); S.remove('workouts', doc.id); toast('Allenamento eliminato', { undo: () => S.restore('workouts', doc) }); };

// ---- ricerca globale
act.search = () => {
  modal(h`<div>${dhead('Cerca')}<div class="db"><input id="gs" type="search" placeholder="Attività, spese, note, libri, sezioni…" autocomplete="off"><div id="gr"></div></div></div>`);
  const run = () => { const q = $('#gs').value.trim().toLowerCase(), out = [];
    for (const n of NAV) if (n && (!q || n[1].toLowerCase().includes(q))) out.push(h`<li><span class="muted">${ic(n[2])}</span><a class="t" ${ext(n) ? h`href="${n[3]}" target="_blank" rel="noopener"` : h`href="#${n[0]}" data-a="go" data-v="${n[0]}"`} style="color:inherit;text-decoration:none">${n[1]}</a><small class="muted">Sezione</small></li>`);
    if (q) { for (const c in T) for (const x of S.all(c)) { const s = Object.values(x).filter(v => typeof v === 'string').join(' ').toLowerCase() + ' ' + (x.subs || x.milestones || []).map(m => m.t).join(' ').toLowerCase() + (c === 'tx' ? ' ' + String(x.amount).replace('.', ',') : ''); if (s.includes(q)) out.push(h`<li><span class="muted">${ic(T[c].icon)}</span><button class="t" data-a="edit" data-col="${c}" data-id="${x.id}">${x.title || x.name || x.note || x.body?.split('\n')[0] || x.cat}</button><small class="muted">${T[c].name}${x.archived ? ', archivio' : ''}</small></li>`); }
      for (const x of S.all('days')) if (`${x.did || ''} ${x.felt || ''} ${(x.acts || []).join(' ')}`.toLowerCase().includes(q)) out.push(h`<li><span class="muted">${ic('note')}</span><button class="t" data-a="recap" data-d="${x.id}">${(x.did || x.felt || x.acts.join(', ')).slice(0, 80)}</button><small class="muted">Diario, ${rel(x.id)}</small></li>`);
      for (const p of PILLS) if (`${p.title} ${p.code}`.toLowerCase().includes(q)) out.push(h`<li><span class="muted">${ic('shield')}</span><button class="t" data-a="openPill" data-v="${p.title}">${p.title}</button><small class="muted">Pillola</small></li>`);
      for (const w of S.all('workouts')) if (`${w.title} ${w.ex.map(e => e.name).join(' ')}`.toLowerCase().includes(q)) out.push(h`<li><span class="muted">${ic('gym')}</span><button class="t" data-a="workout" data-id="${w.id}">${w.title}</button><small class="muted">${rel(w.date)}</small></li>`); }
    $('#gr').innerHTML = String(out.length ? h`<ul class="list">${out.slice(0, 60)}</ul>` : h`<p class="muted">Nessun risultato per “${q}”.</p>`); };
  $('#gs').oninput = run; $('#gs').onkeydown = e => { if (e.key === 'Enter') $('#gr .t')?.click(); }; run(); $('#gs').focus();
};
act.go = d => { close(); location.hash = d.v; };
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!openForm?.dirty) act.search(); } if (e.key === 'Escape') drawer(false); });
dlg.addEventListener('cancel', e => { if (openForm?.dirty || W?.dirty && $('[data-w]', dlg)) { e.preventDefault(); toast('Hai modifiche non salvate: salva o chiudi con la X.', { bad: true }); } });

// ---- esportazione e ripristino
function saveFile(filename, text) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text])); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
act.export = () => { if (!S.isReady()) return toast('Aspetta che i dati siano caricati del tutto.', { bad: true }); saveFile(`personal-os-${today()}.json`, JSON.stringify(S.dump(), null, 1)); };
act.csv = () => { const q = v => { let s = String(v ?? ''); if (/^[=+@\t]|^-\D/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }, n = i => S.get('accounts', i)?.name || ''; saveFile(`movimenti-${today()}.csv`, '\ufeff' + [['Data', 'Tipo', 'Importo', 'Categoria', 'Descrizione', 'Conto', 'Verso'], ...S.all('tx').sort(by(t => t.date)).map(t => [t.date, { out: 'Uscita', in: 'Entrata', transfer: 'Trasferimento', adj: 'Rettifica' }[t.kind], String(t.kind === 'out' ? -t.amount : t.amount).replace('.', ','), t.cat, t.note, n(t.account), n(t.to)])].map(r => r.map((v, i) => i === 2 ? `"${v}"` : q(v)).join(';')).join('\r\n')); };
let toImport = null;
document.addEventListener('change', async e => {
  if (e.target.id === 'imp') { try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== 'personal-os' || typeof j.data !== 'object') throw 0; toImport = S.COLS.flatMap(c => Object.entries(j.data[c] || {}).filter(([id, x]) => /^[\w.~:@+-]{1,200}$/.test(id) && x && typeof x === 'object' && !Array.isArray(x)).map(([id, x]) => [c, { ...x, id }]));
      modal(h`<div>${dhead('Ripristinare i dati?')}<div class="db"><p>Il file contiene ${toImport.length} elementi. Quelli con lo stesso identificativo verranno sostituiti, gli altri restano.</p></div><div class="df"><button class="btn pri" data-a="doImport">Ripristina</button><button class="btn ghost" data-a="close">Annulla</button></div></div>`); } catch { toast('Questo file non è un’esportazione di Personal OS.', { bad: true }); } e.target.value = ''; }
  if (e.target.id === 'hevy') { const x = e.target.files[0]; e.target.value = ''; if (x && S.isReady()) await importHevy(x); }
  const { f, s } = e.target.dataset; if (f) setSt({ f: { ...st.f, [f]: e.target.value } }); if (s) setSt({ [s]: e.target.value });
});
act.doImport = async (d, b) => { b.disabled = true; let n = 0; for (const [c, x] of toImport) { b.textContent = `${++n} di ${toImport.length}`; if (!await S.restore(c, x)) { b.disabled = false; b.textContent = 'Riprova'; return; } await new Promise(r => setTimeout(r, 60)); } close(); toast('Dati ripristinati'); };
document.addEventListener('input', e => { const k = e.target.dataset.q; if (k) { clearTimeout(st.qt); st[k] = e.target.value; st.qt = setTimeout(render, 160); } });
document.addEventListener('pointerover', e => { const t = e.target.closest('[data-tip]'); if (t) { const x = document.createElement('span'); x.textContent = t.dataset.tip; showTip(x.innerHTML, e.clientX, e.clientY); } else if (!e.target.closest('.chart')) hideTip(); });

// ---- news su richiesta: la funzione rilegge i feed delle testate
act.news = async () => {
  if (st.newsBusy) return; setSt({ newsBusy: true });
  try { const r = await fn('pos-news'); await S.sync(); toast(`${r.count} notizie aggiornate`); }
  catch (e) { console.error(e); toast('Aggiornamento non riuscito. Resta l’edizione precedente.', { bad: true }); }
  setSt({ newsBusy: false });
};
// ---- telefono (Health Connect) e Hevy
act.phone = async () => {
  if (L.phone?.linked && !await sure('Creare una nuova chiave?', 'Quella vecchia smette di funzionare: dovrai incollare la nuova nell’app sul telefono.', 'Crea la chiave')) return;
  let key; try { key = await S.rpc('pos_health_key'); } catch (e) { console.error(e); return toast('Chiave non creata. Riprova.', { bad: true }); }
  const row = (l, v) => h`<div class="fld"><span>${l}</span><div class="code"><code>${v}</code><button type="button" class="icon" data-a="copy" data-v="${v}" aria-label="Copia ${l}">${ic('copy')}</button></div></div>`;
  modal(h`<div>${dhead('Collega il telefono')}<div class="db"><p>In HC Webhook apri <b>Webhooks</b>, aggiungi un indirizzo e un’intestazione (header) con questi valori.</p>${row('Indirizzo', URL_ + '/functions/v1/pos-health')}${row('Nome dell’intestazione', 'x-pos-key')}${row('Valore dell’intestazione', key)}<p class="muted small">La chiave si vede solo adesso e serve soltanto a inviare dati. Non condividerla.</p></div><div class="df"><button class="btn pri" data-a="close">Fatto</button></div></div>`);
  loadPhone();
};
const sure = (t, p, cta) => new Promise(ok => { modal(h`<div>${dhead(t)}<div class="db"><p>${p}</p></div><div class="df"><button class="btn pri" id="yes">${cta}</button><button class="btn ghost" data-a="close">Annulla</button></div></div>`); $('#yes').onclick = () => { dlg.removeEventListener('close', no); close(); ok(true); }; const no = () => ok(false); dlg.addEventListener('close', no, { once: true }); });
let pAt = 0;
async function loadPhone() { if (S.local) return; pAt = Date.now(); try { L.setPhone(await S.rpc('pos_health_status')); render(); } catch (e) { console.error(e); } }
async function importHevy(file) {
  let r = null; try { r = hevy(await file.text()); } catch (e) { console.error(e); }
  if (!r || !r.list.length) return toast('Questo file non è un’esportazione degli allenamenti di Hevy.', { bad: true });
  const old = new Map(S.all('workouts').map(w => [w.id, w])), same = (a, b) => b && ['title', 'date', 'min'].every(k => a[k] === b[k]) && JSON.stringify(a.ex.map(e => [e.name, e.sets.map(s => [s.r, s.w])])) === JSON.stringify((b.ex || []).map(e => [e.name, e.sets.map(s => [s.r, s.w])]));
  const todo = r.list.filter(w => !same(w, old.get(w.id))), hand = r.list.filter(w => !old.has(w.id) && S.all('workouts').some(o => o.date === w.date && !o.start)).length;
  if (!todo.length) return toast('Già aggiornato: nessun allenamento nuovo nel file.');
  modal(h`<div>${dhead('Importo da Hevy')}<div class="db"><p id="hv" role="status">0 di ${todo.length}</p></div></div>`);
  let n = 0; for (const w of todo) { if (!await S.restore('workouts', w)) { close(); return toast(`Importati ${n} allenamenti su ${todo.length}. Ricarica lo stesso file per continuare.`, { bad: true }); }
    for (const x of twins(w, S.all('workouts'))) await S.remove('workouts', x.id); n++; const e = $('#hv'); if (e) e.textContent = `${n} di ${todo.length}`; }
  close(); toast(`${n === 1 ? '1 allenamento importato' : n + ' allenamenti importati'}${r.bad ? `, ${r.bad} ${r.bad === 1 ? 'riga non letta' : 'righe non lette'}` : ''}${hand ? `. ${hand === 1 ? 'Un giorno aveva' : hand + ' giorni avevano'} già un allenamento scritto a mano: controlla i doppioni` : ''}`);
}
act.calReload = async () => { await S.loadCalendar(true); toast(S.gcal.error || (S.gcal.on ? 'Calendario aggiornato' : 'Google Calendar non è ancora collegato'), { bad: !!S.gcal.error }); };
act.logout = async () => { await signOut(); };

// ---- promemoria con app aperta e domande della domenica
const seen = new Set();
function minute() {
  tick(); if (today() !== dayShown) { dayShown = today(); render(); }
  if (!S.isReady()) return; L.autoPost();
  const now = new Date();
  for (const e of [...S.live('events'), ...S.gcal.items.filter(x => x.date === today()).map(x => ({ ...x, remind: 10 })), ...S.live('tasks').filter(t => !L.taskDone(t))]) if (e.time && e.remind !== 'no' && L.occurs(e, today())) { const m = (new Date(`${today()}T${e.time}:00`) - now) / 6e4, k = e.id + today(); if (m <= (+e.remind || 0) + .5 && m > -5 && !seen.has(k)) { seen.add(k); toast(`${e.title}, ${m > 1 ? `tra ${Math.round(m)} minuti` : 'adesso'}`); } }
}
let asked = false;
function sundayAsk() {
  if (asked || dlg.open || !L.weighInDue()) return; asked = true;
  try { if (localStorage.getItem('pos-asked') === today()) return; localStorage.setItem('pos-asked', today()); } catch { /* senza memoria locale chiede a ogni apertura */ }
  act.weigh({});
}

async function start() {
  S.subscribe(() => { render(); if (S.isReady()) { minute(); sundayAsk(); } });
  st.canSearch = !S.local; addEventListener('hashchange', render); render(); setInterval(minute, 15000);
  await S.connect();
}
S.local ? start() : gate(start);
