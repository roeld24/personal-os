// Righe e blocchi condivisi da più pagine.
import { h, ic, rel, today, diff, safeUrl, fd } from '../lib.js';
import { all, isReady } from '../store.js';
import * as L from '../logic.js';
import { check, bar } from '../ui.js';

export const moodIcon = n => ic('m' + n);
export const MOODS = ['', 'Pessima', 'Fiacca', 'Così così', 'Buona', 'Ottima'];
export const actTags = a => a?.length ? h`<div class="tags">${a.map(x => h`<span class="tag">${x}</span>`)}</div>` : '';
/** d: giorno della ripetizione; vuoto = usa la data dell'attività */
export function taskRow(t, d) {
  const on = L.taskDone(t, d || today()), late = !on && !d && t.date && t.date < today() && (!t.repeat || t.repeat === 'no');
  return h`<li>${check(on, 'toggle', { id: t.id, d: d || today() }, (on ? 'Riapri: ' : 'Completa: ') + t.title)}<button class="t ${on ? 'done' : ''}" data-a="edit" data-col="tasks" data-id="${t.id}">${t.title}${t.category || t.status === 'in corso' || t.repeat && t.repeat !== 'no' ? h`<small>${[t.category, t.status === 'in corso' && 'in corso', t.repeat && t.repeat !== 'no' && 'si ripete'].filter(Boolean).join(' · ')}</small>` : ''}</button>${t.priority === 'alta' && !on ? h`<span class="pill alta">Alta</span>` : ''}<time class="${late ? 'neg' : ''}">${t.time || ''}${!d && t.date ? h`${t.time ? h`<br>` : ''}${rel(t.date)}` : ''}</time></li>`;
}
export const goalMini = g => { const p = L.progress(g); return h`<button class="goal" style="text-align:left" data-a="edit" data-col="goals" data-id="${g.id}"><span class="row between"><span style="font-weight:600">${g.title}</span><span class="num" style="font-size:22px">${p}%</span></span>${bar(p)}<span class="small muted">${[g.due && (g.due < today() ? 'scaduto ' : 'entro ') + rel(g.due), g.subs?.length && `${g.subs.filter(s => s.done).length} di ${g.subs.length} passi`].filter(Boolean).join(' · ')}</span></button>`; };
export const habitBtn = (x, d) => { const on = !!L.habitDone(x, d), s = L.streak(x); return h`<button class="habit" aria-pressed="${on ? 'true' : 'false'}" data-a="habit" data-id="${x.id}" data-d="${d}">${on ? ic('check') : ic('bolt')}<span>${x.title}${s > 1 ? h`<small>${s} giorni di fila</small>` : ''}</span><span class="pt">+${x.points}</span></button>`; };

export const NCAT = { attualita: 'Attualità', tecnologia: 'Tecnologia', ai: 'Intelligenza artificiale', cyber: 'Cybersecurity', economia: 'Economia', scienza: 'Scienza', geopolitica: 'Geopolitica' };
/** L'edizione più recente. Tutto ciò che contiene viene dal web: si mostra solo come testo. */
export function latestNews() {
  const n = all('news').filter(x => Array.isArray(x.items) && x.items.length).sort((a, b) => a.id < b.id ? 1 : -1)[0]; if (!n) return null;
  const seen = new Set(), items = n.items.filter(x => { const u = safeUrl(x.url), k = String(x.title || '').toLowerCase().replace(/[^\p{L}\d]/gu, ''); if (!u || !k || seen.has(u) || seen.has(k)) return false; seen.add(u); seen.add(k); return true; });
  return items.length ? { ...n, items } : null;
}
const when = p => { if (!p) return ''; const d = new Date(p); if (isNaN(d)) return String(p); return /T\d/.test(p) ? d.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : fd(String(p).slice(0, 10)); };
export const newsItem = (x, top) => h`<a class="news ${top ? 'top' : ''}" href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer"><span class="chip"><i class="dot" style="--c:${x.top ? 'var(--pink)' : 'var(--primary-hi)'}"></i>${NCAT[x.cat] || 'Notizie'} · ${x.source || new URL(x.url).hostname.replace('www.', '')} · ${when(x.published)}</span><h3>${x.title}</h3>${x.summary ? h`<p>${x.summary}</p>` : ''}</a>`;
export const loading = (...c) => !isReady(...c);
