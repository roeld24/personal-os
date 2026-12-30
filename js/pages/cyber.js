// Cybersecurity: tre pillole al giorno, le notizie di sicurezza, l'archivio delle pillole.
import { h, ic, today, rel } from '../lib.js';
import * as L from '../logic.js';
import { card, head, tabs } from '../ui.js';
import { PILLS, PCAT, pillsOf } from '../pills.js';
import { newsItem, latestNews } from './parts.js';

const known = () => L.settings().pills || {};
const code = p => p.code ? h`<div class="code"><code>${p.code}</code><button class="icon" data-a="copy" data-v="${p.code}" aria-label="Copia: ${p.title}">${ic('copy')}</button></div>` : '';
export const pill = (p, cls = '', lead = '', act = '') => { const on = !!known()[p.id]; return h`<section class="card tip-card ${cls}"><div class="row between"><span class="chip">${lead ? lead + ' · ' : ''}${PCAT[p.cat]}</span>${act}</div><h3>${p.title}</h3><p>${p.text}</p>${code(p)}<button class="btn sm ${on ? 'acid' : ''}" data-a="pill" data-id="${p.id}" aria-pressed="${on ? 'true' : 'false'}">${ic('check')}${on ? 'La so' : 'Segna come saputa'}</button></section>`; };
export const pillToday = () => pillsOf(today(), known());

/** In Home: la prima di oggi non ancora saputa. */
export const homePill = () => { const a = pillToday(), k = known(); return pill(a.find(p => !k[p.id]) || a[2], 'c12', 'Pillola di sicurezza', h`<a class="small" href="#cyber">Tutte</a>`); };

export default function cyber(st) {
  const v = st.cyb || 'oggi', k = known(), nk = PILLS.filter(p => k[p.id]).length; let body;
  if (v === 'oggi') { const n = latestNews(), x = n ? n.items.filter(i => i.cat === 'cyber') : [];
    body = h`<h2>Pillole di oggi</h2><div class="newsgrid">${pillToday().map(p => pill(p))}</div>
    <h2>Notizie di sicurezza</h2>${n ? h`<p class="muted small">Aggiornate ${rel(n.updatedAt.slice(0, 10))}. Quelle con (EN) sono in inglese.</p>` : ''}${x.length ? h`<div class="newsgrid">${x.map(i => h`<section class="card">${newsItem(i)}</section>`)}</div>` : card('Nessuna notizia', h`<p class="muted">La prossima edizione arriva da sola, tre volte al giorno.</p>`, { cls: '' })}`; }
  else { const c = st.pcat || 'tutte', q = (st.pq || '').trim().toLowerCase(), x = PILLS.filter(p => (c === 'tutte' || (c === 'nuove' ? !k[p.id] : p.cat === c)) && (!q || `${p.title} ${p.text} ${p.code}`.toLowerCase().includes(q)));
    body = h`<input id="q-pq" data-q="pq" type="search" placeholder="Cerca un termine, una porta, un comando" value="${st.pq || ''}">${tabs('pcat', c, [['tutte', 'Tutte'], ['nuove', 'Da imparare'], ...Object.entries(PCAT)])}
    ${x.length ? h`<div class="newsgrid">${x.map(p => pill(p))}</div>` : card(q ? 'Nessun risultato' : 'Le sai tutte', h`<p class="muted">${q ? 'Prova con un’altra parola.' : 'Non è rimasta nessuna pillola da imparare qui.'}</p>`, { cls: '' })}`; }
  return h`${head('Cybersecurity', `${nk} ${nk === 1 ? "pillola saputa" : "pillole sapute"} su ${PILLS.length}`)}${tabs('cyb', v, [['oggi', 'Oggi'], ['pillole', 'Tutte le pillole']])}${body}`;
}
