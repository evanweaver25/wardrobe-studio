/* Runs the studio outside Claude.
   The app talks to three small services: db (documents), assets (photos) and downloads (saving files).
   Inside Claude they come from window.claude. Here they are built on IndexedDB and the share sheet,
   so nothing leaves the device and there is no account or server. */
(() => {
  if (window.claude?.use) return;
  const $ = id => document.getElementById(id);
  const COLS = ['items', 'subs', 'looks', 'days', 'settings'];
  const VERSION = '__VERSION__';
  const clone = v => JSON.parse(JSON.stringify(v));

  /* ---------- IndexedDB ---------- */
  const opened = new Promise((ok, no) => {
    const r = indexedDB.open('my-closet', 1);
    r.onupgradeneeded = () => { for (const s of [...COLS, 'photos']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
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

  const pic = id => urls.get(id), sharedReady = Promise.resolve(), sharedPhotos = {};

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
  const other = 'BroadcastChannel' in window ? new BroadcastChannel('my-closet') : null;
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
  /* the sample closet: its photos are saved like anyone's own */
  const sample = async (after = 0) => {
    const c = await (await fetch('sample/closet.json')).json();
    if (after >= c.batch) return null;
    c.items = c.items.filter(([, d]) => d.batch > after); const need = new Set(c.items.map(([, d]) => d.photo));
    const got = await Promise.all(Object.entries(c.photos).filter(([id]) => need.has(id)).map(async ([id, url]) => { const r = await fetch(url); return [id, { type: 'image/webp', bytes: await r.arrayBuffer() }]; }));
    await tx(['photos'], 'readwrite', t => { for (const [id, p] of got) t.objectStore('photos').put(p, id); });
    for (const [id, p] of got) show(id, p);
    return c;
  };
  window.claude = { net: true, sample, use: async n => ({ db, assets, downloads })[n] || null };

  /* ---------- backup and restore ---------- */
  const say = t => { $('devSay').textContent = t; };
  const count = (n, w) => `${n} ${w}${n == 1 ? '' : 's'}`;
  const toData = p => new Promise((ok, no) => { const r = new FileReader; r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(new Blob([p.bytes], { type: p.type })); });
  const fromData = s => { const m = /^data:(image\/(?:png|jpeg|webp));base64,(.*)$/.exec(s); if (!m) throw Error('photo'); return { type: m[1], bytes: Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)).buffer }; };
  $('bkSave').onclick = async () => {
    try {
      const out = { app: 'my-closet', version: 1, saved: new Date().toISOString(), data: {}, photos: {} };
      for (const c of COLS) out.data[c] = await all(c);
      for (const [id, p] of await all('photos')) out.photos[id] = await toData(p);
      for (const [, it] of out.data.items) if (!out.photos[it.photo] && sharedPhotos[it.photo]) { const r = await fetch(sharedPhotos[it.photo]); out.photos[it.photo] = await toData({ type: r.headers.get('content-type')?.split(';')[0] || 'image/webp', bytes: await r.arrayBuffer() }); }
      await downloads.save({ filename: `My closet backup ${out.saved.slice(0, 10)}.json`, data: new Blob([JSON.stringify(out)], { type: 'application/json' }) });
      say(`Backed up ${count(out.data.items.length, 'piece')} and ${count(out.data.looks.length, 'outfit')}. Keep the file somewhere safe, such as your email or cloud drive.`);
    } catch (e) { if (e.message != 'cancelled') { console.error(e); say('The backup did not save. Try again.'); } }
  };
  $('bkLoad').onclick = () => { $('bkFile').value = ''; $('bkFile').click(); };
  $('bkFile').onchange = async () => {
    const f = $('bkFile').files[0]; if (!f) return; say('Restoring…');
    try {
      const b = JSON.parse(await f.text()); const other = b.app == 'wardrobe-studio'; // the stylist app's pieces, collections and looks fit here too
      if (!other && b.app != 'my-closet' || b.version != 1) throw Error('format');
      const photos = Object.entries(b.photos || {}).map(([id, s]) => [id, fromData(s)]);
      const rows = COLS.map(c => [c, (other && c == 'settings' ? [] : b.data?.[c] || []).filter(r => typeof r[0] == 'string' && r[1] && typeof r[1] == 'object')]);
      await tx([...COLS, 'photos'], 'readwrite', t => {       // all of it lands, or none of it
        for (const [id, p] of photos) t.objectStore('photos').put(p, id);
        for (const [c, l] of rows) for (const [id, d] of l) t.objectStore(c).put(d, id);
      });
      for (const [id, p] of photos) show(id, p);
      for (const c of COLS) await changed(c);
      const n = Object.fromEntries(rows.map(([c, l]) => [c, l.length]));
      say(`Restored ${count(n.items, 'piece')}, ${count(n.looks, 'outfit')} and ${count(n.days, 'day')} of history.`); scrollTo(0, 0);
      navigator.storage?.persist?.();
    } catch (e) { console.error(e); say(/format|JSON|photo/.test(e.message + e.name) || e instanceof SyntaxError ? 'That file is not a closet backup. Nothing was changed.' : 'The backup could not be restored. Nothing was changed. Check that this device has free space.'); }
  };


  /* ---------- home screen ---------- */
  const installed = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1;
  if (!installed) {
    if (ios) { $('instHow').textContent = 'Tap the Share button, then Add to Home Screen. The installed app keeps its own copy, so add it first and make your changes there.'; $('inst').hidden = false; }
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); $('instHow').textContent = 'Open it from its own icon, full screen, even without a connection.'; $('inst').hidden = $('instGo').hidden = false;
      $('instGo').onclick = async () => { e.prompt(); if ((await e.userChoice).outcome == 'accepted') $('inst').hidden = true; };
    });
    addEventListener('appinstalled', () => $('inst').hidden = true);
  } else navigator.storage?.persist?.();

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
