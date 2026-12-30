// Utilità pure: template sicuri, date locali, formati.
export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const put = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v);
/** Template HTML: ogni valore è sottoposto a escape, salvo altri h``. */
export const h = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? put(v[i]) : ''), ''));
export const $ = (q, r = document) => r.querySelector(q);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const sum = (a, f = x => x) => a.reduce((t, x) => t + (+f(x) || 0), 0);
export const by = (f, dir = 1) => (a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; };
export const safeUrl = u => /^https?:\/\/[^\s]+$/i.test(u || '') ? u : '';
export const group = (a, f) => { const m = new Map(); for (const x of a) { const k = f(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return m; };

// ---- date: sempre stringhe locali YYYY-MM-DD
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const D = s => new Date(s + 'T12:00:00');
export const today = () => iso(new Date());
export const nowTime = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
export const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (s, n, day) => { const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1 + n, 1, 12), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(day || d, last)); return iso(t); };
export const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const dow = s => (D(s).getDay() + 6) % 7;            // lunedì = 0
export const monday = s => addDays(s, -dow(s));
export const range = (a, n) => Array.from({ length: n }, (_, i) => addDays(a, i));
export const DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
export const fd = (s, o = { day: 'numeric', month: 'short' }) => s ? D(s).toLocaleDateString('it-IT', o) : '';
export const fdl = s => fd(s, { weekday: 'long', day: 'numeric', month: 'long' });
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
export const rel = s => { const n = diff(today(), s); return n === 0 ? 'oggi' : n === 1 ? 'domani' : n === -1 ? 'ieri' : n > 1 && n < 7 ? fd(s, { weekday: 'long' }) : fd(s, D(s).getFullYear() === new Date().getFullYear() ? undefined : { day: 'numeric', month: 'short', year: 'numeric' }); };

// ---- numeri
let CUR = 'EUR';
export const setCurrency = c => { CUR = c || 'EUR'; };
export const money = (n, dec) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: CUR, minimumFractionDigits: dec ?? (Math.abs(n) >= 1000 ? 0 : 2), maximumFractionDigits: dec ?? (Math.abs(n) >= 1000 ? 0 : 2), useGrouping: 'always' }).format(n || 0);
export const nf = (n, d = 1) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: d }).format(n);
/** Accetta 1.234,56 / 1234.56 / 12,5 */
export const parseNum = v => { if (typeof v === 'number') return v; let s = String(v ?? '').replace(/[^\d.,-]/g, ''); if (!/\d/.test(s)) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const n = parseFloat(s); return isFinite(n) ? n : null; };

// ---- icone lineari
const P = {
  shield: '<path d="M12 2 4 5v7c0 5 3.5 8 8 10 4.5-2 8-5 8-10V5zM9 12l2 2 4-4"/>', copy: '<path d="M8 8h12v12H8zM4 16V4h12"/>', plane: '<path d="M21 3 3 10l6 3 3 8zM21 3 9 13"/>', home: '<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3z"/>', cal: '<path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>', wallet: '<path d="M3 6h16v14H3zM3 6l12-3v3M15 13h6"/>', heart: '<path d="M2 13h5l2-6 4 12 3-8 1 2h5"/>', cap: '<path d="m2 9 10-5 10 5-10 5zM6 11v6c3 3 9 3 12 0v-6M22 9v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', chip: '<path d="M6 6h12v12H6zM10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>', book: '<path d="M5 3h14v18H5zM9 3v18M12 8h4M12 12h4"/>',
  news: '<path d="M3 5h14v15H3zM17 9h4v9l-2 2h-2M6 9h8M6 13h8M6 16h5"/>', stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', review: '<path d="M20 12a8 8 0 1 1-3-6l3 2M20 3v5h-5M12 8v4l3 2"/>', box: '<path d="M3 4h18v5H3zM5 9v11h14V9M10 13h4"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m4 12 6 6L20 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>', bell: '<path d="M6 17V10a6 6 0 0 1 12 0v7l2 2H4zM10 22h4"/>', menu: '<path d="M4 6h16M4 12h11M4 18h16"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', note: '<path d="M4 3h16v12l-6 6H4zM14 21v-6h6"/>', card: '<path d="M2 5h20v14H2zM2 10h20M6 15h4"/>', gym: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>', swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', cake: '<path d="M4 12h16v9H4zM4 16c3 2 5-2 8 0s5 2 8 0M12 12V7M12 3v1"/>', flag: '<path d="M5 22V3l14 5-14 6"/>', pin: '<path d="M9 3h6l-1 7 4 4H6l4-4zM12 14v7"/>', link: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', refresh: '<path d="M20 11a8 8 0 0 0-14-5L3 9M3 4v5h5M4 13a8 8 0 0 0 14 5l3-3M21 20v-5h-5"/>', down: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>', film: '<path d="M3 5h18v14H3zM8 5v14M16 5v14M3 12h18"/>', scale: '<path d="M4 4h16v16H4zM8 9a5 5 0 0 1 8 0zM12 9l1-2"/>',
  m1: '<circle cx="12" cy="12" r="9"/><path d="M8 17c2-4 6-4 8 0M8 9l2 1M16 9l-2 1"/>', m2: '<circle cx="12" cy="12" r="9"/><path d="M8 16c2-2 6-2 8 0M9 9v1M15 9v1"/>', m3: '<circle cx="12" cy="12" r="9"/><path d="M8 15h8M9 9v1M15 9v1"/>', m4: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9v1M15 9v1"/>', m5: '<circle cx="12" cy="12" r="9"/><path d="M7 13h10c-1 6-9 6-10 0zM8 9l1-1 1 1M14 9l1-1 1 1"/>',
};
export const ic = n => new Raw(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.flag}</svg>`);
