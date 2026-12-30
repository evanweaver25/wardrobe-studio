/* Cellar book. Bottles, vineyards and the tasting log live in the artifact's database, one document each. */
"use strict";
{
const $ = id => document.getElementById(id), page = $('page'), sheet = $('sheet');
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, today = () => isoOf(new Date()), year = () => new Date().getFullYear();
const dayOf = iso => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }, sayDay = (iso, o = { month: 'short', day: 'numeric' }) => dayOf(iso).toLocaleDateString('en-US', o);
const n1 = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`, money = n => '$' + Math.round(n).toLocaleString('en-US'), num = x => { const n = parseFloat(String(x).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };
const fold = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-’'.,]/g, ' ').replace(/\s+/g, ' ').trim();
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), by = f => (a, b) => { const x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; };

/* ---------- data ---------- */
const D = { wines: {}, yards: {}, log: {}, people: {}, racks: {} }, live = { wines: false, yards: false, log: false }, pending = {}, queue = {};
let db = null, trouble = '';
const all = k => Object.entries(D[k]).map(([id, x]) => ({ ...x, id }));
function write(kind, id, data) {
  const path = `${kind}/${id}`; pending[path] = (pending[path] || 0) + 1;
  if (data) D[kind][id] = data; else delete D[kind][id]; if (kind === 'wines' && data) trim(id);
  queue[path] = (queue[path] || Promise.resolve()).then(() => { if (!db) throw Error('no db'); return data ? db.doc(path).set(data) : db.doc(path).delete(); })
    .catch(() => toast('That didn’t save. Check your connection and try again.')).finally(() => { pending[path]--; });
}
function follow(kind) {
  db.collection(kind).onSnapshot(s => {
    const next = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    for (const p in pending) { const [k, id] = p.split('/'); if (k === kind && pending[p] > 0) { if (D[kind][id]) next[id] = D[kind][id]; else delete next[id]; } }
    D[kind] = next; if (!s.metadata.fromCache || s.docs.length) live[kind] = true; if (!s.metadata.fromCache) trouble = ''; soon();
  }, () => { trouble = 'The cellar can’t be reached right now.'; soon(); });
}
const ready = () => live.wines && live.yards && live.log;

/* ---------- reading a wine ---------- */
const NOSTYLE = { id: '', name: 'Other', group: 'Red', tags: [], regions: [], age: [0, 0], shape: 'bordeaux', color: '#a07882', bars: [0, 0, 0, 0] };
const styleOf = w => STYLES[w.style] || NOSTYLE, yardOf = w => D.yards[w.yard], regionOf = w => REGIONS[w.region] || REGIONS[(yardOf(w) || {}).region];
const pic = w => bottle(w.shape || styleOf(w).shape, w.color || styleOf(w).color), titleOf = w => [w.name, w.year].filter(Boolean).join(' ');
const isWhisky = w => styleOf(w).group === 'Whisky', tagsOf = w => (w.tags || []).filter(t => TAGS[t]);

/* ---------- people ----------
   The first person's rating, tags and notes sit on the wine or log entry itself. Everyone else's are under others[id].
   With one person the app never mentions any of this. */
const folks = () => [{ id: 'me', name: D.people.me?.name || 'Me' }, ...all('people').filter(p => p.id !== 'me').sort(by(p => p.made || 0))], many = () => folks().length > 1;
const whoNow = () => folks().some(p => p.id === S.who) ? S.who : 'me', nameFor = id => folks().find(p => p.id === id)?.name || '';
const reviewOf = (x, id) => { const o = id === 'me' ? x : x?.others?.[id]; return { rate: o?.rate || 0, tags: o ? tagsOf(o) : [], notes: o?.notes || '' }; };
const withReview = (x, id, d) => id === 'me' ? { ...x, ...d } : { ...x, others: { ...x.others, [id]: { ...reviewOf(x, id), ...d } } };
const tastersOf = l => l.tasters || ['me'], allTags = x => [...new Set(folks().flatMap(p => reviewOf(x, p.id).tags))];
const short = p => { const l = folks(), a = n => p.name.slice(0, n), n = l.some(q => q.id !== p.id && q.name[0] === p.name[0]) ? 2 : 1; return a(n); };
const windowOf = w => { if (isWhisky(w) || !w.by) return null; const y = year(); return w.from > y ? { say: `Drink from ${w.from}`, now: false } : w.by < y ? { say: 'Past its best', now: true, red: true } : w.by === y ? { say: 'Drink this year', now: true, red: true } : { say: `Ready, best by ${w.by}`, now: true }; };
const makerOf = w => [yardOf(w)?.name, regionOf(w)?.name].filter(Boolean).join(', ');
const starSay = n => `${n} star${n === 1 ? '' : 's'}`, rate = n => n ? `<img class="rate" src="${stars(n)}" alt="${starSay(n)}">` : '';
const starInput = (kind, n) => `<div class="starrow"><div class="stars" role="slider" tabindex="0" data-rate="${kind}" id="stars-${kind}" aria-label="Rating" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${n || 0}" aria-valuetext="${n ? starSay(n) : 'Not rated'}"><img src="${stars(n || 0)}" alt="" draggable="false"></div><b>${n || ''}</b>${n ? `<button type="button" class="link" data-act="unrate" data-id="${kind}">Clear</button>` : ''}</div>`;
const SIZES = { 187: '187 ml, split', 375: '375 ml, half', 500: '500 ml', 700: '700 ml', 750: '750 ml', 1000: '1 L', 1500: '1.5 L, magnum', 3000: '3 L, double magnum', 6000: '6 L, imperial' }, sizeOf = w => SIZES[w.size] || '';
const wineRow = w => { const s = windowOf(w); return `<button class="item" data-go="wine" data-id="${esc(w.id)}"><img src="${pic(w)}" alt=""><span><b>${esc(titleOf(w))}</b><span class="grey">${esc(makerOf(w) || styleOf(w).name)}</span>${s && w.n ? `<span class="${s.red ? 'red' : ''}">${s.say}</span>` : ''}${w.size ? `<span class="grey">${sizeOf(w)}</span>` : ''}${w.place && w.n ? `<span class="grey">${esc(w.place)}</span>` : ''}</span><span class="end">${w.want ? 'Want' : w.n ? n1(w.n, 'bottle') : '<span class="grey">None left</span>'}${many() ? folks().map(p => [p, reviewOf(w, p.id).rate]).filter(x => x[1]).map(([p, n]) => `<span class="who"><span class="grey" title="${esc(p.name)}">${esc(short(p))}</span>${rate(n)}</span>`).join('') : rate(w.rate)}</span></button>`; };
const plainRow = (go, id, a, b, end = '') => `<button class="item plain" data-go="${go}" data-id="${esc(id)}"><span><b>${esc(a)}</b>${b ? `<span class="grey">${esc(b)}</span>` : ''}</span><span class="end grey">${esc(end)}</span></button>`;
const tagTile = (t, act, on, count) => `<button type="button" class="tag" data-act="${act}" data-id="${t}"${on === undefined ? '' : ` aria-pressed="${on}"`}><img src="${icon(t)}" alt="">${TAGS[t][0]}${count ? ` <small>${count}</small>` : ''}</button>`;
const seg = (act, list, on, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([id, name]) => `<button type="button" data-act="${act}" data-id="${id}" aria-pressed="${id === on}">${name}</button>`).join('')}</div>`;
const sectionsOf = g => { const l = Object.values(STYLES).filter(s => s.group === g); return [...new Set(l.map(s => s.section))].map(x => [x, x ? l.filter(s => s.section === x) : l.filter(s => !s.section).sort(by(s => fold(s.name)))]); };
const COUNTRY = [...new Set(Object.values(REGIONS).map(r => r.country))].sort(), inCountry = c => Object.values(REGIONS).filter(r => r.country === c).sort(by(r => fold(r.name)));
window.COUNTRIES = new Set(COUNTRY);

/* ---------- where you are ---------- */
let S = { tab: 'home', stack: [], q: '', seg: 'all', group: 'style', only: null, grid: false, type: '', tag: '', layer: 'yards', cam: null, guide: 'styles', gg: 'Red', gc: '', gq: '', log: 'log', fav: 'tag', fact: 0, who: 'me', every: false, racks: false, rack: '', cell: null, moving: null, rackX: 0 };
try { const p = JSON.parse(localStorage.getItem('cellar-view') || '{}'); if (typeof p.grid === 'boolean') S.grid = p.grid; S.racks = !!p.racks; S.rack = String(p.rack || ''); if (GROUPINGS()[p.group]) S.group = p.group; S.fact = (p.fact | 0) + 1; if (typeof p.who === 'string') S.who = p.who; } catch {}
function GROUPINGS() { return { style: ['Style', w => styleOf(w).name], country: ['Country', w => regionOf(w)?.country || 'Not set'], place: ['Where it’s kept', w => w.place || 'Not set'], yard: ['Vineyard', w => yardOf(w)?.name || 'Not set'], year: ['Vintage', w => /^\d{4}$/.test(w.year) ? w.year : 'No vintage'] }; }
const top = () => S.stack.at(-1), go = p => { spots.push(page.scrollTop); S.stack.push(p); render(true); }, spots = [];
const back = () => { S.stack.pop(); const y = spots.pop() || 0; render(true); page.scrollTop = y; };
const nameOf = p => !p ? { home: 'Home', cellar: 'Cellar', map: 'Map', guide: 'Guide', log: 'Log', settings: 'Settings' }[S.tab] : p.k === 'wine' ? titleOf(D.wines[p.id] || {}) : p.k === 'yard' ? D.yards[p.id]?.name : (p.k === 'style' ? STYLES : REGIONS)[p.id]?.name;
const backBar = () => `<button class="back" data-act="back"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2 4 8l6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>${esc(nameOf(S.stack.at(-2)) || 'Back')}</button>`;

/* ---------- pages ---------- */
function shown() {
  const q = fold(S.q).split(' ').filter(Boolean);
  return all('wines').filter(w => {
    if (S.seg === 'want' ? !w.want : w.want) return false;
    if (S.seg === 'now' && !(w.n > 0 && windowOf(w)?.now)) return false;
    if (S.type && styleOf(w).group !== S.type || S.tag && !allTags(w).includes(S.tag)) return false;
    if (S.only !== null && String(GROUPINGS()[S.group][1](w)) !== S.only) return false;
    if (!q.length) return true; const r = regionOf(w), text = fold([w.name, w.year, styleOf(w).name, styleOf(w).group, yardOf(w)?.name, r?.name, r?.country, w.place, sizeOf(w), ...slotsOf(w.id).map(x => x.rack.name), ...folks().map(p => reviewOf(w, p.id).notes), ...allTags(w).map(t => TAGS[t][0])].join(' '));
    return q.every(x => text.includes(x));
  });
}
const filtered = () => { const l = [S.only !== null && ['only', S.only], S.type && ['type', S.type], S.tag && ['tag', TAGS[S.tag][0]]].filter(Boolean); return l.length ? `<div class="chips" style="margin-top:8px">${l.map(([k, t]) => `<button class="chip" data-act="unfilter" data-id="${k}" aria-label="Remove ${esc(t)}">${esc(t)} ×</button>`).join('')}</div>` : ''; };

/* ---------- racks ----------
   A rack is a name, a number of rows and columns, and which wine is in each slot. Slots are kept as "row-column", from 0,
   and shown as a letter and a number: A1 is top left. A wine that has been deleted leaves its slot empty. */
const racks = () => all('racks').sort(by(r => r.made || 0)), inRacks = () => S.racks && S.seg !== 'want', slotName = k => { const [r, c] = k.split('-').map(Number); return String.fromCharCode(65 + r) + (c + 1); };
const keysOf = r => Array.from({ length: r.rows * r.cols }, (_, i) => `${Math.floor(i / r.cols)}-${i % r.cols}`), inSlot = (r, k) => D.wines[r.slots?.[k]] ? r.slots[k] : '', emptyIn = r => keysOf(r).filter(k => !inSlot(r, k));
const slotsOf = id => racks().flatMap(r => keysOf(r).filter(k => r.slots?.[k] === id).map(key => ({ rack: r, key }))), loose = w => Math.max(0, (w.n || 0) - slotsOf(w.id).length);
const rackNow = () => { const l = racks(); return l.find(r => r.id === S.rack) || l[0]; };
const setSlots = (id, f) => { const slots = { ...D.racks[id].slots }; f(slots); write('racks', id, { ...D.racks[id], slots }); };
// Fewer bottles than slots: the last ones come out
function trim(id) { const l = slotsOf(id), out = l.slice(D.wines[id].want ? 0 : D.wines[id].n || 0); for (const r of new Set(out.map(x => x.rack.id))) setSlots(r, s => out.forEach(x => { if (x.rack.id === r) delete s[x.key]; })); }
const keptIn = (w, r) => { const p = fold(w.place), n = fold(r.name); return n && (p === n || p.startsWith(n + ' ')); };
const waiting = () => all('wines').filter(w => !w.want && loose(w) > 0).map(w => ({ ...w, id: w.id }));
const cork = w => { const y = /^\d{4}$/.test(w.year) ? w.year.slice(2) : '', c = w.color || styleOf(w).color; return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="21.3" cy="21" r="15" fill="${esc(c)}"/><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="1.3"/>${y ? `<text x="20" y="25" text-anchor="middle">${y}</text>` : ''}</svg>`; };
function rackBody() {
  const l = racks(), r = rackNow(); if (!r) return `<div class="empty"><h2>No racks yet</h2><button class="go" data-act="rackadd">Add a rack</button></div>`;
  const finding = !!(S.q || S.type || S.tag || S.seg === 'now'), hits = finding ? new Set(shown().map(w => w.id)) : null, keys = keysOf(r), full = keys.filter(k => inSlot(r, k)), found = x => keysOf(x).filter(k => hits.has(inSlot(x, k))).length, ready = waiting().filter(w => keptIn(w, r)).reduce((n, w) => n + loose(w), 0), fits = Math.min(ready, keys.length - full.length);
  const w = S.cell && D.wines[inSlot(r, S.cell)], m = S.moving, mw = m && D.racks[m.rack] && D.wines[D.racks[m.rack].slots?.[m.key]];
  return `${filtered()}<div class="chips" style="margin-top:14px">${l.map(x => `<button class="chip" data-act="rack" data-id="${esc(x.id)}" aria-pressed="${x.id === r.id}">${esc(x.name)}${finding ? ` <b>${found(x)}</b>` : ''}</button>`).join('')}<button class="chip" data-act="rackadd" aria-label="Add a rack">+</button></div>
    <div class="row" style="margin-top:8px"><span class="grey">${full.length} of ${keys.length} full</span><button class="link" data-act="rackedit">Edit rack</button></div>
    ${fits && !m ? `<button class="btn" style="width:100%;margin:4px 0 12px" data-act="rackfill">Place ${n1(fits, 'bottle')} kept in ${esc(r.name)}</button>` : ''}
    <div class="rackbox" id="rackbox"><div class="rack" style="--c:${r.cols}"><i></i>${Array.from({ length: r.cols }, (_, c) => `<i>${c + 1}</i>`).join('')}${keys.map((k, i) => { const id = inSlot(r, k), x = D.wines[id]; return `${i % r.cols ? '' : `<i class="side">${String.fromCharCode(65 + i / r.cols)}</i>`}<button data-act="cell" data-id="${k}" aria-label="${slotName(k)}, ${x ? esc(titleOf(x)) : 'empty'}" aria-pressed="${k === S.cell || !!m && m.rack === r.id && m.key === k}"${x && finding && !hits.has(id) ? ' class="dim"' : ''}>${x ? cork(x) : ''}</button>`; }).join('')}</div></div>
    ${mw ? `<div class="held"><div class="row"><span><b>${esc(titleOf(mw))}</b><span class="grey">Pick a slot</span></span><button class="btn" data-act="unmove">Cancel</button></div></div>`
      : w ? `<div class="held"><button class="item" data-go="wine" data-id="${esc(inSlot(r, S.cell))}"><img src="${pic(w)}" alt=""><span><b>${esc(titleOf(w))}</b><span class="grey">${esc(makerOf(w) || styleOf(w).name)}</span></span><span class="end">${slotName(S.cell)}</span></button><div class="acts"><button class="go" data-act="rackdrink">${isWhisky(w) ? 'Log a pour' : 'Drink one'}</button><button class="btn" data-act="move">Move</button><button class="btn" data-act="takeout">Take out</button></div>${loose({ ...w, id: inSlot(r, S.cell) }) && full.length < keys.length ? `<button class="btn" style="width:100%;margin-top:10px" data-act="another">Place another, ${loose({ ...w, id: inSlot(r, S.cell) })} left</button>` : ''}</div>` : ''}`;
}
const whereIs = (id, w) => { const l = slotsOf(id), g = [...new Set(l.map(x => x.rack))]; return [w.place && !g.some(r => keptIn(w, r)) ? esc(w.place) : '', ...g.map(r => { const k = l.filter(x => x.rack === r); return `<button class="link" data-act="torack" data-id="${esc(r.id)}|${k[0].key}">${esc(r.name)}</button>, ${k.map(x => slotName(x.key)).join(', ')}`; })].filter(Boolean).join('<br>'); };
const pickList = () => { const q = fold(F.q).split(' ').filter(Boolean), r = D.racks[F.rack], l = waiting().filter(w => { const t = fold([w.name, w.year, makerOf(w), styleOf(w).name, styleOf(w).group].join(' ')); return q.every(x => t.includes(x)); }).sort((a, b) => keptIn(b, r) - keptIn(a, r) || by(w => fold(titleOf(w)))(a, b)); return l.map(w => `<button type="button" class="item" data-act="put" data-id="${esc(w.id)}"><img src="${pic(w)}" alt=""><span><b>${esc(titleOf(w))}</b><span class="grey">${esc(makerOf(w) || styleOf(w).name)}</span></span><span class="end grey">${n1(loose(w), 'bottle')}</span></button>`).join('') || `<p class="grey">${q.length ? 'Nothing matches.' : 'Every bottle has a place.'}</p>`; };
function put(rack, key, id) { setSlots(rack, s => { s[key] = id; }); if (!D.wines[id].place) write('wines', id, { ...D.wines[id], place: D.racks[rack].name }); }

