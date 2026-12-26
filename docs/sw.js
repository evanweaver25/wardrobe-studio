/* Keeps the whole app on the device, the same way Pocket Bowl does. build.mjs fills in the list of files, each with its
   fingerprint, so a copy is only ever complete and from one version: a file that does not match fails the download, and the
   old copy carries on. Files that did not change are taken from the old copy, so most updates are small. */
const FILES = {
  "app.js": "sha256-IZngbXG+p3vn1gHIlBA3P0sK/P2yCKi4swCz85N1Yrw=",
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
  "app/platform.js": "sha256-rU51K/MhVGZFc2nVfu0WgLZBtdQenl4dj1WLFNzBgE0=",
  "board.js": "sha256-NGUfXeIdflxPexSn/RcVGPscbf+Eu4FUxXJ+wL7pITQ=",
  "cart.js": "sha256-e/OubRj0EeYU9BRrPTQlD8dvLF+I0SxknnzPgjjuHRU=",
  "closet/closet.json": "sha256-p2GsJLfhkXRFDEZH8SH7cI6EiMRmT3bQ0XYvgKFm0ag=",
  "closet/photos/0072c43ced49b9b8dea6ec9bfc8916cc.webp": "sha256-5Lx+qkCcToR46YKiIOAYH3QSps7tHWB0rM3SMfYQ9LE=",
  "closet/photos/0326688b2138fa6e6b7f632a4b568cca.webp": "sha256-cMOPj6zY7VepvUWgMG2Alu3zqE3e3OwM/mVJt9F6rMw=",
  "closet/photos/05d12c04dac54ae208879a27be08df3b.webp": "sha256-BdvCYRUTCOlYDT5nW3xY0flidRNV3067LJFaY05zRbE=",
  "closet/photos/068a7d370e1066c42b155bbfebaf6f6a.webp": "sha256-JEFWX45dq14BbkHAgVQa7Oqg7AFyS53ZPZyD1CemyQw=",
  "closet/photos/079b0eb2ef69500b32c7dacd1b175ac9.webp": "sha256-DZT3WKE7Xg/cO2HQqrtO5fDmMbTucBtG6Lynd6yLHmY=",
  "closet/photos/09e7353914e6646c9592f92070c4f8d9.webp": "sha256-634t2IjQ4zR6KLILOiFaR0JfdXR6uR1M8ncuVLff3cw=",
  "closet/photos/0c9443da5f70d7e4e305ffe79a195185.webp": "sha256-KkRWut6nwUWTl+BpsGTpqS4UW0lkHRLMIZTEq3+qkR4=",
  "closet/photos/119b53e1977a16555577083de51d90a8.webp": "sha256-vVKR3/+DuCUEeiiLYtO1xIsJ39YlgFbHseAc6+jAbfk=",
  "closet/photos/12f60aef152d0a6cd781702fccd79e9b.webp": "sha256-Gw4oLKZLmRl3S1pC1XEJrEhRl9MnIQ2Z+lHiiYbz1O0=",
  "closet/photos/14ef12ac74bc7eaeec9b2a9a3806a07e.webp": "sha256-XMn6ez+EZtGLmCurJwexwsqxw5toWdCGL2Y1A60plPQ=",
  "closet/photos/1d64cbadcfb1d332919ef312e194835a.webp": "sha256-VOOAIvpAm4vavaPKLOwF8E9LW+TLKQTMK+tdgaD9PYI=",
  "closet/photos/1e56c898ca4a8d8eb3df020efb493ace.webp": "sha256-kHSIaJ/eJQ11rdvUbjBulPESproipvN4fP/leujt+4w=",
  "closet/photos/3b48eed992c11a27b709eab9c44191e9.webp": "sha256-4zTPNOyqqPTXSkD2OYR/NwI6RQ++bo+eQnu6fFrc7I8=",
  "closet/photos/3d32b3f7f32e572d8675cb506ac7c3bc.webp": "sha256-TUxAHA8CY1aRz0z9EpCU7ehHsgsC7IvqHhpOxnteI3o=",
  "closet/photos/4fd019cfa4ae775b13586107db32e63f.webp": "sha256-O3axAnbqhnt7/mPB8mxNiCFwgJqk2kSZbbIcrq4Pb2M=",
  "closet/photos/5886b54bacdb9de8bf983bc71c10cae8.webp": "sha256-sYWy2LRhPmUPbDY389K/k8TvRiZGobTMpNKqlrO4zAw=",
  "closet/photos/5adb4e54213d76384aa5ddaa292db540.webp": "sha256-iiWa4tR98Hh+Jb4I6eEITOMKc9Z1HJYLvmV0yaee/to=",
  "closet/photos/5d39e24403e1a29f06f6a76ee30c1655.webp": "sha256-FkwOGpzYq3dn82l3oBlTwtI4inK6n/STkNXE5OssUrA=",
  "closet/photos/5ece36e212a165c7c9a77b1f06707877.webp": "sha256-3Mr/gGU2Vhj2Xs/rWpceJawbcpqprZUAVK/+6oFeQog=",
  "closet/photos/61cfa004132781f3ab76f09ccf6c8aaf.webp": "sha256-2fF3KUZgI/PM1B9FMPAT6q+J4YHfAPVAm8L08o7pE4M=",
  "closet/photos/6a76453859d9a1308e4581756a4b8eb0.webp": "sha256-qAgE/0ucvdnsBIQkMfLxd59aE1lI0aKOIPLeCW4bP3M=",
  "closet/photos/81efef975b767f68569980660e2da4c3.webp": "sha256-NaWUHhse8Hupxge4ZxE0Q9UzvaxhAWGN5KjNEguW0dw=",
  "closet/photos/8aca410f44dccd032f07a80b7a27e5df.webp": "sha256-TSS1IQWMcHlPVuAF29rtsGnahYxpIhteOCzngyOKwp4=",
  "closet/photos/8dd5cfbd5d418f1d5068d404dd138d14.webp": "sha256-jX+tY6C3Gs09PXFRSQMUSXmiPJKK0E+4jr4AiWJ1BXI=",
  "closet/photos/91c4e75bed850a77eff7c9b151a7910c.webp": "sha256-dYVnK48EBpg7fFdVhiOhLPRF/YUkBup9dMbPGf1BRr8=",
  "closet/photos/973ddf47b3c2ae328cc90640c459e6f4.webp": "sha256-glkmc68nnR80kIHsj2lVVApILNCCJLsilVlZjZfEmBo=",
  "closet/photos/9a58f49bbebcdbf7e0cde92b784dee01.webp": "sha256-qt4soX1Hivs6llnBSypT8LZlLXK4E4eIKxU8xUeE0rs=",
  "closet/photos/9c60732f9586d76d4b1c8c6fadf9d404.webp": "sha256-LUveBMYP06m0cpw5neMqMrIpq28KZXU3uEaiwlYqxcQ=",
  "closet/photos/a1b76994bfddb1d7b80fbdbe9980d655.webp": "sha256-JC1Fp6brwhls7+hjuS8xwJi3l5tg/gXO3yBds9tQABI=",
  "closet/photos/a4d9d107a48673185a3af44d014556f2.webp": "sha256-ZjMwXW98SVxVpNvsJa2WKKxe93Cetx1JeGBO8atbIG4=",
  "closet/photos/bb76818d62f32f57ac1368041444bd26.webp": "sha256-2vRi4ekpvEqnL2zEphR23McGbnPzqonxlT6izlMHScg=",
  "closet/photos/bd27b9a80a3c4ab2e2d4dc88469a1319.webp": "sha256-YT02kkOGXIT3crG/SbMPGnz11TpkzjsWm2bKVgMtGwc=",
  "closet/photos/c700d79e7f257ff462dea17779295181.webp": "sha256-cuB62AXLFiuaftrgKaDibsA5lQeroR9dMjUXWKgCN3c=",
  "closet/photos/c8100654a0f3dbfb91e6807a884ae396.webp": "sha256-PdJt0kkaLCPBJ6tuPEh8cpvXW/i3tIlYJcgoCMgPOcI=",
  "closet/photos/c96ab4c9fb48d90030606fe258b0842c.webp": "sha256-Zq6bMJ0on/O8qmO1hjXzB+/lqu9R0mXYu7aD0flxX4c=",
  "closet/photos/cc40781ded9d18b60c51167e7469af5f.webp": "sha256-3D3CXvTsqTuexngbgxI5XBlcbB+cQQFWe0nK0CEPiXI=",
  "closet/photos/cd2e4882bcb428c67da7a17a3059e53e.webp": "sha256-FUqFsBnRMn8Nehb+e6cOq4qKLsYxbNxcQxZ8/G7h8sI=",
  "closet/photos/d32ee474761ac75482dcd475215a90c4.webp": "sha256-i+OV5rqKbWKkkKuFizD0+C01RRNrYqFgdyCIkzb2s10=",
  "closet/photos/d614da9a3cff085b12925c15ab920414.webp": "sha256-ltH5kWF4cu9mnEsU/V0wyv5ffqyI7HU/O9UIez9+G5w=",
  "closet/photos/de8c941946ecddb32518dc4938e7c5e5.webp": "sha256-gjBrEmYUrLcAFYo84PS23+rIgoNa6gP5pJqXd5SrPWE=",
  "closet/photos/e500d036cbbc7920c61eeabb1aba7747.webp": "sha256-B7lu580EWCiUVoScOioWNnEKkhoSSfKSSluSkEbMnfs=",
  "closet/photos/ed28e973a666bf27d17c2fc4ddc89038.webp": "sha256-o3soRnsP4KgByyuJvzr5BGVGOZQFoVU1HnfzB5kj0Yk=",
  "closet/photos/f07bb5412e2612ef3d90ae0f50145a4b.webp": "sha256-MjwY1AUC09+/k1rM432qkA6jyNt5VamLJTBKvBtGT9U=",
  "closet/photos/f163fbab6bee1eba03629da4e95260fa.webp": "sha256-sDOj5v0O8H1yP49SG7Xc12i/1raktEEn/PS9NhTqW1o=",
  "closet/photos/f2a57d94b7f4c476d924e7ba92ad095d.webp": "sha256-u0DSHKyx3mj5p+3oIwLYWruC4MBXbKogcM23QlblSTM=",
  "closet/photos/f41e28a4c55f596197a7772a5b257cb3.webp": "sha256-eJs0NXwiR+fQGsWLFlIXynVcXBhcU/H3zogv4yVvaWA=",
  "closet/photos/f43af41dd4d5b2d62e55d23a45844afd.webp": "sha256-TPMa+0iZFRpxQnptbyYHLZuj/daT65MvRtA9A3mXqG8=",
  "closet/photos/f9de1a477b86c5c051924ec87510d4df.webp": "sha256-MG48bl3z1VhRS1djrM88hlJH6T+4ub2/FwpfnP1S5mo=",
  "cutout.onnx": "sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=",
  "index.html": "sha256-m1f1CaHfnN1aPIZw76+YEsXMD9XHsOa/yHNaoMYHXLc=",
  "invoice.js": "sha256-Bw/wJ3MBIVxiwj0OldK5MLWpSySB/5SCMPZLx9ysH+E=",
  "link.js": "sha256-5IBMKY4hEwMc5Z8xq3vGK/np6mLQ/Ahiy2FaLaPThuE=",
  "lookbook.js": "sha256-EbP5PcuJHlkXjApUrdtHFxwoFp3U6NQ9YztNKsRYTaU=",
  "manifest.webmanifest": "sha256-qBqJ4xJ7zYEMg5T/Gtl6InYHs8YLt7RJPR3Fni2aGQQ=",
  "ort.wasm": "sha256-ca7wSVnFwbbeRhtlOOIFjjBmEANKharSdC0Mf9RTP+Q=",
  "price.js": "sha256-GJl7RXVg06XX2OKmX8BM6RatOEgSbQ+6lME1m1100ks=",
  "tags.js": "sha256-COdf4jP1/o6tT9xEEJRvIZI2hbeClmnMKOJO7ZsykaU=",
  "type.onnx": "sha256-KcxiqlzgcDAT4/NGXWp0T8O0l49BwahpHdtK6FdfsL4=",
  "vision.js": "sha256-9jimoOD1h/HXAPtib81d9ctsi5BbPbrnX8a8Hdt8Nak="
};
const PREFIX = 'wardrobe-studio-app-',
  CACHE = PREFIX + '1.6.0-8cc85b8e55',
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
      const r = await fetch(full(path) + '?v=1.6.0-8cc85b8e55', { cache: 'reload', integrity });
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
