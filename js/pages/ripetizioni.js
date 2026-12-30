// Ripetizioni: lezioni prenotate, disponibilità settimanale, pause e regole.
// I dati stanno nelle tabelle rip_* e si leggono solo con rip_admin (richiede il login).
import { h, ic, cap, fd, fdl, rel, today, DAYS, group } from '../lib.js';
import { rpc } from '../store.js';
import { act, card, head, form, modal, dhead, toast, tabs } from '../ui.js';

const LONG = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
let R = null, err = '', busy = false, at = 0;
const redraw = () => dispatchEvent(new Event('hashchange'));   // fa ridisegnare la pagina corrente
async function call(action, p = {}) { const r = await rpc('rip_admin', { p_action: action, p }); if (r.error) throw Object.assign(new Error(r.error), { code: r.error }); R = r; at = Date.now(); err = ''; }
async function load() { if (busy) return; busy = true; try { await call('get'); } catch (e) { console.error(e); err = 'Non riesco a leggere le prenotazioni. Controlla la connessione e riprova.'; at = Date.now(); } busy = false; redraw(); }
const save = async (a, p, ok) => { try { await call(a, p); } catch (e) { console.error(e); return e.code === 'overlap' ? 'Due fasce dello stesso giorno si sovrappongono.' : 'Non salvato, riprova.'; } toast(ok); redraw(); };

const loc = (d, o) => new Intl.DateTimeFormat('it-IT', { timeZone: R.settings.tz, ...o }).format(new Date(d));
const dayOf = d => new Intl.DateTimeFormat('en-CA', { timeZone: R.settings.tz }).format(new Date(d));
const hm = d => loc(d, { hour: '2-digit', minute: '2-digit' }), end = b => hm(+new Date(b.start) + b.minutes * 6e4);
const len = m => m === 60 ? '1 ora' : m % 60 ? `${m} minuti` : `${m / 60} ore`;

