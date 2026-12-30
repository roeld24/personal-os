// Eventi di un calendario iCal, ripetizioni comprese, dentro una finestra di giorni.
import ICAL from 'ical.js';
export function events(text, from, to, max = 600) {
  const root = new ICAL.Component(ICAL.parse(text)), out = [];
  for (const z of root.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(z);
  const all = root.getAllSubcomponents('vevent').map(v => new ICAL.Event(v)), masters = new Map();
  for (const e of all) if (!e.isRecurrenceException()) masters.set(e.uid, e);
  const orphans = []; for (const e of all) if (e.isRecurrenceException()) masters.get(e.uid) ? masters.get(e.uid).relateException(e) : orphans.push(e);
  const add = (e, s, f) => {
    if (e.component.getFirstPropertyValue('status') === 'CANCELLED') return;
    const allDay = s.isDate, a = s.toJSDate().getTime(), b = Math.max(f.toJSDate().getTime(), a); if (b < from || a > to) return;
    out.push({ id: `${e.uid}/${s}`, title: String(e.summary || 'Impegno').slice(0, 200), place: String(e.location || '').slice(0, 200), note: String(e.description || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').slice(0, 1000), allDay,
      start: allDay ? s.toString() : s.toJSDate().toISOString(), end: allDay ? (f.compare(s) > 0 ? f : (() => { const x = s.clone(); x.adjust(1, 0, 0, 0); return x; })()).toString() : f.toJSDate().toISOString() });
  };
  for (const e of [...masters.values(), ...orphans]) {
    if (!e.isRecurring() || orphans.includes(e)) { add(e, e.startDate, e.endDate); continue; }
    const it = e.iterator(); let n = 0, t;
    while ((t = it.next()) && n++ < 20000 && out.length < max) { if (t.toJSDate().getTime() > to + 864e5 * 60) break; const o = e.getOccurrenceDetails(t); add(o.item, o.startDate, o.endDate); }
  }
  return out.sort((a, b) => a.start < b.start ? -1 : 1).slice(0, max);
}
