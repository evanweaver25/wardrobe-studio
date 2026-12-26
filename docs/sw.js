/* Keeps the whole app on the device, the same way Pocket Bowl does. build.mjs fills in the list of files, each with its
   fingerprint, so a copy is only ever complete and from one version: a file that does not match fails the download, and the
   old copy carries on. Files that did not change are taken from the old copy, so most updates are small. */
const FILES = {
  "app.js": "sha256-cShLIALyNEN/fms1yN2Lr1vp+qTjjvB+F13dwqtvIEk=",
  "app/app.css": "sha256-HS/kQHosW9Tv5Jva5Prr6LK2urr2fhHvEt45tB9HD+o=",
  "app/fonts/OFL-Jost.txt": "sha256-GvNDik1fDtK9vFdRpaZ+v21TczQWEYS3+7aFA+8OoMU=",
  "app/fonts/OFL-Playfair-Display.txt": "sha256-VmvoFPjpbpPfoWEBMxVX62tUZ+ngP2J8CRD+k8oSMA4=",
  "app/fonts/jost-latin-400-normal.woff2": "sha256-ng+43OEIyyWxtMZQ8wvVDZyt6YPf+4RecDUh1Z1q24E=",
  "app/fonts/jost-latin-500-normal.woff2": "sha256-byVjtfQlhWYPhHfhXVn7A7LliQjcMSF5+OYw2KGZ/KQ=",
  "app/fonts/playfair-display-latin-400-italic.woff2": "sha256-Tqr1/dKbELXgHz2LtOodoahW9F/rKZsDyGRr45NgT58=",
  "app/fonts/playfair-display-latin-400-normal.woff2": "sha256-j7b2WaJLXip4c2Fs2Gar15zavKVK89ov3Gvts0ea/9w=",
  "app/icons/apple-touch-icon.png": "sha256-fdwArEKyyx+PNMlcexpjLlj4DNMEOMbzxVkyjSLf8Wg=",
  "app/icons/icon-192.png": "sha256-S96Ci1JBP81ZOiq54TPMkFFDjxml7vIIOTgELytnPoY=",
  "app/icons/icon-512.png": "sha256-2NjTe3L1MrQY3cIXAXa+aWLM8vcdNnEKQjmYn5Xk20w=",
  "app/icons/maskable-512.png": "sha256-XLXhF2e5fTN8dnZCe1zXpsk1qwkjiYUZIIjWpAjkUHk=",
  "app/ort-wasm-simd-threaded.mjs": "sha256-MN2FHZwAYilAUA9x3dL/iCDFy2UnCBYIAXW5WHBThag=",
  "app/ort.mjs": "sha256-5TOS6l8OZUrPGGbBZWSzQGYe1dI49pLDwr1AuUD5JKI=",
  "app/platform.js": "sha256-b7s819jiZMkz2JU1DbPuVMNZA0KxFjY1SVZU8fDnxG4=",
  "board.js": "sha256-NGUfXeIdflxPexSn/RcVGPscbf+Eu4FUxXJ+wL7pITQ=",
  "cart.js": "sha256-e/OubRj0EeYU9BRrPTQlD8dvLF+I0SxknnzPgjjuHRU=",
  "cutout.onnx": "sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=",
  "index.html": "sha256-g24k63e90nPwe5r4T9gXGy/WrhrUj+VQ2s/6ETH01dI=",
  "invoice.js": "sha256-Bw/wJ3MBIVxiwj0OldK5MLWpSySB/5SCMPZLx9ysH+E=",
  "link.js": "sha256-5IBMKY4hEwMc5Z8xq3vGK/np6mLQ/Ahiy2FaLaPThuE=",
  "lookbook.js": "sha256-EbP5PcuJHlkXjApUrdtHFxwoFp3U6NQ9YztNKsRYTaU=",
  "manifest.webmanifest": "sha256-qBqJ4xJ7zYEMg5T/Gtl6InYHs8YLt7RJPR3Fni2aGQQ=",
  "ort.wasm": "sha256-ca7wSVnFwbbeRhtlOOIFjjBmEANKharSdC0Mf9RTP+Q=",
  "price.js": "sha256-GJl7RXVg06XX2OKmX8BM6RatOEgSbQ+6lME1m1100ks=",
  "type.onnx": "sha256-KcxiqlzgcDAT4/NGXWp0T8O0l49BwahpHdtK6FdfsL4=",
  "vision.js": "sha256-9jimoOD1h/HXAPtib81d9ctsi5BbPbrnX8a8Hdt8Nak="
};
const PREFIX = 'wardrobe-studio-app-',
  CACHE = PREFIX + '1.1.0-7cefde379b',
  full = path => new URL(path, self.registration.scope).href,
  LIST = full('__files');

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), old = [];
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) {
    const c = await caches.open(name), list = await (await c.match(LIST))?.json(); if (list) old.push([c, list]);
  }
  try {
    await Promise.all(Object.entries(FILES).map(async ([path, integrity]) => {
      for (const [c, list] of old) if (list[path] === integrity) { const r = await c.match(full(path)); if (r) return cache.put(full(path), r); }
      const r = await fetch(full(path) + '?v=1.1.0-7cefde379b', { cache: 'reload', integrity });
      if (!r.ok) throw new Error(path);
      await cache.put(full(path), r);
    }));
    await cache.put(LIST, new Response(JSON.stringify(FILES)));
  } catch (err) { await caches.delete(CACHE); throw err; }
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('message', e => e.data === 'take over' && self.skipWaiting());

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), root = self.registration.scope;
  if (e.request.method !== 'GET' || !url.href.startsWith(root)) return;
  const home = e.request.mode === 'navigate' && [root, root + 'index.html'].includes(url.origin + url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(home ? full('index.html') : url.origin + url.pathname)) || fetch(e.request);
  })());
});