act.ripReload = load;
act.ripCopy = async () => { try { await navigator.clipboard.writeText(R.settings.page_url); toast('Link copiato: incollalo dove vuoi'); } catch { modal(h`<div>${dhead('Link per gli studenti')}<div class="db"><input readonly value="${R.settings.page_url}"></div></div>`); } };
act.ripDay = d => {
  const n = +d.d, was = R.availability.filter(x => x.d === n), v = { also: [] }; was.forEach((x, i) => { v['a' + i] = x.a; v['b' + i] = x.b; });
  form({ title: LONG[n - 1], value: v, fields: [0, 1, 2].flatMap(i => [{ k: 'a' + i, l: i ? `Fascia ${i + 1}, dalle` : 'Dalle', t: 'time', half: 1, adv: i > Math.max(0, was.length - 1) }, { k: 'b' + i, l: 'Alle', t: 'time', half: 1, adv: i > Math.max(0, was.length - 1) }])
    .concat({ k: 'also', l: 'Usa gli stessi orari anche per', t: 'days', hint: 'Lascia gli orari vuoti se quel giorno non fai lezione.' }),
    save: async x => { const f = [];
      for (const i of [0, 1, 2]) { const a = x['a' + i], b = x['b' + i]; if (!a && !b) continue; if (!a || !b) return 'Completa sia l’inizio sia la fine della fascia.'; if (b <= a) return 'La fine deve essere dopo l’inizio.'; f.push({ a, b }); }
      const days = new Set([n, ...x.also.map(i => i + 1)]);
      return save('availability', { rows: [...R.availability.filter(r => !days.has(r.d)), ...[...days].flatMap(d => f.map(r => ({ d, ...r })))] }, 'Disponibilità aggiornata'); } });
};
act.ripOff = () => form({ title: 'Giorno senza lezioni', value: { day: '' }, cta: 'Aggiungi', fields: [{ k: 'day', l: 'Data', t: 'date', req: 1, hint: 'Le lezioni già prenotate in quel giorno restano: annullale dalla lista se serve.' }], save: x => x.day < today() ? 'Scegli una data futura.' : save('day_off', { day: x.day, on: true }, 'Giorno bloccato') });
act.ripOn = d => save('day_off', { day: d.d, on: false }, 'Giorno di nuovo disponibile').then(m => m && toast(m, { bad: true }));
act.ripRules = () => { const s = R.settings; form({ title: 'Regole di prenotazione', value: { ...s, durations: s.durations.join(','), subjects: s.subjects.map(t => ({ t })) }, fields: [
  { k: 'teacher', l: 'Nome mostrato agli studenti' }, { k: 'place', l: 'Dove si fa lezione', ph: 'Indirizzo o link della videochiamata', hint: 'Visibile sulla pagina pubblica e nelle email.' },
  { k: 'durations', l: 'Durate', t: 'chips', o: [['60,120', '1 o 2 ore'], ['60', 'Solo 1 ora'], ['120', 'Solo 2 ore'], ['30,60', '30 min o 1 ora'], ['60,90,120', '1, 1,5 o 2 ore']] },
  { k: 'min_notice_hours', l: 'Anticipo minimo (ore)', t: 'num', req: 1, half: 1 }, { k: 'max_per_day', l: 'Lezioni al giorno', t: 'num', req: 1, half: 1 },
  { k: 'horizon_days', l: 'Prenotabile fino a (giorni)', t: 'num', req: 1, half: 1 }, { k: 'subjects', l: 'Materie, una per riga', t: 'lines' }, { k: 'active', l: 'Accetta nuove prenotazioni', t: 'check' }],
  save: x => { const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    if (!int(x.min_notice_hours, 0, 720)) return 'L’anticipo va da 0 a 720 ore.'; if (!int(x.max_per_day, 1, 20)) return 'Le lezioni al giorno vanno da 1 a 20.'; if (!int(x.horizon_days, 1, 365)) return 'I giorni prenotabili vanno da 1 a 365.'; if (!x.subjects.length) return 'Serve almeno una materia.';
    return save('settings', { ...x, durations: x.durations.split(',').map(Number) }, 'Regole salvate'); } }); };
act.ripCancel = d => { const b = R.bookings.find(x => x.id === d.id); modal(h`<div>${dhead('Annullare la lezione?')}<div class="db"><p><strong>${b.name}</strong>, ${b.subject}, ${fdl(dayOf(b.start))} alle ${hm(b.start)}.</p><p class="muted">Lo studente riceve un’email di annullamento e il giorno torna prenotabile.</p></div><div class="df"><button class="btn pri" data-a="ripKill" data-id="${b.id}">Annulla la lezione</button><button class="btn ghost" data-a="close">Tienila</button></div></div>`); };
act.ripKill = async (d, el) => { el.disabled = true; const m = await save('cancel', { id: d.id }, 'Lezione annullata'); if (m) { el.disabled = false; toast(m, { bad: true }); } else act.close(); };

const lesson = (b, live) => h`<li><span class="t ${b.status === 'cancelled' ? 'done' : ''}">${b.name}<small>${hm(b.start)}–${end(b)}, ${b.subject}${b.status === 'cancelled' ? `, annullata ${b.by === 'teacher' ? 'da te' : 'dallo studente'}` : ''}</small><small><a href="mailto:${b.email}">${b.email}</a></small></span>${live ? h`<a class="btn ghost sm" style="text-decoration:none" href="${R.settings.page_url}#sposta=${b.token}" target="_blank" rel="noopener">Sposta</a><button class="icon" data-a="ripCancel" data-id="${b.id}" aria-label="Annulla la lezione con ${b.name}">${ic('x')}</button>` : ''}</li>`;

