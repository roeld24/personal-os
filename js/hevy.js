// File esportato da Hevy (una riga per serie) → allenamenti. Codice puro.
const MON = { gen: 1, jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, mag: 5, may: 5, giu: 6, jun: 6, lug: 7, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, ott: 10, oct: 10, nov: 11, dic: 12, dec: 12 };
export function when(s) {
  s = String(s || '').trim(); let m, y, mo, d;
  if ((m = s.match(/^(\d{4})-(\d\d)-(\d\d)/))) [, y, mo, d] = m.map(Number);
  else if ((m = s.match(/^(\d{1,2})\.?\s+([^\W\d_]{3,})\.?,?\s+(\d{4})/u))) { d = +m[1]; mo = MON[m[2].slice(0, 3).toLowerCase()]; y = +m[3]; }
  else if ((m = s.match(/^([^\W\d_]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/u))) { d = +m[2]; mo = MON[m[1].slice(0, 3).toLowerCase()]; y = +m[3]; }
  if (!mo) return null;
  const t = s.slice(m[0].length).match(/(\d{1,2}):(\d\d)(?::\d\d)?\s*([ap])?/i); if (!t) return null;
  let H = +t[1]; if (t[3]) H = H % 12 + (/p/i.test(t[3]) ? 12 : 0);
  const x = new Date(y, mo - 1, d, H, +t[2]); return isNaN(x) || x.getDate() !== d ? null : x;
}
export function csv(text) {
  const s = String(text).replace(/^\ufeff/, ''), head = s.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, ''), sep = head.split(';').length > head.split(',').length ? ';' : ',', out = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && !f) q = true; else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(Boolean)) out.push(row); row = []; } else f += c; }
  row.push(f); if (row.some(Boolean)) out.push(row); return out;
}
const num = x => { const n = parseFloat(String(x ?? '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
const hash = s => { let a = 5381, b = 52711; for (const c of s) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 ^ n) >>> 0; } return a.toString(36) + b.toString(36); };
/** Restituisce {list, bad}. Lo stesso allenamento ha sempre lo stesso id: ricaricare il file non crea doppioni. */
export function hevy(text) {
  const [head = [], ...rows] = csv(text), at = n => head.findIndex(x => x.trim().toLowerCase() === n), I = Object.fromEntries(['title', 'start_time', 'end_time', 'exercise_title', 'set_type', 'weight_kg', 'weight_lbs', 'reps', 'distance_km', 'duration_seconds'].map(n => [n, at(n)]));
  if (I.start_time < 0 || I.exercise_title < 0) return null;
  const by = new Map(); let bad = 0;
  for (const r of rows) {
    const g = n => I[n] < 0 ? '' : r[I[n]] ?? '', a = when(g('start_time')), name = g('exercise_title').trim(); if (!a || !name) { bad++; continue; }
    const title = g('title').trim() || 'Allenamento', key = title + '|' + a.getTime(), e = when(g('end_time'));
    if (!by.has(key)) by.set(key, { id: 'hevy-' + hash(key), title, date: a.toLocaleDateString('sv'), start: a.toISOString(), end: (e && e > a ? e : new Date(+a + 6e4)).toISOString(), min: e && e > a ? Math.round((e - a) / 6e4) : '', src: 'Hevy', ex: [] });
    const w = by.get(key), kg = I.weight_kg >= 0 ? num(g('weight_kg')) : num(g('weight_lbs')) * .45359237; let x = w.ex.find(o => o.name === name); if (!x) w.ex.push(x = { name, sets: [] });
    const s = { r: Math.round(num(g('reps'))), w: Math.round(kg * 100) / 100 }, sec = num(g('duration_seconds')), km = num(g('distance_km'));
    if (/warm/i.test(g('set_type'))) s.warm = true; if (!s.r && sec) s.sec = Math.round(sec); if (!s.r && km) s.km = km; x.sets.push(s);
  }
  return { list: [...by.values()].sort((a, b) => a.start < b.start ? -1 : 1), bad };
}
/** Allenamenti dell'orologio che sono la stessa seduta: orari sovrapposti. */
export const twins = (w, all) => all.filter(x => x.id.startsWith('hc-') && x.start && !x.ex?.length && Date.parse(x.start) < Date.parse(w.end) && Date.parse(x.end) > Date.parse(w.start));
