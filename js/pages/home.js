import { h, ic, today, nowTime, addDays, diff, fdl, cap, rel, money, by, monday, sum, D } from '../lib.js';
import { live, get, all } from '../store.js';
import * as L from '../logic.js';
import { card, addBtn, empty, bar, check, kpi } from '../ui.js';
import { quoteOf } from '../quotes.js';
import { taskRow, goalMini, newsItem, habitBtn, moodIcon, latestNews, actTags } from './parts.js';
import { homePill } from './cyber.js';
import { scene } from '../scene.js';

const greet = () => { const x = new Date().getHours(); return x < 5 ? 'Ancora in piedi' : x < 13 ? 'Buongiorno' : x < 18 ? 'Buon pomeriggio' : 'Buonasera'; };
export default function home() {
  const t = today(), q = quoteOf(t), S = L.settings(), days = L.day(t);
  const late = L.overdue(), ag = L.agenda(t), tasks = [...late, ...L.tasksOn(t)], inbox = live('tasks').filter(x => !x.date && x.status !== 'fatto');
  const next = []; for (let i = 0; i < 15 && next.length < 6; i++) { const d = addDays(t, i); for (const x of L.agenda(d)) if (x.kind !== 'task' && !(i === 0 && x.time && x.time < nowTime())) next.push({ ...x, d }); }
  const habits = live('habits').filter(x => L.habitDue(x, t)), lvl = L.level(L.totalPoints());
  const goals = live('goals').filter(g => g.status !== 'raggiunto').sort(by(g => ({ alta: 0, media: 1, bassa: 2 })[g.priority] + (g.due || '9999')));
  const cd = live('events').filter(e => e.countdown || e.kind === 'compleanno').map(e => ({ e, d: L.nextDate(e) })).filter(x => x.d && (x.e.countdown || diff(t, x.d) <= 30)).sort(by(x => x.d)).slice(0, 5);
  const accs = live('accounts'), [ma, mb] = L.monthRange(t.slice(0, 7)), f = L.flow(ma, mb), news = latestNews(), w = L.last('weight'), done = L.doneBetween(monday(t), t).length;
  return h`
  <section class="hero">${scene}<div class="txt">
    <h1 id="greet">${greet()}${S.name ? ', ' + S.name : ''}</h1><p>${cap(fdl(t))}</p><div class="clock" id="clock">${nowTime()}</div>
    <blockquote>${q.text}<cite>${q.who} <span>${q.src}</span></cite></blockquote></div></section>
  <div class="quick">${[['tasks', 'check', 'Attività'], ['tx', 'card', 'Spesa'], ['events', 'cal', 'Impegno'], ['notes', 'note', 'Nota'], ['goals', 'target', 'Obiettivo'], ['habits', 'bolt', 'Abitudine']].map(([c, i, l]) => h`<button data-a="add" data-col="${c}">${ic(i)}${l}</button>`)}</div>
  ${L.weighInDue() ? h`<section class="card hot"><div class="row wrap between"><div><h2>Check della domenica</h2><p class="muted">Quanto misura il girovita e quanto pesi questa settimana?</p></div><button class="btn acid" data-a="weigh">${ic('scale')}Registra</button></div></section>` : ''}
  <div class="grid">
    ${card('Da fare oggi', tasks.length || inbox.length ? h`<ul class="list">${tasks.slice(0, 9).map(x => taskRow(x, late.includes(x) ? '' : t))}${tasks.length ? '' : h`<li class="muted">Niente in programma per oggi.</li>`}</ul>${tasks.length > 9 || inbox.length ? h`<a href="#planner">${tasks.length > 9 ? `Altre ${tasks.length - 9} oggi. ` : ''}${inbox.length ? `${inbox.length} senza data` : 'Vedi tutte'}</a>` : ''}` : empty('Giornata libera. Aggiungi la prima attività, anche scrivendo “studiare domani 15:00”.', 'tasks', 'Attività'), { cls: 'c7', act: h`<button class="icon" data-a="add" data-col="tasks" aria-label="Aggiungi attività">${ic('plus')}</button>` })}
    ${card('Abitudini', habits.length ? h`<div class="stack" style="gap:6px">${habits.map(x => habitBtn(x, t))}</div><div class="stack" style="gap:7px;margin-top:auto"><div class="row between small"><span>Livello ${lvl.n}</span><span class="muted">${lvl.into} / ${lvl.need} punti</span></div>${bar(lvl.into / lvl.need * 100)}</div>` : empty('Scegli le attività che ti fanno guadagnare punti.', 'habits', 'Abitudine'), { cls: 'c5 alt', act: h`<span class="num pos">+${L.pointsOn(t)}</span>` })}
    ${card('Prossimi impegni', next.length ? h`<ul class="list">${next.map(x => h`<li><button class="t" data-a="edit" data-col="${x.col}" data-id="${x.id}">${x.title}${x.sub ? h`<small>${x.sub}</small>` : ''}</button><time>${rel(x.d)}${x.time ? h`<br>${x.time}` : ''}</time></li>`)}</ul>` : empty('Nei prossimi 14 giorni non c’è nulla.', 'events', 'Impegno'), { cls: 'c4' })}
    ${card('Countdown', cd.length ? h`<div>${cd.map(({ e, d }) => h`<button class="count" data-a="edit" data-col="events" data-id="${e.id}"><b>${diff(t, d) || 'Oggi'}</b><span>${e.kind === 'compleanno' ? 'Compleanno di ' : ''}${e.title}<br><small class="muted">${diff(t, d) ? (diff(t, d) === 1 ? 'giorno · ' : 'giorni · ') : ''}${rel(d)}</small></span></button>`)}</div>` : empty('Un esame, un viaggio, un concerto: quanto manca?', 'events', 'Evento', { kind: 'evento', countdown: true }), { cls: 'c4' })}
    ${card('Recap di oggi', days.did || days.felt || days.mood || days.acts?.length ? h`<div class="row">${days.mood ? h`<span style="color:var(--acid)">${moodIcon(days.mood)}</span>` : ''}<div>${actTags(days.acts)}${days.did ? h`<p>${days.did}</p>` : ''}${days.felt ? h`<p class="muted">${days.felt}</p>` : ''}</div></div><button class="btn sm" data-a="recap" style="align-self:flex-start;margin-top:auto">Modifica</button>` : h`<p class="muted">Com’è andata? Scegli l’umore, poi segna cosa hai fatto.</p><div class="mood">${[1, 2, 3, 4, 5].map(n => h`<button data-a="recap" data-m="${n}" aria-label="Umore ${n} su 5">${moodIcon(n)}</button>`)}</div>`, { cls: 'c4 alt' })}
    ${card('Obiettivi attivi', goals.length ? h`<div class="stack" style="gap:16px">${goals.slice(0, 4).map(goalMini)}</div>` : empty('Nessun obiettivo ancora. Parti da uno solo.', 'goals', 'Obiettivo'), { cls: 'c7', act: h`<a class="small" href="#obiettivi">Tutti</a>` })}
    ${card('Finanze', accs.length || f.tx.length ? h`<div><span class="muted small">Patrimonio totale</span><div class="num xl">${money(L.netWorth(), 0)}</div></div><div class="row wrap" style="gap:22px;margin-top:auto"><div><span class="muted small">Entrate del mese</span><div class="num pos" style="font-size:24px">${money(f.in, 0)}</div></div><div><span class="muted small">Uscite del mese</span><div class="num neg" style="font-size:24px">${money(f.out, 0)}</div></div><div><span class="muted small">Risparmio</span><div class="num" style="font-size:24px">${money(f.save, 0)}</div></div></div>` : empty('Aggiungi il primo conto con il saldo attuale: il patrimonio si calcola da solo.', 'accounts', 'Conto'), { cls: 'c5 hot', act: h`<a class="small" href="#finanze">Apri</a>` })}
    ${card('Notizie del giorno', news ? h`<div class="stack">${news.items.filter(x => x.top).concat(news.items.filter(x => !x.top)).slice(0, 4).map((x, i) => newsItem(x, i === 0))}</div>` : h`<p class="muted">Le notizie arrivano ogni mattina. Puoi anche cercarle subito dalla pagina News.</p>`, { cls: 'c8', act: h`<a class="small" href="#news">Tutte</a>` })}
    ${card('I tuoi progressi', h`<div class="stack" style="gap:16px"><div><span class="muted small">Punti questa settimana</span><div class="num xl pos">${L.weekPoints(monday(t))}</div></div><div class="row" style="gap:26px"><div><span class="muted small">Attività chiuse</span><div class="num">${done}</div></div><div><span class="muted small">Allenamenti</span><div class="num">${all('workouts').filter(x => x.date >= monday(t)).length}</div></div>${w ? h`<div><span class="muted small">Peso</span><div class="num">${String(w.y).replace('.', ',')}</div></div>` : ''}</div></div><a href="#recap" class="small" style="margin-top:auto">Apri il recap settimanale</a>`, { cls: 'c4' })}
    ${homePill()}
  </div>`;
}
export const tick = () => { const c = document.getElementById('clock'); if (c) c.textContent = nowTime(); };
