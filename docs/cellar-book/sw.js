/* Keeps the whole app on the device, the same way Pocket Bowl does. build.mjs fills in the list of files, each with its
   fingerprint, so a copy is only ever complete and from one version: a file that does not match fails the download, and the
   old copy carries on. Files that did not change are taken from the old copy, so most updates are small. */
const FILES = {
  "app.css": "sha256-e7jJv3R4lN9jgDHAdc2v73hXhz0W6t1AzIzkW72I80M=",
  "app.js": "sha256-ZLdMVvgeN+gQ16J0hF92F4i0ZBsL9G3XBxq5qJzVd5E=",
  "device.css": "sha256-aG0N02+PRnpPe8owoJ0xpkd54WRzaoT2YI6gSdpDp1k=",
  "device.js": "sha256-mIV1n36I7F7v7Vh0Iicc4CVCVXy/rCQcr4K1rT4r1o0=",
  "draw.js": "sha256-taOLgtb+EHgBT2S+aWbUSeaaMNemDBimogDacvHhgYo=",
  "fonts/OFL-Jost.txt": "sha256-GvNDik1fDtK9vFdRpaZ+v21TczQWEYS3+7aFA+8OoMU=",
  "fonts/jost-latin-300-normal.woff2": "sha256-s32uxChDHhKNS/FwaXY+qRTkitEkvpgIWv7xyioZnPc=",
  "fonts/jost-latin-400-normal.woff2": "sha256-ng+43OEIyyWxtMZQ8wvVDZyt6YPf+4RecDUh1Z1q24E=",
  "fonts/jost-latin-500-normal.woff2": "sha256-byVjtfQlhWYPhHfhXVn7A7LliQjcMSF5+OYw2KGZ/KQ=",
  "icons/apple-touch-icon.png": "sha256-6t1fB4/gE5BMy+GLj8drms6jORCw7t8QK9phwxFJ764=",
  "icons/icon-192.png": "sha256-qtp818swv/mobjRFEb9/GDgAF+ENXr2jGA0e7PLJ5cA=",
  "icons/icon-512.png": "sha256-3ct1vsQtSfKJx1w8SLTRlt27PWEYaKdgaTaWB2p8OLs=",
  "icons/maskable-512.png": "sha256-T/0SCs3IXipsoNNDBE76pfA00qT6dLAdu9j1LHr57rI=",
  "index.html": "sha256-YeF4mDA2h0P399HxuEA2dDMWTQ4nVdU/BSoyXUeM6qQ=",
  "manifest.webmanifest": "sha256-Z1X2jFYdS+ECA1byqki+nxK81L7nJ6DHuvZU/7XGz+I=",
  "map.js": "sha256-+1Vv1BZRj2dqsI8/8PmfI3JGgzP8NcIWyt4QHpfudO4=",
  "map.json": "sha256-JM/nLtOGZ8aVvU8tC5sShvEOypbmmsi6BWTCA6Dt6cE=",
  "places.js": "sha256-cIPV05OJCtl2qHvok8R9/RN/MAV7Oz8Zne/lUAHCtNw=",
  "regions.js": "sha256-2EAs8NpqnVhq3duBbHaw5TqrBvyw7DVJELSz/GQJe90=",
  "shapes.json": "sha256-5w20HKvWIk9Z4tXUiCrSApTmhsHpMIgB2iw4Q21pekE=",
  "styles.js": "sha256-634FYUQy08rvSNDE9NGWUqAcxQe1yeNAxJwpLOs98Jg="
};
const PREFIX = 'cellar-book-app-',
  CACHE = PREFIX + '1.0.0-7ceaa95282',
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
      const r = await fetch(full(path) + '?v=1.0.0-7ceaa95282', { cache: 'reload', integrity });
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
