// Gestione dei dati. L'unico file che conosce il database: per passare a un
// altro backend basta riscrivere gli adapter qui sotto con le stesse funzioni.
import * as A from './api.js';
import { iso, addDays } from './lib.js';
/** In locale (localhost) si lavora con dati nel browser, salvo ?cloud. */
export const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('cloud');
export const COLS = ['tasks', 'events', 'goals', 'habits', 'days', 'weeks', 'accounts', 'tx', 'recurring', 'routines', 'workouts', 'career', 'lists', 'digital', 'notes', 'books', 'news', 'settings'];
const data = Object.fromEntries(COLS.map(c => [c, new Map()]));
const ready = new Set(), subs = new Set(), chain = new Map();
let db = null, timer = 0;
export const status = { mode: 'loading', error: '' };
export let onError = () => {};
export const setErrorHandler = f => { onError = f; };

const emit = () => { clearTimeout(timer); timer = setTimeout(() => subs.forEach(f => f()), 25); };
export const subscribe = f => subs.add(f);
export const isReady = (...c) => (c.length ? c : COLS).every(x => ready.has(x));
export const all = c => [...data[c].values()];
export const live = c => all(c).filter(x => !x.archived);
export const get = (c, id) => data[c].get(id);

/** Solo per sviluppo: stessa interfaccia, dati nel browser. */
function localDb() {
  const key = 'personal-os-dev', read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const mem = read(), ls = {};
  const push = c => (ls[c] || []).forEach(f => f({ docs: Object.entries(mem[c] || {}).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } }));
  const save = c => { try { localStorage.setItem(key, JSON.stringify(mem)); } catch { /* spazio esaurito */ } push(c); };
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge({ ...(a[k] || {}) }, b[k]) : b[k]; return a; };
  return { collection: c => ({ onSnapshot: f => { (ls[c] ||= []).push(f); setTimeout(() => push(c)); } }), doc: p => { const [c, id] = p.split('/'); return {
    get: async () => ({ exists: !!mem[c]?.[id], data: () => mem[c]?.[id] }), set: async d => { (mem[c] ||= {})[id] = d; save(c); },
    update: async d => { mem[c][id] = merge({ ...mem[c][id] }, d); save(c); }, delete: async () => { delete mem[c]?.[id]; save(c); } }; } };
}

