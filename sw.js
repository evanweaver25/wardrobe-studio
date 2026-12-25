// Keeps the studio working offline.
// Page and code: newest from the network, falling back to the saved copy when offline or slow.
// Large files (fonts, icons, on-device models): saved once. Bump BIG after replacing one of them.
const APP = 'app-v1', BIG = 'big-v1';
const CORE = ['./', 'platform.js', 'app.js', 'board.js', 'cart.js', 'link.js', 'lookbook.js', 'vision.js', 'manifest.webmanifest'];
const FIXED = ['fonts/jost-latin-400-normal.woff2', 'fonts/jost-latin-500-normal.woff2', 'fonts/playfair-display-latin-400-normal.woff2', 'fonts/playfair-display-latin-400-italic.woff2', 'icons/icon-192.png'];
const isBig = p => /\.(onnx|wasm|mjs|woff2|png)$/.test(p);

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(APP)).addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  await (await caches.open(BIG)).addAll(FIXED);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(app|big)-/.test(k) && k != APP && k != BIG) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method != 'GET' || u.origin != location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(isBig(u.pathname) ? saved(e.request) : fresh(e));
});
async function saved(req) {
  const c = await caches.open(BIG), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok) await c.put(req, r.clone()).catch(() => {}); return r;
}
async function fresh(e) {
  const c = await caches.open(APP), key = e.request.mode == 'navigate' ? './' : e.request;
  const net = fetch(e.request, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const hit = await c.match(key, { ignoreSearch: true }); if (!hit) return net;
  return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(r, 4000, hit))]);
}
