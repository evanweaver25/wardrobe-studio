# Wardrobe studio

A wardrobe app for stylists, with The High Profile branding. Photograph a piece, the background comes off on the device, then sort the master wardrobe into collections such as Winter or Beach, keep each client's pieces, looks and packing lists on one page, browse it as a grid or in side-scrolling rows, lay out looks, export a lookbook PDF, and fill store carts.

There is no account, server or paid AI. It is a static site that installs to a phone's home screen and works offline.

## Layout

- `studio/`: the app itself. The same files run as a page inside Claude.
- `app/`: only for the installable app: storage, icons, fonts, offline worker and the update button.
- `closet/`: the shared closet.
- `build.mjs`: puts them together into `docs/`, which GitHub Pages serves (Settings, Pages, branch `main`, folder `/docs`).

## Releasing a change

```sh
node build.mjs 1.1.1   # a new version number; then commit everything, docs/ included, and push
```

Phones notice the new version the next time the app is opened with a signal, download it in the background and show **Update now**.

## Run it here

```sh
node build.mjs && python3 -m http.server 8000 -d docs
```

Then open http://localhost:8000. Installing and offline use need `https` or `localhost`.

## Put it on a home screen

- **iPhone or iPad:** open the site in Safari, tap Share, then Add to Home Screen.
- **Android:** open it in Chrome and tap Install.

## The shared closet

`closet/` holds the pieces, photos, collections, example clients and looks that everyone with the link sees. To change it, open **Settings** in the app and tap **Back up**, then:

```sh
node share.mjs "Wardrobe backup.json" && node build.mjs 1.2.1   # then commit and push
```

This repo is public, so `share.mjs` removes the name, sizes, budget and brief of every client not marked "(example)", and never includes the cart, invoice details or addresses.

Changes made in the app stay on that device. When a new version brings a new shared closet, anything the device has not changed is updated and its own changes are kept. **Reset to shared closet** drops them.

## Clients

Everything made for someone lives in one `wardrobes` document per client: sizes, budget, brief, pieces and `projects`, which are named groups of those pieces. Looks and packing lists point at the client. `self` is **Me**, for the stylist's own looks and trips. `clients.js` turns data from before 2.0, when a client could have several wardrobes, into this shape, on the device and in old backups.

## Color groups

Pieces that are the same item in different colors share a `group` id and show as one tile with a dot for each color. Every color is still its own piece, so looks, packing lists and the cart keep the exact one.

## Tags

`tags.js` works out how dressy a piece is, the weather it suits and its material from the name and type. A tag set by hand is saved on the piece and always wins.

## Prices and invoices

- `price.js` reads the current price, sizes and stock from Shopify stores, straight from the phone. Stores that do not share prices need them typed in.
- `invoice.js` turns the cart into an invoice or receipt PDF. New York rates are in `AREAS`; check them against Publications 718 and 718-C when the state changes them.

## Third-party parts

- [U²-Net](https://github.com/xuebinqin/U-2-Net) small model (`cutout.onnx`), Apache 2.0
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22, MIT
- Jost and Playfair Display, SIL Open Font License (in `fonts/`)

## My closet, the personal version

`personal/` is a second app for one person managing their own clothes, served at `/my-closet/`. It has no clients, cart or invoices. It adds a Today screen, places, a wear history, planned days and most-worn stats. It borrows the photo tools, tags and outfit board from `studio/`, and has its own storage, offline copy and version number, so the two never affect each other.

Run `node personal/build.mjs 1.1.1` to release a new version. After changing a shared file in `studio/`, build both. It starts empty; the sample closet is made from `closet/`, without clients.

## My collection, the jewelry and bag version

`collection/` is a third app, for one person's jewelry, watches and bags, served at `/my-collection/`. Each piece holds many photos (front, back, clasp, hallmark, inside, receipt), and there are metals, stones, bag styles, serial numbers, values, care history, sets, trips with a packing and coming-home checklist, loans and repairs, and an insurance list as a PDF.

- `kinds.js`: the types, metals and stones, and the guesses read from a name or link.
- `clear.js`: clears the gaps a cut-out leaves inside hoops, chains and handles.
- `paper.js`: share pictures and the insurance PDF. Places are left out of both.
- `sample.mjs`: the sample collection, with real store links and made-up history.

It borrows the photo tools from `studio/` and the storage from `personal/`, under its own name. Run `node collection/build.mjs 1.0.1` to release a new version, and build it too after changing a shared file.

## Cellar book

Wine and whisky cellar, at `/cellar-book/`. Sources are in `cellar/`; build with `node cellar/build.mjs`. Everything is stored on the device, with backup and restore in Settings.
