// Google Apps Script: mette le lezioni nel calendario di chi lo pubblica.
// Pubblicazione: Esegui come "Me", Accesso "Chiunque". L'indirizzo ottenuto va nel secret CAL_URL di Supabase
// e va tenuto riservato, perché chi lo conosce può aggiungere eventi.
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const m = JSON.parse(e.postData.contents), mem = PropertiesService.getScriptProperties();
    if (!/^[0-9a-f-]{36}$/.test(m.uid)) throw new Error('uid');
    const old = JSON.parse(mem.getProperty(m.uid) || 'null');
    if (old && old.seq > m.seq) return answer({ ok: true, skipped: true }); // è già arrivata una modifica più recente
    const cal = CalendarApp.getDefaultCalendar(), a = new Date(m.start), b = new Date(m.end);
    let ev = old && old.id ? cal.getEventById(old.id) : null;
    if (m.gone) { if (ev) try { ev.deleteEvent(); } catch (x) { /* già tolto a mano */ } ev = null; }
    else if (ev) { ev.setTime(a, b); ev.setTitle(m.title); ev.setLocation(m.place); ev.setDescription(m.notes); }
    else ev = cal.createEvent(m.title, a, b, { location: m.place, description: m.notes });
    mem.setProperty(m.uid, JSON.stringify({ id: ev ? ev.getId() : '', seq: m.seq }));
    return answer({ ok: true });
  } catch (x) { return answer({ ok: false, error: String(x) }); } finally { lock.releaseLock(); }
}
function doGet() { return answer({ ok: true }); }
// Da eseguire una volta nell'editor, per dare il permesso al calendario.
function autorizza() { Logger.log('Calendario collegato: ' + CalendarApp.getDefaultCalendar().getName()); }
function answer(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
