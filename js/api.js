// Accesso a Supabase con fetch: sessione, tabelle, funzioni. Nessun dato dell'app qui.
import { URL_, KEY } from './config.js';
const SK = 'personal-os-session';
const read = () => { try { return JSON.parse(localStorage.getItem(SK)); } catch { return null; } };
export const session = () => read();
const fail = (code, message, status) => Object.assign(new Error(message || code), { code, status });
const listeners = new Set();
export const onSignOut = f => listeners.add(f);
function keep(r) {
  localStorage.setItem(SK, JSON.stringify({ access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Date.now() + (+r.expires_in || 3600) * 1000 }));
}
function drop() { localStorage.removeItem(SK); listeners.forEach(f => f()); }

async function http(path, { method = 'GET', body, token, headers = {} } = {}) {
  let r;
  try { r = await fetch(URL_ + path, { method, cache: 'no-store', headers: { apikey: KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(25000) }); }
  catch { throw fail('unavailable', 'Rete non disponibile'); }
  const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { /* non JSON */ }
  if (!r.ok) throw fail(r.status >= 500 ? 'unavailable' : r.status === 429 ? 'resource_exhausted' : j?.error_code || j?.code || 'http_' + r.status, j?.msg || j?.message || j?.error_description || j?.error, r.status);
  return j;
}

let refreshing = null;
/** Token valido, rinnovato una volta sola anche con più schede aperte. */
async function token(force) {
  const s = read(); if (!s) throw fail('signed_out');
  if (!force && s.expires_at - Date.now() > 60000) return s.access_token;
  return refreshing ||= (async () => {
    const run = async () => {
      const now = read(); if (!now) throw fail('signed_out');
      if (now.access_token !== s.access_token && now.expires_at - Date.now() > 60000) return now.access_token;
      try { const r = await http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: now.refresh_token } }); keep(r); return r.access_token; }
      catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { drop(); throw fail('signed_out'); } throw e; }
    };
    return navigator.locks ? navigator.locks.request('personal-os-auth', run) : run();
  })().finally(() => { refreshing = null; });
}
/** Richiesta con la sessione attiva. */
export async function call(path, opt = {}) {
  try { return await http(path, { ...opt, token: await token() }); }
  catch (e) { if (e.status !== 401) throw e; return http(path, { ...opt, token: await token(true) }); }
}
export const rpc = (name, args = {}) => call('/rest/v1/rpc/' + name, { method: 'POST', body: args });
export const fn = (name, body = {}) => call('/functions/v1/' + name, { method: 'POST', body });

const here = () => encodeURIComponent(location.origin + location.pathname);
export async function signIn(email, password) { keep(await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })); }
/** Ritorna true se la sessione è già attiva, false se serve confermare l'email. */
export async function signUp(email, password) { const r = await http('/auth/v1/signup?redirect_to=' + here(), { method: 'POST', body: { email, password } }); if (r?.access_token) { keep(r); return true; } return false; }
export const recover = email => http('/auth/v1/recover?redirect_to=' + here(), { method: 'POST', body: { email } });
export const setPassword = password => call('/auth/v1/user', { method: 'PUT', body: { password } });
export async function signOut() { try { await call('/auth/v1/logout?scope=local', { method: 'POST' }); } catch { /* si esce comunque */ } drop(); }

/** Ritorno dai link nelle email: la sessione arriva nell'indirizzo e va tolta subito. */
export function fromEmailLink() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('access_token') && !p.has('error')) return null;
  history.replaceState(null, '', location.pathname + location.search);
  if (p.has('error')) return { error: p.get('error_code') || p.get('error') };
  keep(Object.fromEntries(p)); return { type: p.get('type') };
}
