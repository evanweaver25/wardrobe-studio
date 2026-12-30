/* A small pan-and-zoom map drawn on a canvas. Countries come from map.json (Natural Earth, public domain).
   Region shapes come from shapes.json: UC Davis Library's American Viticultural Areas for the US, the rest from
   Natural Earth provinces and valley outlines, so those edges are approximate. */
let WORLD = null;
const AREAS = {};
const mx = lon => (lon + 180) / 360, my = lat => .5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
// a color taken part of the way to navy
const shade = (hex, by) => 'rgb(' + [13, 27, 62].map((n, i) => { const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16); return Math.round(c + (n - c) * by); }) + ')';
const lonOf = x => x * 360 - 180, latOf = y => (Math.atan(Math.exp((.5 - y) * 2 * Math.PI)) * 360 / Math.PI) - 90;
const get = f => fetch(f).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
const worldReady = Promise.all([get('map.json'), get('shapes.json')]).then(([d, areas]) => {
  const trace = (path, ring, box, close, unit = 200) => { let x = 0, y = 0; for (let i = 0; i < ring.length; i += 2) { x += Math.abs(ring[i]) > 180 * unit ? ring[i] - 360 * unit * Math.sign(ring[i]) : ring[i]; y += ring[i + 1]; const X = mx(x / unit), Y = my(Math.max(-84, Math.min(84, y / unit))); if (box) { box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Y); } i ? path.lineTo(X, Y) : path.moveTo(X, Y); } if (close) path.closePath(); };
  const land = list => list.map(([name, rings]) => { const path = new Path2D, box = [9, 9, -9, -9]; let big = null; for (const r of rings) { const b = [9, 9, -9, -9]; trace(path, r, b, true); box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); const a = (b[2] - b[0]) * (b[3] - b[1]); if (!big || a > big.a) big = { a, x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }; } return { name, path, box, big }; });
  const lakes = d.lakes.map(r => { const path = new Path2D, box = [9, 9, -9, -9]; trace(path, r, box, true); return { path, box, size: Math.max(box[2] - box[0], box[3] - box[1]) }; });
  const states = new Path2D; d.states.forEach(r => trace(states, r));
  for (const id in areas) { const path = new Path2D, box = [9, 9, -9, -9]; areas[id].forEach(r => trace(path, r, box, true, 1000)); AREAS[id] = { path, box, size: Math.max(box[2] - box[0], box[3] - box[1]) }; }
  WORLD = { low: land(d.low), high: land(d.high), states, lakes };
});

