// Dai dati di Health Connect (app "HC Webhook") a righe semplici, una per registrazione. Codice puro, senza rete.
const SPORT = { 0: 'Allenamento', 2: 'Badminton', 5: 'Basket', 8: 'Bici', 9: 'Cyclette', 10: 'Boot camp', 11: 'Boxe', 13: 'Corpo libero', 16: 'Danza', 25: 'Ellittica', 26: 'Corso in palestra', 34: 'Ginnastica', 36: 'HIIT', 37: 'Escursione', 44: 'Arti marziali', 48: 'Pilates', 51: 'Arrampicata', 53: 'Canottaggio', 54: 'Vogatore', 56: 'Corsa', 57: 'Tapis roulant', 61: 'Sci', 62: 'Snowboard', 64: 'Calcio', 66: 'Squash', 68: 'Scale', 69: 'Stepper', 70: 'Pesi', 71: 'Stretching', 73: 'Nuoto', 74: 'Nuoto', 75: 'Ping pong', 76: 'Tennis', 78: 'Pallavolo', 79: 'Camminata', 81: 'Pesi', 83: 'Yoga' };
const GYM = new Set([10, 13, 36, 70, 81]), AWAKE = new Set(['1', '3', '7']);
const FOOD = { kcal: 'calories', prot: 'protein_grams', carb: 'carbs_grams', fat: 'fat_grams' };
const T = s => { const t = Date.parse(s); return Number.isFinite(t) && t > Date.UTC(2015, 0, 1) && t < Date.now() + 2 * 864e5 ? t : null; };
const N = (x, max) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : null;

export function rows(p, home = 'Europe/Rome') {
  let tz = typeof p.timezone === 'string' && p.timezone.includes('/') ? p.timezone : home;
  try { new Intl.DateTimeFormat('sv-SE', { timeZone: tz }); } catch { tz = home; }
  const f = new Intl.DateTimeFormat('sv-SE', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const at = t => f.format(t).split(' '), out = [], list = k => Array.isArray(p[k]) ? p[k] : [];
  const push = (type, r, day, a, b, v, kind) => out.push({ type, id: String(r.metadata?.id || `${kind}:${kind === 'giorno' || kind === 'parte' ? day : new Date(a).toISOString()}`).slice(0, 200), day, origin: String(r.metadata?.data_origin || '').slice(0, 100), kind, a: new Date(a).toISOString(), b: new Date(b).toISOString(), v });
  // Senza identificativo sono totali: un solo totale che parte da mezzanotte è l'intera giornata, uno che parte dopo ne copre solo una parte.
  const amounts = (type, val) => {
    const x = list(type).map(r => ({ r, a: T(r.start_time), b: T(r.end_time) ?? T(r.start_time), v: val(r) })).filter(o => o.a && o.v), per = {};
    for (const o of x) { o.d = at(o.a); if (!o.r.metadata?.id) per[o.d[0]] = (per[o.d[0]] || 0) + 1; }
    for (const o of x) push(type, o.r, o.d[0], o.a, o.b, o.v, o.r.metadata?.id ? 'voce' : per[o.d[0]] > 1 ? 'pezzo' : o.d[1] === '00:00' ? 'giorno' : 'parte');
  };
  amounts('steps', r => N(r.count, 2e5) === null ? null : { steps: r.count });
  amounts('nutrition', r => { const v = {}; for (const k in FOOD) { const n = N(r[FOOD[k]], 2e4); if (n !== null) v[k] = n; } return Object.keys(v).length ? v : null; });
  for (const r of list('sleep')) {
    const b = T(r.session_end_time), whole = N(r.duration_seconds, 2 * 86400); if (!b || !whole) continue;
    const st = (Array.isArray(r.stages) ? r.stages : []), awake = st.filter(s => AWAKE.has(String(s.stage))).reduce((n, s) => n + (N(s.duration_seconds, 86400) || 0), 0);
    push('sleep', r, at(b)[0], b - whole * 1000, b, { sec: Math.max(0, whole - awake) }, r.metadata?.id ? 'voce' : 'pezzo');
  }
  for (const r of list('exercise')) {
    const a = T(r.start_time), b = T(r.end_time); if (!a || !b || b <= a) continue; const t = +r.type;
    push('exercise', r, at(a)[0], a, b, { title: SPORT[t] || 'Sport', gym: GYM.has(t), min: Math.round((b - a) / 6e4) }, r.metadata?.id ? 'voce' : 'pezzo');
  }
  const gone = list('deleted').filter(x => x && x.id && ['steps', 'nutrition', 'sleep', 'exercise'].includes(x.type)).map(x => ({ type: x.type, id: String(x.id).slice(0, 200) }));
  return { rows: out, gone };
}
