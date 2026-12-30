// Grafici SVG disegnati alla larghezza reale, con tooltip e tabella dati.
import { h, $, esc, fd, nf } from './lib.js';
const specs = new Map(); let n = 0;
const tip = $('#tip');
export const showTip = (html, x, y) => { tip.innerHTML = html; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x + 14)) + 'px'; tip.style.top = Math.max(8, y - r.height - 12) + 'px'; };
export const hideTip = () => { tip.hidden = true; };
document.addEventListener('scroll', hideTip, true);

/** chart({type:'line'|'bars', series:[{name,color,pts:[{x,y}]}], fmt, height, label, zero}) */
export function chart(s) {
  const id = 'ch' + n++; specs.set(id, s); const f = s.fmt || nf, xs = [...new Set(s.series.flatMap(q => q.pts.map(p => p.x)))].sort();
  return h`<figure>${s.series.length > 1 ? h`<div class="legend" style="margin-bottom:8px">${s.series.map(q => h`<span class="chip"><i class="dot" style="--c:${q.color}"></i>${q.name}</span>`)}</div>` : ''}
    <div class="chart" id="${id}" style="--h:${s.height || 210}px" role="img" aria-label="${s.label || 'Grafico'}"></div>
    <details class="data"><summary>Vedi i dati</summary><div><table><tr><th>${s.xh || 'Data'}</th>${s.series.map(q => h`<th>${q.name}</th>`)}</tr>${xs.slice().reverse().map(x => h`<tr><td>${lab(s, x)}</td>${s.series.map(q => { const p = q.pts.find(p => p.x === x); return h`<td>${p ? f(p.y) : ''}</td>`; })}</tr>`)}</table></div></details></figure>`;
}
const lab = (s, x) => s.xf ? s.xf(x) : fd(x);
function ticks(lo, hi, int) { const r = hi - lo || 1; let p = 10 ** Math.floor(Math.log10(r / 3)), st = [1, 2, 2.5, 5, 10].map(m => m * p).find(m => r / m <= 4) || p * 10, o = []; if (int) st = Math.max(1, st); for (let v = Math.floor(lo / st) * st; v < hi + st * .999; v += st) o.push(+v.toFixed(6)); return o; }
const compact = new Intl.NumberFormat('it-IT', { notation: 'compact', maximumFractionDigits: 1 });
const axis = v => Math.abs(v) >= 10000 ? compact.format(v) : nf(v);

function draw(el) {
  const s = specs.get(el.id); if (!s) return; const W = el.clientWidth, H = el.clientHeight; if (!W) return;
  const xs = [...new Set(s.series.flatMap(q => q.pts.map(p => p.x)))].sort(), ys = s.series.flatMap(q => q.pts.map(p => p.y)); if (!xs.length) return;
  const bars = s.type === 'bars'; let lo = Math.min(...ys), hi = Math.max(...ys); if (bars || s.zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); } if (lo === hi) { hi += 1; if (!bars) lo -= 1; }
  const T = ticks(lo, hi, ys.every(Number.isInteger)); lo = T[0]; hi = T.at(-1);
  const L = Math.max(...T.map(t => axis(t).length)) * 7.6 + 10, R = 14, B = 26, top = 10, w = W - L - R, ht = H - B - top;
  const Y = v => top + ht - (v - lo) / (hi - lo) * ht;
  const time = !bars && !s.xf, t0 = +new Date(xs[0]), t1 = +new Date(xs.at(-1));
  const X = x => bars ? L + (xs.indexOf(x) + .5) * w / xs.length : L + (xs.length < 2 ? w / 2 : time ? (new Date(x) - t0) / (t1 - t0) * w : xs.indexOf(x) / (xs.length - 1) * w);
  let g = T.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="${t === 0 ? '#6a5a7e' : '#3A2F49'}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${esc(axis(t))}</text>`).join('');
  const every = Math.ceil(xs.length / Math.max(2, Math.floor(w / 66)));
  let lx = -99; xs.forEach((x, i) => { if ((xs.length - 1 - i) % every) return; const px = Math.max(L + 14, Math.min(W - 26, X(x))); if (px - lx < 52) return; lx = px; g += `<text x="${px}" y="${H - 6}" text-anchor="middle">${esc(lab(s, x))}</text>`; });
  if (bars) { const k = s.series.length, bw = Math.min(24, (w / xs.length * .72 - 2 * (k - 1)) / k);
    s.series.forEach((q, j) => q.pts.forEach(p => { if (!p.y) return; const x = X(p.x) - (k * bw + 2 * (k - 1)) / 2 + j * (bw + 2), y0 = Y(0), y1 = Y(p.y), r = Math.min(4, bw / 2, Math.abs(y1 - y0)), d = p.y > 0 ? 1 : -1; g += `<path fill="${p.y < 0 && q.neg || q.color}" d="M${x} ${y0}V${y1 + d * r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 + d * r}V${y0}z"/>`; })); }
  else s.series.forEach(q => { const p = q.pts, d = p.map((a, i) => (i ? 'L' : 'M') + X(a.x).toFixed(1) + ' ' + Y(a.y).toFixed(1)).join('');
    if (s.series.length === 1 && p.length > 1) g += `<path d="${d}L${X(p.at(-1).x)} ${top + ht}L${X(p[0].x)} ${top + ht}z" fill="${q.color}" opacity=".13"/>`;
    g += `<path d="${d}" fill="none" stroke="${q.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    (p.length < 14 ? p : [p.at(-1)]).forEach(a => { g += `<circle cx="${X(a.x)}" cy="${Y(a.y)}" r="4.5" fill="${q.color}" stroke="#211A2B" stroke-width="2"/>`; }); });
  el.innerHTML = `<svg>${g}<line class="hair" y1="${top}" y2="${top + ht}" stroke="#B7A9C9" visibility="hidden"/></svg>`;
  const hair = $('.hair', el);
  el.onpointermove = e => { const bx = el.getBoundingClientRect(), mx = e.clientX - bx.left; let best = xs[0]; for (const x of xs) if (Math.abs(X(x) - mx) < Math.abs(X(best) - mx)) best = x;
    if (!bars) { hair.setAttribute('x1', X(best)); hair.setAttribute('x2', X(best)); hair.setAttribute('visibility', 'visible'); }
    showTip(`<b>${esc(lab(s, best))}</b>` + s.series.map(q => { const p = q.pts.find(p => p.x === best); return p ? `<br><i class="dot" style="display:inline-block;--c:${q.color}"></i> ${esc(q.name)}: ${esc((s.fmt || nf)(p.y))}` : ''; }).join(''), e.clientX, e.clientY); };
  el.onpointerleave = () => { hair.setAttribute('visibility', 'hidden'); hideTip(); };
}
const ro = new ResizeObserver(es => es.forEach(e => draw(e.target)));
/** Da chiamare dopo ogni render della pagina. */
export function mountCharts(root) { ro.disconnect(); const seen = new Set(); root.querySelectorAll('.chart').forEach(e => { seen.add(e.id); draw(e); ro.observe(e); }); for (const k of specs.keys()) if (!seen.has(k)) specs.delete(k); }
export const hbars = (rows, fmt, color = 'var(--s1)', max) => { const m = max || Math.max(...rows.map(r => r[1]), 1); return h`<div>${rows.map(([l, v]) => h`<div class="hbar"><span>${l}</span><div class="bar" style="background:none;height:14px"><i style="width:${v / m * 100}%;--c:${color}"></i></div><span>${fmt(v)}</span></div>`)}</div>`; };