class WineMap {
  constructor(el, { still, items = [], under = [], loose = 1, cam, tap, moved, cross } = {}) {
    Object.assign(this, { el, still, items, under, loose, tap, moved, cross, hits: [], pick: null, fingers: new Map });
    this.g = el.getContext('2d'); this.x = .5; this.y = .36; this.k = 0; if (cam) Object.assign(this, cam);
    this.sizer = new ResizeObserver(() => this.size()); this.sizer.observe(el); this.size();
    worldReady.then(() => { if (this.want) this.fit(...this.want); this.draw(); }, () => {});
    if (!still) this.listen();
  }
  stop() { this.sizer.disconnect(); this.gone = true; }
  size() { const r = this.el.getBoundingClientRect(); if (!r.width) return; const p = Math.min(3, devicePixelRatio || 1); this.w = r.width; this.h = r.height; this.p = p; this.el.width = Math.round(r.width * p); this.el.height = Math.round(r.height * p); if (!this.k) this.k = this.w * 1.15; if (this.want) this.fit(...this.want); this.draw(); }
  // Frame a set of {lat, lon}
  fit(points, most = 9000) { this.want = [points, most]; if (!this.w) return; if (!points.length) { this.x = .5; this.y = .38; this.k = this.w * 1.1; return this.draw(); } const B = points.map(p => p.area && AREAS[p.id] ? AREAS[p.id].box : [mx(p.lon), my(p.lat), mx(p.lon), my(p.lat)]), X = B.flatMap(b => [b[0], b[2]]), Y = B.flatMap(b => [b[1], b[3]]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); this.x = (a + b) / 2; this.y = (c + d) / 2; this.k = Math.min(most, this.loose * (this.w - 70) / (b - a || 1e-9), this.loose * (this.h - 70) / (d - c || 1e-9)); this.clamp(); this.draw(); }
  clamp() { this.k = Math.max(this.w * .9, Math.min(700000, this.k)); this.x = Math.max(0, Math.min(1, this.x)); this.y = Math.max(.1, Math.min(.85, this.y)); }
  at() { return { lat: latOf(this.y), lon: lonOf(this.x) }; }
  zoom(f, px = this.w / 2, py = this.h / 2) { this.want = null; const x = this.x + (px - this.w / 2) / this.k, y = this.y + (py - this.h / 2) / this.k; this.k *= f; this.clamp(); this.x = x - (px - this.w / 2) / this.k; this.y = y - (py - this.h / 2) / this.k; this.clamp(); this.changed(); }
  changed() { this.draw(); this.moved && this.moved({ x: this.x, y: this.y, k: this.k }); }
  draw() { if (this.busy || this.gone) return; this.busy = requestAnimationFrame(() => { this.busy = 0; this.paint(); }); }
  paint() {
    const { g, w, h, k, p } = this; if (!w) return;
    const sx = x => (x - this.x) * k + w / 2, sy = y => (y - this.y) * k + h / 2;
    g.setTransform(p, 0, 0, p, 0, 0); g.fillStyle = '#e9edf4'; g.fillRect(0, 0, w, h);
    const far = k < 1500, wide = k > 2600;
    if (WORLD) {
      const see = [this.x - w / 2 / k, this.y - h / 2 / k, this.x + w / 2 / k, this.y + h / 2 / k], on = b => b[2] > see[0] && b[0] < see[2] && b[3] > see[1] && b[1] < see[3];
      const list = (far ? WORLD.low : WORLD.high).filter(c => on(c.box));
      g.setTransform(p * k, 0, 0, p * k, p * (w / 2 - this.x * k), p * (h / 2 - this.y * k)); g.lineJoin = 'round'; g.fillStyle = '#ffffff'; g.strokeStyle = '#8a94aa'; g.lineWidth = .8 / k;
      for (const c of list) { g.fill(c.path); g.stroke(c.path); }
      if (wide && !far) { g.strokeStyle = '#c9cfda'; g.stroke(WORLD.states); }
      // regions, each edged in a slightly deeper shade of its own color
      const areas = [...this.under.map(i => ({ ...i, faint: true })), ...this.items.filter(i => i.area)].filter(i => AREAS[i.id] && on(AREAS[i.id].box)).sort((a, b) => AREAS[b.id].size - AREAS[a.id].size);
      const px = i => AREAS[i.id].size * k, big = areas.filter(i => px(i) >= 6);
      for (const i of big) { g.globalAlpha = i.faint ? .4 : .88; g.fillStyle = toneOf(i.id); g.fill(AREAS[i.id].path); }
      g.globalAlpha = 1;
      for (const i of big) if (!i.faint) { const pick = this.pick === i.id; g.strokeStyle = shade(toneOf(i.id), pick ? .6 : .24); g.lineWidth = (pick ? 2 : .8) / k; g.stroke(AREAS[i.id].path); }
      g.fillStyle = '#e9edf4'; g.strokeStyle = '#8a94aa'; g.lineWidth = .8 / k; for (const l of WORLD.lakes) if (l.size * k > 5 && on(l.box)) { g.fill(l.path); g.stroke(l.path); }
      g.setTransform(p, 0, 0, p, 0, 0); for (const i of areas) if (px(i) < 6 && !i.faint) { g.fillStyle = toneOf(i.id); g.fillRect(sx(mx(i.lon)) - 3, sy(my(i.lat)) - 3, 6, 6); }
      g.setTransform(p, 0, 0, p, 0, 0);
    }
    const taken = this.still ? [] : [[w - 66, 0, w, 112]], free = b => !taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
    const write = (text, x, y, { size = 14, ink = '#0d1b3e', bold = 400, side = 0, must } = {}) => {
      g.font = `${bold} ${size}px Jost, sans-serif`; const tw = g.measureText(text).width, spots = side ? [[x + side, y], [x - side - tw, y], [x - tw / 2, y + side + 7], [x - tw / 2, y - side - 7]] : [[x - tw / 2, y]];
      for (const [a, b] of spots) { const box = [a - 3, b - size * .65, a + tw + 3, b + size * .65]; if (box[0] < 2 || box[2] > w - 2 || !must && !free(box)) continue; taken.push(box); g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#ffffffdd'; g.lineJoin = 'round'; g.strokeText(text, a, b); g.fillStyle = ink; g.fillText(text, a, b); return true; }
      return false; };
    // group what would overlap
    this.hits = []; const groups = [];
    for (const it of this.items) { if (it.area) continue; const x = sx(mx(it.lon)), y = sy(my(it.lat)); if (x < -30 || x > w + 30 || y < -30 || y > h + 30) continue; const near = groups.find(q => Math.hypot(q.x - x, q.y - y) < 26); if (near) near.all.push(it); else groups.push({ x, y, all: [it] }); }
    for (const q of groups) { const r = q.all.length > 1 ? 14 : 8; taken.push([q.x - r, q.y - r, q.x + r, q.y + r]); }
    for (const q of groups) {
      const one = q.all.length === 1 && q.all[0], picked = one && this.pick === one.id, r = one ? 7.5 : 14;
      g.fillStyle = picked ? '#96361f' : '#0d1b3e'; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
      g.fillRect(q.x - r, q.y - r, r * 2, r * 2); g.strokeRect(q.x - r, q.y - r, r * 2, r * 2);
      if (!one) { g.fillStyle = '#ffffff'; g.font = '500 15px Jost, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.all.length, q.x, q.y + 1); g.textAlign = 'start'; }
      else { g.fillStyle = '#ffffff'; g.fillRect(q.x - 2, q.y - 2, 4, 4); }
      this.hits.push({ x: q.x, y: q.y, all: q.all });
    }
    for (const q of groups) if (q.all.length === 1 && q.all[0].name && (!far || q.all[0].id === this.pick || this.still)) write(q.all[0].name, q.x, q.y, { side: 12, bold: 500, size: 14, must: q.all[0].id === this.pick });
    this.names = []; if (WORLD) for (const i of this.items.filter(i => i.area && AREAS[i.id]).sort((a, b) => (b.id === this.pick) - (a.id === this.pick) || AREAS[b.id].size - AREAS[a.id].size)) {
      const px = AREAS[i.id].size * k, pick = i.id === this.pick; if (!pick && (this.still ? false : px < 24)) continue;
      const n = taken.length; write(i.name, sx(mx(i.lon)), sy(my(i.lat)), { bold: 500, size: 14, must: pick, side: px < 90 ? Math.min(12, 4 + px / 4) : 0 }); if (taken.length > n) this.names.push({ i, box: taken[n] }); }
    if (k > 9000) for (const t of TOWNS) { const x = sx(mx(t.lon)), y = sy(my(t.lat)); if (x > 0 && x < w && y > 0 && y < h && write(t.name, x, y, { side: 6, size: 13, ink: '#5a6376' })) { g.fillStyle = '#5a6376'; g.fillRect(x - 1.5, y - 1.5, 3, 3); } }
    if (WORLD && !far && k < 30000) for (const c of WORLD.high) if (COUNTRIES.has(c.name) || c.name === 'United States of America') write(c.name === 'United States of America' ? 'United States' : c.name, sx(c.big.x), sy(c.big.y), { size: 15, ink: '#7a849a' });
    if (this.cross) { g.strokeStyle = '#96361f'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 - 14, h / 2); g.lineTo(w / 2 + 14, h / 2); g.moveTo(w / 2, h / 2 - 14); g.lineTo(w / 2, h / 2 + 14); g.stroke(); }
  }
  listen() {
    const el = this.el, F = this.fingers, pos = v => { const r = el.getBoundingClientRect(); return [v.clientX - r.left, v.clientY - r.top]; }; let start = null, gap = 0;
    const spread = () => { const [a, b] = [...F.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    el.addEventListener('pointerdown', v => { el.setPointerCapture(v.pointerId); F.set(v.pointerId, pos(v)); start = F.size === 1 ? pos(v) : null; if (F.size === 2) gap = spread(); });
    el.addEventListener('pointermove', v => { if (!F.has(v.pointerId)) return; const was = F.get(v.pointerId), now = pos(v); if (F.size === 1) { if (start && Math.hypot(now[0] - start[0], now[1] - start[1]) < 6) return; start = null; this.want = null; this.x -= (now[0] - was[0]) / this.k; this.y -= (now[1] - was[1]) / this.k; F.set(v.pointerId, now); this.clamp(); this.changed(); } else if (F.size === 2) { F.set(v.pointerId, now); const [a, b] = [...F.values()], d = spread(); this.x -= (now[0] - was[0]) / 2 / this.k; this.y -= (now[1] - was[1]) / 2 / this.k; this.zoom(d / (gap || d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; } });
    const up = v => { const was = F.delete(v.pointerId); if (was && start && v.type === 'pointerup') this.tapped(start); start = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', v => { v.preventDefault(); this.zoom(Math.exp(-v.deltaY * (v.ctrlKey ? .01 : .0022)), ...pos(v)); }, { passive: false });
    el.addEventListener('keydown', v => { const d = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[v.key]; if (d) { v.preventDefault(); this.want = null; this.x += d[0] / this.k; this.y += d[1] / this.k; this.clamp(); this.changed(); } else if (v.key === '+' || v.key === '=') this.zoom(1.6); else if (v.key === '-') this.zoom(1 / 1.6); });
  }
  // The smallest region under a point, or one very close to it
  areaAt(x, y) {
    const named = (this.names || []).find(({ box: b }) => x > b[0] - 4 && x < b[2] + 4 && y > b[1] - 6 && y < b[3] + 6); if (named) return named.i;
    const { g, k, w, h, p } = this, list = this.items.filter(i => i.area && AREAS[i.id]).sort((a, b) => AREAS[a.id].size - AREAS[b.id].size), far = i => Math.hypot((mx(i.lon) - this.x) * k + w / 2 - x, (my(i.lat) - this.y) * k + h / 2 - y);
    g.setTransform(p * k, 0, 0, p * k, p * (w / 2 - this.x * k), p * (h / 2 - this.y * k)); const hit = list.find(i => g.isPointInPath(AREAS[i.id].path, x * p, y * p)); g.setTransform(p, 0, 0, p, 0, 0);
    const near = list.filter(i => far(i) < 20).sort((a, b) => far(a) - far(b))[0]; return hit && !(near && AREAS[near.id].size < AREAS[hit.id].size / 8) ? hit : near || hit;
  }
  tapped([x, y]) {
    if (this.cross) return; const q = this.hits.map(h => ({ ...h, d: Math.hypot(h.x - x, h.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (!q || q.d > 26) { const a = this.areaAt(x, y); if (a) { this.pick = a.id; this.tap && this.tap(a); return this.draw(); } this.pick = null; this.tap && this.tap(null); return this.draw(); }
    if (q.all.length > 1) { const far = q.all.some(i => Math.hypot(i.lat - q.all[0].lat, i.lon - q.all[0].lon) > .002); if (far && this.k < 600000) { this.fit(q.all, 700000); this.want = null; return this.changed(); } }
    this.pick = q.all[0].id; this.tap && this.tap(q.all[0]); this.draw();
  }
}
