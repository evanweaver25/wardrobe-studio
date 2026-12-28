/* Runs the studio outside Claude.
   The app talks to three small services: db (documents), assets (photos) and downloads (saving files).
   Inside Claude they come from window.claude. Here they are built on IndexedDB and the share sheet,
   so nothing leaves the device and there is no account or server. */
(() => {
  if (window.claude?.use) return;
  const $ = id => document.getElementById(id);
  const COLS = ['items', 'subs', 'wardrobes', 'looks', 'cart', 'trips', 'settings'];
  const VERSION = '__VERSION__';
  const clone = v => JSON.parse(JSON.stringify(v));

  /* ---------- IndexedDB ---------- */
  const opened = new Promise((ok, no) => {
    const r = indexedDB.open('wardrobe-studio', 5);
    r.onupgradeneeded = () => { for (const s of [...COLS, 'photos', 'shared']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error);
  });
  const tx = async (stores, mode, work) => {
    const d = await opened;
    return new Promise((ok, no) => {
      const t = d.transaction(stores, mode); let out;
      t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || Error('storage'));
      work(t, v => out = v);
    });
  };
  const all = store => tx([store], 'readonly', (t, set) => {
    const s = t.objectStore(store), k = s.getAllKeys(), v = s.getAll();
    v.onsuccess = () => set(k.result.map((id, i) => [id, v.result[i]]));
  });

  /* ---------- photos: kept as bytes, shown through object URLs ---------- */
  const urls = new Map();
  const show = (id, p) => { if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([p.bytes], { type: p.type }))); };
  const photosReady = all('photos').then(l => l.forEach(([id, p]) => show(id, p)));

  /* ---------- the shared closet ----------
     The app ships with one closet that everyone with the link sees. Changes made on a device stay on that device.
     When a new version brings a new shared closet, every field the device has not changed takes the new value. */
  let sharedPhotos = {};
  const pic = id => urls.get(id) || sharedPhotos[id];
  const canon = v => JSON.stringify(v, (_, x) => x && typeof x == 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
  const same = (a, b) => canon(a) === canon(b);
  function merge(base, mine, next) {
    const out = { ...mine };
    for (const k of new Set([...Object.keys(next), ...Object.keys(base || {})])) {
      const store = (k == 'price' || k == 'variants' || k == 'checked') && (next.checked || 0) > (mine.checked || 0) && base && 'checked' in next;   // a newer price check wins
      if (store || !(k in mine) && !base || base && same(mine[k], base[k])) { if (k in next) out[k] = next[k]; else delete out[k]; }
    }
    return out;
  }
  async function applyShared(force) {
    const r = await fetch('closet/closet.json'); if (!r.ok) return; const c = await r.json(); sharedPhotos = c.photos;
    const old = new Map(await all('shared')); if (!force && old.get('rev') === c.rev) return;
    const local = {}; for (const k of Object.keys(c.data)) local[k] = new Map(await all(k));
    await tx([...Object.keys(c.data), 'shared'], 'readwrite', t => {
      const s = t.objectStore('shared'), seen = new Set;
      for (const [k, list] of Object.entries(c.data)) for (const [id, next] of list) {
        const key = k + '/' + id, base = old.get(key), mine = local[k].get(id); seen.add(key); s.put(next, key);
        if (mine) t.objectStore(k).put(merge(base, mine, next), id);
        else if (!base) t.objectStore(k).put(next, id);          // had it before and it is gone here: it was deleted on this device
      }
      for (const [key, base] of old) if (key != 'rev' && !seen.has(key)) {
        const [k, id] = key.split('/'); s.delete(key); if (local[k]?.has(id) && same(local[k].get(id), base)) t.objectStore(k).delete(id);
      }
      s.put(c.rev, 'rev');
    });
  }
  /* ---------- 2.0: one document per client ----------
     The old client wardrobes and loose packing lists are turned into clients once. The copy of the shared closet kept for
     comparing is turned the same way, so nothing looks changed that was not. */
  const reshaper = import('../clients.js');
  async function reshape() {
    const m = await reshaper, d = {}; for (const c of ['wardrobes', 'looks', 'trips', 'cart']) d[c] = await all(c);
    const base = { wardrobes: [], looks: [] }, kept = (await all('shared')).filter(([k]) => /^(wardrobes|looks)\//.test(k));
    for (const [k, v] of kept) { const [c, id] = k.split('/'); base[c].push([id, v]); }
    if (!m.isOld(d) && !m.isOld(base)) return;
    try { localStorage.beforeClients ||= JSON.stringify(d); } catch {}      // the old documents, in case they are ever needed
    const next = m.toClients(d), nextBase = kept.length ? m.toClients(base) : base;
    await tx(['wardrobes', 'looks', 'trips', 'cart', 'shared'], 'readwrite', t => {
      for (const c of ['wardrobes', 'looks', 'trips', 'cart']) { const s = t.objectStore(c); s.clear(); for (const [id, v] of next[c]) s.put(v, id); }
      const s = t.objectStore('shared'); for (const [k] of kept) s.delete(k); for (const c of ['wardrobes', 'looks']) for (const [id, v] of nextBase[c]) s.put(v, c + '/' + id);
    });
  }
  const sharedReady = reshape().then(() => applyShared()).catch(e => console.error(e));
  const newId = () => crypto.randomUUID().replace(/-/g, '');
  const assets = {
    async upload(blob) {
      const id = newId(), p = { type: blob.type, bytes: await blob.arrayBuffer() };
      await tx(['photos'], 'readwrite', t => t.objectStore('photos').put(p, id));
      show(id, p); return { id };
    },
    async delete(id) {
      await tx(['photos'], 'readwrite', t => t.objectStore('photos').delete(id));
      if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
    }
  };

  /* ---------- documents ---------- */
  const subs = Object.fromEntries(COLS.map(c => [c, new Set]));
  const other = 'BroadcastChannel' in window ? new BroadcastChannel('wardrobe-studio') : null;
  async function fire(c) {
    await photosReady; await sharedReady;
    const rows = await all(c);
    const docs = rows.map(([id, d]) => ({ id, exists: true, data: () => {
      const v = clone(d); if (c == 'items' && pic(v.photo)) v.local = pic(v.photo); return v; } }));
    subs[c].forEach(f => f({ docs, metadata: { fromCache: false } }));
  }
  const changed = async c => { await fire(c); other?.postMessage(c); };
  if (other) other.onmessage = async e => {      // the same studio open in a second tab
    (await all('photos')).forEach(([id, p]) => show(id, p)); fire(e.data);
  };
  const db = {
    collection: c => ({ onSnapshot(next, fail) { subs[c].add(next); fire(c).catch(e => fail?.(e)); return () => subs[c].delete(next); } }),
    doc: path => {
      const [c, id] = path.split('/');
      return {
        set: async d => { await tx([c], 'readwrite', t => t.objectStore(c).put(clone(d), id)); await changed(c); },
        update: async d => {
          await tx([c], 'readwrite', t => { const s = t.objectStore(c), g = s.get(id); g.onsuccess = () => g.result ? s.put({ ...g.result, ...clone(d) }, id) : t.abort(); });
          await changed(c);
        },
        delete: async () => { await tx([c], 'readwrite', t => t.objectStore(c).delete(id)); await changed(c); }
      };
    }
  };

  /* ---------- saving files: the share sheet on phones, a download elsewhere ---------- */
  const phone = matchMedia('(pointer:coarse)').matches;
  const anchor = f => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  // Phones only open the share sheet straight after a tap, so slow files ask for one more
  const askTap = f => new Promise((ok, no) => {
    const d = $('dFile'); let done = false; $('dFileN').textContent = f.name;
    $('dFileGo').onclick = () => navigator.share({ files: [f] }).then(() => { done = true; d.close(); ok(); }, e => { if (e.name != 'AbortError') { done = true; d.close(); anchor(f); ok(); } });
    $('dFileNo').onclick = () => d.close(); d.onclose = () => done || no(Error('cancelled')); d.showModal();
  });
  const downloads = { async save({ filename, data }) {
    const f = new File([data], filename, { type: data.type || 'application/octet-stream' });
    if (!phone || !navigator.canShare?.({ files: [f] })) return anchor(f);
    try { await navigator.share({ files: [f] }); }
    catch (e) { if (e.name == 'AbortError') throw Error('cancelled'); return askTap(f); }
  } };
  window.claude = { net: true, use: async n => ({ db, assets, downloads })[n] || null };

  /* ---------- backup and restore ---------- */
  const say = t => { $('devSay').textContent = t; };
  const count = (n, w) => `${n} ${w}${n == 1 ? '' : 's'}`;
  const toData = p => new Promise((ok, no) => { const r = new FileReader; r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(new Blob([p.bytes], { type: p.type })); });
  const fromData = s => { const m = /^data:(image\/(?:png|jpeg|webp));base64,(.*)$/.exec(s); if (!m) throw Error('photo'); return { type: m[1], bytes: Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)).buffer }; };
  $('bkSave').onclick = async () => {
    try {
      const out = { app: 'wardrobe-studio', version: 1, saved: new Date().toISOString(), data: {}, photos: {} };
      for (const c of COLS) out.data[c] = await all(c);
      for (const [id, p] of await all('photos')) out.photos[id] = await toData(p);
      for (const [, it] of out.data.items) if (!out.photos[it.photo] && sharedPhotos[it.photo]) { const r = await fetch(sharedPhotos[it.photo]); out.photos[it.photo] = await toData({ type: r.headers.get('content-type')?.split(';')[0] || 'image/webp', bytes: await r.arrayBuffer() }); }
      await downloads.save({ filename: `Wardrobe backup ${out.saved.slice(0, 10)}.json`, data: new Blob([JSON.stringify(out)], { type: 'application/json' }) });
      say(`Backed up ${count(out.data.items.length, 'piece')} and ${count(out.data.looks.length, 'look')}. The file includes client names and sizes, so keep it private.`);
    } catch (e) { if (e.message != 'cancelled') { console.error(e); say('The backup did not save. Try again.'); } }
  };
  $('bkLoad').onclick = () => { $('bkFile').value = ''; $('bkFile').click(); };
  $('bkFile').onchange = async () => {
    const f = $('bkFile').files[0]; if (!f) return; say('Restoring…');
    try {
      const b = JSON.parse(await f.text()); if (b.app != 'wardrobe-studio' || b.version != 1) throw Error('format');
      const photos = Object.entries(b.photos || {}).map(([id, s]) => [id, fromData(s)]);
      const rows = COLS.map(c => [c, (b.data?.[c] || []).filter(r => typeof r[0] == 'string' && r[1] && typeof r[1] == 'object')]);
      const m = await reshaper, got = Object.fromEntries(rows);
      if (m.isOld(got)) { const had = got.wardrobes.some(([id]) => id == m.ME) || !(await all('wardrobes')).some(([id]) => id == m.ME), now = m.toClients(got); if (!had) now.wardrobes = now.wardrobes.filter(([id]) => id != m.ME); for (const r of rows) if (now[r[0]]) r[1] = now[r[0]]; }
      await tx([...COLS, 'photos'], 'readwrite', t => {       // all of it lands, or none of it
        for (const [id, p] of photos) t.objectStore('photos').put(p, id);
        for (const [c, l] of rows) for (const [id, d] of l) t.objectStore(c).put(d, id);
      });
      for (const [id, p] of photos) show(id, p);
      for (const c of COLS) await changed(c);
      const n = Object.fromEntries(rows.map(([c, l]) => [c, l.length]));
      say(`Restored ${count(n.items, 'piece')}, ${count(n.subs, 'collection')}, ${count(rows.find(([c]) => c == 'wardrobes')[1].filter(([, w]) => !w.self).length, 'client')} and ${count(n.looks, 'look')}.`); scrollTo(0, 0);
      navigator.storage?.persist?.();
    } catch (e) { console.error(e); say(/format|JSON|photo/.test(e.message + e.name) || e instanceof SyntaxError ? 'That file is not a Wardrobe studio backup. Nothing was changed.' : 'The backup could not be restored. Nothing was changed. Check that this device has free space.'); }
  };

  $('bkReset').onclick = async () => {
    const b = $('bkReset'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to drop your changes'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Reset to shared closet'; }, 5000); return; }
    try {
      await tx(['items', 'subs', 'wardrobes', 'looks', 'cart', 'trips', 'photos', 'shared'], 'readwrite', t => ['items', 'subs', 'wardrobes', 'looks', 'cart', 'trips', 'photos', 'shared'].forEach(s => t.objectStore(s).clear()));
      await applyShared(true); location.reload();
    } catch (e) { console.error(e); say('The reset did not finish. Try again.'); }
  };

  // On the Home Screen, ask the browser to keep the data for good
  if (navigator.standalone || matchMedia('(display-mode:standalone)').matches) navigator.storage?.persist?.();

  /* ---------- offline and updates, the same way Pocket Bowl does it ----------
     A new version downloads whole in the background and waits. It takes over only when Update now is tapped,
     or the next time the app is opened after being fully closed. */
  let reg = null, switching = false, sure = false;
  const state = t => { $('appState').textContent = 'Version ' + VERSION + '. ' + t; };
  const offer = () => { $('upBar').hidden = false; $('upSay').textContent = 'New version ready'; state('A new version is ready.'); };
  $('appUpdate').onclick = () => {
    if (document.querySelector('dialog[open]') && !sure) { sure = true; $('upSay').textContent = 'This closes what you have open. Tap again.'; return; }
    if (!reg?.waiting) return location.reload();
    switching = true; $('appUpdate').disabled = true; $('upSay').textContent = 'Updating…'; reg.waiting.postMessage('take over');
  };
  function follow(w) {
    if (!w) return; const first = !navigator.serviceWorker.controller;
    if (first) state('Saving for offline…');
    w.addEventListener('statechange', () => {
      if (w.state == 'installed' && !first) offer();
      if (w.state == 'activated' && first) state('Ready offline.');
      if (w.state == 'redundant' && first) state('The offline copy did not finish. Reopen with a signal.');
    });
  }
  async function offline() {
    const sw = navigator.serviceWorker; if (!sw) return state('This browser has no offline mode.');
    state(sw.controller ? 'Ready offline.' : 'Saving for offline…');
    sw.addEventListener('controllerchange', () => switching && location.reload());
    try { reg = await sw.register('sw.js', { updateViaCache: 'none' }); }
    catch { if (!sw.controller) state('The offline copy did not finish. Reopen with a signal.'); return; }
    reg.addEventListener('updatefound', () => follow(reg.installing));
    if (reg.waiting && sw.controller) offer(); else if (reg.installing) follow(reg.installing); else if (reg.active) state('Ready offline.');
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });   // left open in the background
  }
  offline();
})();
