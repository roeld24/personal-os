// Regole dell'app, senza HTML: calendario, punti, finanze, obiettivi, promemoria.
import { all, live, get, save, isReady, gcal } from './store.js';
import { today, addDays, addMonths, diff, dow, D, sum, by, monday, range, nowTime, parseNum, iso } from './lib.js';

export const settings = () => get('settings', 'main') || {};
export const day = d => get('days', d) || {};

// ---- ricorrenze
const monthDay = (base, d) => { const b = +base.slice(8), x = D(d), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return x.getDate() === Math.min(b, last); };
export function occurs(it, d) {
  if (!it.date) return false;
  const r = it.repeat || 'no';
  if (r === 'yearly') return it.date.slice(5) === d.slice(5) || (it.date.slice(5) === '02-29' && d.slice(5) === '02-28' && monthDay('2000-01-29', d)) ? d >= it.date || it.kind === 'compleanno' : false;
  if (d < it.date) return false;
  if (r === 'daily') return true;
  if (r === 'weekdays') return dow(d) < 5;
  if (r === 'weekly') return dow(d) === dow(it.date);
  if (r === 'monthly') return monthDay(it.date, d);
  return it.date === d;
}
export function nextDate(it, from = today()) {
  if (!it.date) return null;
  if ((it.repeat || 'no') === 'no') return it.date >= from ? it.date : null;
  for (let i = 0; i < 1500; i++) { const d = addDays(from, i); if (occurs(it, d)) return d; }
  return null;
}
const recurring = t => t.repeat && t.repeat !== 'no';
export const taskDone = (t, d = today()) => recurring(t) ? !!t.doneDates?.[d] : t.status === 'fatto';
export const toggleTask = (t, d = today()) => recurring(t)
  ? save('tasks', t.id, { doneDates: { [d]: !t.doneDates?.[d] } })
  : save('tasks', t.id, t.status === 'fatto' ? { status: 'da fare', doneAt: '' } : { status: 'fatto', doneAt: today() });
export const overdue = () => live('tasks').filter(t => !recurring(t) && t.status !== 'fatto' && t.date && t.date < today()).sort(by(t => t.date));
export const tasksOn = d => live('tasks').filter(t => occurs(t, d));
/** Attività completate in [a,b], incluse le ripetizioni e quelle archiviate. */
export function doneBetween(a, b) {
  const out = [];
  for (const t of all('tasks')) {
    if (recurring(t)) { for (const d in t.doneDates || {}) if (t.doneDates[d] && d >= a && d <= b) out.push({ ...t, on: d }); }
    else if (t.status === 'fatto' && t.doneAt >= a && t.doneAt <= b) out.push({ ...t, on: t.doneAt });
  }
  return out.sort(by(t => t.on));
}
/** Tutto quello che succede in un giorno, da ogni sezione. */
export function agenda(d) {
  const o = [];
  for (const e of live('events')) if (occurs(e, d)) o.push({ col: 'events', id: e.id, kind: 'event', title: e.kind === 'compleanno' ? 'Compleanno: ' + e.title : e.title, time: e.time, sub: e.place });
  for (const e of gcal.items) if (e.date === d) o.push({ col: 'gcal', id: e.id, kind: 'gcal', title: e.title, time: e.time, sub: e.place });
  for (const t of tasksOn(d)) o.push({ col: 'tasks', id: t.id, kind: 'task', title: t.title, time: t.time, done: taskDone(t, d), pr: t.priority });
  for (const g of live('goals')) if (g.due === d && g.status !== 'raggiunto') o.push({ col: 'goals', id: g.id, kind: 'goal', title: 'Scade: ' + g.title });
  for (const c of live('career')) if (c.date === d) o.push({ col: 'career', id: c.id, kind: 'career', title: (c.type === 'esame' ? 'Esame: ' : 'Scadenza: ') + c.title, time: c.time });
  for (const r of live('recurring')) if (r.next === d) o.push({ col: 'recurring', id: r.id, kind: 'money', title: (r.kind === 'in' ? 'Entrata: ' : 'Pagamento: ') + r.title });
  for (const x of live('digital')) if (x.renew === d) o.push({ col: 'digital', id: x.id, kind: 'digital', title: 'Rinnovo: ' + x.title });
  return o.sort(by(x => (x.time || (x.kind === 'task' ? '99' : '00'))));
}

