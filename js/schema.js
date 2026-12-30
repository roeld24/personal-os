// Che cosa si può inserire: campi, etichette, icone. Una nuova sezione parte da qui.
import * as S from './store.js';
import { form, toast, removeWithUndo, archiveItem } from './ui.js';
import { today, uid, rel, nowTime, h, sum, ic, money } from './lib.js';
import * as L from './logic.js';

const PRI = [['alta', 'Alta'], ['media', 'Media'], ['bassa', 'Bassa']];
const REP = [['no', 'Mai'], ['daily', 'Ogni giorno'], ['weekdays', 'Lun–ven'], ['weekly', 'Ogni settimana'], ['monthly', 'Ogni mese'], ['yearly', 'Ogni anno']];
const accts = () => S.live('accounts').map(a => [a.id, a.name]);
const lastAcc = () => S.all('tx').filter(t => t.account && !t.rec).pop()?.account || S.live('accounts')[0]?.id || '';
const keepDone = (lines, old) => lines.map(t => ({ t, done: !!old?.find(x => x.t === t)?.done }));
export const GOAL_CATS = ['personale', 'universitario', 'professionale', 'economico', 'fitness'];
export const CAREER = { esame: 'Esami', progetto: 'Progetti', tesi: 'Tesi', corso: 'Corsi', certificazione: 'Certificazioni', competenza: 'Competenze', lingua: 'Lingue', candidatura: 'Candidature', documento: 'CV e portfolio' };
export const CSTATE = { candidatura: ['da inviare', 'inviata', 'colloquio', 'offerta', 'rifiutata'], esame: ['da preparare', 'in studio', 'superato', 'non superato'], def: ['da iniziare', 'in corso', 'completato'] };
export const LISTS = { film: 'Film', serie: 'Serie TV', musica: 'Musica', ristorante: 'Ristoranti', regalo: 'Regali', altro: 'Altre liste' };
export const DIGITAL = { dispositivo: 'Dispositivi', servizio: 'Servizi', repo: 'Repository', dominio: 'Domini e siti', licenza: 'Licenze', backup: 'Backup' };
export const NOTES = { nota: 'Note veloci', idea: 'Idee', riflessione: 'Riflessioni', decisione: 'Decisioni', appunto: 'Appunti', link: 'Link', documento: 'Documenti' };
const pairs = o => Object.entries(o).map(([k, v]) => [k, v]);
const ONE = { esame: 'Esame', progetto: 'Progetto', tesi: 'Tesi', corso: 'Corso', certificazione: 'Certificazione', competenza: 'Competenza', lingua: 'Lingua', candidatura: 'Candidatura', documento: 'CV / portfolio' };