function cellarBody() {
  if (!ready()) return `<p class="grey" style="margin-top:30px">${trouble || 'Opening…'}</p>`;
  if (inRacks()) return rackBody();
  if (!all('wines').length) return `<div class="empty"><img src="${bottle('bordeaux', '#a07882')}" alt=""><h2>No bottles yet</h2><button class="go" data-act="add">Add a bottle</button></div>`;
  const list = shown(), [, key] = GROUPINGS()[S.group], groups = new Map;
  const left = w => w.n > 0 || w.want ? 0 : 1, sorted = list.sort(S.seg === 'now' ? by(w => w.by) : (a, b) => left(a) - left(b) || by(w => fold(titleOf(w)))(a, b));
  for (const w of sorted) { const k = String(key(w)); groups.has(k) ? groups.get(k).push(w) : groups.set(k, [w]); }
  const rows = [...groups].sort((a, b) => /^No/.test(a[0]) - /^No/.test(b[0]) || by(x => fold(x[0]))(a, b)), count = l => l.reduce((n, w) => n + (w.n || 0), 0), total = count(list), worth = list.reduce((n, w) => n + (w.n || 0) * (w.paid || 0), 0);
  return `<p class="grey" style="margin-top:14px">${S.seg === 'want' ? n1(list.length, 'wine') : n1(total, 'bottle') + (worth ? `, ${money(worth)}` : '')}</p>
    ${filtered()}
    ${!list.length ? '<p style="margin-top:20px">Nothing matches.</p>' : S.seg === 'now' && !S.grid ? `<div style="border-top:1px solid var(--ink);margin-top:12px">${sorted.map(wineRow).join('')}</div>`
      : S.grid && S.only === null ? `<div class="tiles">${rows.map(([k, l]) => `<button class="tile" data-act="only" data-id="${esc(k)}"><img src="${pic(l[0])}" alt="">${esc(k)}<span>${S.seg === 'want' ? l.length : count(l)}</span></button>`).join('')}</div>`
      : rows.map(([k, l]) => `<div class="group"><h2>${esc(k)}</h2><span class="grey">${S.seg === 'want' ? l.length : count(l)}</span></div>${l.map(wineRow).join('')}`).join('')}`;
}
const styleTile = s => `<button class="tile" data-go="style" data-id="${s.id}"><img src="${bottle(s.shape, s.color)}" alt="">${s.name}</button>`, tilesOf = l => `<div class="tiles" style="margin-top:10px">${l.map(styleTile).join('')}</div>`;
function guideBody() {
  const q = fold(S.gq).split(' ').filter(Boolean);
  if (q.length) {
    const hit = (...x) => { const t = fold(x.join(' ')); return q.every(w => t.includes(w)); }, st = Object.values(STYLES).filter(s => hit(s.name, s.aka, s.group, s.section, ...s.tags.map(t => TAGS[t][0]))).sort(by(s => fold(s.name))), re = Object.values(REGIONS).filter(r => hit(r.name, r.country, r.known, r.grapes, r.label)).sort(by(r => fold(r.name)));
    return `${st.length ? `<h2>Styles</h2>${tilesOf(st)}` : ''}${re.length ? `<div class="group"><h2>Regions</h2></div>${re.map(r => plainRow('region', r.id, r.name, r.country)).join('')}` : ''}${st.length + re.length ? '' : '<p style="margin-top:20px">Nothing matches.</p>'}`;
  }
  return `<div style="margin-top:12px">${seg('guide', [['styles', 'Styles'], ['regions', 'Regions']], S.guide, 'Show')}</div>${S.guide === 'styles'
    ? `<div class="chips scroll">${GROUPS.map(g => `<button class="chip" data-act="gg" data-id="${g}" aria-pressed="${g === S.gg}">${g}</button>`).join('')}</div>${sectionsOf(S.gg).map(([x, l]) => `${x ? `<h2>${x}</h2>` : '<div style="height:6px"></div>'}${tilesOf(l)}`).join('')}`
    : `<div class="chips scroll"><button class="chip" data-act="gc" data-id="" aria-pressed="${!S.gc}">All</button>${COUNTRY.map(c => `<button class="chip" data-act="gc" data-id="${c}" aria-pressed="${c === S.gc}">${c}</button>`).join('')}</div>${COUNTRY.filter(c => !S.gc || c === S.gc).map(c => `<div class="group"><h2>${c}</h2></div>${inCountry(c).map(r => plainRow('region', r.id, r.name, r.known)).join('')}`).join('')}`}`;
}
const holes = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M1.5 1.5h17v17h-17zM1.5 10h17M10 1.5v17" fill="none" stroke="currentColor" stroke-width="1.3"/><g fill="currentColor"><circle cx="5.75" cy="5.75" r="2.3"/><circle cx="14.25" cy="5.75" r="2.3"/><circle cx="5.75" cy="14.25" r="2.3"/></g></svg>';
const lines = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16" stroke="currentColor" stroke-width="1.6"/></svg>', squares = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h5v5H3zM12 3h5v5h-5zM3 12h5v5H3zM12 12h5v5h-5z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const PAGES = {
  home: () => {
    if (!ready()) return `<h1>Cellar book</h1>${factBox()}<p class="grey" style="margin-top:24px">${trouble || 'Opening…'}</p>`;
    const list = all('wines').filter(w => !w.want && w.n > 0), sum = f => list.reduce((n, w) => n + f(w), 0), n = sum(w => w.n), set = list.filter(w => windowOf(w)?.now), soonest = list.filter(w => windowOf(w)?.red).sort(by(w => w.by)).slice(0, 4), logs = all('log').sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.made || 0) - (a.made || 0)).slice(0, 3), mix = GROUPS.map(g => [g, list.filter(w => styleOf(w).group === g).reduce((a, w) => a + w.n, 0)]).filter(x => x[1]), best = ['tag', 'region', 'style'].map(k => [k, tally(k, many() ? whoNow() : '').filter(x => x.avg).sort(topRated)[0]]).filter(x => x[1]);
    return `<div class="row"><h1 style="flex:1">Cellar book</h1><button class="x gear" data-act="settings" aria-label="Settings"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h9M18 7h3M3 17h3M12 17h9" stroke="currentColor" stroke-width="1.5"/><path d="M12 4h6v6h-6zM6 14h6v6H6z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button><button class="go" data-act="add">Add</button></div>${factBox()}
      ${n || all('log').length ? `<div class="sum"><button data-act="to" data-id="all"><b>${n.toLocaleString('en-US')}</b>bottles</button><button data-act="to" data-id="now"><b>${set.reduce((a, w) => a + w.n, 0)}</b>ready to drink</button><button data-act="to" data-id="worth"><b>${money(sum(w => w.n * (w.paid || 0)))}</b>paid</button><button data-act="tab" data-id="map"><b>${all('yards').length}</b>vineyards</button></div>` : ''}
      ${soonest.length ? `<div class="group"><h2>Drink soon</h2></div>${soonest.map(wineRow).join('')}` : ''}
      ${mix.length ? `<h2>What you have</h2><div class="stack" aria-hidden="true">${mix.map(([g, c]) => `<i style="flex:${c};background:${HUE[g]}"></i>`).join('')}</div><div class="keys">${mix.map(([g, c]) => `<button data-act="mix" data-id="${g}"><i style="background:${HUE[g]}"></i>${g} ${c}</button>`).join('')}</div>` : ''}
      ${best.length ? `<div class="group"><h2>${many() && D.people[whoNow()]?.name ? esc(nameFor(whoNow())) + '’s' : 'Your'} favorites</h2><button class="link" data-act="favs">See all</button></div>${best.map(([k, x]) => tallyRow(k, x, 'avg')).join('')}` : ''}
      ${logs.length ? `<div class="group"><h2>Lately</h2><button class="link" data-act="tab" data-id="log">See all</button></div>${logs.map(logRow).join('')}` : ''}`;
  },
  cellar: () => `<div class="row"><h1>Cellar</h1><button class="go" data-act="add">Add</button></div>
    <div class="search"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M13 13l5 5M14.5 8.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><input id="q" type="search" placeholder="Search" aria-label="Search the cellar" value="${esc(S.q)}" autocomplete="off"><button class="x" data-act="clear" aria-label="Clear"${S.q ? '' : ' hidden'}>×</button></div>
    <div style="margin-top:12px">${seg('seg', [['all', 'All'], ['now', 'Drink now'], ['want', 'Want']], S.seg, 'Show')}</div>
    <div class="tools">${inRacks() ? '' : `<div class="pick"><select id="group" aria-label="Group by">${Object.entries(GROUPINGS()).map(([id, [n]]) => `<option value="${id}"${id === S.group ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`}<button class="btn"${inRacks() ? ' style="flex:1"' : ''} data-act="filter">Filter</button><div class="seg" role="group" aria-label="Layout">${[['', 'List', lines, !inRacks() && !S.grid], ['1', 'Grid', squares, !inRacks() && S.grid], ...(S.seg === 'want' ? [] : [['racks', 'Racks', holes, inRacks()]])].map(([id, n, svg, on]) => `<button data-act="grid" data-id="${id}" aria-label="${n}" aria-pressed="${on}">${svg}</button>`).join('')}</div></div>
    <div id="list">${cellarBody()}</div>`,
  wine: ({ id }) => {
    const w = D.wines[id]; if (!w) return gone(); const rev = reviewOf(w, whoNow()), st = styleOf(w), y = yardOf(w), r = regionOf(w), s = windowOf(w), hist = all('log').filter(l => l.wine === id).sort(by(l => l.date)).reverse(), a = Math.min(w.from || w.by, year()), b = Math.max(w.by, year()) + 1, at = v => (v - a) / (b - a) * 100;
    return `${backBar()}<div class="hero"><img src="${pic(w)}" alt=""><div><h1>${esc(titleOf(w))}</h1><p class="grey">${esc(makerOf(w) || st.name)}</p>
      ${w.want ? `<button class="go" style="margin-top:14px" data-act="got">I bought it</button>` : `<div class="step"><button data-act="less" aria-label="One fewer"${w.n ? '' : ' disabled'}>−</button><output>${n1(w.n || 0, 'bottle')}</output><button data-act="more" aria-label="One more">+</button></div>`}</div></div>
      <div class="acts">${w.want ? '' : `<button class="go" data-act="drink">${isWhisky(w) ? 'Log a pour' : 'Drink one'}</button>`}<button class="btn" data-act="edit">Edit</button></div>
      ${s ? `<div class="span top30"><p class="${s.red ? 'red' : ''}" style="margin-bottom:12px">${s.say}</p><div class="bar" role="img" aria-label="Drink from ${w.from || 'now'} to ${w.by}"><i style="left:${at(w.from || a)}%;right:${100 - at(w.by + 1)}%"></i><b style="left:${at(year() + .5)}%"></b></div><div class="row grey" style="margin-top:8px"><span>${w.from || ''}</span><span>${w.by}</span></div></div>` : ''}
      ${many() ? `<h2>Reviews</h2><div class="chips" style="margin-top:10px">${folks().map(p => `<button class="chip" data-act="who" data-id="${esc(p.id)}" aria-pressed="${p.id === whoNow()}">${esc(p.name)}${reviewOf(w, p.id).rate ? ` <b>${reviewOf(w, p.id).rate}</b>` : ''}</button>`).join('')}</div>` : '<h2>Your rating</h2>'}${starInput('wine', rev.rate)}
      <div class="row ${many() ? 'top16' : 'top30'}"><h2${many() ? ' class="small"' : ''}>Tasting notes</h2><button class="link" data-act="tags">${rev.tags.length ? 'Change' : 'Add'}</button></div>${rev.tags.length ? `<div class="tags">${rev.tags.map(t => tagTile(t, 'bytag')).join('')}</div>` : ''}
      <div class="f"><label>Notes<textarea id="notes" rows="3">${esc(rev.notes)}</textarea></label></div>
      <dl>${[['Style', STYLES[w.style] && link('style', w.style, st.name)], ['Vineyard', y && link('yard', w.yard, y.name)], ['Region', r && link('region', r.id, `${r.name}, ${r.country}`)], ['Kept in', whereIs(id, w)], ['Size', sizeOf(w)], ['Serve at', st.serve], ['Goes with', st.food], ['Paid', w.paid && `${money(w.paid)}${w.n > 1 ? ` each, ${money(w.paid * w.n)} in all` : ''}`], ['Bought', esc(w.bought)]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      ${y ? mapBox('wine', y.name) : ''}
      ${hist.length ? `<div class="group"><h2>Log</h2></div>${hist.map(logRow).join('')}` : ''}`;
  },
  yard: ({ id }) => {
    const y = D.yards[id]; if (!y) return gone(); const r = REGIONS[y.region], list = all('wines').filter(w => w.yard === id).sort(by(w => fold(titleOf(w)))), drunk = all('log').filter(l => logYard(l) === id).sort(by(l => l.date)).reverse(), site = /^https?:\/\/\S+$/i.test(y.site || '') ? y.site : '';
    return `${backBar()}<div class="row"><h1>${esc(y.name)}</h1><button class="btn" data-act="yardedit">Edit</button></div>${r ? `<button class="link grey" data-go="region" data-id="${r.id}">${r.name}, ${r.country}</button>` : ''}
      ${mapBox('yard', y.name)}${y.notes ? `<p style="margin-top:16px;white-space:pre-wrap">${esc(y.notes)}</p>` : ''}${site ? `<p style="margin-top:12px"><a href="${esc(site)}" target="_blank" rel="noopener">${esc(site.replace(/^https?:\/\/(www\.)?|\/$/g, ''))}</a></p>` : ''}
      <div class="group"><h2>Wines</h2><button class="link" data-act="addfrom">Add</button></div>${list.map(wineRow).join('') || '<p class="grey" style="padding-top:12px">None yet.</p>'}${drunk.length ? `<div class="group"><h2>Log</h2></div>${drunk.map(logRow).join('')}` : ''}`;
  },
  map: () => { const cs = [...new Set(all('yards').map(y => REGIONS[y.region]?.country).filter(Boolean))], list = S.layer === 'yards' ? COUNTRY.filter(c => cs.includes(c)) : COUNTRY.filter(c => inCountry(c).some(r => r.whisky === (S.layer === 'whisky')));
    return `<div class="row"><h1>Map</h1><button class="go" data-act="yardadd">Add</button></div><div style="margin-top:12px">${seg('layer', [['yards', 'My map'], ['wine', 'Wine'], ['whisky', 'Whisky']], S.layer, 'Show')}</div>
      <div class="chips scroll" style="flex:none"><button class="chip" data-act="fly" data-id="">World</button>${list.map(c => `<button class="chip" data-act="fly" data-id="${c}">${c}</button>`).join('')}</div>
      <div class="map"><canvas data-map="main" tabindex="0" aria-label="Map of ${S.layer === 'yards' ? 'your vineyards' : S.layer + ' regions'}"></canvas><div class="zoom"><button data-act="zoom" data-id="2" aria-label="Zoom in">+</button><button data-act="zoom" data-id=".5" aria-label="Zoom out">−</button></div><div id="card"></div></div>`; },
  guide: () => `<h1>Guide</h1><div class="search"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M13 13l5 5M14.5 8.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><input id="gq" type="search" placeholder="Search" aria-label="Search the guide" value="${esc(S.gq)}" autocomplete="off"><button class="x" data-act="gclear" aria-label="Clear"${S.gq ? '' : ' hidden'}>×</button></div><div id="glist">${guideBody()}</div>`,
  style: ({ id }) => { const s = STYLES[id], own = all('wines').filter(w => w.style === id && !w.want), whisky = s.group === 'Whisky';
    return `${backBar()}<div class="hero"><img src="${bottle(s.shape, s.color)}" alt=""><div><h1>${s.name}</h1><p class="grey">${[s.group, s.section].filter(Boolean).join(', ')}</p>${mine('style', id)}</div></div><p class="lead">${s.about}</p>
      <div class="bars">${['Body', 'Tannin', 'Acidity', 'Sweetness'].map((n, i) => whisky && (i === 1 || i === 2) || !s.bars[i] && i === 1 ? '' : `<span>${n}</span><div role="img" aria-label="${s.bars[i]} out of 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= s.bars[i] ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>
      <h2>Tastes of</h2><div class="tags">${s.tags.map(t => tagTile(t, 'bytag')).join('')}</div>
      <dl style="margin-top:22px"><dt>Serve at</dt><dd>${s.serve}</dd><dt>Goes with</dt><dd>${s.food}</dd><dt>Alcohol</dt><dd>${s.abv}</dd>${s.aka ? `<dt>Also called</dt><dd>${s.aka}</dd>` : ''}${s.age[1] ? `<dt>Best</dt><dd>${s.age[0] ? `${s.age[0]} to ${s.age[1]} years after the vintage` : `Within ${s.age[1]} years`}</dd>` : ''}</dl>
      <h2>Where it’s from</h2>${mapBox('style', s.name)}${s.regions.map(r => REGIONS[r]).map(r => plainRow('region', r.id, r.name, r.country)).join('')}
      ${own.length ? `<div class="group"><h2>In your cellar</h2></div>${own.map(wineRow).join('')}` : ''}<h2>Try next</h2>${tilesOf(s.next.map(x => STYLES[x]))}`; },
  region: ({ id }) => { const r = REGIONS[id], own = all('wines').filter(w => regionOf(w)?.id === id && !w.want), have = all('yards').filter(y => y.region === id), names = new Set(have.map(y => fold(y.name))), known = KNOWN.filter(k => k.region === id && !names.has(fold(k.name))), made = Object.values(STYLES).filter(s => s.regions.includes(id));
    return `${backBar()}<h1>${r.name}</h1><p class="grey" style="margin-top:4px">${r.country}</p>${mine('region', id)}${mapBox('region', r.name)}<p class="lead">${r.about}</p>
      <dl><dt>Known for</dt><dd>${r.known}</dd><dt>Climate</dt><dd>${r.climate}</dd><dt>${r.whisky ? 'Land and water' : 'Soil'}</dt><dd>${r.soil}</dd><dt>${r.whisky ? 'Grain' : 'Grapes'}</dt><dd>${r.grapes}</dd><dt>On the label</dt><dd>${r.label}</dd></dl>
      ${made.length ? `<h2>Styles</h2>${tilesOf(made)}` : ''}
      ${own.length ? `<div class="group"><h2>In your cellar</h2></div>${own.map(wineRow).join('')}` : ''}
      ${have.length ? `<div class="group"><h2>On your map</h2></div>${have.map(y => plainRow('yard', y.id, y.name)).join('')}` : ''}
      ${known.length ? `<div class="group"><h2>Well-known names</h2></div>${known.map(k => `<div class="item plain"><b>${esc(k.name)}</b><button class="btn" data-act="keep" data-id="${esc(k.name)}" aria-label="Add ${esc(k.name)} to your map">Add</button></div>`).join('')}` : ''}`; },
  log: () => { const head = `<div class="row"><h1>Log</h1><button class="go" data-act="add">Add</button></div><div style="margin-top:14px">${seg('logv', [['log', 'Log'], ['favs', 'Favorites']], S.log, 'Show')}</div>`; if (!ready()) return `${head}<p class="grey" style="margin-top:20px">${trouble || 'Opening…'}</p>`;
    if (S.log === 'favs') { const t = tally(S.fav, many() && !S.every ? whoNow() : ''), most = t.filter(x => x.n).sort((a, b) => b.n - a.n || b.avg - a.avg), best = t.filter(x => x.avg).sort(topRated), cut = l => S.more ? l : l.slice(0, 6);
      return `${head}${many() ? `<div class="chips" style="margin-top:12px">${[{ id: '', name: 'Everyone' }, ...folks()].map(p => `<button class="chip" data-act="favwho" data-id="${esc(p.id)}" aria-pressed="${p.id === (S.every ? '' : whoNow())}">${esc(p.name)}</button>`).join('')}</div>` : ''}<div class="chips" style="margin-top:12px">${[['tag', 'Notes'], ['region', 'Regions'], ['style', 'Styles']].map(([id, n]) => `<button class="chip" data-act="fav" data-id="${id}" aria-pressed="${S.fav === id}">${n}</button>`).join('')}</div>${!t.length ? '<p class="grey" style="margin-top:20px">Nothing yet.</p>' : `${best.length ? `<div class="group"><h2>Highest rated</h2></div>${cut(best).map(x => tallyRow(S.fav, x, 'avg')).join('')}` : ''}${most.length ? `<div class="group"><h2>Most drunk</h2></div>${cut(most).map(x => tallyRow(S.fav, x, 'n', most[0].n)).join('')}` : ''}${Math.max(best.length, most.length) > 6 ? `<button class="link" data-act="more2">${S.more ? 'Show fewer' : 'Show all'}</button>` : ''}`}`; }
    const every = all('log').sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.made || 0) - (a.made || 0)); let m = '';
    return `${head}${every.map(l => { const k = sayDay(l.date, { month: 'long', year: 'numeric' }), h = k === m ? '' : `<div class="group"><h2>${k}</h2></div>`; m = k; return h + logRow(l); }).join('') || '<p class="grey" style="margin-top:20px">Nothing yet.</p>'}`; },
};
PAGES.settings = () => CellarDevice.page();
const HUE = { Red: '#a07882', White: '#dfd4a4', 'Rosé': '#efbeb9', Sparkling: '#86958f', Sweet: '#dbb488', Whisky: '#c08862' };
/* ---------- the fact on the home page ---------- */
const factOf = i => FACTS[(i % FACTS.length + FACTS.length) % FACTS.length];
const factIn = () => { const f = factOf(S.fact), st = STYLES[f.see] || Object.values(STYLES).find(s => s.regions[0] === f.see) || Object.values(STYLES).find(s => s.regions.includes(f.see)) || STYLES.bordeaux, go = STYLES[f.see] ? 'style' : REGIONS[f.see] ? 'region' : ''; return `<img src="${bottle(st.shape, st.color)}" alt=""><p aria-live="polite">${esc(f.text)}</p><div><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.by)}</a>${go ? `<button class="link" data-go="${go}" data-id="${f.see}">${(STYLES[f.see] || REGIONS[f.see]).name}</button>` : ''}<span class="step2"><button data-act="fact" data-id="-1" aria-label="Previous fact"><svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2 4 8l6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button><button data-act="fact" data-id="1" aria-label="Next fact"><svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></span></div>`; };
const factBox = () => `<section class="fact" id="fact" aria-label="Did you know">${factIn()}</section>`;

/* ---------- what you drink most, and what you rate highest ----------
   Ratings come from the log. A bottle you rated but never logged counts once, with its own rating. */
function tally(kind, who = '') {
  const T = {}, at = k => T[k] ||= { id: k, n: 0, sum: 0, rated: 0 }, ids = who ? [who] : folks().map(p => p.id), done = new Set, add = (k, n) => { const t = at(k); t.sum += n; t.rated++; };
  const place = (x, w) => kind === 'tag' ? null : kind === 'region' ? [x.region && REGIONS[x.region] ? x.region : w && regionOf(w)?.id].filter(Boolean) : [STYLES[x.style] ? x.style : w && STYLES[w.style] ? w.style : ''].filter(Boolean);
  for (const l of all('log')) {
    const here = ids.filter(id => tastersOf(l).includes(id)); if (who && !here.length) continue; const keys = place(l, D.wines[l.wine]);
    for (const k of keys || new Set(here.flatMap(id => reviewOf(l, id).tags))) at(k).n++;
    for (const id of here) { const v = reviewOf(l, id); if (v.rate) { done.add(l.wine + ' ' + id); for (const k of keys || v.tags) add(k, v.rate); } }
  }
  for (const w of all('wines')) for (const id of ids) { const v = reviewOf(w, id); if (v.rate && !done.has(w.id + ' ' + id)) for (const k of place(w, w) || v.tags) add(k, v.rate); }
  return Object.values(T).map(t => ({ ...t, avg: t.rated ? t.sum / t.rated : 0 }));
}
const topRated = (a, b) => b.avg - a.avg || b.rated - a.rated || b.n - a.n, nice = x => String(Math.round(x * 10) / 10), half = x => Math.round(x * 2) / 2;
const mine = (kind, id) => (many() ? folks() : [{ id: '' }]).map(p => { const t = tally(kind, p.id).find(x => x.id === id); return t && t.rated ? `<p class="mine">${p.id ? `<span>${esc(p.name)}</span>` : ''}<img src="${stars(half(t.avg))}" alt=""><span>${p.id ? `${nice(t.avg)} <span class="grey">(${t.rated})</span>` : `${nice(t.avg)} from ${n1(t.rated, 'rating')}`}</span></p>` : ''; }).join('');
function tallyRow(kind, t, show, most) {
  const x = kind === 'tag' ? { name: TAGS[t.id][0], img: icon(t.id) } : kind === 'style' ? { name: STYLES[t.id].name, img: bottle(STYLES[t.id].shape, STYLES[t.id].color) } : { name: REGIONS[t.id].name, sub: REGIONS[t.id].country };
  return `<button class="top${x.img ? '' : ' no'}" ${kind === 'tag' ? `data-act="bytag" data-id="${t.id}"` : `data-go="${kind}" data-id="${t.id}"`}>${x.img ? `<img src="${x.img}" alt="">` : ''}<span>${x.name}${x.sub ? ` <span class="grey">${x.sub}</span>` : ''}${show === 'n' ? `<u style="width:${t.n / most * 100}%"></u>` : ''}</span><span class="end">${show === 'n' ? n1(t.n, 'time') : `<img src="${stars(half(t.avg))}" alt=""><span class="grey">${nice(t.avg)}, ${n1(t.rated, 'rating')}</span>`}</span></button>`;
}
const gone = () => `${backBar()}<p>This was deleted.</p>`, link = (k, id, t) => `<button class="link" data-go="${k}" data-id="${esc(id)}">${esc(t)}</button>`;
const mapBox = (k, name) => `<div class="map still"><canvas data-map="${k}" role="img" aria-label="${esc(name)} on the map"></canvas></div>`;
const said = v => `${v.notes ? `<span>${esc(v.notes)}</span>` : ''}${tagsOf(v).length ? `<span style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${tagsOf(v).map(t => `<img src="${icon(t)}" alt="${TAGS[t][0]}" title="${TAGS[t][0]}" style="width:26px;height:26px;margin:0">`).join('')}</span>` : ''}`;
const logYard = l => l.yard ?? D.wines[l.wine]?.yard, logRow = l => `<button class="item" data-act="logedit" data-id="${esc(l.id)}"><img src="${bottle(l.shape || 'bordeaux', l.color || '#a07882')}" alt=""><span><b>${esc([l.name, l.year].filter(Boolean).join(' '))}</b>${!l.wine && yardOf(l) ? `<span class="grey">${esc(yardOf(l).name)}</span>` : ''}${l.who ? `<span class="grey">With ${esc(l.who)}</span>` : ''}${many() ? folks().filter(p => tastersOf(l).includes(p.id)).map(p => { const v = reviewOf(l, p.id); return `<span class="who"><span>${esc(p.name)}</span>${rate(v.rate)}</span>${said(v)}`; }).join('') : said(l)}</span><span class="end grey">${sayDay(l.date)}${many() ? '' : rate(l.rate)}</span></button>`;

/* ---------- drawing the page ---------- */
let maps = [], later = 0, big = null, mapSig = '';
const TABS = [['home', 'Home', 'M4 11l8-7 8 7v10h-6v-6h-4v6H4z'], ['cellar', 'Cellar', 'M8 3h4v5c0 2 3 3 3 6v8H5v-8c0-3 3-4 3-6zM5 15h10M17 6h3v4c0 1 2 2 2 5v7h-4'], ['map', 'Map', 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'], ['guide', 'Guide', 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14'], ['log', 'Log', 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5'], ['settings', 'Settings', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M5 19l2.8-2.8M16.2 7.8 19 5']];
function render(fresh) {
  const p = top(), key = p ? p.k : S.tab, y = page.scrollTop; maps.forEach(m => m.stop()); maps = []; big = null;
  page.className = key === 'map' ? 'full' : ''; page.innerHTML = PAGES[key](p || {});
  $('nav').innerHTML = TABS.map(([id, name, d]) => `<button data-act="tab" data-id="${id}"${S.tab === id ? ' aria-current="page"' : ''}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>${name}</button>`).join('');
  page.scrollTop = fresh ? 0 : y; slide(); mapSig = sigOf(); mount();
}
const pin = y => ({ id: y.id, name: y.name, lat: y.lat, lon: y.lon, yard: true }), dot = r => ({ id: r.id, name: r.name, lat: r.lat, lon: r.lon, area: true, whisky: r.whisky }), sigOf = () => JSON.stringify(all('yards').map(y => [y.id, y.name, y.lat, y.lon, y.region]));
const pins = () => all('yards').filter(y => isFinite(y.lat) && isFinite(y.lon)).map(pin);
function mount() {
  for (const el of page.querySelectorAll('[data-map]')) {
    const k = el.dataset.map, id = top()?.id;
    if (k === 'main') { const items = S.layer === 'yards' ? pins() : Object.values(REGIONS).filter(r => r.whisky === (S.layer === 'whisky')).map(dot), under = S.layer === 'yards' ? [...new Set(all('yards').map(y => y.region))].filter(r => REGIONS[r]).map(r => dot(REGIONS[r])) : []; big = new WineMap(el, { items, under, cam: S.cam, tap: showCard, moved: c => { S.cam = c; } }); if (!S.cam) big.fit(items.length ? items : [], 4000); maps.push(big); continue; }
    const items = k === 'style' ? STYLES[id].regions.map(r => dot(REGIONS[r])) : k === 'region' ? [dot(REGIONS[id]), ...pins().filter(y => D.yards[y.id].region === id)] : pins().filter(y => y.id === (k === 'yard' ? id : D.wines[id].yard));
    const home = k === 'yard' || k === 'wine' ? items.map(i => REGIONS[D.yards[i.id].region]).filter(Boolean).map(dot) : [], m = new WineMap(el, { items, under: home, still: true, loose: k === 'region' ? .5 : 1 }); m.fit(k === 'region' ? items.slice(0, 1) : items, k === 'region' ? 60000 : 16000); maps.push(m);
  }
}
function showCard(it) {
  const c = $('card'); if (!c) return; if (!it) { c.innerHTML = ''; return; }
  const n = it.yard ? all('wines').filter(w => w.yard === it.id).reduce((a, w) => a + (w.n || 0), 0) : 0, r = it.yard ? REGIONS[D.yards[it.id]?.region] : REGIONS[it.id];
  c.innerHTML = `<button class="card" data-go="${it.yard ? 'yard' : 'region'}" data-id="${esc(it.id)}"><span><b>${esc(it.name)}</b><span class="grey">${it.yard ? [r?.name, n1(n, 'bottle')].filter(Boolean).join(', ') : r.known}</span></span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>`;
}
// New data from the store: leave a field someone is typing in alone
function soon() { clearTimeout(later); later = setTimeout(() => { const f = document.activeElement, key = top()?.k || S.tab; if (page.contains(f) && f.id === 'q') return redo(); if (page.contains(f) && f.id === 'gq' || sliding) return; if (page.contains(f) && /TEXTAREA|SELECT/.test(f.tagName)) return soon(); if (key === 'map' && big && sigOf() === mapSig) return; render(); }, 60); }
const redoGuide = keepX => { const x = page.querySelector('#glist .scroll')?.scrollLeft || 0; $('glist').innerHTML = guideBody(); if (keepX) { const c = page.querySelector('#glist .scroll'); if (c) c.scrollLeft = x; } const b = page.querySelector('[data-act=gclear]'); if (b) b.hidden = !S.gq; };
const redo = () => { const l = $('list'); if (l) l.innerHTML = cellarBody(); slide(); const x = page.querySelector('[data-act=clear]'); if (x) x.hidden = !S.q; };
const slide = () => { const b = $('rackbox'); if (b) b.scrollLeft = S.rackX; };
document.addEventListener('scroll', v => { if (v.target.id === 'rackbox') S.rackX = v.target.scrollLeft; }, true);
let sliding = null, hush = 0, undoing = null;
function toast(text, undo) { const t = $('toast'); undoing = undo || null; t.innerHTML = `<span>${esc(text)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}`; t.hidden = false; clearTimeout(hush); hush = setTimeout(() => { t.hidden = true; }, undo ? 9000 : 4000); }
const patch = (id, d) => { write('wines', id, { ...D.wines[id], ...d }); render(); };

/* ---------- sheets ---------- */
let F = null, pinMap = null;
function open(f) { F = f; paintSheet(); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
function close() { pinMap?.stop(); pinMap = null; F = null; sheet.close(); sheet.innerHTML = ''; }
const val = id => $(id)?.value.trim() || '', picks = on => { const typical = [...new Set([...on, ...F.hint])], rest = g => Object.keys(TAGS).filter(t => TAGS[t][1] === g); return `${typical.length ? `<div class="tags">${typical.map(t => tagTile(t, 'pick', on.includes(t))).join('')}</div>` : ''}<details${F.wideOpen || !typical.length && F.k !== 'wine' ? ' open' : ''} id="alltags"><summary>All notes</summary>${TAG_GROUPS.map(g => `<p class="cap" style="margin-top:8px">${g}</p><div class="tags">${rest(g).map(t => tagTile(t, 'pick', on.includes(t))).join('')}</div>`).join('')}</details>`; };
const frame = (title, body) => `<div class="in"><div class="row"><h2 id="sheet-title">${esc(title)}</h2><button class="x" data-act="close" aria-label="Close">×</button></div>${body}</div>`;
const review = () => `${many() ? `<div><p class="cap" style="margin-bottom:6px">Reviews</p><div class="chips">${folks().map(p => { const on = p.id === F.on, there = on || F.revs[p.id]; return `<button type="button" class="chip" data-act="taster" data-id="${esc(p.id)}"${there ? ` aria-pressed="${on}"` : ''}>${there ? '' : '+ '}${esc(p.name)}</button>`; }).join('')}</div></div>` : ''}<div><p class="cap">Rating</p>${starInput('form', F.rate)}</div><div><p class="cap">Tasting notes</p>${picks(F.tags)}</div><label>Notes<textarea id="f-notes" rows="3">${esc(F.notes)}</textarea></label>${many() && Object.keys(F.revs).some(id => id !== F.on) ? `<button type="button" class="link" data-act="untaste">Remove ${esc(nameFor(F.on))}’s review</button>` : ''}`;
// Start a review form: who tasted, and what each has said so far
const reviewing = (x, ids, own) => { const l = ids.filter(id => folks().some(p => p.id === id)), on = l.includes(whoNow()) ? whoNow() : l[0] || 'me', revs = Object.fromEntries((l.length ? l : ['me']).map(id => [id, reviewOf(x, id)])); return { on, revs, ...revs[on], hint: [...new Set([...revs[on].tags, ...own])] }; };
const stash = () => { F.revs[F.on] = { rate: F.rate, tags: F.tags, notes: F.notes.trim() }; };
const turnTo = id => { F.on = id; Object.assign(F, F.revs[id]); const own = STYLES[F.k === 'wine' ? F.w.style : D.log[F.id]?.style || D.wines[F.wine]?.style]?.tags || []; F.hint = [...new Set([...F.tags, ...own])]; };
// Put the reviews on a log entry, leaving those of people since removed as they were
const reviewed = l => { stash(); const known = new Set(folks().map(p => p.id)), gone = tastersOf(l || { tasters: [] }).filter(id => !known.has(id)), ids = folks().map(p => p.id).filter(id => F.revs[id]); let x = { rate: 0, tags: [], notes: '' }; const kept = Object.fromEntries(gone.filter(id => l.others?.[id]).map(id => [id, l.others[id]])); if (Object.keys(kept).length) x.others = kept; for (const id of ids) x = withReview(x, id, F.revs[id]); if (ids.length + gone.length !== 1 || ids[0] !== 'me') x.tasters = [...gone, ...ids]; return x; };
const SHEETS = {
  wine: () => { const w = F.w, st = STYLES[w.style] || NOSTYLE, whisky = st.group === 'Whisky', auto = ages(w), places = [...new Set(all('wines').map(x => x.place).filter(Boolean))].sort();
    return frame(F.id ? 'Edit' : 'Add a bottle', `<form class="f" data-form="wine">${F.id && w.drank ? '' : seg('want', [['', 'In the cellar'], ['1', 'Want'], ...(F.id ? [] : [['drank', 'Drank']])], w.drank ? 'drank' : w.want ? '1' : '', 'Where it is')}
      <label>Name<input id="f-name" value="${esc(w.name)}" placeholder="Barolo" autocomplete="off"></label>
      ${seekBox('type')}
      <div class="two"><label>${whisky ? 'Age' : 'Vintage'}<input id="f-year" value="${esc(w.year)}" placeholder="${whisky ? '12 year' : year() - 5}" autocomplete="off"></label><label${w.want || w.drank ? ' hidden' : ''}>Bottles<input id="f-n" inputmode="numeric" value="${esc(w.n)}"></label></div>
      <div><label>${whisky ? 'Distillery' : 'Vineyard'}<input id="f-yard" value="${esc(w.yardName)}" autocomplete="off"></label><div class="sugg" id="sugg"></div></div>
      ${seekBox('region')}
      ${w.drank ? `<div class="two"><label>Date<input id="f-date" type="date" value="${esc(F.date)}"></label><label>With<input id="f-who" value="${esc(F.who)}" autocomplete="off"></label></div>${review()}` : `<div${w.want ? ' hidden' : ''}><label>Kept in<input id="f-place" value="${esc(w.place)}" placeholder="Rack A, row 2" autocomplete="off"></label>${places.length ? `<div class="chips" style="margin-top:6px">${places.slice(0, 6).map(p => `<button type="button" class="chip" data-act="place" data-id="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}</div>
      <details${F.more ? ' open' : ''} id="more"><summary>More</summary><div class="f"><div class="two"><label>Paid each ($)<input id="f-paid" inputmode="decimal" value="${esc(w.paid || '')}"></label><label>Bought<input id="f-bought" value="${esc(w.bought)}" autocomplete="off"></label></div>
      <label>Size<span class="pick" style="display:block"><select id="f-size">${Object.entries(SIZES).map(([v, n]) => `<option value="${v === '750' ? '' : v}"${v === String(w.size || 750) ? ' selected' : ''}>${n}</option>`).join('')}</select></span></label>
      <div class="two"${whisky ? ' hidden' : ''}><label>Drink from<input id="f-from" inputmode="numeric" value="${esc(w.from || '')}" placeholder="${auto[0] || ''}"></label><label>Drink by<input id="f-by" inputmode="numeric" value="${esc(w.by || '')}" placeholder="${auto[1] || ''}"></label></div>
      <div><p class="cap" style="margin-bottom:6px">Bottle</p><div class="shapes">${SHAPES.map(([id, n]) => `<button type="button" data-act="shape" data-id="${id}" aria-label="${n}" aria-pressed="${id === (w.shape || st.shape)}"><img src="${bottle(id, w.color || st.color)}" alt=""></button>`).join('')}</div><div class="inks" style="margin-top:8px">${COLORS.map(([n, c]) => `<button type="button" data-act="ink" data-id="${c}" aria-label="${n}" aria-pressed="${c === (w.color || st.color)}" style="background:${c}"></button>`).join('')}</div></div></div></details>`}
      <button class="go wide">${F.id ? 'Save' : w.drank ? 'Add to the log' : w.want ? 'Add to the list' : 'Add to the cellar'}</button>${F.id ? `<button type="button" class="link red" data-act="${w.drank ? 'logdrop' : 'winedrop'}">Delete</button>` : ''}</form>`); },
  taste: () => frame(F.title, `<form class="f" data-form="taste"><div class="two"><label>Date<input id="f-date" type="date" value="${esc(F.date)}"></label><label>With<input id="f-who" value="${esc(F.who)}" autocomplete="off"></label></div>${F.from !== undefined && (F.spots.length > 1 || F.spare) ? `<div><p class="cap" style="margin-bottom:6px">Taken from</p><div class="chips">${[...F.spots, ...(F.spare ? [['', 'Not in a rack']] : [])].map(([id, n]) => `<button type="button" class="chip" data-act="from" data-id="${esc(id)}" aria-pressed="${F.from === id}">${esc(n)}</button>`).join('')}</div></div>` : ''}${review()}<button class="go wide">Save</button>${F.id ? '<button type="button" class="link red" data-act="logdrop">Delete</button>' : ''}</form>`),
  people: () => frame('Settings', `<form class="f" data-form="people"><h2 style="margin:0">People</h2>${F.list.map((p, i) => `<div class="person"><input id="f-person-${i}" value="${esc(p.name)}" placeholder="${i ? 'Name' : 'Your name'}" aria-label="${i ? 'Name' : 'Your name'}" autocomplete="off">${i ? `<button type="button" class="x" data-act="unperson" data-id="${i}" aria-label="Remove ${esc(p.name || 'person')}">×</button>` : ''}</div>`).join('')}<button type="button" class="btn" data-act="person">Add a person</button><button class="go wide">Save</button></form>`),
  rack: () => frame(F.id ? 'Edit rack' : 'Add a rack', `<form class="f" data-form="rack"><label>Name<input id="f-name" value="${esc(F.name)}" autocomplete="off"></label><div class="two"><label>Rows<input id="f-rows" inputmode="numeric" value="${esc(F.rows)}"></label><label>Columns<input id="f-cols" inputmode="numeric" value="${esc(F.cols)}"></label></div><button class="go wide">Save</button>${F.id ? '<button type="button" class="link red" data-act="rackdrop">Delete</button>' : ''}</form>`),
  slot: () => frame(`${D.racks[F.rack].name}, ${slotName(F.key)}`, `<div class="f"><input id="f-pick" type="search" placeholder="Search" aria-label="Search your bottles" value="${esc(F.q)}" autocomplete="off"><div id="picks">${pickList()}</div><button type="button" class="btn" data-act="slotnew">Add a new bottle</button></div>`),
  tags: () => frame('Tasting notes', `<form class="f" data-form="tags"><div>${picks(F.tags)}</div><button class="go wide" style="position:sticky;bottom:12px">Done</button></form>`),
  filter: () => { const have = all('wines'), g = GROUPS.filter(x => have.some(w => styleOf(w).group === x)), t = Object.keys(TAGS).filter(x => have.some(w => allTags(w).includes(x))); return frame('Filter', `<div class="f"><div class="chips">${g.map(x => `<button class="chip" data-act="ftype" data-id="${x}" aria-pressed="${S.type === x}">${x}</button>`).join('')}</div>${t.length ? `<div><p class="cap">Tasting notes</p><div class="tags">${t.map(x => tagTile(x, 'ftag', S.tag === x)).join('')}</div></div>` : ''}<button class="go wide" data-act="close" style="position:sticky;bottom:12px">Show ${n1(shown().length, 'wine')}</button></div>`); },
  yard: () => frame(F.id ? 'Edit' : 'Add a vineyard', `<form class="f" data-form="yard"><div><label>Name<input id="f-yard" value="${esc(F.name)}" autocomplete="off"></label><div class="sugg" id="sugg"></div></div>${seekBox('region')}<div><p class="cap">Move the map to the vineyard</p><div class="map" style="margin-top:4px"><canvas id="pin" tabindex="0" aria-label="Vineyard position"></canvas><div class="zoom"><button type="button" data-act="pinzoom" data-id="2" aria-label="Zoom in">+</button><button type="button" data-act="pinzoom" data-id=".5" aria-label="Zoom out">−</button></div></div></div><label>Website<input id="f-site" inputmode="url" value="${esc(F.site)}" autocomplete="off"></label><label>Notes<textarea id="f-notes" rows="3">${esc(F.notes)}</textarea></label><button class="go wide">Save</button>${F.id ? '<button type="button" class="link red" data-act="yarddrop">Delete</button>' : ''}</form>`),
};
function ages(w) { const st = STYLES[w.style], y = +w.year; return st && st.age[1] && y > 1900 && y < 2100 ? [y + st.age[0], y + st.age[1]] : [0, 0]; }
// Hold on to what has been typed before a sheet is drawn again
function keep() {
  if (!F) return; if (F.k === 'wine') { Object.assign(F.w, { name: val('f-name'), ...seekIn('type'), year: val('f-year'), n: val('f-n'), yardName: val('f-yard'), ...seekIn('region') }); for (const x of ['place', 'size', 'paid', 'bought', 'from', 'by']) if ($(`f-${x}`)) F.w[x] = val(`f-${x}`); if ($('more')) F.more = $('more').open; }
  if (F.k === 'rack') Object.assign(F, { name: val('f-name'), rows: val('f-rows'), cols: val('f-cols') });
  if (F.k === 'people') F.list.forEach((p, i) => { p.name = val(`f-person-${i}`); });
  if ($('f-date')) { F.date = val('f-date'); F.who = val('f-who'); F.notes = $('f-notes').value; } if ($('alltags')) F.wideOpen = $('alltags').open;
  if (F.k === 'yard') { F.name = val('f-yard'); Object.assign(F, seekIn('region')); F.site = val('f-site'); F.notes = $('f-notes').value; if (pinMap) F.at = { x: pinMap.x, y: pinMap.y, k: pinMap.k }; }
}
function paintSheet() {
  const y = sheet.scrollTop; pinMap?.stop(); pinMap = null; sheet.innerHTML = SHEETS[F.k](); seek('type'); seek('region'); sheet.scrollTop = y;
  if (F.k === 'yard') { const r = REGIONS[F.region] ? [dot(REGIONS[F.region])] : []; pinMap = new WineMap($('pin'), { cross: true, under: r, cam: F.at, moved: () => { F.moved = true; } }); if (!F.at) pinMap.fit(isFinite(F.lat) ? [F] : r, 30000); }
}
const again = () => { keep(); paintSheet(); };
// A glass somewhere else goes straight to the log
const DRANK = l => ({ date: l?.date || today(), who: l?.who || '', ...(l ? reviewing(l, tastersOf(l), styleOf(l).tags) : reviewing({}, [whoNow()], [])) });
const addWine = w => open({ k: 'wine', ...DRANK(), w: { want: S.tab === 'cellar' && S.seg === 'want' && !w, drank: S.tab === 'log' && !w, name: '', year: '', n: '1', yardName: '', region: '', place: '', bought: '', ...w } });
const taste = (w, id, at) => open({ k: 'taste', wine: id, ...(() => { const l = isWhisky(w) ? [] : slotsOf(id), two = new Set(l.map(x => x.rack.id)).size > 1; return l.length ? { spots: l.map(x => [`${x.rack.id}|${x.key}`, (two ? x.rack.name + ' ' : '') + slotName(x.key)]), spare: loose({ ...w, id }) > 0, from: at || `${l[0].rack.id}|${l[0].key}` } : {}; })(), title: titleOf(w), date: today(), who: '', ...reviewing(w, [whoNow()], styleOf(w).tags), notes: '' });

// Type and region are found by typing. Other names count too, so Barolo finds Nebbiolo and Pauillac finds Bordeaux
const SEEK = {
  type: { key: 'style', typed: 'typedType', all: STYLES, of: () => F.w, other: s => s.aka, side: s => s.group, kin: s => `${s.group} ${s.section}`, reset: { shape: '', color: '' } },
  region: { key: 'region', typed: 'typedRegion', all: REGIONS, of: () => F.k === 'wine' ? F.w : F, other: r => r.label, side: r => r.country, kin: r => r.country === 'United States' ? 'United States USA America' : r.country, reset: {} },
};
const seekBox = k => { const b = SEEK[k], o = b.of(); return `<div><label>${k === 'type' ? 'Type' : 'Region'}<input id="f-${k}" data-seek="${k}" value="${esc(o[b.typed] ?? (b.all[o[b.key]]?.name || ''))}" autocomplete="off" autocorrect="off" spellcheck="false"></label><div class="sugg types" id="list-${k}"></div></div>`; };
// Best match first
function matches(k, text) {
  const b = SEEK[k], q = fold(text); if (!q) return []; const words = q.split(' '), starts = (t, w) => (' ' + t).includes(' ' + w);
  return Object.values(b.all).map(s => { const name = fold(s.name), other = b.other(s).split(', ').find(a => a && starts(fold(a), q)) || '', all = [name, fold(b.other(s)), fold(b.kin(s))].join(' '); return { s, other: starts(name, q) ? '' : other, rank: name === q ? 0 : name.startsWith(q) ? 1 : starts(name, q) ? 2 : other ? 3 : words.every(w => starts(all, w)) ? 4 : 9 }; }).filter(x => x.rank < 9).sort((a, b) => a.rank - b.rank || (a.rank > 1 ? 0 : fold(a.s.name) < fold(b.s.name) ? -1 : 1));
}
// When the words can only mean one thing
const sureOf = (k, text) => { const l = matches(k, text), q = fold(text), top = l.filter(x => x.rank < 2), same = l.filter(x => SEEK[k].other(x.s).split(', ').some(a => fold(a) === q)); return (same.length === 1 ? same[0] : top.length === 1 ? top[0] : l.length === 1 ? l[0] : null)?.s.id; };
function seek(k) {
  const box = $(`list-${k}`); if (!box) return; const b = SEEK[k], t = val(`f-${k}`), now = b.all[b.of()[b.key]];
  box.innerHTML = (now && now.name === t ? [] : matches(k, t)).map(({ s, other }) => `<button type="button" data-act="found" data-id="${k}:${s.id}"><span>${esc(s.name)}</span><span class="grey">${esc(other || b.side(s))}</span></button>`).join(''); box.scrollTop = 0;
}
// What a box holds: a pick, nothing, or words that are not a pick yet
function seekIn(k) { const b = SEEK[k], o = b.of(), t = val(`f-${k}`), now = b.all[o[b.key]]; if (now && now.name === t) return { [b.typed]: undefined }; const hit = t && Object.values(b.all).find(s => fold(s.name) === fold(t)); return hit ? { [b.key]: hit.id, [b.typed]: undefined, ...b.reset } : { [b.key]: '', [b.typed]: t || undefined }; }
// Before saving: settle what is clear, and stop at what is not
function settled(...ks) { return ks.every(k => { const b = SEEK[k], o = b.of(), text = o[b.typed]; if (!text) return true; const id = sureOf(k, text); if (id) { Object.assign(o, { [b.key]: id, [b.typed]: undefined, ...b.reset }); return true; } const el = $(`f-${k}`); el.setCustomValidity(`Pick a ${k} from the list.`); el.reportValidity(); return false; }); }

// Vineyard names: yours first, then the well-known ones
function suggest() {
  const q = fold(val('f-yard')), box = $('sugg'); if (!box) return; if (q.length < 2) { box.innerHTML = ''; return; }
  const mine = F.k === 'wine' ? all('yards') : [], have = new Set(all('yards').map(y => fold(y.name))), list = [...mine, ...KNOWN.filter(k => !have.has(fold(k.name)))].filter(y => (' ' + fold(y.name)).includes(' ' + q) && fold(y.name) !== q).slice(0, 5);
  box.innerHTML = list.map(y => `<button type="button" data-act="useyard" data-id="${esc(y.name)}"><span>${esc(y.name)}</span><span class="grey">${esc(REGIONS[y.region]?.name || '')}</span></button>`).join('');
}
const findYard = name => all('yards').find(y => fold(y.name) === fold(name)) || KNOWN.find(y => fold(y.name) === fold(name));
function yardFor(name, region) {
  if (!name) return ''; const hit = findYard(name); if (hit?.id) return hit.id;
  const r = hit || REGIONS[region], id = newId('y'); write('yards', id, { name: hit ? hit.name : name, region: hit ? hit.region : region || '', ...(r ? { lat: r.lat, lon: r.lon } : {}), notes: '', site: '' }); return id;
}
const SAVE = {
  wine() {
    keep(); if (!settled('type', 'region')) return;
    const { yardName, drank, ...w } = F.w, st = STYLES[w.style] || NOSTYLE, auto = ages(w), old = F.id ? D.wines[F.id] : null, id = F.id || newId('w');
    const yard = yardFor(yardName, w.region), region = w.region || D.yards[yard]?.region || ''; if (drank) { const l = F.id ? D.log[F.id] : null; const { others, tasters, ...rest } = l || {}; write('log', l ? F.id : newId('l'), { made: Date.now(), ...rest, wine: '', name: w.name || (st.id ? st.name : 'Untitled'), year: w.year, style: w.style, shape: st.shape, color: st.color, region, yard, date: F.date || today(), who: F.who, ...reviewed(l) }); close(); if (l) return render(); Object.assign(S, { stack: [], tab: 'log', log: 'log' }); render(true); return toast('Added to the log.'); }
    const from = num(w.from) || auto[0], till = num(w.by) || auto[1];
    write('wines', id, { rate: 0, tags: [], notes: '', added: today(), ...old, name: w.name || (st.id ? st.name : 'Untitled'), style: w.style, year: w.year, n: w.want ? 0 : Math.min(9999, Math.round(num(w.n))), yard, region, place: w.place, size: w.size || '', paid: num(w.paid), bought: w.bought, from: Math.min(from, till || from), by: till, want: !!w.want, shape: w.shape || '', color: w.color || '' });
    const isNew = !F.id, slot = F.slot; close(); if (slot && !w.want && D.wines[id].n && D.racks[slot.rack]) { put(slot.rack, slot.key, id); S.cell = slot.key; toast('Added to the cellar.'); return render(); } if (isNew) { S.q = ''; toast(w.want ? 'Added to your list.' : 'Added to the cellar.'); go({ k: 'wine', id }); } else render();
  },
  taste() {
    keep(); const f = F, w = D.wines[f.wine], first = !f.id, l = first ? null : D.log[f.id], { others, tasters, ...rest } = l || {}, said = reviewed(l);
    write('log', f.id || newId('l'), { ...(first ? { wine: f.wine, name: w.name, year: w.year, shape: w.shape || styleOf(w).shape, color: w.color || styleOf(w).color, style: w.style || '', region: regionOf(w)?.id || '', yard: w.yard || '', made: Date.now() } : rest), date: f.date || today(), who: f.who, ...said });
    if (first && f.from) { const [r, k] = f.from.split('|'); if (D.racks[r]?.slots?.[k] === f.wine) setSlots(r, s => { delete s[k]; }); if (S.cell === k) S.cell = null; }
    if (first && w) { let x = { ...w, n: isWhisky(w) ? w.n : Math.max(0, (w.n || 0) - 1) }; for (const id in f.revs) { const was = reviewOf(w, id), v = f.revs[id]; x = withReview(x, id, { rate: v.rate || was.rate, tags: [...new Set([...was.tags, ...v.tags])] }); } write('wines', f.wine, x); }
    close(); render(); if (first) toast('Added to the log.');
  },
  rack() {
    keep(); const size = x => Math.max(1, Math.min(20, Math.round(num(x)) || 1)), id = F.id || newId('r'), old = D.racks[id], name = F.name || 'Rack', next = { made: Date.now(), slots: {}, ...old, name, rows: size(F.rows), cols: size(F.cols) }, stay = new Set(keysOf(next)), out = Object.keys(next.slots).filter(k => !stay.has(k)), lost = out.filter(k => D.wines[next.slots[k]]).length;
    next.slots = Object.fromEntries(Object.entries(next.slots).filter(([k]) => stay.has(k))); write('racks', id, next);
    if (old && old.name !== name) for (const w of all('wines')) if (w.place === old.name) write('wines', w.id, { ...D.wines[w.id], place: name });
    close(); if (!old) Object.assign(S, { rack: id, rackX: 0 }); S.cell = null; remember(); render(); if (lost) toast(`${n1(lost, 'bottle')} taken out.`, () => { write('racks', id, { ...old, name }); render(); });
  },
  tags() { const f = F; close(); write('wines', f.wine, withReview(D.wines[f.wine], f.on, { tags: f.tags })); render(); },
  people() {
    keep(); const list = F.list.filter((p, i) => !i || p.name), ids = new Set(list.map(p => p.id)), out = all('people').filter(p => p.id !== 'me' && !ids.has(p.id));
    list.forEach((p, i) => { const was = D.people[p.id]; if (p.id === 'me' ? (was?.name || '') !== p.name : was?.name !== p.name) write('people', p.id, { made: Date.now() + i, ...was, name: p.name }); });
    for (const p of out) write('people', p.id, null); close(); render();
    if (out.length) toast(`Removed ${out.map(p => p.name).join(', ')}.`, () => { out.forEach(({ id, ...p }) => write('people', id, p)); render(); });
  },
  yard() {
    keep(); if (!settled('region')) return; const f = F, name = f.name || 'Untitled', hit = !f.id && findYard(name), c = pinMap.at(), id = f.id || hit?.id || newId('y'), old = D.yards[id] || {}, site = f.site && !/^https?:/i.test(f.site) ? 'https://' + f.site : f.site, spot = f.moved || !isFinite(f.lat) ? { lat: +c.lat.toFixed(4), lon: +c.lon.toFixed(4) } : { lat: f.lat, lon: f.lon };
    write('yards', id, { ...old, name, region: f.region, site, notes: f.notes.trim(), ...spot }); close(); S.layer = 'yards'; if (f.id) render(true); else { S.cam = null; go({ k: 'yard', id }); }
  },
};
function drop(kind, id, text, then) { const old = D[kind][id]; write(kind, id, null); close(); then?.(); toast(text, () => { write(kind, id, old); render(); }); }

/* ---------- what each button does ---------- */
const wineId = () => top().id;
const ACT = {
  tab(id) { const same = S.tab === id && S.stack.length; S.stack = []; spots.length = 0; if (S.tab !== id || same) { if (id === 'cellar') S.only = null; } S.tab = id; S.cell = S.moving = null; render(true); },
  back, add: () => addWine(), seg(id) { S.seg = id; S.only = null; render(); }, grid(id) { S.racks = id === 'racks'; if (!S.racks) S.grid = !!id; S.only = null; S.cell = S.moving = null; remember(); render(); }, only(id) { S.only = id; render(true); }, clear() { S.q = ''; $('q').value = ''; redo(); $('q').focus(); },
  unfilter(id) { S[id] = id === 'only' ? null : ''; render(); }, filter: () => open({ k: 'filter' }), ftype(id) { S.type = S.type === id ? '' : id; paintSheet(); render(); }, ftag(id) { S.tag = S.tag === id ? '' : id; paintSheet(); render(); },
  bytag(id) { S.stack = []; spots.length = 0; Object.assign(S, { tab: 'cellar', tag: id, type: '', q: '', seg: 'all', only: null, grid: false, racks: false }); render(true); },
  less() { patch(wineId(), { n: Math.max(0, (D.wines[wineId()].n || 0) - 1) }); }, more() { patch(wineId(), { n: (D.wines[wineId()].n || 0) + 1 }); }, unrate(k) { setRate(k, 0); },
  got() { const w = D.wines[wineId()]; open({ k: 'wine', id: wineId(), w: { ...w, want: false, n: '1', yardName: yardOf(w)?.name || '', bought: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) } }); },
  drink: () => taste(D.wines[wineId()], wineId()), edit() { const w = D.wines[wineId()]; open({ k: 'wine', id: wineId(), w: { ...w, n: String(w.n || 0), yardName: yardOf(w)?.name || '' } }); }, tags() { const w = D.wines[wineId()]; open({ k: 'tags', wine: wineId(), on: whoNow(), tags: reviewOf(w, whoNow()).tags, hint: styleOf(w).tags }); },
  winedrop() { const w = F.id; drop('wines', w, 'Deleted.', back); }, logdrop() { drop('log', F.id, 'Deleted.', render); }, yarddrop() { drop('yards', F.id, 'Deleted. Its wines are still in your cellar.', back); },
  logedit(id) { const l = D.log[id]; if (!l.wine) return open({ k: 'wine', id, ...DRANK(l), w: { ...l, drank: true, yardName: yardOf(l)?.name || '' } }); open({ k: 'taste', id, title: [l.name, l.year].filter(Boolean).join(' '), date: l.date, who: l.who || '', ...reviewing(l, tastersOf(l), styleOf(D.wines[l.wine] || l).tags) }); }, logv(id) { S.log = id; render(true); }, fav(id) { S.fav = id; S.more = false; render(); }, more2() { S.more = !S.more; render(); }, favs() { S.stack = []; Object.assign(S, { tab: 'log', log: 'favs' }); render(true); },
  fact(d) { S.fact += +d; remember(); $('fact').innerHTML = factIn(); page.querySelector(`#fact [data-act=fact][data-id="${d}"]`)?.focus({ preventScroll: true }); }, to(id) { Object.assign(S, { stack: [], tab: 'cellar', q: '', type: '', tag: '', only: null, seg: id === 'now' ? 'now' : 'all' }); render(true); }, mix(g) { Object.assign(S, { stack: [], tab: 'cellar', q: '', type: g, tag: '', only: null, seg: 'all' }); render(true); },
  gg(id) { S.gg = id; redoGuide(true); }, gc(id) { S.gc = id; redoGuide(true); }, gclear() { S.gq = ''; $('gq').value = ''; redoGuide(); $('gq').focus(); },
  settings: () => open({ k: 'people', list: folks().map(p => ({ id: p.id, name: D.people[p.id]?.name || '' })) }), person() { keep(); F.list.push({ id: newId('p'), name: '' }); paintSheet(); $(`f-person-${F.list.length - 1}`).focus(); }, unperson(i) { keep(); F.list.splice(+i, 1); paintSheet(); },
  who(id) { S.who = id; remember(); render(); }, favwho(id) { S.every = !id; if (id) S.who = id; S.more = false; remember(); render(); },
  taster(id) { if (id === F.on) return; keep(); stash(); F.revs[id] ||= F.k === 'taste' && !F.id ? { ...reviewOf(D.wines[F.wine], id), notes: '' } : reviewOf({}, id); turnTo(id); paintSheet(); }, untaste() { keep(); delete F.revs[F.on]; turnTo(folks().find(p => F.revs[p.id]).id); paintSheet(); },
  rack(id) { Object.assign(S, { rack: id, cell: null, rackX: 0 }); remember(); redo(); }, rackadd() { const used = new Set(racks().map(r => fold(r.name))), l = racks().at(-1); let i = 0; while (i < 25 && used.has('rack ' + String.fromCharCode(97 + i))) i++; open({ k: 'rack', name: 'Rack ' + String.fromCharCode(65 + i), rows: l?.rows || 4, cols: l?.cols || 6 }); },
  rackedit() { const r = rackNow(); open({ k: 'rack', id: r.id, name: r.name, rows: r.rows, cols: r.cols }); }, rackdrop() { S.cell = S.moving = null; drop('racks', F.id, 'Deleted. Its bottles are still in your cellar.', render); },
  cell(key) {
    const r = rackNow(), m = S.moving, id = inSlot(r, key);
    if (m) { const a = D.racks[m.rack]?.slots?.[m.key]; if (a && (m.rack !== r.id || m.key !== key)) { if (m.rack === r.id) setSlots(r.id, s => { s[key] = a; if (id) s[m.key] = id; else delete s[m.key]; }); else { setSlots(r.id, s => { s[key] = a; }); setSlots(m.rack, s => { if (id) s[m.key] = id; else delete s[m.key]; }); } } Object.assign(S, { moving: null, cell: key }); return redo(); }
    if (id) { S.cell = S.cell === key ? null : key; redo(); page.querySelector('.rack [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; } S.cell = null; open({ k: 'slot', rack: r.id, key, q: '' });
  },
  put(id) { const { rack, key } = F; put(rack, key, id); S.cell = key; close(); render(); }, slotnew() { const { rack, key } = F; close(); addWine({ want: false, place: D.racks[rack].name }); F.slot = { rack, key }; },
  another() { const r = rackNow(), id = inSlot(r, S.cell), l = keysOf(r), i = l.indexOf(S.cell), next = [...l.slice(i), ...l.slice(0, i)].find(k => !inSlot(r, k)); if (next) { put(r.id, next, id); S.cell = next; } redo(); },
  move() { S.moving = { rack: rackNow().id, key: S.cell }; S.cell = null; redo(); }, unmove() { if (S.moving.rack === rackNow().id) S.cell = S.moving.key; S.moving = null; redo(); }, takeout() { const r = rackNow(), k = S.cell; setSlots(r.id, s => { delete s[k]; }); S.cell = null; redo(); },
  rackfill() { const r = rackNow(), was = D.racks[r.id], free = emptyIn(r), l = waiting().filter(w => keptIn(w, r)).sort(by(w => styleOf(w).group + fold(styleOf(w).name + ' ' + titleOf(w)))).flatMap(w => Array(loose(w)).fill(w.id)).slice(0, free.length); setSlots(r.id, s => l.forEach((id, i) => { s[free[i]] = id; })); redo(); toast(`Placed ${n1(l.length, 'bottle')}.`, () => { write('racks', r.id, was); redo(); }); },
  rackdrink() { const r = rackNow(), id = inSlot(r, S.cell); taste(D.wines[id], id, `${r.id}|${S.cell}`); }, from(id) { keep(); F.from = id; paintSheet(); }, torack(x) { const [r, k] = x.split('|'); S.stack = []; spots.length = 0; Object.assign(S, { tab: 'cellar', racks: true, rack: r, cell: k, moving: null, q: '', type: '', tag: '', only: null, seg: 'all', rackX: 0 }); remember(); render(true); },
  close, want(id) { keep(); F.w.want = id === '1'; F.w.drank = id === 'drank'; if (!id && !num(F.w.n)) F.w.n = '1'; paintSheet(); }, place(id) { $('f-place').value = id; }, shape(id) { keep(); F.w.shape = id; paintSheet(); }, ink(id) { keep(); F.w.color = id; paintSheet(); },
  pick(id) { keep(); F.tags = F.tags.includes(id) ? F.tags.filter(t => t !== id) : [...F.tags, id]; if (!F.hint.includes(id)) F.hint = [...F.hint, id]; paintSheet(); },
  found(x) { const [k, id] = x.split(':'), b = SEEK[k]; keep(); Object.assign(b.of(), { [b.key]: id, [b.typed]: undefined, ...b.reset }); if (k === 'type') F.hint = [...STYLES[id].tags]; if (F.k === 'yard' && !F.moved && !isFinite(F.lat)) F.at = null; paintSheet(); },
  useyard(name) { const y = findYard(name); keep(); if (F.k === 'wine') { F.w.yardName = y.name; F.w.region = y.region || F.w.region; if (y.region) F.w.typedRegion = undefined; } else Object.assign(F, { name: y.name, region: y.region, typedRegion: undefined, lat: y.lat, lon: y.lon, at: null, moved: false }); paintSheet(); },
  yardadd: () => open({ k: 'yard', name: '', region: '', site: '', notes: '' }), yardedit() { const y = D.yards[top().id]; open({ k: 'yard', id: top().id, site: '', notes: '', ...y }); }, addfrom() { const y = D.yards[top().id]; addWine({ want: false, yardName: y.name, region: y.region }); }, pinzoom: f => pinMap.zoom(+f),
  keep(name) { yardFor(name); render(); toast(`${name} is on your map.`); }, layer(id) { S.layer = id; S.cam = null; render(true); }, fly(c) { const all = big.items.filter(i => !c || (REGIONS[i.id] || REGIONS[D.yards[i.id]?.region])?.country === c); showCard(null); big.pick = null; big.fit(c ? all : [], 14000); S.cam = { x: big.x, y: big.y, k: big.k }; }, zoom: f => big.zoom(+f),
  guide(id) { S.guide = id; render(true); }, undo() { $('toast').hidden = true; undoing?.(); undoing = null; },
};
const remember = () => { try { localStorage.setItem('cellar-view', JSON.stringify({ grid: S.grid, racks: S.racks, rack: S.rack, group: S.group, fact: S.fact, who: S.who })); } catch {} };
// On a phone a tap elsewhere may not leave the notes box first, so save them before acting
function saveNotes() { const t = $('notes'), id = top()?.id, w = D.wines[id]; if (!t || !w) return; const text = t.value.trim(); if (text !== reviewOf(w, whoNow()).notes) write('wines', id, withReview(w, whoNow(), { notes: text })); }
document.addEventListener('click', v => { if (v.target === sheet) return close(); const b = v.target.closest('[data-act],[data-go]'); if (!b || b.disabled) return; saveNotes(); if (b.dataset.go) return go({ k: b.dataset.go, id: b.dataset.id }); ACT[b.dataset.act](b.dataset.id); });
document.addEventListener('focusin', v => { if (v.target.dataset?.seek) v.target.select(); });
document.addEventListener('keydown', v => {
  const on = v.target.dataset?.seek, box = on ? $(`list-${on}`) : v.target.closest?.('.types'); if (!box) return; const l = [...box.children], i = l.indexOf(document.activeElement);
  if (on && v.key === 'Enter' && l.length) { v.preventDefault(); l[0].click(); } else if ((on || i >= 0) && l.length && /^Arrow(Up|Down)$/.test(v.key)) { v.preventDefault(); (v.key === 'ArrowDown' ? l[Math.min(l.length - 1, i + 1)] : l[i - 1] || $(box.id.replace('list', 'f'))).focus(); }
});
document.addEventListener('submit', v => { v.preventDefault(); if (F) SAVE[v.target.dataset.form](); });
document.addEventListener('input', v => { const t = v.target; if (t.id === 'q') { S.q = t.value; redo(); } if (t.id === 'f-pick') { F.q = t.value; $('picks').innerHTML = pickList(); } if (t.id === 'gq') { S.gq = t.value; redoGuide(); } if (t.id === 'f-yard') suggest(); if (t.dataset.seek) { t.setCustomValidity(''); seek(t.dataset.seek); } if (t.id === 'f-year' && F?.k === 'wine') { const a = ages({ style: F.w.style, year: t.value }); if ($('f-from')) { $('f-from').placeholder = a[0] || ''; $('f-by').placeholder = a[1] || ''; } } });
document.addEventListener('change', v => { const t = v.target; if (t.id === 'group') { S.group = t.value; S.only = null; remember(); t.blur(); render(); } if (t.id === 'notes') saveNotes(); });
sheet.addEventListener('cancel', v => { v.preventDefault(); close(); });

/* ---------- stars: tap or slide, half a star at a time ---------- */
function setRate(kind, n) { if (kind === 'wine') { saveNotes(); write('wines', wineId(), withReview(D.wines[wineId()], whoNow(), { rate: n })); render(); } else { keep(); F.rate = n; paintSheet(); } }
const starAt = (el, v) => { const r = el.getBoundingClientRect(); return Math.max(.5, Math.min(5, Math.ceil((v.clientX - r.left) / r.width * 10) / 2)); };
document.addEventListener('pointerdown', v => { const el = v.target.closest?.('.stars'); if (!el) return; sliding = { el, n: starAt(el, v) }; el.setPointerCapture(v.pointerId); el.firstChild.src = stars(sliding.n); });
document.addEventListener('pointermove', v => { if (sliding) { sliding.n = starAt(sliding.el, v); sliding.el.firstChild.src = stars(sliding.n); } });
document.addEventListener('pointerup', () => { if (sliding) { const { el, n } = sliding; sliding = null; setRate(el.dataset.rate, n); } });
document.addEventListener('pointercancel', () => { if (sliding) { sliding.el.firstChild.src = stars(+sliding.el.ariaValueNow || 0); sliding = null; } });
document.addEventListener('keydown', v => { const el = v.target.closest?.('.stars'), d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[v.key]; if (!el || !d) return; v.preventDefault(); const kind = el.dataset.rate; setRate(kind, Math.max(0, Math.min(5, (+el.getAttribute('aria-valuenow') || 0) + d))); $(`stars-${kind}`)?.focus(); });

/* ---------- starting ---------- */
const hot = window.claude?.hot;
hot?.snapshot?.(() => { keep(); const f = F && JSON.parse(JSON.stringify(F)); return { S: JSON.parse(JSON.stringify(S)), F: f }; });
function start(was) { if (was?.S) S = { ...S, ...was.S }; render(true); if (was?.F) open(was.F); }
if (hot?.ready) hot.ready(start); else start(hot?.data);
document.fonts?.ready.then(() => maps.forEach(m => m.draw()));
const slow = setTimeout(() => { if (!ready()) { trouble = 'The cellar can’t be reached right now.'; soon(); } }, 10000);
(async () => { db = await window.claude?.use?.('db'); if (!db) { clearTimeout(slow); trouble = 'This browser is blocking storage.'; return soon(); } ['wines', 'yards', 'log', 'people', 'racks'].forEach(follow); })();
}
