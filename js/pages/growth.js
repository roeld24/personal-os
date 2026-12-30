// Abitudini, obiettivi, statistiche, recap settimanale, archivio.
import { h, ic, today, addDays, monday, range, fd, cap, rel, money, nf, by, sum, DAYS, dow, diff } from '../lib.js';
import { live, all, get } from '../store.js';
import * as L from '../logic.js';
import { card, head, tabs, addBtn, empty, bar, check, kpi } from '../ui.js';
import { chart, hbars } from '../charts.js';
import { habitBtn, MOODS, moodIcon, taskRow } from './parts.js';
import { T, GOAL_CATS } from '../schema.js';

const heat = (n = 18) => { const s = addDays(monday(today()), -7 * (n - 1)), ds = range(s, diff(s, today()) + 1), p = ds.map(L.pointsOn), m = Math.max(30, ...p); return h`<div class="heat" role="img" aria-label="Punti degli ultimi ${n * 7} giorni">${ds.map((d, i) => h`<i data-tip="${cap(fd(d))}: ${p[i]} punti" style="${p[i] ? `background:color-mix(in oklab,#E0525C ${Math.round(28 + 72 * p[i] / m)}%,#3A161E)` : ''}"></i>`)}</div><div class="row small muted">Meno<div style="flex:0 0 90px;height:10px;background:linear-gradient(90deg,#3A161E,#E0525C)"></div>Più punti</div>`; };
const weeks = n => Array.from({ length: n }, (_, i) => addDays(monday(today()), -7 * (n - 1 - i)));

export function abitudini() {
  const hs = live('habits'), m = monday(today()), lvl = L.level(L.totalPoints()), wk = range(m, 7);
  return h`${head('Abitudini e punti', 'Ogni attività conclusa vale 5 punti, 10 se ha priorità alta. Il recap della giornata ne vale 5.', addBtn('habits', 'Abitudine'))}
  <div class="kpis">${kpi('Oggi', '+' + L.pointsOn(today()), '', 'pos')}${kpi('Questa settimana', L.weekPoints(m))}${kpi('Totale', nf(L.totalPoints(), 0))}${kpi('Livello', lvl.n, `${lvl.need - lvl.into} punti al prossimo`)}</div>
  <div class="grid">${card('Oggi', hs.length ? h`<div class="stack" style="gap:6px">${hs.filter(x => L.habitDue(x, today())).map(x => habitBtn(x, today()))}</div>` : empty('Aggiungi la prima abitudine e dalle un valore in punti.', 'habits', 'Abitudine'), { cls: 'c5' })}
  ${card('Questa settimana', hs.length ? h`<table class="hw"><tr><td></td>${DAYS.map((d, i) => h`<th class="small ${wk[i] === today() ? 'pos' : 'muted'}">${d[0]}</th>`)}</tr>${hs.map(x => h`<tr><td style="padding:6px 8px 6px 0"><button data-a="edit" data-col="habits" data-id="${x.id}" style="text-align:left;min-height:36px">${x.title}</button></td>${wk.map(d => h`<td>${d > today() ? h`<span class="muted" style="display:block;text-align:center">·</span>` : check(L.habitDone(x, d), 'habit', { id: x.id, d }, `${x.title}, ${fd(d)}`)}</td>`)}</tr>`)}</table>` : h`<p class="muted">Qui vedrai la settimana a colpo d’occhio.</p>`, { cls: 'c7 alt' })}
  ${card('Ultime 18 settimane', heat(), { cls: 'c12' })}</div>`;
}

const goalCard = g => { const p = L.progress(g), money_ = g.target && g.cat === 'economico'; return h`<section class="card c6"><header><h2>${g.title}</h2><button class="icon" data-a="edit" data-col="goals" data-id="${g.id}" aria-label="Modifica ${g.title}">${ic('edit')}</button></header>
  ${g.desc ? h`<p class="muted">${g.desc}</p>` : ''}<div class="row"><span class="num xl ${p >= 100 ? 'pos' : ''}">${p}%</span><div style="flex:1">${bar(p, g.status === 'in pausa' ? 'var(--muted)' : '')}</div></div>
  <div class="row wrap"><span class="pill">${cap(g.cat)}</span><span class="pill ${g.priority === 'alta' ? 'alta' : ''}">Priorità ${g.priority}</span><span class="pill ${g.status === 'raggiunto' ? 'ok' : ''}">${cap(g.status)}</span>${g.due ? h`<span class="small ${g.due < today() && g.status !== 'raggiunto' ? 'neg' : 'muted'}">entro ${rel(g.due)}</span>` : ''}</div>
  ${money_ ? h`<p>${money(L.savedFor(g))} di ${money(g.target)}</p>` : ''}
  ${g.subs?.length ? h`<ul class="subs">${g.subs.map((s, i) => h`<li class="row">${check(s.done, 'sub', { id: g.id, i, col: 'goals', f: 'subs' }, s.t)}<span class="${s.done ? 'muted' : ''}">${s.t}</span></li>`)}</ul>` : g.status !== 'raggiunto' && !money_ ? h`<div class="row"><button class="btn sm" data-a="step" data-id="${g.id}" data-v="-10">−10</button><button class="btn sm" data-a="step" data-id="${g.id}" data-v="10">+10</button></div>` : ''}
  ${p >= 100 && g.status !== 'raggiunto' ? h`<button class="btn acid" data-a="reach" data-id="${g.id}">Segna come raggiunto</button>` : ''}</section>`; };
