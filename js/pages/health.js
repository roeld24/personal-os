import { h, ic, fd, rel, nf, by, cap } from '../lib.js';
import { all } from '../store.js';
import * as L from '../logic.js';
import { card, head, kpi } from '../ui.js';
import { chart } from '../charts.js';

const tile = k => { const s = L.series(k), a = s.at(-1), b = s.at(-2), u = ' ' + L.METRICS[k][1]; return kpi(L.METRICS[k][0], a ? nf(a.y) + u : '–', a ? (b ? `${a.y > b.y ? '+' : a.y < b.y ? '−' : '±'}${nf(Math.abs(a.y - b.y))} dal ${fd(b.x)}` : rel(a.x)) : 'da registrare'); };

export default function salute(st) {
  const k = st.body === 'waist' ? 'waist' : 'weight', s = L.series(k), M = L.METRICS;
  const hist = all('days').filter(d => d.weight || d.waist).sort(by(d => d.id, -1));
  return h`${head('Salute')}<div class="grid">
  ${card('Peso e girovita', h`<div class="kpis two">${['weight', 'waist'].map(tile)}</div>${hist.length ? h`<div class="tabs">${['weight', 'waist'].map(x => h`<button data-a="tab" data-n="body" data-v="${x}" aria-pressed="${x === k ? 'true' : 'false'}">${M[x][0]}</button>`)}</div>${s.length > 1 ? chart({ series: [{ name: M[k][0], color: 'var(--s1)', pts: s }], fmt: x => nf(x) + ' ' + M[k][1], height: 220 }) : h`<p class="muted">Il grafico compare dalla seconda misura.</p>`}<details><summary class="muted small">Correggi una misura</summary><ul class="list scrolly">${hist.map(d => h`<li><button class="t" data-a="weigh" data-d="${d.id}">${cap(fd(d.id, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}<small>${['weight', 'waist'].filter(x => d[x]).map(x => `${nf(d[x])} ${M[x][1]}`).join(' · ')}</small></button></li>`)}</ul></details>` : ''}`, { cls: 'c12', act: h`<button class="btn sm pri" data-a="weigh">${ic('scale')}Registra</button>` })}</div>`;
}
