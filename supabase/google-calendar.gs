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
    if (old && (old.seq > m.seq || (old.seq === m.seq && !!old.gone === !!m.gone))) return answer({ ok: true, id: old.id }); // già fatto, o superato da una modifica più recente
    const cal = CalendarApp.getDefaultCalendar(), a = new Date(m.start), b = new Date(m.end);
    let ev = old && old.id && !old.gone ? cal.getEventById(old.id) : null, id = old ? old.id : '';
    if (m.gone) { if (ev) try { ev.deleteEvent(); } catch (x) { /* già tolto a mano */ } }
    else {
      if (ev) { ev.setTime(a, b); ev.setTitle(m.title); ev.setLocation(m.place); ev.setDescription(m.notes); }
      else { ev = cal.createEvent(m.title, a, b, { location: m.place, description: m.notes, sendInvites: false }); ev.setGuestsCanInviteOthers(false); }
      // Lo studente è invitato all'evento come fa Calendly. Google non gli scrive: riceve solo la nostra email, che porta lo stesso evento.
      if (m.guest && m.guest.toLowerCase() !== cal.getId().toLowerCase() && !ev.getGuestByEmail(m.guest)) ev.addGuest(m.guest);
      id = ev.getId();
    }
    mem.setProperty(m.uid, JSON.stringify({ id: id, seq: m.seq, gone: !!m.gone }));
    return answer({ ok: true, id: id });
  } catch (x) { return answer({ ok: false, error: String(x) }); } finally { lock.releaseLock(); }
}
function doGet() { return answer({ ok: true }); }
// Da eseguire una volta nell'editor, per dare il permesso al calendario.
function autorizza() { Logger.log('Calendario collegato: ' + CalendarApp.getDefaultCalendar().getName()); }
function answer(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
