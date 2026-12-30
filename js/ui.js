// Componenti riutilizzabili: azioni, dialoghi, form da schema, toast, card.
import { h, $, ic, esc, parseNum, DAYS, today } from './lib.js';
import * as S from './store.js';

// ---- azioni: <button data-a="nome" data-…> chiama act.nome(dataset, elemento)
export const act = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && act[b.dataset.a]) { e.preventDefault(); act[b.dataset.a](b.dataset, b); } });

// ---- toast
export function toast(msg, { undo, bad } = {}) {
  document.querySelectorAll('.toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.append(msg);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Annulla'; b.onclick = () => { undo(); t.remove(); }; t.append(b); }
  // dentro il dialog se aperto, altrimenti resterebbe coperto
  const dlg = $('#dlg'); (dlg.open && bad ? $('.df', dlg) || $('#toasts') : $('#toasts')).append(t); setTimeout(() => t.remove(), undo ? 7000 : 3800);
}
S.setErrorHandler(m => toast(m, { bad: true }));

// ---- dialog
export const dlg = $('#dlg');
export let openForm = null;   // {col,id,values} per ripristinare la bozza dopo un aggiornamento
export function modal(html) { openForm = null; dlg.innerHTML = String(html); if (!dlg.open) dlg.showModal(); return dlg; }
export const close = () => { openForm = null; dlg.close(); };
act.close = close;
dlg.addEventListener('close', () => { openForm = null; dlg.innerHTML = ''; });
dlg.addEventListener('click', e => { if (e.target === dlg && !openForm?.dirty) close(); });
export const dhead = t => h`<div class="dh"><h2>${t}</h2><button type="button" class="icon" data-a="close" aria-label="Chiudi">${ic('x')}</button></div>`;

// ---- form da schema
const opt = o => Array.isArray(o) ? o : [o, o === '' ? 'Nessuno' : o[0].toUpperCase() + o.slice(1)];
function field(f, v) {
  const id = 'f-' + f.k, val = v[f.k] ?? '', cls = 'fld' + (f.half ? ' half' : '');
  const lab = h`<span>${f.l}</span>`, hint = f.hint ? h`<small class="muted">${f.hint}</small>` : '';
  const options = (typeof f.o === 'function' ? f.o(v) : f.o || []).map(opt);
  if (f.t === 'chips') return h`<fieldset class="${cls}" data-k="${f.k}"><legend>${f.l}</legend><div class="opts">${options.map(([x, l], i) => h`<label><input type="radio" id="${id}-${i}" name="${f.k}" value="${x}" ${new_(String(val) === String(x) ? 'checked' : '')}><span>${l}</span></label>`)}</div></fieldset>`;
  if (f.t === 'multi') return h`<fieldset class="${cls}" data-k="${f.k}"><legend>${f.l}</legend><div class="opts">${options.map(([x, l], i) => h`<label><input type="checkbox" id="${id}-${i}" name="${f.k}" value="${x}" ${new_((v[f.k] || []).includes(x) ? 'checked' : '')}><span>${l}</span></label>`)}</div>${hint}</fieldset>`;
  if (f.t === 'days') return h`<fieldset class="${cls}" data-k="${f.k}"><legend>${f.l}</legend><div class="opts">${DAYS.map((l, i) => h`<label><input type="checkbox" id="${id}-${i}" name="${f.k}" value="${i}" ${new_((v[f.k] || []).includes(i) ? 'checked' : '')}><span>${l}</span></label>`)}</div>${hint}</fieldset>`;
  if (f.t === 'check') return h`<label class="row ${f.half ? 'half' : ''}" data-k="${f.k}"><input type="checkbox" id="${id}" name="${f.k}" ${new_(val ? 'checked' : '')}><span>${f.l}</span></label>`;
  let c;
  if (f.t === 'area' || f.t === 'lines') c = h`<textarea id="${id}" name="${f.k}" placeholder="${f.ph || ''}" rows="${f.rows || 3}">${f.t === 'lines' ? (f.show ? f.show(v[f.k] || []) : (v[f.k] || []).map(x => x.t).join('\n')) : val}</textarea>`;
  else if (f.t === 'select') c = h`<select id="${id}" name="${f.k}">${options.map(([x, l]) => h`<option value="${x}" ${new_(String(val) === String(x) ? 'selected' : '')}>${l}</option>`)}</select>`;
  else c = h`<input id="${id}" name="${f.k}" type="${f.t === 'date' || f.t === 'time' || f.t === 'url' ? f.t : 'text'}" ${new_(f.t === 'num' ? 'inputmode="decimal"' : '')} value="${f.t === 'num' && val !== '' ? String(val).replace('.', ',') : val}" placeholder="${f.ph || ''}" autocomplete="off" ${new_(f.list ? `list="${id}-l"` : '')}>${f.list ? h`<datalist id="${id}-l">${f.list().map(x => h`<option value="${x}">`)}</datalist>` : ''}`;
  return h`<label class="${cls}" data-k="${f.k}">${lab}${c}${hint}</label>`;
}
import { Raw } from './lib.js';
const new_ = s => new Raw(s);   // attributi costanti, mai dati