export function obiettivi(st) {
  const c = st.goals || 'tutti', a = live('goals'), x = a.filter(g => c === 'tutti' || g.cat === c), act = x.filter(g => g.status !== 'raggiunto').sort(by(g => ({ alta: 0, media: 1, bassa: 2 })[g.priority] + (g.due || '9999'))), done = x.filter(g => g.status === 'raggiunto');
  return h`${head('Obiettivi', '', addBtn('goals', 'Obiettivo'))}${tabs('goals', c, [['tutti', 'Tutti'], ['personale', 'Personali'], ['universitario', 'Universitari'], ['professionale', 'Professionali'], ['economico', 'Economici'], ['fitness', 'Fitness']])}
  ${a.length ? h`<div class="kpis">${kpi('Attivi', act.length)}${kpi('Raggiunti', done.length, '', 'pos')}${kpi('Progresso medio', act.length ? Math.round(sum(act, L.progress) / act.length) + '%' : '0%')}</div>` : ''}
  ${act.length ? h`<div class="grid">${act.map(goalCard)}</div>` : card(a.length ? 'Nessun obiettivo attivo qui' : 'Il primo obiettivo', empty('Scrivi dove vuoi arrivare ed entro quando. Se lo dividi in passi, la percentuale si calcola da sola.', 'goals', 'Obiettivo', c === 'tutti' ? {} : { cat: c }), { cls: '' })}
  ${done.length ? card('Raggiunti', h`<ul class="list">${done.map(g => h`<li><span class="pos">${ic('check')}</span><button class="t" data-a="edit" data-col="goals" data-id="${g.id}">${g.title}</button><time>${rel(g.doneAt || today())}</time><button class="btn ghost sm" data-a="arc" data-col="goals" data-id="${g.id}">Archivia</button></li>`)}</ul>`, { cls: '' }) : ''}`;
}

/** Ultimi 90 giorni: com'è andata, cosa ho fatto, quali attività stanno con le giornate migliori. */
const moodCards = ms => { const cmp = ms.acts.filter(a => a.rated >= 3).sort((a, b) => b.mood - a.mood);
  return h`<div class="grid">${card('Com’è andata', ms.days ? hbars([5, 4, 3, 2, 1].map(n => [MOODS[n], ms.split[n - 1]]), v => v === 1 ? '1 giorno' : v + ' giorni', 'var(--s3)') : h`<p class="muted">Scegli l’umore nel recap.</p>`, { cls: 'c4' })}
  ${card('Cosa ho fatto', ms.acts.length ? hbars(ms.acts.slice(0, 8).map(a => [a.name, a.n]), v => v === 1 ? '1 giorno' : v + ' giorni', 'var(--s2)') : h`<p class="muted">Segna le attività nel recap della giornata.</p>`, { cls: 'c4' })}
  ${card('Umore e attività', cmp.length ? h`<p class="small muted">Umore medio nei giorni con quell’attività. La tua media è ${nf(ms.avg, 1)}.</p><ul class="list moods">${cmp.slice(0, 8).map(a => { const x = a.mood - ms.avg; return h`<li><span class="t">${a.name}<small>${a.rated} giorni</small></span><span class="num" style="font-size:22px">${nf(a.mood, 1)}</span><span class="small ${x >= .05 ? 'pos' : x <= -.05 ? 'neg' : 'muted'}" style="min-width:42px;text-align:right">${x >= .05 ? '+' : x <= -.05 ? '−' : ''}${nf(Math.abs(x), 1)}</span></li>`; })}</ul>` : h`<p class="muted">Servono almeno 3 giorni con umore e stessa attività per fare un confronto.</p>`, { cls: 'c4' })}</div>`; };