export default function ripetizioni(st) {
  if (Date.now() - at > 60000 && !busy) setTimeout(load);
  if (!R) return h`${head('Ripetizioni')}${err ? h`<p class="banner">${err}</p><button class="btn" style="align-self:flex-start" data-a="ripReload">Riprova</button>` : h`<p class="boot">Carico le prenotazioni…</p>`}`;
  const s = R.settings, now = Date.now(), ends = b => +new Date(b.start) + b.minutes * 6e4, v = st.rip || 'prossime';
  const next = R.bookings.filter(b => b.status === 'confirmed' && ends(b) > now), old = R.bookings.filter(b => !next.includes(b)).reverse(), days = group(v === 'prossime' ? next : old, b => dayOf(b.start));
  return h`${head('Ripetizioni', s.active ? `Lezioni da ${s.durations.map(len).join(' o ')}, ${s.min_notice_hours} ore di anticipo, massimo ${s.max_per_day} al giorno` : 'Le prenotazioni sono in pausa', h`<button class="btn pri" data-a="ripCopy">${ic('link')}Copia link</button><a class="btn" style="text-decoration:none;color:inherit" href="${s.page_url}" target="_blank" rel="noopener">Apri la pagina</a>`)}
  ${err ? h`<p class="banner">${err}</p>` : ''}${R.mailPending || R.mailFailed ? h`<p class="banner">${R.mailPending + R.mailFailed} email non ${R.mailPending + R.mailFailed === 1 ? 'è partita' : 'sono partite'}${R.mailError ? `: ${R.mailError}` : ''}. Le prenotazioni sono comunque salvate.</p>` : ''}
  ${R.availability.length ? '' : h`<p class="banner">Gli studenti non vedono ancora orari: imposta almeno un giorno in Disponibilità.</p>`}
  <div class="grid">${card('Lezioni', h`${tabs('rip', v, [['prossime', `Prossime (${next.length})`], ['passate', 'Passate e annullate']])}${days.size ? [...days].map(([d, a]) => h`<div><h3>${cap(rel(d))}${/^\d/.test(rel(d)) ? '' : `, ${fd(d)}`}</h3><ul class="list">${a.map(b => lesson(b, v === 'prossime'))}</ul></div>`) : h`<p class="muted">${v === 'prossime' ? 'Nessuna lezione in programma. Condividi il link con i tuoi studenti.' : 'Ancora nessuna lezione.'}</p>`}`, { cls: 'c7' })}
  ${card('Disponibilità', h`<ul class="list">${LONG.map((l, i) => { const f = R.availability.filter(x => x.d === i + 1); return h`<li><span style="min-width:92px">${l}</span><span class="t ${f.length ? '' : 'muted'}">${f.length ? f.map(x => `${x.a}–${x.b}`).join(', ') : 'Non disponibile'}</span><button class="icon" data-a="ripDay" data-d="${i + 1}" aria-label="Modifica ${l}">${ic('edit')}</button></li>`; })}</ul>`, { cls: 'c5' })}
  ${card('Giorni bloccati', R.daysOff.length ? h`<ul class="list">${R.daysOff.map(d => h`<li><span class="t">${cap(fdl(d))}</span><button class="icon" data-a="ripOn" data-d="${d}" aria-label="Sblocca ${fdl(d)}">${ic('x')}</button></li>`)}</ul>` : h`<p class="muted">Ferie, esami o impegni: aggiungi le date in cui non fai lezione.</p>`, { cls: 'c5', act: h`<button class="btn sm" data-a="ripOff">${ic('plus')}Data</button>` })}
  ${card('Regole', h`<ul class="list"><li><span class="t">Materie</span><span class="r">${s.subjects.join(', ')}</span></li><li><span class="t">Luogo</span><span class="r">${s.place || 'Non indicato'}</span></li><li><span class="t">Prenotabile fino a</span><span class="r">${s.horizon_days} giorni</span></li></ul>`, { cls: 'c7', act: h`<button class="btn sm" data-a="ripRules">${ic('edit')}Modifica</button>` })}</div>`;
}