export function readForm(form, fields) {
  const o = {};
  for (const f of fields) {
    const el = form.elements[f.k];
    if (f.t === 'days') o[f.k] = [...form.querySelectorAll(`[name="${f.k}"]:checked`)].map(x => +x.value);
    else if (f.t === 'multi') o[f.k] = [...form.querySelectorAll(`[name="${f.k}"]:checked`)].map(x => x.value);
    else if (f.t === 'check') o[f.k] = el.checked;
    else if (f.t === 'num') o[f.k] = el.value.trim() === '' ? null : parseNum(el.value);
    else if (f.t === 'lines') o[f.k] = el.value.split('\n').map(s => s.trim()).filter(Boolean);
    else o[f.k] = (el?.value ?? '').trim();
  }
  return o;
}
/**
 * form({title, fields, value, save(values), del?, archive?, hint?(values)})
 * Campo: {k,l,t,req,adv,half,o,when(v),ph,hint}. I campi adv stanno sotto "Altri dettagli".
 */
export function form({ title, fields, value = {}, save, del, archive, extra, hint, cta = 'Salva', key, dirty }) {
  const main = fields.filter(f => !f.adv), adv = fields.filter(f => f.adv);
  modal(h`<form novalidate>${dhead(title)}<div class="db">${main.map(f => field(f, value))}
    ${hint ? h`<p class="hint" aria-live="polite"></p>` : ''}
    ${adv.length ? h`<button type="button" class="btn ghost sm" id="f-more" style="justify-self:start">${ic('plus')} Altri dettagli</button><div class="more" hidden>${adv.map(f => field(f, value))}</div>` : ''}
    <p class="err" role="alert" hidden></p></div>
    <div class="df"><button class="btn pri">${cta}</button>${extra || ''}<span class="end"></span>${archive ? h`<button type="button" class="btn ghost sm" id="f-arc">Archivia</button>` : ''}${del ? h`<button type="button" class="btn ghost sm" id="f-del">Elimina</button>` : ''}</div></form>`);
  const el = $('form', dlg), more = $('.more', dlg);
  openForm = { ...key, dirty: !!dirty, read: () => readForm(el, fields) };
  const refresh = () => {
    const v = { ...value, ...readForm(el, fields) };
    for (const f of fields) if (f.when) $(`[data-k="${f.k}"]`, el).hidden = !f.when(v), $(`[data-k="${f.k}"]`, el).style.display = f.when(v) ? '' : 'none';
    if (hint) { const r = hint(v, el); $('.hint', el).textContent = r || ''; }
  };
  el.addEventListener('input', () => { if (openForm) openForm.dirty = true; refresh(); }); refresh();
  if (more) $('#f-more').onclick = () => { more.hidden = false; $('#f-more').remove(); $('input,select,textarea', more)?.focus(); };
  const first = $('.db input:not([type=radio]):not([type=checkbox]),.db textarea', el);
  if (first && matchMedia('(pointer:fine)').matches || first && !value.id) first?.focus();
  const fail = m => { const p = $('.err', el); p.textContent = m; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); };
  el.onsubmit = async e => {
    e.preventDefault(); const v = readForm(el, fields), all = { ...value, ...v };
    for (const f of fields) if ((!f.when || f.when(all)) && f.req && (v[f.k] == null || v[f.k] === '')) { fail(`Manca: ${f.l.toLowerCase()}.`); el.elements[f.k].focus?.(); return; }
    const r = await save(v); if (typeof r === 'string') return fail(r); if (r !== false && $('form', dlg) === el) close();
  };
  if (del) $('#f-del').onclick = () => { close(); del(); };
  if (archive) $('#f-arc').onclick = () => { close(); archive(); };
}
export function removeWithUndo(col, id) { const doc = S.get(col, id); if (!doc) return; S.remove(col, id); toast('Eliminato', { undo: () => S.restore(col, doc) }); }
export function archiveItem(col, id, on = true) { S.save(col, id, { archived: on }); toast(on ? 'Spostato in archivio' : 'Ripristinato', on ? { undo: () => S.save(col, id, { archived: false }) } : {}); }
act.del = d => removeWithUndo(d.col, d.id);
act.arc = d => archiveItem(d.col, d.id, d.on !== '0');

// ---- pezzi di pagina
export const card = (title, body, { cls = 'c6', act: a = '' } = {}) => h`<section class="card ${cls}"><header><h2>${title}</h2>${a}</header>${body}</section>`;
export const addBtn = (col, label, preset = {}) => h`<button class="btn sm" data-a="add" data-col="${col}" data-p="${JSON.stringify(preset)}">${ic('plus')}${label}</button>`;
export const empty = (txt, col, label, preset) => h`<div class="empty"><p>${txt}</p>${col ? addBtn(col, label, preset) : ''}</div>`;
export const bar = (pct, c) => h`<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(100, Math.max(0, pct))}%;${c ? '--c:' + c : ''}"></i></div>`;
export const check = (on, a, d, label) => h`<button class="check" aria-pressed="${on ? 'true' : 'false'}" aria-label="${label || 'Completa'}" data-a="${a}" ${new_(Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' '))}><i>${ic('check')}</i></button>`;
export const tabs = (name, cur, items) => h`<div class="tabs" role="group">${items.map(([v, l]) => h`<button data-a="tab" data-n="${name}" data-v="${v}" aria-pressed="${v === cur ? 'true' : 'false'}">${l}</button>`)}</div>`;
export const head = (t, sub, acts) => h`<div class="head"><div><h1>${t}</h1>${sub ? h`<p class="muted">${sub}</p>` : ''}</div>${acts ? h`<div class="acts">${acts}</div>` : ''}</div>`;
export const kpi = (l, v, sub, cls = '') => h`<div><span class="muted small">${l}</span><span class="num ${cls}">${v}</span>${sub ? h`<span class="small muted">${sub}</span>` : ''}</div>`;
export const stars = n => n ? h`<span style="color:var(--acid)" aria-label="${n} su 5">${'★'.repeat(n)}<span style="color:var(--line)">${'★'.repeat(5 - n)}</span></span>` : '';