export function statistiche() {
  const w = weeks(12), hs = live('habits'), mood = L.series('mood', addDays(today(), -60)), lvl = L.level(L.totalPoints()), from = addDays(today(), -29), first = L.activeDays()[0], ms = L.moodStats(addDays(today(), -89));
  const rate = hs.map(x => { const s = [from, x.createdAt || from].sort()[1], ds = range(s, diff(s, today()) + 1).filter(d => L.habitDue(x, d)); return [x.title, ds.length ? Math.round(100 * ds.filter(d => L.habitDone(x, d)).length / ds.length) : 0]; }).sort(by(r => r[1], -1));
  const spend = L.byCat(L.flow(from, today()).tx).slice(0, 7), lab = x => fd(x);
  if (!first && !spend.length) return h`${head('Statistiche')}${card('Ancora niente da misurare', h`<p class="muted">Completa un’attività o un’abitudine: i grafici si costruiscono con i tuoi dati, giorno dopo giorno.</p>`, { cls: '' })}`;
  return h`${head('Statistiche', first ? `Dal ${fd(first, { day: 'numeric', month: 'long', year: 'numeric' })}` : '')}
  <div class="kpis">${kpi('Livello', lvl.n, `${nf(L.totalPoints(), 0)} punti`)}${kpi('Attività chiuse', L.doneBetween('0', '9').length)}${kpi('Allenamenti', all('workouts').length)}${kpi('Obiettivi raggiunti', all('goals').filter(g => g.status === 'raggiunto').length)}${kpi('Libri letti', all('books').filter(b => b.status === 'letto').length)}</div>
  ${ms.days || ms.acts.length ? moodCards(ms) : ''}
  <div class="grid">${card('Punti per settimana', chart({ type: 'bars', xf: lab, xh: 'Settimana dal', series: [{ name: 'Punti', color: 'var(--s1)', pts: w.map(x => ({ x, y: L.weekPoints(x) })) }] }), { cls: 'c6' })}
  ${card('Attività chiuse per settimana', chart({ type: 'bars', xf: lab, xh: 'Settimana dal', series: [{ name: 'Attività', color: 'var(--s2)', pts: w.map(x => ({ x, y: L.doneBetween(x, addDays(x, 6)).length })) }] }), { cls: 'c6' })}
  ${card('Umore, da 1 a 5', mood.length ? chart({ series: [{ name: 'Umore', color: 'var(--s3)', pts: mood }] }) : h`<p class="muted">Compila il recap della giornata per vedere l’andamento.</p>`, { cls: 'c6', act: ms.avg ? h`<span class="num" style="font-size:24px">${nf(ms.avg, 1)}</span>` : '' })}
  ${card('Costanza, ultimi 30 giorni', rate.length ? hbars(rate, v => v + '%', 'var(--s1)', 100) : h`<p class="muted">Nessuna abitudine attiva.</p>`, { cls: 'c6' })}
  ${card('Ultime 18 settimane', heat(), { cls: 'c7' })}${card('Spese, ultimi 30 giorni', spend.length ? hbars(spend, v => money(v), 'var(--s3)') : h`<p class="muted">Nessuna spesa registrata.</p>`, { cls: 'c5' })}</div>`;
}