export const T = {
  tasks: { name: 'Attività', icon: 'check', fields: () => [
    { k: 'title', l: 'Che cosa devi fare?', req: 1, ph: 'Es. Palestra domani 18:00 !alta #sport' },
    { k: 'date', l: 'Quando', t: 'date', half: 1 }, { k: 'time', l: 'Ora', t: 'time', half: 1 }, { k: 'priority', l: 'Priorità', t: 'chips', o: PRI },
    { k: 'category', l: 'Categoria', adv: 1, half: 1, list: () => [...new Set(S.all('tasks').map(t => t.category).filter(Boolean))] }, { k: 'status', l: 'Stato', t: 'select', o: ['da fare', 'in corso', 'fatto'], adv: 1, half: 1 },
    { k: 'repeat', l: 'Si ripete', t: 'select', o: REP, adv: 1 }, { k: 'notes', l: 'Note', t: 'area', adv: 1 }],
    def: () => ({ date: today(), priority: 'media', status: 'da fare', repeat: 'no' }),
    hint: v => { if (v.id) return ''; const p = L.parseTask(v.title || ''); const b = [p.date && rel(p.date), p.time, p.priority && 'priorità ' + p.priority, p.category].filter(Boolean); return b.length ? 'Ho capito: ' + b.join(' · ') : ''; },
    pre: (v, old) => { if (!old) { const p = L.parseTask(v.title); if (p.title) Object.assign(v, p); } if (v.repeat !== 'no' && !v.date) v.date = today(); v.doneAt = v.status === 'fatto' ? old?.doneAt || today() : ''; return v; } },
  events: { name: 'Appuntamento', icon: 'cal', fields: () => [
    { k: 'kind', l: 'Tipo', t: 'chips', o: ['appuntamento', 'evento', 'compleanno', 'ricorrenza'] },
    { k: 'title', l: 'Titolo o nome', req: 1, ph: 'Es. Dentista domani alle 15' }, { k: 'date', l: 'Data', t: 'date', req: 1, half: 1 }, { k: 'time', l: 'Ora', t: 'time', half: 1, when: v => v.kind !== 'compleanno' },
    { k: 'countdown', l: 'Mostra il countdown in Home', t: 'check' },
    { k: 'place', l: 'Luogo', adv: 1, when: v => v.kind !== 'compleanno' }, { k: 'repeat', l: 'Si ripete', t: 'select', o: REP, adv: 1, when: v => v.kind !== 'compleanno' }, { k: 'remind', l: 'Avvisami prima', t: 'select', o: [['0', 'All’inizio'], ['15', '15 minuti'], ['60', '1 ora'], ['no', 'Non avvisarmi']], adv: 1, when: v => v.kind !== 'compleanno' }, { k: 'notes', l: 'Note', t: 'area', adv: 1 }],
    def: () => ({ kind: 'appuntamento', date: today(), repeat: 'no', remind: '15' }),
    hint: v => { if (v.id || v.kind === 'compleanno') return ''; const p = L.parseTask(v.title || ''); const b = [p.date && rel(p.date), p.time].filter(Boolean); return b.length ? 'Ho capito: ' + b.join(' · ') : ''; },
    pre: (v, old) => { if (!old && v.kind !== 'compleanno') { const p = L.parseTask(v.title); if (p.title) { v.title = p.title; if (p.date) v.date = p.date; if (p.time) v.time = p.time; } } if (v.kind === 'compleanno' || v.kind === 'ricorrenza' && !old && v.repeat === 'no') v.repeat = 'yearly'; else if (old?.kind === 'compleanno' && v.repeat === 'yearly') v.repeat = 'no'; return v; } },
  goals: { name: 'Obiettivo', icon: 'target', fields: v => [
    { k: 'title', l: 'Obiettivo', req: 1, ph: 'Es. Arrivare a 80 kg di panca' }, { k: 'cat', l: 'Categoria', t: 'chips', o: GOAL_CATS }, { k: 'due', l: 'Scadenza', t: 'date', half: 1 }, { k: 'priority', l: 'Priorità', t: 'select', o: PRI, half: 1 },
    { k: 'subs', l: 'Sotto-obiettivi, uno per riga', t: 'lines', ph: 'La percentuale si calcola da sola', adv: !v.id }, { k: 'desc', l: 'Descrizione', t: 'area', adv: !v.id },
    { k: 'target', l: 'Importo da raggiungere', t: 'num', half: 1, when: v => v.cat === 'economico', adv: !v.id }, { k: 'account', l: 'Conto collegato', t: 'select', o: () => [['', 'Nessuno'], ...accts()], half: 1, when: v => v.cat === 'economico', adv: !v.id }, { k: 'saved', l: 'Già messo da parte', t: 'num', when: v => v.cat === 'economico' && !v.account, adv: !v.id },
    { k: 'progress', l: 'Completamento %, se non usi sotto-obiettivi', t: 'num', half: 1, when: v => !v.subs?.length && !v.target, adv: !v.id }, { k: 'status', l: 'Stato', t: 'select', o: ['da iniziare', 'in corso', 'in pausa', 'raggiunto'], half: 1, adv: !v.id }],
    def: () => ({ cat: 'personale', priority: 'media', status: 'in corso' }),
    pre: (v, old) => { v.subs = keepDone(v.subs, old?.subs); v.progress = Math.max(0, Math.min(100, v.progress || 0)); v.doneAt = v.status === 'raggiunto' ? old?.doneAt || today() : ''; return v; } },
  habits: { name: 'Abitudine', icon: 'bolt', fields: () => [
    { k: 'title', l: 'Abitudine', req: 1, ph: 'Es. Leggere 20 minuti' }, { k: 'points', l: 'Punti', t: 'chips', o: [['5', '5'], ['10', '10'], ['15', '15'], ['20', '20'], ['30', '30']] },
    { k: 'days', l: 'In quali giorni', t: 'days', hint: 'Nessuno selezionato = ogni giorno' }, { k: 'auto', l: 'Si completa da sola quando registro un allenamento', t: 'check', adv: 1 }],
    def: () => ({ points: '10' }), show: v => ({ ...v, points: String(v.points), auto: v.auto === 'workout' }), pre: v => ({ ...v, points: +v.points || 10, auto: v.auto ? 'workout' : '' }) },
  tx: { name: 'Movimento', icon: 'card', fields: () => [
    { k: 'kind', l: 'Tipo', t: 'chips', o: v => v.kind === 'adj' ? [['adj', 'Rettifica saldo']] : [['out', 'Spesa'], ['in', 'Entrata'], ['transfer', 'Trasferimento']] }, { k: 'amount', l: 'Importo', t: 'num', req: 1, half: 1, ph: '0,00' }, { k: 'date', l: 'Data', t: 'date', req: 1, half: 1 },
    { k: 'note', l: 'Descrizione', ph: 'Es. Pizza con amici' },
    { k: 'cat', l: 'Categoria', t: 'select', o: () => [['', 'Automatica'], ...[...new Set([...L.CATS, ...L.CATS_IN])].map(c => [c, c])], half: 1, when: v => v.kind === 'out' || v.kind === 'in' },
    { k: 'account', l: 'Conto', t: 'select', o: () => [['', 'Nessun conto'], ...accts()], half: 1 }, { k: 'to', l: 'Verso', t: 'select', o: () => [['', 'Scegli'], ...accts()], half: 1, when: v => v.kind === 'transfer' }],
    def: () => ({ kind: 'out', date: today(), account: lastAcc() }),
    hint: v => v.kind === 'out' && !v.cat && v.note ? 'Categoria: ' + (L.guessCat(v.note) || 'Altro') : '',
    pre: v => { if (v.kind !== 'adj') v.amount = Math.abs(v.amount); if (!v.amount) return 'L’importo deve essere diverso da zero.'; if (v.kind === 'transfer' && (!v.to || !v.account || v.to === v.account)) return 'Scegli due conti diversi.'; if (v.kind === 'out' && !v.cat) v.cat = L.guessCat(v.note) || 'Altro'; if (v.kind === 'in' && !v.cat) v.cat = 'Altro'; return v; } },
  accounts: { name: 'Conto', icon: 'wallet', fields: v => [
    { k: 'name', l: 'Nome', req: 1, ph: 'Es. Conto principale' }, { k: 'type', l: 'Tipo', t: 'chips', o: ['conto', 'contanti', 'risparmio', 'investimenti', 'carta', 'debito'] },
    { k: 'opening', l: v.id ? 'Saldo iniziale' : 'Saldo attuale', t: 'num', req: 1, half: 1, hint: 'Per un debito usa il segno meno' }, { k: 'since', l: 'Alla data', t: 'date', req: 1, half: 1, hint: 'I movimenti precedenti non cambiano il saldo' }],
    def: () => ({ type: 'conto', since: today() }), pre: v => { if (v.type === 'debito') v.opening = -Math.abs(v.opening); return v; } },
  recurring: { name: 'Pagamento ricorrente', icon: 'refresh', fields: () => [
    { k: 'title', l: 'Nome', req: 1, ph: 'Es. Spotify, stipendio, affitto' }, { k: 'kind', l: 'Tipo', t: 'chips', o: [['out', 'Uscita'], ['in', 'Entrata']] }, { k: 'amount', l: 'Importo', t: 'num', req: 1, half: 1 }, { k: 'cycle', l: 'Ogni', t: 'select', o: [['monthly', 'Mese'], ['yearly', 'Anno'], ['weekly', 'Settimana']], half: 1 },
    { k: 'next', l: 'Prossima data', t: 'date', req: 1, half: 1 }, { k: 'account', l: 'Conto', t: 'select', o: () => [['', 'Nessun conto'], ...accts()], half: 1 },
    { k: 'auto', l: 'Registra il movimento da solo alla scadenza', t: 'check' }, { k: 'digital', l: 'È un abbonamento digitale', t: 'check' }, { k: 'cat', l: 'Categoria', t: 'select', o: () => [...new Set([...L.CATS, ...L.CATS_IN])].map(c => [c, c]), adv: 1 }],
    def: () => ({ kind: 'out', cycle: 'monthly', next: today(), auto: true, account: lastAcc(), cat: 'Abbonamenti' }), pre: (v, old) => { if (!(v.amount > 0)) return 'L’importo deve essere maggiore di zero.'; if (!old && v.kind === 'in' && v.cat === 'Abbonamenti') v.cat = /stipend|salar/i.test(v.title) ? 'Stipendio' : 'Altro'; if (v.next !== old?.next) v.anchor = +v.next.slice(8); return v; } },
  routines: { name: 'Scheda palestra', icon: 'gym', fields: () => [
    { k: 'title', l: 'Nome', req: 1, ph: 'Es. Push, Gambe, Full body A' }, { k: 'ex', l: 'Esercizi, uno per riga', t: 'lines', rows: 8, req: 1, ph: 'Panca piana 4x8 60\nSquat 5x5 80\nTrazioni 3x10', hint: 'Nome, serie x ripetizioni, peso in kg', show: a => a.map(L.exLine).join('\n') }, { k: 'days', l: 'Giorni', t: 'days' }],
    def: () => ({}), pre: v => { if (!v.ex.length) return 'Aggiungi almeno un esercizio.'; v.ex = v.ex.map(L.parseExercise); return v; } },
  career: { name: 'Studio e carriera', icon: 'cap', fields: v => [
    { k: 'type', l: 'Tipo', t: 'select', o: pairs(ONE) }, { k: 'title', l: 'Titolo', req: 1, ph: 'Es. Analisi 2, AWS Cloud Practitioner' },
    { k: 'date', l: 'Data o scadenza', t: 'date', half: 1, when: v => !['competenza', 'lingua', 'documento'].includes(v.type) }, { k: 'level', l: 'Livello', half: 1, ph: 'Es. B2, intermedio', when: v => ['competenza', 'lingua'].includes(v.type) },
    { k: 'status', l: 'Stato', t: 'select', o: v => [...new Set([...(CSTATE[v.type] || CSTATE.def), v.status].filter(Boolean))], half: 1 },
    { k: 'grade', l: 'Voto', t: 'num', half: 1, when: v => v.type === 'esame' }, { k: 'cfu', l: 'Crediti', t: 'num', half: 1, when: v => v.type === 'esame' },
    { k: 'milestones', l: 'Milestone, una per riga', t: 'lines', when: v => ['progetto', 'tesi', 'corso', 'certificazione', 'esame'].includes(v.type), adv: !v.id }, { k: 'org', l: 'Azienda o ente', adv: 1 }, { k: 'link', l: 'Link', t: 'url', adv: 1 }, { k: 'notes', l: 'Note', t: 'area', adv: 1 }],
    def: () => ({ type: 'esame' }), show: v => ({ status: (CSTATE[v.type] || CSTATE.def)[0], ...v }), pre: (v, old) => { v.milestones = keepDone(v.milestones, old?.milestones); return v; },
    onInput: (el, last) => { const ty = el.elements.type.value; if (ty !== last.type) { last.type = ty; el.elements.status.innerHTML = String(h`${(CSTATE[ty] || CSTATE.def).map(s => h`<option value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`)}`); } } },
  lists: { name: 'Lista personale', icon: 'film', fields: () => [
    { k: 'type', l: 'Lista', t: 'chips', o: [['film', 'Film'], ['serie', 'Serie TV'], ['musica', 'Musica'], ['ristorante', 'Ristorante'], ['regalo', 'Regalo'], ['altro', 'Altro']] }, { k: 'title', l: 'Titolo', req: 1 },
    { k: 'at', l: 'A che punto sei', ph: 'Es. S2 E4', when: v => v.type === 'serie' }, { k: 'person', l: 'Per chi', when: v => v.type === 'regalo' }, { k: 'group', l: 'Nome della lista', when: v => v.type === 'altro', ph: 'Es. Posti da visitare' },
    { k: 'rating', l: 'Voto', t: 'select', o: [['', 'Nessuno'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], adv: 1, half: 1 }, { k: 'price', l: 'Prezzo', t: 'num', adv: 1, half: 1, when: v => v.type === 'regalo' }, { k: 'link', l: 'Link', t: 'url', adv: 1 }, { k: 'notes', l: 'Note', t: 'area', adv: 1 }],
    def: () => ({ type: 'film' }) },
  digital: { name: 'Vita digitale', icon: 'chip', fields: () => [
    { k: 'type', l: 'Tipo', t: 'chips', o: [['dispositivo', 'Dispositivo'], ['servizio', 'Servizio'], ['repo', 'Repository'], ['dominio', 'Dominio'], ['licenza', 'Licenza'], ['backup', 'Backup']] }, { k: 'title', l: 'Nome', req: 1, hint: 'Non scrivere qui password o chiavi' },
    { k: 'renew', l: 'Rinnovo o fine garanzia', t: 'date', half: 1, when: v => !['repo', 'backup'].includes(v.type) }, { k: 'last', l: 'Ultimo backup', t: 'date', half: 1, when: v => v.type === 'backup' }, { k: 'every', l: 'Ogni quanti giorni', t: 'num', half: 1, when: v => v.type === 'backup' },
    { k: 'link', l: 'Link', t: 'url' }, { k: 'notes', l: 'Note', t: 'area', adv: 1 }], def: () => ({ type: 'dispositivo', every: 30 }) },
  notes: { name: 'Nota', icon: 'note', fields: v => [
    { k: 'body', l: 'Testo', t: 'area', rows: 6, req: 1, ph: 'Scrivi qui. La prima riga diventa il titolo.' }, { k: 'type', l: 'Tipo', t: 'chips', o: [['nota', 'Nota'], ['idea', 'Idea'], ['riflessione', 'Riflessione'], ['decisione', 'Decisione'], ['appunto', 'Appunto'], ['link', 'Link'], ['documento', 'Documento']] },
    { k: 'link', l: 'Link', t: 'url', when: v => ['link', 'documento'].includes(v.type) }, { k: 'tags', l: 'Etichette', ph: 'Es. università, lavoro', adv: !v.id }, { k: 'pinned', l: 'Fissa in alto', t: 'check', adv: !v.id }],
    def: () => ({ type: 'nota' }), pre: (v, old) => ({ ...v, date: old?.date || today() }) },
  books: { name: 'Libro', icon: 'book', fields: v => [
    { k: 'title', l: 'Titolo', req: 1 }, { k: 'author', l: 'Autore', half: 1, list: () => [...new Set(S.all('books').map(b => b.author).filter(Boolean))] }, { k: 'genre', l: 'Genere', half: 1, list: () => [...new Set(S.all('books').map(b => b.genre).filter(Boolean))] },
    { k: 'status', l: 'Stato', t: 'chips', o: ['letto', 'in lettura', 'da leggere'] }, { k: 'finished', l: 'Finito il', t: 'date', half: 1, when: v => v.status === 'letto', hint: 'Lascialo vuoto se non lo ricordi' }, { k: 'rating', l: 'Voto', t: 'select', o: [['', 'Nessuno'], ['1', '★'], ['2', '★★'], ['3', '★★★'], ['4', '★★★★'], ['5', '★★★★★']], half: 1, when: v => v.status === 'letto' },
    { k: 'learned', l: 'Che cosa mi ha lasciato', t: 'area', rows: 5, ph: 'Idee chiave, citazioni, cosa applicare' }],
    def: () => ({ status: 'letto' }), pre: (v, old) => { if (v.status === 'letto' && old && old.status !== 'letto' && !v.finished) v.finished = today(); return v; } },
};

/** Apre il form di creazione o modifica per qualunque raccolta. */
export function edit(col, id, preset = {}, draft) {
  const t = T[col], old = id && S.get(col, id); if (!t || id && !old) return;
  let v = { ...(old ? {} : t.def()), ...preset, ...old, id }; if (t.show) v = t.show(v);
  const base = { ...v, ...draft }, fields = t.fields(v), last = { type: v.type };
  if (draft) for (const f of fields) if (f.t === 'lines') base[f.k] = f.k === 'ex' ? draft[f.k].map(L.parseExercise) : draft[f.k].map(x => ({ t: x }));
  form({ title: old ? (old.title || old.name || t.name) : t.name, fields, value: base, dirty: !!draft, key: { col, id, preset },
    hint: (t.hint || t.onInput) && ((x, el) => { t.onInput?.(el, last); return t.hint?.(x); }),
    save: async x => { const r = t.pre ? t.pre(x, old) : x; if (typeof r === 'string') return r;
      const ok = await S.save(col, id || uid(), old ? r : { ...preset, ...r, createdAt: today() }); if (!ok) return 'Non salvato. Controlla la connessione e riprova: quello che hai scritto è ancora qui.'; toast(old ? 'Aggiornato' : 'Aggiunto: ' + (r.title || r.name || r.note || t.name)); },
    del: old && (() => removeWithUndo(col, id)), archive: old && !old.archived && !['tx'].includes(col) && (() => archiveItem(col, id)) });
}