// ---- abitudini e punti
export const habitDue = (h, d) => !h.days?.length || h.days.includes(dow(d));
export const habitDone = (h, d) => day(d).habits?.[h.id] ?? (h.auto === 'workout' && all('workouts').some(w => w.date === d));
export const toggleHabit = (h, d = today()) => save('days', d, { habits: { [h.id]: !habitDone(h, d) } });
export const taskPoints = t => t.priority === 'alta' ? 10 : 5;
export const pointsOn = d => sum(all('habits').filter(h => habitDone(h, d)), h => h.points) + sum(doneBetween(d, d), taskPoints) + (day(d).did || day(d).felt || day(d).acts?.length ? 5 : 0);
export function streak(h) {
  let n = 0, d = today(); if (!habitDone(h, d)) d = addDays(d, -1);
  for (let i = 0; i < 730; i++, d = addDays(d, -1)) { if (habitDone(h, d)) n++; else if (habitDue(h, d)) break; }
  return n;
}
export function activeDays() {
  const s = new Set(all('days').map(x => x.id)); all('workouts').forEach(w => s.add(w.date)); doneBetween('0000', '9999').forEach(t => s.add(t.on)); return [...s].sort();
}
export const totalPoints = () => sum(activeDays(), pointsOn);
/** Livello n richiede 100·n·(n+1)/2 punti. */
export const level = p => { let n = 1, need = 100, from = 0; while (p >= from + need) { from += need; n++; need = 100 * n; } return { n, into: p - from, need }; };

// ---- finanze
export const CATS = ['Casa', 'Spesa', 'Ristoranti', 'Trasporti', 'Salute', 'Sport', 'Studio', 'Tecnologia', 'Abbonamenti', 'Svago', 'Vestiti', 'Regali', 'Viaggi', 'Altro'];
export const CATS_IN = ['Stipendio', 'Paghetta', 'Borsa di studio', 'Rimborso', 'Vendita', 'Interessi', 'Altro'];
export const balance = (a, upto = today()) => (a.opening || 0) + sum(all('tx').filter(t => t.date >= (a.since || '') && t.date <= upto), t =>
  t.kind === 'transfer' ? (t.account === a.id ? -t.amount : 0) + (t.to === a.id ? t.amount : 0) : t.account !== a.id ? 0 : t.kind === 'out' ? -t.amount : t.amount);
export const netWorth = (d = today()) => sum(all('accounts').filter(a => !a.archived && (a.since || '') <= d), a => balance(a, d));
export function flow(a, b) { const x = all('tx').filter(t => t.date >= a && t.date <= b), i = sum(x.filter(t => t.kind === 'in'), t => t.amount), o = sum(x.filter(t => t.kind === 'out'), t => t.amount); return { in: i, out: o, save: i - o, tx: x }; }
export const monthRange = m => [m + '-01', addDays(addMonths(m + '-01', 1), -1)];
export const months = n => { const m = today().slice(0, 7) + '-01'; return Array.from({ length: n }, (_, i) => addMonths(m, i - n + 1).slice(0, 7)); };
export const byCat = tx => { const m = {}; for (const t of tx) if (t.kind === 'out') m[t.cat || 'Altro'] = (m[t.cat || 'Altro'] || 0) + t.amount; return Object.entries(m).sort((a, b) => b[1] - a[1]); };
export function worthSeries() {
  const s = live('accounts').map(a => a.since).filter(Boolean).sort()[0]; if (!s) return [];
  const n = diff(s, today()); if (n < 1) return [];
  const step = n <= 60 ? 1 : n <= 400 ? 7 : 30, o = []; for (let i = n; i > 0; i -= step) o.unshift(addDays(today(), i - n)); 
  return [s, ...o.filter(d => d > s)].map(d => ({ x: d, y: netWorth(d) }));
}
export const monthly = r => r.cycle === 'yearly' ? r.amount / 12 : r.cycle === 'weekly' ? r.amount * 52 / 12 : r.amount;
export const advance = (r, d) => r.cycle === 'weekly' ? addDays(d, 7) : addMonths(d, r.cycle === 'yearly' ? 12 : 1, r.anchor || +d.slice(8));
export async function postRecurring(r, d) {
  // id deterministico: due dispositivi aperti insieme non creano doppioni
  if (!await save('tx', `rec-${r.id}-${d}`, { kind: r.kind || 'out', amount: r.amount, cat: r.cat || 'Abbonamenti', account: r.account || '', note: r.title, date: d, rec: r.id })) return false;
  return save('recurring', r.id, { next: advance(r, d), anchor: r.anchor || +d.slice(8) });
}
let posting = false;
export async function autoPost() {
  if (posting || !isReady('tx', 'recurring')) return; posting = true;
  try { for (const r0 of live('recurring')) { let r = { ...r0 }; if (r.auto === false || !r.next || !r.amount) continue;
    r.anchor ||= +r.next.slice(8);
    for (let i = 0; i < 36 && r.next <= today(); i++) { if (!await postRecurring(r, r.next)) break; r.next = advance(r, r.next); } } }
  finally { posting = false; }
}
const KW = { Spesa: /coop|migros|esselunga|conad|lidl|aldi|carrefour|supermerc|spesa|denner|eurospin/i, Ristoranti: /pizz|ristor|bar\b|caff|sushi|kebab|pranzo|cena|mcdon|burger|gelat|colazione|aperitiv/i, Trasporti: /benzina|treno|bus|taxi|uber|metro|parchegg|autostrad|diesel|ffs|sbb|trenitalia|italo/i, Sport: /palestra|gym|proteine|integrator|creatina/i, Salute: /farmac|medic|dentist|visita/i, Studio: /libr[oi]|corso|universit|tasse uni|stampa/i, Tecnologia: /amazon|cavo|pc|telefono|monitor|tastiera/i, Abbonamenti: /netflix|spotify|disney|prime|icloud|youtube|claude|chatgpt/i, Casa: /affitto|bollett|luce|gas|internet|ikea/i, Vestiti: /zara|scarpe|maglia|nike|vestit|h&m/i, Viaggi: /volo|hotel|airbnb|ryanair/i, Svago: /cinema|concerto|gioco|steam|birra|disco/i, Regali: /regalo/i };
export function guessCat(note) {
  const w = (note || '').trim().toLowerCase(); if (!w) return '';
  const past = all('tx').filter(t => t.kind === 'out' && t.note && t.cat && t.note.toLowerCase() === w).pop(); if (past) return past.cat;
  return Object.keys(KW).find(k => KW[k].test(w)) || '';
}