export function recap(st) {
  const m = st.week || monday(today()), e = addDays(m, 6), pr = addDays(m, -7), to = e < today() ? e : today(), done = L.doneBetween(m, e), f = L.flow(m, e), pf = L.flow(pr, addDays(pr, 6)), wo = all('workouts').filter(w => w.date >= m && w.date <= e);
  const open = live('tasks').filter(t => (!t.repeat || t.repeat === 'no') && t.status !== 'fatto' && t.date && t.date <= e), reached = all('goals').filter(g => g.doneAt >= m && g.doneAt <= e && g.status === 'raggiunto'), act = live('goals').filter(g => g.status !== 'raggiunto');
  const hs = live('habits'), due = m <= to ? hs.flatMap(x => range(m, diff(m, to) + 1).filter(d => L.habitDue(x, d)).map(d => L.habitDone(x, d))) : [], wk = get('weeks', m) || {};
  const at = (k, d) => L.series(k).filter(p => p.x <= d).pop()?.y, delta = (k, u) => { const a = at(k, addDays(m, -1)), b = at(k, e); return b == null ? '–' : nf(b) + ' ' + u + (a != null && a !== b ? ` (${b > a ? '+' : '−'}${nf(Math.abs(b - a))})` : ''); };
  return h`${head('Recap settimanale', `${fd(m)} – ${fd(e, { day: 'numeric', month: 'long' })}`, h`<button class="icon" data-a="week" data-v="${pr}" aria-label="Settimana precedente">${ic('left')}</button><button class="icon" data-a="week" data-v="${addDays(m, 7)}" aria-label="Settimana successiva">${ic('right')}</button>`)}
  <div class="kpis">${kpi('Punti', L.weekPoints(m), `${L.weekPoints(pr)} la precedente`, 'pos')}${kpi('Attività chiuse', done.length, `${open.length} ancora aperte`)}${kpi('Abitudini', due.length ? Math.round(100 * due.filter(Boolean).length / due.length) + '%' : '–')}${kpi('Allenamenti', wo.length)}${kpi('Spese', money(f.out, 0), `${money(pf.out, 0)} la precedente`)}</div>
  <div class="grid">
  ${card('Obiettivi', h`${reached.map(g => h`<p class="row pos">${ic('check')}<span>${g.title}: raggiunto</span></p>`)}${act.length ? h`<ul class="list">${act.map(g => h`<li><button class="t" data-a="edit" data-col="goals" data-id="${g.id}">${g.title}</button><div style="flex:0 0 90px">${bar(L.progress(g))}</div><span class="r">${L.progress(g)}%</span></li>`)}</ul>` : reached.length ? '' : empty('Nessun obiettivo attivo.', 'goals', 'Obiettivo')}`, { cls: 'c6' })}
  ${card('Ancora da completare', open.length ? h`<ul class="list scrolly">${open.map(t => taskRow(t))}</ul><button class="btn sm" style="align-self:flex-start" data-a="postpone" data-w="${m}">Sposta tutto a lunedì prossimo</button>` : h`<p class="muted">Niente in sospeso.</p>`, { cls: 'c6 alt' })}
  ${card('Completate', done.length ? h`<ul class="list scrolly">${done.map(t => h`<li><span class="pos">${ic('check')}</span><span class="t">${t.title}</span><time>${fd(t.on, { weekday: 'short' })}</time></li>`)}</ul>` : h`<p class="muted">Nessuna attività chiusa in questa settimana.</p>`, { cls: 'c4' })}
  ${card('Corpo', h`<ul class="list"><li><span class="t">Peso</span><span class="r">${delta('weight', 'kg')}</span></li><li><span class="t">Girovita</span><span class="r">${delta('waist', 'cm')}</span></li></ul><button class="btn sm" data-a="weigh" style="align-self:flex-start">Registra misure</button>`, { cls: 'c4' })}
  ${card('Dove sono andati i soldi', f.out ? hbars(L.byCat(f.tx).slice(0, 5), v => money(v), 'var(--s3)') : h`<p class="muted">Nessuna spesa.</p>`, { cls: 'c4' })}
  ${card('Riflessione', wk.good || wk.next ? h`${wk.good ? h`<div><span class="muted small">Che cosa ha funzionato</span><p>${wk.good}</p></div>` : ''}${wk.next ? h`<div><span class="muted small">Su cosa punto adesso</span><p>${wk.next}</p></div>` : ''}<button class="btn sm" data-a="reflect" data-w="${m}" style="align-self:flex-start">Modifica</button>` : h`<p class="muted">Due righe bastano: che cosa ha funzionato e su cosa punti la prossima settimana.</p><button class="btn pri" data-a="reflect" data-w="${m}" style="align-self:flex-start">Scrivi la riflessione</button>`, { cls: 'c12' })}</div>`;
}

export function archivio() {
  const x = Object.keys(T).flatMap(c => all(c).filter(d => d.archived).map(d => ({ c, d })));
  return h`${head('Archivio', 'Quello che hai concluso resta qui e continua a contare nelle statistiche.')}${card(x.length ? x.length === 1 ? '1 elemento' : `${x.length} elementi` : 'Vuoto', x.length ? h`<ul class="list">${x.map(({ c, d }) => h`<li><span class="muted">${ic(T[c].icon)}</span><span class="t">${d.title || d.name || d.body?.split('\n')[0]}<small>${T[c].name}</small></span><button class="btn sm" data-a="arc" data-on="0" data-col="${c}" data-id="${d.id}">Ripristina</button><button class="btn ghost sm" data-a="del" data-col="${c}" data-id="${d.id}">Elimina</button></li>`)}</ul>` : h`<p class="muted">Apri un’attività, un obiettivo o un progetto e scegli “Archivia”.</p>`, { cls: '' })}`;
}
