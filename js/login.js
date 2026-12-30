// Porta d'ingresso: accesso, primo account, codice di configurazione, nuova password.
import { h, $ } from './lib.js';
import * as A from './api.js';

const ERR = { invalid_credentials: 'Email o password non corretti.', email_not_confirmed: 'Conferma prima l’email dal link che hai ricevuto.', weak_password: 'Password troppo debole: usane una più lunga.', user_already_exists: 'Questo account esiste già: accedi.', unavailable: 'Il server non risponde. Controlla la connessione e riprova.', resource_exhausted: 'Troppi tentativi. Aspetta qualche minuto.', over_email_send_rate_limit: 'Troppe email richieste. Riprova tra un’ora.', email_address_invalid: 'Questa email non è valida.', same_password: 'Scegli una password diversa da quella attuale.', signup_disabled: 'Le iscrizioni sono chiuse.', otp_expired: 'Il link è scaduto o già usato. Se avevi già confermato, accedi.', signed_out: 'La sessione è scaduta: accedi di nuovo.' };
const VIEW = {
  in: ['Accedi', 'Accedi', ['email', 'pw'], [['up', 'Primo accesso'], ['forgot', 'Password dimenticata']]],
  up: ['Crea il tuo account', 'Crea account', ['email', 'new'], [['in', 'Ho già un account']]],
  forgot: ['Password dimenticata', 'Mandami il link', ['email'], [['in', 'Torna all’accesso']]],
  reset: ['Nuova password', 'Salva password', ['new'], []],
  code: ['Codice di configurazione', 'Conferma', ['code'], [['out', 'Esci']]],
  retry: ['Connessione assente', 'Riprova', [], []],
};
const FIELD = { email: ['Email', 'email', 'username'], pw: ['Password', 'password', 'current-password'], new: ['Password, almeno 10 caratteri', 'password', 'new-password'], code: ['Codice', 'text', 'off'] };
const box = $('#login'); let view = 'in', done = () => {}, mail = '';

function show(v, msg = '', bad = false) {
  view = v; const [title, cta, fields, links] = VIEW[v]; mail = $('#l-email')?.value ?? mail;
  box.innerHTML = String(h`<form><h1>Personal OS</h1><h2>${title}</h2>${msg ? h`<p class="msg ${bad ? 'bad' : ''}" role="alert">${msg}</p>` : ''}
    ${v === 'code' ? h`<p class="muted">Serve solo la prima volta, per collegare i dati a questo account.</p>` : ''}
    ${fields.map(f => h`<label class="fld"><span>${FIELD[f][0]}</span><input id="l-${f}" type="${FIELD[f][1]}" autocomplete="${FIELD[f][2]}" value="${f === 'email' ? mail : ''}" minlength="${f === 'new' ? 10 : 1}" required></label>`)}
    <button class="btn pri">${cta}</button>${links.length ? h`<div class="links">${links.map(([k, l]) => h`<button type="button" data-l="${k}">${l}</button>`)}</div>` : ''}</form>`);
  box.hidden = false; box.querySelector('input')?.focus();
}
async function enter() {
  try { if (await A.rpc('is_owner')) { box.hidden = true; box.innerHTML = ''; return done(); } show('code'); }
  catch (e) { if (e.code === 'signed_out') show('in'); else { console.error(e); show('retry', ERR.unavailable, true); } }
}
box.addEventListener('click', e => { const k = e.target.closest('[data-l]')?.dataset.l; if (k === 'out') A.signOut(); else if (k) show(k); });
box.addEventListener('submit', async e => {
  e.preventDefault(); const val = k => $('#l-' + k)?.value ?? '', b = $('.btn', box); b.disabled = true;
  try {
    if (view === 'in') { await A.signIn(val('email').trim(), val('pw')); await enter(); }
    else if (view === 'up') { if (await A.signUp(val('email').trim(), val('new'))) await enter(); else show('in', 'Ti ho mandato un’email: apri il link per confermare, poi accedi.'); }
    else if (view === 'forgot') { await A.recover(val('email').trim()); show('in', 'Se l’account esiste, riceverai un link per scegliere una nuova password.'); }
    else if (view === 'reset') { await A.setPassword(val('new')); await enter(); }
    else if (view === 'code') { if (await A.rpc('pos_claim_owner', { code: val('code') })) await enter(); else show('code', 'Codice non valido.', true); }
    else await enter();
  } catch (x) { console.error(x); show(view, ERR[x.code] || 'Non ha funzionato. Riprova.', true); }
});
/** Mostra la dashboard solo a sessione valida del proprietario. */
export async function gate(start) {
  done = start; const link = A.fromEmailLink(); A.onSignOut(() => location.reload());
  if (link?.error) return show('in', ERR[link.error] || 'Il link non è valido.', true);
  if (link?.type === 'recovery') return show('reset');
  return A.session() ? enter() : show('in');
}
