import { h, ic, today, fd, rel, nf, by, addDays, cap } from '../lib.js';
import { all } from '../store.js';
import * as L from '../logic.js';
import { card, head, kpi } from '../ui.js';
import { chart } from '../charts.js';

const val = (d, id) => L.day(d).habits?.[id];
const yn = (d, id, v, t) => h`<button data-a="hc" data-id="${id}" data-d="${d}" data-v="${v}" aria-pressed="${val(d, id) === (v === 1) ? 'true' : 'false'}">${t}</button>`;
const cell = (d, id, name) => { const v = val(d, id); return h`<td><button class="hc ${v ? 'si' : v === false ? 'no' : ''}" data-a="hc" data-id="${id}" data-d="${d}" aria-label="${name}, ${fd(d)}: ${v ? 'sì' : v === false ? 'no' : 'non segnato'}">${v ? ic('check') : v === false ? ic('x') : ''}</button></td>`; };
const tile = k => { const s = L.series(k), a = s.at(-1), b = s.at(-2), u = ' ' + L.METRICS[k][1]; return kpi(L.METRICS[k][0], a ? nf(a.y) + u : '–', a ? (b ? `${a.y > b.y ? '+' : a.y < b.y ? '−' : '±'}${nf(Math.abs(a.y - b.y))} dal ${fd(b.x)}` : rel(a.x)) : 'da registrare'); };

export default function salute(st) {
  const t = today(), wk = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)), k = st.body === 'waist' ? 'waist' : 'weight', s = L.series(k), M = L.METRICS;
  const hist = all('days').filter(d => d.weight || d.waist).sort(by(d => d.id, -1));
  return h`${head('Salute')}<div class="grid">
  ${card('Oggi', h`<div class="stack">${L.HEALTH.map(([id, , q]) => h`<div class="row between ask"><span>${q}</span><div class="yn" role="group" aria-label="${q}">${yn(t, id, 1, 'Sì')}${yn(t, id, '0', 'No')}</div></div>`)}</div>`, { cls: 'c6' })}
  ${card('Ultimi 7 giorni', h`<table class="hw"><tr><td></td>${wk.map(d => h`<th class="small ${d === t ? 'pos' : 'muted'}">${fd(d, { weekday: 'short' }).slice(0, 1).toUpperCase()}<br>${+d.slice(8)}</th>`)}</tr>${L.HEALTH.map(([id, n]) => h`<tr><td>${n}</td>${wk.map(d => cell(d, id, n))}</tr>`)}</table><p class="muted small">Tocca un giorno per cambiarlo: sì, no, vuoto.</p>`, { cls: 'c6 alt' })}
  ${card('Peso e girovita', h`<div class="kpis two">${['weight', 'waist'].map(tile)}</div>${hist.length ? h`<div class="tabs">${['weight', 'waist'].map(x => h`<button data-a="tab" data-n="body" data-v="${x}" aria-pressed="${x === k ? 'true' : 'false'}">${M[x][0]}</button>`)}</div>${s.length > 1 ? chart({ series: [{ name: M[k][0], color: 'var(--s1)', pts: s }], fmt: x => nf(x) + ' ' + M[k][1], height: 220 }) : h`<p class="muted">Il grafico compare dalla seconda misura.</p>`}<details><summary class="muted small">Correggi una misura</summary><ul class="list scrolly">${hist.map(d => h`<li><button class="t" data-a="weigh" data-d="${d.id}">${cap(fd(d.id, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}<small>${['weight', 'waist'].filter(x => d[x]).map(x => `${nf(d[x])} ${M[x][1]}`).join(' · ')}</small></button></li>`)}</ul></details>` : ''}`, { cls: 'c12', act: h`<button class="btn sm pri" data-a="weigh">${ic('scale')}Registra</button>` })}</div>`;
}
