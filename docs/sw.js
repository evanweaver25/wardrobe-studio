/* Keeps the whole app on the device, the same way Pocket Bowl does. build.mjs fills in the list of files, each with its
   fingerprint, so a copy is only ever complete and from one version: a file that does not match fails the download, and the
   old copy carries on. Files that did not change are taken from the old copy, so most updates are small. */
const FILES = {
  "app.js": "sha256-3hVo7rVzveq3QF1FJvygBX4O0q+zY6huoY+gpMZzD04=",
  "app/app.css": "sha256-FN9XrFD07Zavfs7Ad16puk1d0y0laMGqpm8n0UkkjAA=",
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
  "app/platform.js": "sha256-OJAZ5t+lRb7sbQloSDLJI40zfQkQijFW0vx5KFUrvnY=",
  "board.js": "sha256-HT82xCgIhJ7GB8GEQWO2NvQbUI/5v+GHCGFzkfYqpbs=",
  "cart.js": "sha256-e/OubRj0EeYU9BRrPTQlD8dvLF+I0SxknnzPgjjuHRU=",
  "clients.js": "sha256-l4y1zyayDUnWk78qKtpqBc5TmeN/K02ieu3sLd4ulZU=",
  "closet/closet.json": "sha256-O5/4dx/NYfQ/uhEmy9pcPQU5ZOABREcudZia4Br61Ks=",
  "closet/photos/0072c43ced49b9b8dea6ec9bfc8916cc.webp": "sha256-5Lx+qkCcToR46YKiIOAYH3QSps7tHWB0rM3SMfYQ9LE=",
  "closet/photos/00e742919f1b8e659d97c30bfe70270d.webp": "sha256-sAlyfhQY9sKhXYmgN7eN/KwatdjrVLFD8A7punX0DWQ=",
  "closet/photos/0326688b2138fa6e6b7f632a4b568cca.webp": "sha256-cMOPj6zY7VepvUWgMG2Alu3zqE3e3OwM/mVJt9F6rMw=",
  "closet/photos/05d12c04dac54ae208879a27be08df3b.webp": "sha256-BdvCYRUTCOlYDT5nW3xY0flidRNV3067LJFaY05zRbE=",
  "closet/photos/068a7d370e1066c42b155bbfebaf6f6a.webp": "sha256-JEFWX45dq14BbkHAgVQa7Oqg7AFyS53ZPZyD1CemyQw=",
  "closet/photos/079b0eb2ef69500b32c7dacd1b175ac9.webp": "sha256-DZT3WKE7Xg/cO2HQqrtO5fDmMbTucBtG6Lynd6yLHmY=",
  "closet/photos/09e7353914e6646c9592f92070c4f8d9.webp": "sha256-634t2IjQ4zR6KLILOiFaR0JfdXR6uR1M8ncuVLff3cw=",
  "closet/photos/0ac16483cb039c60620c24d1195cbdf7.webp": "sha256-ciG2RxC6dtgEmneCYNXq81SGpObT6D+6bRuUnlNrMjw=",
  "closet/photos/0b9583a14c0273aafb6cb520ffcf30a8.webp": "sha256-hztX9mSmeSkIvqji4SDvEsgBDnry6+Svjkhp2d1aeXg=",
  "closet/photos/0c9443da5f70d7e4e305ffe79a195185.webp": "sha256-KkRWut6nwUWTl+BpsGTpqS4UW0lkHRLMIZTEq3+qkR4=",
  "closet/photos/0d42991499594d8cd3c0165c01521365.webp": "sha256-HTHtSTmvJuLict16ssh/KLbQ5zYob1hfwLZEx/0ITpU=",
  "closet/photos/0de785abb6942dbd97ce2f4523c3ed08.webp": "sha256-SrtF/3N5y3IvCIYiFNbH/nzvmuShksBC1nzJfscWyy8=",
  "closet/photos/0f35466a4b65d62c22a30dfbe74118c0.webp": "sha256-34L3WNT8xNc7Gb3nu2QkCoeuw7oEycyUXwcr1Y6G2Nc=",
  "closet/photos/10612fb3824c6d62dadf188517e152ce.webp": "sha256-sF6KUDoBmeHEGYfDZzQMiWShM9bhjfAMe/pvEwX6cqc=",
  "closet/photos/119b53e1977a16555577083de51d90a8.webp": "sha256-vVKR3/+DuCUEeiiLYtO1xIsJ39YlgFbHseAc6+jAbfk=",
  "closet/photos/12f60aef152d0a6cd781702fccd79e9b.webp": "sha256-Gw4oLKZLmRl3S1pC1XEJrEhRl9MnIQ2Z+lHiiYbz1O0=",
  "closet/photos/14ef12ac74bc7eaeec9b2a9a3806a07e.webp": "sha256-XMn6ez+EZtGLmCurJwexwsqxw5toWdCGL2Y1A60plPQ=",
  "closet/photos/18ecaef90763f9024e554f10af85575d.webp": "sha256-/7SsyQ6glGJNPQ/I0GPnKLkpxAEFMptu5n2iVDMobxM=",
  "closet/photos/1950e8effc09f78dd9588f72bbda48c2.webp": "sha256-saym+BgG6uYndiAgH0XsD/7vbps1bUg9my5I2YpNTQM=",
  "closet/photos/1d4f8e6d6ac1631bcf859beaccd38a12.webp": "sha256-4pIzSAZJA5hPyy66+ZIclJRYxLGqIcMrMB6Nbzf8J8M=",
  "closet/photos/1d64cbadcfb1d332919ef312e194835a.webp": "sha256-VOOAIvpAm4vavaPKLOwF8E9LW+TLKQTMK+tdgaD9PYI=",
  "closet/photos/1e56c898ca4a8d8eb3df020efb493ace.webp": "sha256-kHSIaJ/eJQ11rdvUbjBulPESproipvN4fP/leujt+4w=",
  "closet/photos/1ec937980ce4beecabda7e736f6fe281.webp": "sha256-l4tjw1BXFsO+y7/an4T3sJceG3KO+noeQ4xJEsmuobU=",
  "closet/photos/209b3166aed958f5de38854029e4a08d.webp": "sha256-tBZ8cw25lNtemyM3DVzVryhKWYo5PAzu9zzNClGrM+E=",
  "closet/photos/3b48eed992c11a27b709eab9c44191e9.webp": "sha256-4zTPNOyqqPTXSkD2OYR/NwI6RQ++bo+eQnu6fFrc7I8=",
  "closet/photos/3d32b3f7f32e572d8675cb506ac7c3bc.webp": "sha256-TUxAHA8CY1aRz0z9EpCU7ehHsgsC7IvqHhpOxnteI3o=",
  "closet/photos/44dc98976429dd8b4c1800388d31d6d9.webp": "sha256-mHl3hSdOR5a3RUE3sxIM7e+hzef0O4J6A9MEP0lqnW0=",
  "closet/photos/46c5a47a742943e5b502ea33baebe35e.webp": "sha256-z6I0DQt/ql9WexneM+WLuXmvwR7u9tF4ymmaRBzLW8E=",
  "closet/photos/4ac51b0af0c1abbc36b342af9e1277e5.webp": "sha256-onD5BajeWF+3hhjBXia7BS4VIjZ2BmHy9C0RQB65VAI=",
  "closet/photos/4c2c77cf5ab6a95e82d1d43e68f2909d.webp": "sha256-mrskCqy2U5HBAE+BuaHPsVqYvD+BO0WcqwcmS2rKBjo=",
  "closet/photos/4fd019cfa4ae775b13586107db32e63f.webp": "sha256-O3axAnbqhnt7/mPB8mxNiCFwgJqk2kSZbbIcrq4Pb2M=",
  "closet/photos/54a5baa62f32cdb32cc3e8e81c1ed682.webp": "sha256-foBQmGQ5XmFu0HyXyIwgqru/89651P9vkzmzDUsAuHY=",
  "closet/photos/5886b54bacdb9de8bf983bc71c10cae8.webp": "sha256-sYWy2LRhPmUPbDY389K/k8TvRiZGobTMpNKqlrO4zAw=",
  "closet/photos/5adb4e54213d76384aa5ddaa292db540.webp": "sha256-iiWa4tR98Hh+Jb4I6eEITOMKc9Z1HJYLvmV0yaee/to=",
  "closet/photos/5af2efac9d05520a6eee9c4e88a7a306.webp": "sha256-t8R6jB4UqxvdAHdDb9Jx+9FFdZKqbCRkapwgiJlhVeE=",
  "closet/photos/5d39e24403e1a29f06f6a76ee30c1655.webp": "sha256-FkwOGpzYq3dn82l3oBlTwtI4inK6n/STkNXE5OssUrA=",
  "closet/photos/5ece36e212a165c7c9a77b1f06707877.webp": "sha256-3Mr/gGU2Vhj2Xs/rWpceJawbcpqprZUAVK/+6oFeQog=",
  "closet/photos/61cfa004132781f3ab76f09ccf6c8aaf.webp": "sha256-2fF3KUZgI/PM1B9FMPAT6q+J4YHfAPVAm8L08o7pE4M=",
  "closet/photos/63fbe3f314d3ae1b5a9046dac6952d7d.webp": "sha256-90N9EnRzO7SG/423/CVbOgFBtcjBspBAS0qJCgueIm4=",
  "closet/photos/66a35ff3b6f2f49040d2b05e967ede1c.webp": "sha256-Z0B1iK7FlLq0PdFIvQqoQ1Fy0J/EaUyEs+BcPWgcA7E=",
  "closet/photos/6a4b3060d07b49ed1e1ccca1a8360eb1.webp": "sha256-zdmcxHSHL/Gd15gbzc2YHl+8ltDq34azI/oVDbLT4Qw=",
  "closet/photos/6a76453859d9a1308e4581756a4b8eb0.webp": "sha256-qAgE/0ucvdnsBIQkMfLxd59aE1lI0aKOIPLeCW4bP3M=",
  "closet/photos/7b68c56087b2ffd714ac38321cb769bd.webp": "sha256-+Klz4KdQy/GZgpYnxFMUhRqOU3IqmYvSqZGp6ZfwixY=",
  "closet/photos/7b6f5672c3aa8294f144545b98751d6f.webp": "sha256-XD583CllXD3MqWyFx2fvADm35kZwNKShk90AgGaA690=",
  "closet/photos/81efef975b767f68569980660e2da4c3.webp": "sha256-NaWUHhse8Hupxge4ZxE0Q9UzvaxhAWGN5KjNEguW0dw=",
  "closet/photos/8aca410f44dccd032f07a80b7a27e5df.webp": "sha256-TSS1IQWMcHlPVuAF29rtsGnahYxpIhteOCzngyOKwp4=",
  "closet/photos/8bf61d29f52f12d8b0f7f391cd8131c4.webp": "sha256-mhpYrIt2o3wkdJFSdhAYiIIp2LcwLVuDuPC09vM7SDQ=",
  "closet/photos/8dd5cfbd5d418f1d5068d404dd138d14.webp": "sha256-jX+tY6C3Gs09PXFRSQMUSXmiPJKK0E+4jr4AiWJ1BXI=",
  "closet/photos/8ebf6e3cd8a26cd750a0624ec1a8841e.webp": "sha256-UeynkJQCCpv+rf/qdnz221eZ2l6b7mSyATBP93fZ9Rc=",
  "closet/photos/8ef6aaf3407525e76ff78b8f6ee26032.webp": "sha256-YZb6tZ1NADwYRxmnbxT0Ku5mNcJCOJQeBhfyOyIu90E=",
  "closet/photos/91c4e75bed850a77eff7c9b151a7910c.webp": "sha256-dYVnK48EBpg7fFdVhiOhLPRF/YUkBup9dMbPGf1BRr8=",
  "closet/photos/973ddf47b3c2ae328cc90640c459e6f4.webp": "sha256-glkmc68nnR80kIHsj2lVVApILNCCJLsilVlZjZfEmBo=",
  "closet/photos/9a58f49bbebcdbf7e0cde92b784dee01.webp": "sha256-qt4soX1Hivs6llnBSypT8LZlLXK4E4eIKxU8xUeE0rs=",
  "closet/photos/9c60732f9586d76d4b1c8c6fadf9d404.webp": "sha256-LUveBMYP06m0cpw5neMqMrIpq28KZXU3uEaiwlYqxcQ=",
  "closet/photos/a1b76994bfddb1d7b80fbdbe9980d655.webp": "sha256-JC1Fp6brwhls7+hjuS8xwJi3l5tg/gXO3yBds9tQABI=",
  "closet/photos/a4d9d107a48673185a3af44d014556f2.webp": "sha256-ZjMwXW98SVxVpNvsJa2WKKxe93Cetx1JeGBO8atbIG4=",
  "closet/photos/a9f60279d58ebb6215f71b1506246c4f.webp": "sha256-WLVxi9Rw9bxMirlczgT2VCkKyAYnaKrlHmWFVb+zSA0=",
  "closet/photos/bb76818d62f32f57ac1368041444bd26.webp": "sha256-2vRi4ekpvEqnL2zEphR23McGbnPzqonxlT6izlMHScg=",
  "closet/photos/bd27b9a80a3c4ab2e2d4dc88469a1319.webp": "sha256-YT02kkOGXIT3crG/SbMPGnz11TpkzjsWm2bKVgMtGwc=",
  "closet/photos/c1f20d59519f45debf717cda9c672173.webp": "sha256-dBggqYwyY0n7NuLLViP+7xFXVnVpppZus7uevqgI67Q=",
  "closet/photos/c700d79e7f257ff462dea17779295181.webp": "sha256-cuB62AXLFiuaftrgKaDibsA5lQeroR9dMjUXWKgCN3c=",
  "closet/photos/c8100654a0f3dbfb91e6807a884ae396.webp": "sha256-PdJt0kkaLCPBJ6tuPEh8cpvXW/i3tIlYJcgoCMgPOcI=",
  "closet/photos/c83c9c8b026986619d0a843876f81e0c.webp": "sha256-Cs/6QPrGDIpU3IGRDdIei+26lZuDlhNNM0BtD0vh/ek=",
  "closet/photos/c96ab4c9fb48d90030606fe258b0842c.webp": "sha256-Zq6bMJ0on/O8qmO1hjXzB+/lqu9R0mXYu7aD0flxX4c=",
  "closet/photos/cb2b5794b9b0db0971dca67a1c453bb9.webp": "sha256-iXW1UxLCdlFKPmu9xtMO94L6cvQSQexvpsNmbdZVUYE=",
  "closet/photos/cc40781ded9d18b60c51167e7469af5f.webp": "sha256-3D3CXvTsqTuexngbgxI5XBlcbB+cQQFWe0nK0CEPiXI=",
  "closet/photos/cd2e4882bcb428c67da7a17a3059e53e.webp": "sha256-FUqFsBnRMn8Nehb+e6cOq4qKLsYxbNxcQxZ8/G7h8sI=",
  "closet/photos/d32ee474761ac75482dcd475215a90c4.webp": "sha256-i+OV5rqKbWKkkKuFizD0+C01RRNrYqFgdyCIkzb2s10=",
  "closet/photos/d614da9a3cff085b12925c15ab920414.webp": "sha256-ltH5kWF4cu9mnEsU/V0wyv5ffqyI7HU/O9UIez9+G5w=",
  "closet/photos/de8c941946ecddb32518dc4938e7c5e5.webp": "sha256-gjBrEmYUrLcAFYo84PS23+rIgoNa6gP5pJqXd5SrPWE=",
  "closet/photos/e500d036cbbc7920c61eeabb1aba7747.webp": "sha256-B7lu580EWCiUVoScOioWNnEKkhoSSfKSSluSkEbMnfs=",
  "closet/photos/ebca2b5e78d626f5731073b7574fd1b6.webp": "sha256-m+s91032ohE+cAa7nP8xitSz/+X8xS1LVn0OSOUDNOM=",
  "closet/photos/ed28e973a666bf27d17c2fc4ddc89038.webp": "sha256-o3soRnsP4KgByyuJvzr5BGVGOZQFoVU1HnfzB5kj0Yk=",
  "closet/photos/f07bb5412e2612ef3d90ae0f50145a4b.webp": "sha256-MjwY1AUC09+/k1rM432qkA6jyNt5VamLJTBKvBtGT9U=",
  "closet/photos/f163fbab6bee1eba03629da4e95260fa.webp": "sha256-sDOj5v0O8H1yP49SG7Xc12i/1raktEEn/PS9NhTqW1o=",
  "closet/photos/f2a57d94b7f4c476d924e7ba92ad095d.webp": "sha256-u0DSHKyx3mj5p+3oIwLYWruC4MBXbKogcM23QlblSTM=",
  "closet/photos/f41e28a4c55f596197a7772a5b257cb3.webp": "sha256-eJs0NXwiR+fQGsWLFlIXynVcXBhcU/H3zogv4yVvaWA=",
  "closet/photos/f43af41dd4d5b2d62e55d23a45844afd.webp": "sha256-TPMa+0iZFRpxQnptbyYHLZuj/daT65MvRtA9A3mXqG8=",
  "closet/photos/f6ee42cb5d4730d64bc395f8078fdae0.webp": "sha256-rLR3aJtrwkMqFS2gQ2UKhi2csIaOK9qTQdJfKOIytKU=",
  "closet/photos/f831c0f097882c6088c5eba392e4c43c.webp": "sha256-6eDf7jq2hj0Pap8C6OLtvXAVjvEwgwCb9RrKd+OIBeM=",
  "closet/photos/f84c2037062e6a315146fa9c33322a4b.webp": "sha256-kYHbHlHIs/T4wLs8z+326hoq8qw+ZsWf60yyXE+H2RE=",
  "closet/photos/f9de1a477b86c5c051924ec87510d4df.webp": "sha256-MG48bl3z1VhRS1djrM88hlJH6T+4ub2/FwpfnP1S5mo=",
  "cutout.onnx": "sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=",
  "index.html": "sha256-bFm3YkqR26iV4wzIsHFiw0ryLTRV+QJACdpqperYPc8=",
  "invoice.js": "sha256-Bw/wJ3MBIVxiwj0OldK5MLWpSySB/5SCMPZLx9ysH+E=",
  "link.js": "sha256-+YjVZJvS1GclhIPItPYErwIqCVgSuUKjc763HZnR0iw=",
  "lookbook.js": "sha256-EbP5PcuJHlkXjApUrdtHFxwoFp3U6NQ9YztNKsRYTaU=",
  "manifest.webmanifest": "sha256-qBqJ4xJ7zYEMg5T/Gtl6InYHs8YLt7RJPR3Fni2aGQQ=",
  "ort.wasm": "sha256-ca7wSVnFwbbeRhtlOOIFjjBmEANKharSdC0Mf9RTP+Q=",
  "price.js": "sha256-GJl7RXVg06XX2OKmX8BM6RatOEgSbQ+6lME1m1100ks=",
  "tags.js": "sha256-F2WcoN2OJmr/OqRn1YLBdKNrPA+2lon+x9+wO6YfcDw=",
  "type.onnx": "sha256-KcxiqlzgcDAT4/NGXWp0T8O0l49BwahpHdtK6FdfsL4=",
  "vision.js": "sha256-9jimoOD1h/HXAPtib81d9ctsi5BbPbrnX8a8Hdt8Nak="
};
const PREFIX = 'wardrobe-studio-app-',
  CACHE = PREFIX + '2.0.0-113ce1e720',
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
      const r = await fetch(full(path) + '?v=2.0.0-113ce1e720', { cache: 'reload', integrity });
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