// ---- obiettivi
export function progress(g) {
  if (g.status === 'raggiunto') return 100;
  if (g.subs?.length) return Math.round(100 * g.subs.filter(s => s.done).length / g.subs.length);
  if (g.target) return Math.max(0, Math.min(100, Math.round(100 * savedFor(g) / g.target)));
  return +g.progress || 0;
}
export const savedFor = g => { const a = g.account && get('accounts', g.account); return a ? balance(a) : +g.saved || 0; };
export const msProgress = c => c.milestones?.length ? Math.round(100 * c.milestones.filter(m => m.done).length / c.milestones.length) : null;

// ---- salute
/** Stato del collegamento con il telefono. */
export let phone = null; export const setPhone = x => { phone = x; };
export const METRICS = { weight: ['Peso', 'kg'], waist: ['Girovita', 'cm'], chest: ['Petto', 'cm'], arm: ['Braccio', 'cm'], hips: ['Fianchi', 'cm'], thigh: ['Coscia', 'cm'], steps: ['Passi', ''], sleep: ['Sonno', 'ore'], kcal: ['Calorie', 'kcal'], prot: ['Proteine', 'g'], carb: ['Carboidrati', 'g'], fat: ['Grassi', 'g'] };
export const LIMITS = { weight: [25, 350], waist: [35, 250], sleep: [0, 24], steps: [0, 150000], kcal: [0, 20000] };
export const series = (k, from = '') => all('days').filter(d => d[k] != null && d[k] !== '' && d.id >= from).sort(by(d => d.id)).map(d => ({ x: d.id, y: +d[k] }));
export const last = k => series(k).pop();
export function weighInDue() {
  if (!isReady('days')) return false;
  const sunday = dow(today()) === 6 ? today() : addDays(monday(today()), -1);
  if (diff(sunday, today()) > 2) return false;
  // nessun arretrato prima del primo utilizzo
  if (sunday !== today() && !all('days').some(d => d.id < sunday)) return false;
  return !(all('days').some(d => d.id >= sunday && d.weight) && all('days').some(d => d.id >= sunday && d.waist));
}
export const exercises = () => [...new Set(all('workouts').flatMap(w => (w.ex || []).map(e => e.name)))].sort();
export const lift = name => all('workouts').filter(w => w.ex?.some(e => e.name === name)).sort(by(w => w.date)).map(w => ({ x: w.date, y: Math.max(0, ...w.ex.filter(e => e.name === name).flatMap(e => e.sets.map(s => +s.w || 0))) }));
export const lastSets = name => all('workouts').sort(by(w => w.date)).flatMap(w => w.ex || []).filter(e => e.name === name).pop()?.sets;

