import { h, ic, today, addDays, addMonths, monday, range, dow, D, DAYS, cap, fd, fdl, by, group } from '../lib.js';
import { live } from '../store.js';
import * as L from '../logic.js';
import { card, head, tabs, addBtn, empty, check } from '../ui.js';
import { taskRow } from './parts.js';

const ev = (x, d) => h`<button class="ev ${x.kind} ${x.done ? 'done' : ''}" data-a="edit" data-col="${x.col}" data-id="${x.id}">${x.time ? h`<b>${x.time}</b> ` : ''}${x.title}</button>`;
const nav = (lab, step) => h`<div class="row"><button class="icon" data-a="shift" data-v="-${step}" aria-label="Indietro">${ic('left')}</button><h2 style="min-width:130px;text-align:center">${lab}</h2><button class="icon" data-a="shift" data-v="${step}" aria-label="Avanti">${ic('right')}</button><button class="btn sm" data-a="shift" data-v="0">Oggi</button></div>`;
const sel = (k, cur, l, opts) => h`<select id="flt-${k}" data-f="${k}" aria-label="${l}" style="width:auto;flex:1;min-width:130px">${[['', l], ...opts].map(([v, t]) => h`<option value="${v}"${v === cur ? h` selected` : ''}>${t}</option>`)}</select>`;
export default function planner(st) {
  const v = st.planner || 'giorno', d = st.date || today(); let body;
  if (v === 'giorno') { const a = L.agenda(d), ev_ = a.filter(x => x.kind !== 'task'), late = d === today() ? L.overdue() : [], tk = L.tasksOn(d);
    body = h`${nav(d === today() ? 'Oggi' : cap(fd(d, { weekday: 'short', day: 'numeric', month: 'short' })), 'd1')}<div class="grid">
      ${card('Impegni e scadenze', ev_.length ? h`<ul class="list">${ev_.map(x => h`<li><time style="min-width:46px;text-align:left">${x.time || 'Tutto il dì'}</time><button class="t" data-a="edit" data-col="${x.col}" data-id="${x.id}">${x.title}${x.sub ? h`<small>${x.sub}</small>` : ''}</button></li>`)}</ul>` : empty('Nessun impegno.', 'events', 'Appuntamento', { date: d }), { cls: 'c5' })}
      ${card('Attività', late.length || tk.length ? h`<ul class="list">${late.map(t => taskRow(t))}${tk.sort(by(t => t.time || '99')).map(t => taskRow(t, d))}</ul>` : empty('Nessuna attività.', 'tasks', 'Attività', { date: d }), { cls: 'c7' })}</div>`; }
  else if (v === 'settimana') { const m = monday(d); body = h`${nav(`${fd(m)} – ${fd(addDays(m, 6))}`, 'd7')}<div class="week">${range(m, 7).map((x, i) => h`<section class="${x === today() ? 'now' : ''}"><h3><button data-a="day" data-d="${x}">${DAYS[i]} ${+x.slice(8)}</button></h3>${L.agenda(x).map(e => ev(e, x))}</section>`)}</div>`; }
  else if (v === 'mese') { const f = d.slice(0, 8) + '01', s = monday(f), n = Math.ceil((dow(f) + D(addDays(addMonths(f, 1), -1)).getDate()) / 7) * 7;
    body = h`${nav(cap(fd(f, { month: 'long', year: 'numeric' })), 'm1')}<div class="month">${DAYS.map(x => h`<span>${x}</span>`)}${range(s, n).map(x => { const a = L.agenda(x); return h`<button class="${x.slice(0, 7) !== f.slice(0, 7) ? 'out' : ''} ${x === today() ? 'now' : ''}" data-a="day" data-d="${x}" aria-label="${fdl(x)}, ${a.length} elementi"><b>${+x.slice(8)}</b>${a.slice(0, 3).map(e => h`<em>${e.title}</em>`)}${a.length > 3 ? h`<span class="muted small">+${a.length - 3}</span>` : ''}</button>`; })}</div>`; }
  else { const F = st.f || {}, all = live('tasks'), cats = [...new Set(all.map(t => t.category).filter(Boolean))].sort();
    const x = all.filter(t => (!F.cat || t.category === F.cat) && (!F.pri || t.priority === F.pri) && (F.stato ? (F.stato === 'aperte' ? t.status !== 'fatto' : t.status === F.stato) : t.status !== 'fatto'));
    const g = group(x.sort(by(t => (t.date || '9999') + (t.time || '99'))), t => t.status === 'fatto' ? 'Fatte' : t.repeat && t.repeat !== 'no' ? 'Ricorrenti' : !t.date ? 'Senza data' : t.date < today() ? 'In ritardo' : t.date === today() ? 'Oggi' : t.date <= addDays(today(), 7) ? 'Prossimi 7 giorni' : 'Più avanti');
    body = h`<div class="row wrap">${sel('cat', F.cat, 'Tutte le categorie', cats.map(c => [c, c]))}${sel('pri', F.pri, 'Ogni priorità', [['alta', 'Alta'], ['media', 'Media'], ['bassa', 'Bassa']])}${sel('stato', F.stato, 'Da completare', [['da fare', 'Da fare'], ['in corso', 'In corso'], ['fatto', 'Fatte']])}</div>
    ${g.size ? h`<div class="grid">${[...g].map(([k, a]) => card(k, h`<ul class="list">${a.map(t => taskRow(t, k === 'Ricorrenti' ? today() : ''))}</ul>`, { cls: 'c6', act: h`<span class="num" style="font-size:22px">${a.length}</span>` }))}</div>` : card('Tutto fatto', empty('Nessuna attività con questi filtri.', 'tasks', 'Attività'), { cls: '' })}`; }
  return h`${head('Planner', '', h`${addBtn('tasks', 'Attività', { date: v === 'giorno' ? d : today() })}${addBtn('events', 'Appuntamento', { date: v === 'giorno' ? d : today() })}`)}${tabs('planner', v, [['giorno', 'Giorno'], ['settimana', 'Settimana'], ['mese', 'Mese'], ['lista', 'To-do']])}${body}`;
}
