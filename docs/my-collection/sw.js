/* Keeps the whole app on the device, the same way Pocket Bowl does. build.mjs fills in the list of files, each with its
   fingerprint, so a copy is only ever complete and from one version: a file that does not match fails the download, and the
   old copy carries on. Files that did not change are taken from the old copy, so most updates are small. */
const FILES = {
  "app.js": "sha256-5ihcCxABKkeLz9Mgiko3F7mMDgtZsOdvrBuLMojGRlo=",
  "app/app.css": "sha256-FN9XrFD07Zavfs7Ad16puk1d0y0laMGqpm8n0UkkjAA=",
  "app/fonts/OFL-Jost.txt": "sha256-GvNDik1fDtK9vFdRpaZ+v21TczQWEYS3+7aFA+8OoMU=",
  "app/fonts/OFL-Playfair-Display.txt": "sha256-VmvoFPjpbpPfoWEBMxVX62tUZ+ngP2J8CRD+k8oSMA4=",
  "app/fonts/jost-latin-400-normal.woff2": "sha256-ng+43OEIyyWxtMZQ8wvVDZyt6YPf+4RecDUh1Z1q24E=",
  "app/fonts/jost-latin-500-normal.woff2": "sha256-byVjtfQlhWYPhHfhXVn7A7LliQjcMSF5+OYw2KGZ/KQ=",
  "app/fonts/playfair-display-latin-400-italic.woff2": "sha256-Tqr1/dKbELXgHz2LtOodoahW9F/rKZsDyGRr45NgT58=",
  "app/fonts/playfair-display-latin-400-normal.woff2": "sha256-j7b2WaJLXip4c2Fs2Gar15zavKVK89ov3Gvts0ea/9w=",
  "app/icons/apple-touch-icon.png": "sha256-FFWLWlVIXNmDjGCYeEC3Trfb/nICxmHa7Rw1GHfp7X8=",
  "app/icons/icon-192.png": "sha256-Y1YNCqmtB+sDn2qGORoxlBgXigqPqudVHOFYL8uEIHc=",
  "app/icons/icon-512.png": "sha256-J/tWMvY/oveQe1/dDeAJ55lYEi4ROybeJWKG7N5XX8Y=",
  "app/icons/maskable-512.png": "sha256-zRJARIVj6K+q88+WIdClIEpHVVQQLpLm+1mW8G0E4to=",
  "app/ort-wasm-simd-threaded.mjs": "sha256-MN2FHZwAYilAUA9x3dL/iCDFy2UnCBYIAXW5WHBThag=",
  "app/ort.mjs": "sha256-5TOS6l8OZUrPGGbBZWSzQGYe1dI49pLDwr1AuUD5JKI=",
  "app/platform.js": "sha256-C5Xh2WckwUIb7t5Zla1yc82tYGS+CMPoJS+4GuMA09M=",
  "board.js": "sha256-HT82xCgIhJ7GB8GEQWO2NvQbUI/5v+GHCGFzkfYqpbs=",
  "clear.js": "sha256-qrEalH/vZQ3Vj4FIaoL63n/smTTwuLzhWA+qqs1lAuk=",
  "cutout.onnx": "sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=",
  "days.js": "sha256-Sa0Qj9JxoH05gKHYmITn2CKfBTsdaBK6BDdc8LFgHSw=",
  "index.html": "sha256-aONtOX5wfzEInrqTvBTmz/t1YeBwLhWVn5jvZw2Voh8=",
  "kinds.js": "sha256-TMVNG7gYp6qV6QC3xld7t1IcvUxzqDBXbY3L1WxS0og=",
  "link.js": "sha256-+YjVZJvS1GclhIPItPYErwIqCVgSuUKjc763HZnR0iw=",
  "lookbook.js": "sha256-EbP5PcuJHlkXjApUrdtHFxwoFp3U6NQ9YztNKsRYTaU=",
  "manifest.webmanifest": "sha256-q21Lz4LTQPTt01c8OGg9564ZKICHAskFbFv9tryWG1w=",
  "ort.wasm": "sha256-ca7wSVnFwbbeRhtlOOIFjjBmEANKharSdC0Mf9RTP+Q=",
  "paper.js": "sha256-qzDG1ltscJtfzIf68ZpsSPtehWrcNkI0vOHvRA6nX0g=",
  "price.js": "sha256-GJl7RXVg06XX2OKmX8BM6RatOEgSbQ+6lME1m1100ks=",
  "sample/closet.json": "sha256-f0PKXjiwCgyJdk6onND20deF1npJQuoTvUU30btLdUk=",
  "sample/photos/candy-0.webp": "sha256-Z3+3X2q3IzES9jH088i8RZVqvXHW6yqvjsabnAsn/dg=",
  "sample/photos/candy-1.webp": "sha256-n0MrfTEh1sJo1ngujIyXtqnfMQ4jF3Q/D9m84yy/svY=",
  "sample/photos/candy-2.webp": "sha256-V+NNLEJSw9uOrqXro8fnZWkb8RL1Wc1g9zXWudskxjE=",
  "sample/photos/candy-3.webp": "sha256-vcgXZ9JH4qxwUkEy/AII5LPxrFByzq1v/5XMggNSsQg=",
  "sample/photos/clutch-0.webp": "sha256-dW20gIlOzuKRti/tht/+f0TyWMZn7LIJZ2MKMq7GSOE=",
  "sample/photos/clutch-1.webp": "sha256-3cwMGW6RGLanlXC0aXZMlx5d1OtnbG2hsidQu5GFSUM=",
  "sample/photos/clutch-2.webp": "sha256-g5AA35OAWuyoygOBYbmmZpNveNtKfGxhxwDEy7ssSlw=",
  "sample/photos/cord-0.webp": "sha256-XQU5oeaaqp9ZpauJS3DMwNdRVaFXNVjnvnV6Ai2BpoQ=",
  "sample/photos/cord_on.webp": "sha256-gJYAOwnP33M72fP+sIVI+5cl2MXokfKeoutvL8U45vM=",
  "sample/photos/cuff-0.webp": "sha256-KkRWut6nwUWTl+BpsGTpqS4UW0lkHRLMIZTEq3+qkR4=",
  "sample/photos/davie-0.webp": "sha256-WNd9Vf37JSF2JhaFHAKSbeUH8Ixam3m6ve3llk63EuE=",
  "sample/photos/emerald-0.webp": "sha256-nCVGz0rp4rx90F6mSYzwPNKS1vYaivtaueZ09BgMFdQ=",
  "sample/photos/emerald-1.webp": "sha256-cE73nviI1yHLUtIHyQXp3QQXvi1bRcr+diiI9n0CNd8=",
  "sample/photos/emerald_on.webp": "sha256-nYaFG1iATYPT42o3vUJM4FSVZAW6L+d/Su01aTjEOE8=",
  "sample/photos/entwine-0.webp": "sha256-lMVC/dJ9SE/D9xvrYfsMH+auhDK6EEBx8SAtdJu4zew=",
  "sample/photos/entwine-1.webp": "sha256-y2lIYnwK0aEpEYIb9qT6LQcLm/xz9IrRQjk8xCMyW5c=",
  "sample/photos/entwine_on.webp": "sha256-ReLajGBAw8pgMrORXhkRrbs4K6oDlox/mN4WhhFFSa4=",
  "sample/photos/marlin-0.webp": "sha256-ciG2RxC6dtgEmneCYNXq81SGpObT6D+6bRuUnlNrMjw=",
  "sample/photos/mosaic-0.webp": "sha256-tBj7ThSjQhA/iMUG1pGlT4UUgdTbrMcJMzF2rFQHvjM=",
  "sample/photos/mosaic-1.webp": "sha256-qqdi+AqNQeA7R/fD9/bF783LhMSixYCGxXYQfWuw+cg=",
  "sample/photos/mosaic-2.webp": "sha256-v8cUbQriWEEXtc7kEEOek2bFAvVoQxKquUjxoy9DBfw=",
  "sample/photos/mosaic-3.webp": "sha256-A6BRlM198ztGJAQFYsMFDmU+Qmj32CyaNy0UMyV+eA0=",
  "sample/photos/paloma-0.webp": "sha256-KMMfAKHtfaQ96OXeM3vLyMwaOADAsEM7O8OIY1vRLD8=",
  "sample/photos/paloma-1.webp": "sha256-9r4MmOk96rrDVBpeN70XC5ZUk863MOXpHlg9dIGWrzY=",
  "sample/photos/paloma-2.webp": "sha256-SW6i8tIrxYamQObH4nEWGD16phYqlu7TRcJReMVgaFM=",
  "sample/photos/pearl-0.webp": "sha256-kaY3CSHlH2miSXAT1dNZZ4ppaioIF3TEkSvqSEVd2/Y=",
  "sample/photos/pearl-1.webp": "sha256-cLABWus70wfpz/2n6Tzx2IE7hGCNAXZCkqm1lq/wqEE=",
  "sample/photos/pearl_on.webp": "sha256-rW3KQS3jlLaEPxeX+JdFelY0cGO6Syms2urtlyKDbMU=",
  "sample/photos/zoey-0.webp": "sha256-p4qiEMILhrdDLoYZMlN+b3b3Vx8kLXbw4GCeYPzvhCM=",
  "sample/photos/zoey-1.webp": "sha256-Y8u0p99zcEXXn5Xi2ux1AT755sQ7FL+Lc1XHCnanuKs=",
  "type.onnx": "sha256-KcxiqlzgcDAT4/NGXWp0T8O0l49BwahpHdtK6FdfsL4=",
  "vision.js": "sha256-9jimoOD1h/HXAPtib81d9ctsi5BbPbrnX8a8Hdt8Nak="
};
const PREFIX = 'my-collection-app-',
  CACHE = PREFIX + '1.0.0-ccd9bc71b2',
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
      const r = await fetch(full(path) + '?v=1.0.0-ccd9bc71b2', { cache: 'reload', integrity });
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