// ---- promemoria
export function reminders() {
  const t = today(), o = [], add = (tone, text, col, id, when) => o.push({ tone, text, col, id, when });
  for (const x of overdue()) add('late', x.title, 'tasks', x.id, x.date);
  for (const e of live('events')) { const d = nextDate(e), n = d ? diff(t, d) : 99, lim = e.kind === 'compleanno' ? 7 : e.countdown ? 7 : 1; if (n <= lim && !(n === 0 && e.time && e.time < nowTime())) add('soon', (e.kind === 'compleanno' ? 'Compleanno di ' : '') + e.title + (e.time ? ' alle ' + e.time : ''), 'events', e.id, d); }
  for (const g of live('goals')) if (g.due && g.status !== 'raggiunto' && diff(t, g.due) <= 7) add(g.due < t ? 'late' : 'soon', 'Obiettivo: ' + g.title, 'goals', g.id, g.due);
  for (const c of live('career')) if (c.date && c.date >= t && diff(t, c.date) <= 14) add('soon', c.title, 'career', c.id, c.date);
  for (const r of live('recurring')) if (r.next && diff(t, r.next) <= 3) add(r.next < t ? 'late' : 'soon', (r.kind === 'in' ? 'In arrivo: ' : 'In addebito: ') + r.title, 'recurring', r.id, r.next);
  for (const x of live('digital')) { if (x.renew && diff(t, x.renew) <= 30) add(x.renew < t ? 'late' : 'soon', 'Rinnovo: ' + x.title, 'digital', x.id, x.renew); if (x.type === 'backup' && x.every) { const n = x.last ? addDays(x.last, +x.every) : t; if (n <= t) add('late', 'Backup da fare: ' + x.title, 'digital', x.id, n); } }
  return o.sort(by(x => x.when));
}

// ---- testo libero: "palestra domani 18:00 !alta #sport"
export function parseTask(s) {
  const o = {}, t = today(); let x = ' ' + s + ' ';
  const eat = (re, f) => { const m = x.match(re); if (m && f(m) !== false) x = x.replace(m[0], ' '); };
  eat(/\s!(alta|media|bassa)\b/i, m => { o.priority = m[1].toLowerCase(); });
  eat(/\s#([\p{L}\d-]+)/u, m => { o.category = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(); });
  eat(/\s(?:alle\s+|ore\s+)([01]?\d|2[0-3])(?:[:.]([0-5]\d))?(?=\s)/i, m => { o.time = m[1].padStart(2, '0') + ':' + (m[2] || '00'); });
  if (!o.time) eat(/\s([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, m => { o.time = m[1].padStart(2, '0') + ':' + m[2]; });
  eat(/\s(dopodomani|domani|oggi)(?=\s)/i, m => { o.date = addDays(t, { oggi: 0, domani: 1, dopodomani: 2 }[m[1].toLowerCase()]); });
  if (!o.date) eat(/\s(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?=\s)/i, m => { const i = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].indexOf(m[1].slice(0, 3).toLowerCase()); o.date = addDays(t, (i - dow(t) + 7) % 7 || 7); });
  if (!o.date) eat(/\s(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?=\s)/, m => { const y = +(m[3] || t.slice(0, 4)), d = new Date(y, m[2] - 1, +m[1], 12); if (d.getMonth() !== m[2] - 1) return false; let r = iso(d); if (!m[3] && r < t) r = addMonths(r, 12); o.date = r; });
  o.title = x.replace(/\s+/g, ' ').trim(); return o;
}
/** Una riga per esercizio: "Panca piana 4x8 60" */
export const parseExercise = l => { const m = l.trim().match(/^(.*?)\s+(\d+)\s*[x×]\s*(\d+)(?:\s*(?:@|a|da)?\s*([\d.,]+)\s*(?:kg)?)?$/i); return m ? { name: m[1].trim(), sets: +m[2], reps: +m[3], w: parseNum(m[4]) || 0 } : { name: l.trim(), sets: 3, reps: 10, w: 0 }; };
export const exLine = e => `${e.name} ${e.sets}x${e.reps}${e.w ? ' ' + String(e.w).replace('.', ',') : ''}`;
export const weekPoints = m => sum(range(m, 7), pointsOn);

// ---- umore e attività del giorno
export const ACTS = ['Palestra', 'Studio', 'Lavoro', 'Lezioni', 'Amici', 'Famiglia', 'Uscita', 'Sport', 'Lettura', 'Film e serie', 'Videogiochi', 'Musica', 'Faccende', 'Viaggio', 'Riposo'];
/** Proposte predefinite più quelle aggiunte a mano, dalle più usate. */
export function actNames() { const n = {}; for (const x of all('days')) for (const a of x.acts || []) n[a] = (n[a] || 0) + 1; return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), ...ACTS])]; }
/** Quante volte ogni attività e umore medio nei giorni in cui c'è. */
export function moodStats(from, to = today()) {
  const ds = all('days').filter(x => x.id >= from && x.id <= to), rated = ds.filter(x => x.mood), avg = a => a.length ? sum(a, x => x.mood) / a.length : null, m = new Map();
  for (const x of ds) for (const a of x.acts || []) m.has(a) ? m.get(a).push(x) : m.set(a, [x]);
  return { days: rated.length, avg: avg(rated), split: [1, 2, 3, 4, 5].map(n => rated.filter(x => +x.mood === n).length),
    acts: [...m].map(([name, a]) => { const r = a.filter(x => x.mood); return { name, n: a.length, rated: r.length, mood: avg(r) }; }).sort((a, b) => b.n - a.n) };
}