// ---- Supabase: una riga per documento, si scaricano solo le righe cambiate
const seen = new Map(); let lastSync = 0, syncing = null;
function apply(r) {
  const k = r.col + '/' + r.id, at = Date.parse(r.updated_at);
  if (!data[r.col] || at < (seen.get(k) || 0)) return; // riga più vecchia di quella che ho
  seen.set(k, at); if (r.deleted) data[r.col].delete(r.id); else data[r.col].set(r.id, { ...r.data, id: r.id });
}
export function sync() {
  return syncing ||= (async () => {
    try {
      const since = lastSync ? `&updated_at=gt.${encodeURIComponent(new Date(lastSync - 15000).toISOString())}` : '&deleted=is.false', rows = [];
      for (let at = 0; ; at += 1000) { const p = await A.call(`/rest/v1/docs?select=col,id,data,deleted,updated_at${since}&order=updated_at,col,id&limit=1000&offset=${at}`); rows.push(...p); if (p.length < 1000) break; }
      rows.forEach(apply); for (const r of rows) lastSync = Math.max(lastSync, Date.parse(r.updated_at));
      const first = !isReady(); COLS.forEach(c => ready.add(c));
      if (first || status.error || rows.length) { status.error = ''; emit(); }
    } catch (e) {
      if (e.code === 'signed_out') return;
      console.error(e); status.error = isReady() ? 'Sei offline: i dati potrebbero non essere aggiornati.' : 'Non riesco a caricare i dati. Controlla la connessione, riprovo da solo.'; emit();
    }
  })().finally(() => { syncing = null; });
}
const row = r => { apply(Array.isArray(r) ? r[0] : r); emit(); };
const cloudDb = { doc: p => { const k = p.indexOf('/'), col = p.slice(0, k), id = p.slice(k + 1), put = (d, replace) => A.rpc('pos_save', { p_col: col, p_id: id, p_data: d, p_replace: replace }).then(row); return {
  get: async () => ({ exists: data[col].has(id), data: () => data[col].get(id) }), set: d => put(d, true), update: d => put(d, false),
  delete: () => A.call(`/rest/v1/docs?col=eq.${col}&id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: { deleted: true, data: {} }, headers: { Prefer: 'return=representation' } }).then(r => { if (r.length) row(r); }) }; } };
/** Funzione del database chiamata con la sessione attiva: ritorna i dati o lancia un errore. */
export const rpc = (name, args) => A.rpc(name, args);

// ---- Google Calendar, sola lettura: non entra nel database
export let gcal = { on: false, items: [], error: '' };
let gAt = 0;
export async function loadCalendar(force) {
  if (status.mode !== 'cloud' || !force && Date.now() - gAt < 600000) return; gAt = Date.now();
  try { const r = await A.fn('pos-calendar'); gcal = { on: !!r.configured, items: r.configured ? expand(r.events) : [], error: r.error || '' }; }
  catch (e) { console.error(e); gcal = { ...gcal, error: 'Google Calendar non risponde.' }; }
  emit();
}
/** Un elemento per ogni giorno occupato, nell'ora locale del dispositivo. */
function expand(ev) {
  const out = [];
  for (const e of ev) {
    const a = e.allDay ? e.start : iso(new Date(e.start)), b = e.allDay ? addDays(e.end, -1) : iso(new Date(Math.max(Date.parse(e.start), Date.parse(e.end) - 1))), hm = x => new Date(x).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    for (let d = a, i = 0; d <= (b < a ? a : b) && i < 60; d = addDays(d, 1), i++) out.push({ id: e.id + '@' + d, title: e.title, place: e.place, note: e.note, date: d, time: e.allDay || i ? '' : hm(e.start), end: e.allDay || d !== b ? '' : hm(e.end) });
  }
  return out;
}

export async function connect() {
  if (local) { db = localDb(); status.mode = 'local'; for (const c of COLS) db.collection(c).onSnapshot(s => { const m = new Map(); for (const d of s.docs) m.set(d.id, { ...d.data(), id: d.id }); data[c] = m; ready.add(c); emit(); }); return; }
  db = cloudDb; status.mode = 'cloud'; await sync(); loadCalendar();
  setInterval(() => { if (!document.hidden) { sync(); loadCalendar(); } }, 45000);
  const wake = () => { if (!document.hidden) { sync(); loadCalendar(); } }; document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
}

const clean = o => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? null : v));
const MSG = { unavailable: 'Controlla la connessione e riprova.', resource_exhausted: 'Troppe operazioni insieme, riprova tra poco.', signed_out: 'La sessione è scaduta: accedi di nuovo.' };
/** Una scrittura alla volta per documento. Ritorna true se salvata. */
function write(path, fn) {
  const run = async () => {
    if (!db) { onError('Non salvato: il database non è disponibile.'); return false; }
    try { try { await fn(db.doc(path)); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 500 + Math.random() * 700)); await fn(db.doc(path)); } return true; }
    catch (e) { console.error(path, e); onError('Non salvato. ' + (MSG[e?.code] || 'Riprova.')); return false; }
  };
  const p = (chain.get(path) || Promise.resolve()).then(run); chain.set(path, p); return p;
}
/** Crea il documento o aggiorna solo i campi indicati. */
export function save(c, id, fields) {
  const { id: _, ...f } = clean(fields);
  return write(`${c}/${id}`, async ref => {
    if (data[c].has(id) || (await ref.get()).exists) await ref.update(f); else await ref.set(f);
  });
}
export const remove = (c, id) => write(`${c}/${id}`, ref => ref.delete());
export const restore = (c, doc) => { const { id, ...f } = clean(doc); return write(`${c}/${id}`, ref => ref.set(f)); };
export const dump = () => ({ app: 'personal-os', version: 1, exportedAt: new Date().toISOString(), data: Object.fromEntries(COLS.map(c => [c, Object.fromEntries(all(c).map(({ id, ...d }) => [id, d]))])) });
