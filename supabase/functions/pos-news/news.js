// Lettura dei feed RSS/Atom e scelta delle notizie. Codice puro, senza rete.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»', agrave: 'à', egrave: 'è', eacute: 'é', igrave: 'ì', ograve: 'ò', ugrave: 'ù', Egrave: 'È', euro: '€' };
const ent = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => { if (e[0] !== '#') return ENT[e] ?? m; const n = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; });
export const plain = s => ent(ent(String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const cut = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n), p = c.lastIndexOf('. '); return p > n * .45 ? c.slice(0, p + 1) : c.slice(0, c.lastIndexOf(' ')) + '…'; };
const tag = (x, t) => x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i'))?.[1] || '';
export function parse(xml) {
  return [...String(xml).matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(([x]) => ({
    title: cut(plain(tag(x, 'title')), 200), url: plain(tag(x, 'link')) || ent(x.match(/<link[^>]*href="([^"]+)"/i)?.[1] || ''),
    summary: cut(plain(tag(x, 'description') || tag(x, 'summary')).replace(/\s*(L.articolo|The post|Leggi tutto|Continua a leggere).*$/i, ''), 320),
    at: Date.parse(plain(tag(x, 'pubDate') || tag(x, 'published') || tag(x, 'dc:date') || tag(x, 'updated'))) }))
    .filter(i => i.title && /^https?:\/\/\S+$/.test(i.url) && i.at);
}
const STOP = new Set('della delle degli dello dalla nella nelle sulla sulle sono come dopo anche contro questo questa ecco cosa perché alla alle agli allo with from that this have'.split(' '));
const words = t => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]{4,}/g)?.filter(w => !STOP.has(w)).map(w => w.slice(0, 6)) || []);
const same = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n >= 3 && n / Math.min(a.size, b.size) >= .5; };
const SOFT = /newsroom \||oroscopo|gossip|calciomercato|serie a\b|lotto|superenalotto|meteo|offert[ae]|sconto|black friday|coupon|webinar|sponsor|diretta tv|grande fratello|sanremo|programmi tv|ricetta/i;
/** feeds: [{source, cat, weight, items}] → notizie senza doppioni, le più rilevanti prime. */
export function choose(feeds, now = Date.now(), perCat = 5, cyber = 16) {
  const groups = [];
  for (const f of feeds) for (const [n, i] of f.items.entries()) {
    const age = (now - i.at) / 36e5; if (age > 48 || age < -2 || SOFT.test(i.title)) continue;
    const w = words(i.title), item = { title: i.title, summary: i.summary === i.title ? '' : i.summary, source: f.source, url: i.url, published: new Date(i.at).toISOString(), cat: f.cat }, score = (f.weight || 1) * 2 - n * .12 - age / 16;
    const g = groups.find(g => g.urls.has(i.url) || same(g.w, w));
    if (!g) groups.push({ w, item, score, base: score, src: new Set([f.source]), urls: new Set([i.url]) });
    else { g.urls.add(i.url); if (!g.src.has(f.source)) { g.src.add(f.source); g.score += 2.5; } if (score > g.base) { g.base = score; g.item = { ...item, cat: g.item.cat === 'attualita' ? item.cat : g.item.cat }; } }
  }
  // alla sicurezza più spazio, ma al massimo 3 notizie per testata
  const n = {}, up = k => n[k] = (n[k] || 0) + 1, out = groups.sort((a, b) => b.score - a.score).filter(g => g.item.cat === 'cyber' ? up('c:' + g.item.source) <= 3 && up('cyber') <= cyber : up(g.item.cat) <= perCat);
  const tops = new Set(); for (const g of out) if (tops.size < 4 && !tops.has(g.item.cat)) { tops.add(g.item.cat); g.item.top = true; }
  return out.map(g => ({ ...g.item, top: !!g.item.top }));
}
