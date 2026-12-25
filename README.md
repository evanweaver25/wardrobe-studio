# Wardrobe studio

A wardrobe app for stylists, with The High Profile branding. Photograph a piece, the background comes off on the device, then build client wardrobes, lay out looks, export a lookbook PDF and fill store carts.

There is no build step, account, server or paid AI. It is a static site that installs to a phone's home screen and works offline.

## Run it

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Installing and offline use need `https` or `localhost`.

## Host it

Serve this folder as it is from any static host with https: GitHub Pages (deploy from the `main` branch, root folder), Cloudflare Pages, Netlify or your own server. All paths are relative, so a subfolder works.

## Put it on a home screen

- **iPhone or iPad:** open the site in Safari, tap Share, then Add to Home Screen.
- **Android:** open it in Chrome and tap Install.

## Data

Pieces, clients, looks and photos stay in the browser's storage on that device. They do not sync, and nothing personal belongs in this repo. Use **Back up** and **Restore a backup** at the bottom of every page to move or protect them. A backup includes client names and sizes, so keep it private.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Markup and styles |
| `app.js` | Screens and forms |
| `platform.js` | Storage, file saving, backup and install prompt outside Claude |
| `sw.js` | Offline support |
| `vision.js` | Background removal, color and type guesses, all on the device |
| `board.js` | Outfit layout without overlaps |
| `cart.js`, `link.js`, `lookbook.js` | Store carts, product link guesses, lookbook PDF |
| `cutout.onnx`, `type.onnx`, `ort.wasm`, `ort.mjs`, `ort-wasm-simd-threaded.mjs` | On-device models and their runtime |

After replacing a model, font or icon, raise `BIG` in `sw.js` so installed copies fetch it.

## Third-party parts

- [U²-Net](https://github.com/xuebinqin/U-2-Net) small model (`cutout.onnx`), Apache 2.0
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22, MIT
- Jost and Playfair Display, SIL Open Font License (in `fonts/`)
