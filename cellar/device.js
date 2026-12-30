/* Runs Cellar book outside Claude. The app asks for one thing, a small document database: here it is built on IndexedDB,
   so everything stays on the device. Also backup, restore, offline and updates. */
"use strict";
(() => {
  const VERSION = '__VERSION__', KINDS = ['wines', 'yards', 'log', 'people', 'racks'];
  const $ = id => document.getElementById(id), copy = v => JSON.parse(JSON.stringify(v));

  const opened = new Promise((ok, no) => {
    const r = indexedDB.open('cellar-book', 1);
    r.onupgradeneeded = () => KINDS.forEach(k => r.result.createObjectStore(k));
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const tx = async (stores, mode, work) => {
    const d = await opened;
    return new Promise((ok, no) => {
      const t = d.transaction(stores, mode); let out;
      t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || Error('storage'));
      work(t, v => out = v);
    });
  };
  const all = k => tx([k], 'readonly', (t, set) => { const s = t.objectStore(k), ids = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => set(ids.result.map((id, i) => [id, v.result[i]])); });

  const subs = {};
  const ping = async k => { const docs = (await all(k)).map(([id, x]) => ({ id, data: () => copy(x) })); (subs[k] || []).forEach(f => f({ docs, metadata: { fromCache: false } })); };
  const change = async (path, work) => { const [k, id] = path.split('/'); await tx([k], 'readwrite', t => work(t.objectStore(k), id)); await ping(k); };
  const db = {
    collection: k => ({ onSnapshot: (f, fail) => { (subs[k] ||= []).push(f); ping(k).catch(fail); } }),
    doc: path => ({ set: x => change(path, (s, id) => s.put(copy(x), id)), delete: () => change(path, (s, id) => s.delete(id)) }),
  };
  window.claude = { use: async name => name === 'db' ? opened.then(() => db, () => null) : null };

  /* ---------- backup and restore ---------- */
  let note = '', waiting = null;
  const say = t => { note = t; const el = $('bkSay'); if (el) el.textContent = t; };
  async function save() {
    const data = {}; for (const k of KINDS) data[k] = Object.fromEntries(await all(k));
    const name = `cellar-book-backup-${new Date().toLocaleDateString('en-CA')}.json`;
    const file = new File([JSON.stringify({ app: 'cellar-book', data })], name, { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return say('Backup saved.'); } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Backup saved.');
  }
  async function read(file) {
    let b; try { b = JSON.parse(await file.text()); } catch {}
    const good = b?.app === 'cellar-book' && KINDS.every(k => b.data?.[k] && typeof b.data[k] === 'object' && Object.values(b.data[k]).every(x => x && typeof x === 'object'));
    if (!good) return say('That is not a Cellar book backup.');
    waiting = b.data; say(`${Object.keys(b.data.wines).length} wines and whiskies, ${Object.keys(b.data.log).length} log entries. This replaces what is on this device.`); $('bkYes').hidden = false;
  }
  async function restore() {
    await tx(KINDS, 'readwrite', t => KINDS.forEach(k => { const s = t.objectStore(k); s.clear(); Object.entries(waiting[k]).forEach(([id, x]) => s.put(x, id)); }));
    for (const k of KINDS) await ping(k);
    waiting = null; $('bkYes') && ($('bkYes').hidden = true); say('Restored.');
  }
  document.addEventListener('click', e => {
    if (e.target.id === 'bkSave') save().catch(() => say('The backup did not finish.'));
    if (e.target.id === 'bkLoad') { $('bkFile').value = ''; $('bkFile').click(); }
    if (e.target.id === 'bkYes') restore().catch(() => say('The restore did not finish.'));
  });
  document.addEventListener('change', e => { if (e.target.id === 'bkFile' && e.target.files[0]) read(e.target.files[0]); });

  let status = '';
  const state = t => { status = 'Version ' + VERSION + '. ' + t; const el = $('appState'); if (el) el.textContent = status; };
  window.CellarDevice = {
    page: () => `<h1>Settings</h1><h2>Your cellar</h2><div class="acts"><button class="go" id="bkSave">Back up</button><button class="btn" id="bkLoad">Restore</button></div><p id="bkSay" role="status" style="margin-top:12px">${note}</p><button class="btn wide" id="bkYes" style="margin-top:12px"${waiting ? '' : ' hidden'}>Replace with backup</button><h2>About</h2><p class="grey" id="appState" style="margin-top:8px">${status}</p>`,
  };

  if (navigator.standalone || matchMedia('(display-mode:standalone)').matches) navigator.storage?.persist?.();

  /* ---------- offline and updates ---------- */
  let reg = null, switching = false, sure = false;
  const offer = () => { $('upBar').hidden = false; state('A new version is ready.'); };
  async function offline() {
    const sw = navigator.serviceWorker; if (!sw) return state('This browser has no offline mode.');
    state(sw.controller ? 'Ready offline.' : 'Saving for offline…');
    sw.addEventListener('controllerchange', () => switching && location.reload());
    try { reg = await sw.register('sw.js', { updateViaCache: 'none' }); }
    catch { if (!sw.controller) state('The offline copy did not finish. Reopen with a signal.'); return; }
    const follow = w => { if (!w) return; const first = !sw.controller; w.addEventListener('statechange', () => {
      if (w.state === 'installed' && !first) offer();
      if (w.state === 'activated' && first) state('Ready offline.');
      if (w.state === 'redundant' && first) state('The offline copy did not finish. Reopen with a signal.');
    }); };
    reg.addEventListener('updatefound', () => follow(reg.installing));
    if (reg.waiting && sw.controller) offer(); else if (reg.installing) follow(reg.installing); else if (reg.active) state('Ready offline.');
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }
  addEventListener('DOMContentLoaded', () => {
    $('appUpdate').onclick = () => {
      if ($('sheet').open && !sure) { sure = true; $('upSay').textContent = 'This closes what you have open. Tap again.'; return; }
      if (!reg?.waiting) return location.reload();
      switching = true; reg.waiting.postMessage('take over');
    };
    offline();
  });
})();
