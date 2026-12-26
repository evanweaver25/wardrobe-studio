/* Makes docs/my-collection/, the jewelry and bag version. It borrows the photo tools from studio/, the wear history and storage
   from personal/, and the offline layer from app/. It has its own page, storage, icon and version number, so it never touches the other two.
   Run `node collection/build.mjs` after any change, or `node collection/build.mjs 1.1.0` to give it a new version number. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { groups, items, sets, trips, wears } from './sample.mjs';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OUT = 'docs/my-collection', read = f => readFileSync(f, 'utf8');
if (process.argv[2]) {
  if (!/^\d+\.\d+\.\d+$/.test(process.argv[2])) throw new Error('a version looks like 1.2.3');
  writeFileSync('collection/version.txt', process.argv[2] + '\n');
}
const version = read('collection/version.txt').trim();
const swap = (text, from, to) => { if (text.split(from).length !== 2) throw new Error('expected exactly one: ' + from); return text.replace(from, () => to); };

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'app'), { recursive: true });
for (const f of ['link.js', 'board.js', 'price.js', 'lookbook.js', 'cutout.onnx', 'type.onnx', 'ort.wasm']) cpSync('studio/' + f, join(OUT, f));
for (const f of ['app.js', 'kinds.js', 'clear.js', 'paper.js', 'manifest.webmanifest']) cpSync('collection/' + f, join(OUT, f));
cpSync('personal/days.js', join(OUT, 'days.js'));
for (const f of ['fonts', 'app.css', 'ort.mjs', 'ort-wasm-simd-threaded.mjs']) cpSync('app/' + f, join(OUT, 'app', f), { recursive: true });
cpSync('collection/icons', join(OUT, 'app/icons'), { recursive: true });
writeFileSync(join(OUT, 'vision.js'), read('studio/vision.js').replace(/^const ORT='[^']*';/m, () => "const ORT='./app/ort.mjs';"));

/* Storage is the personal app's, under its own name. Backups are written piece by piece, because many photos make a large file. */
let store = swap(read('personal/platform.js'), '__VERSION__', version);
store = swap(store, "['items', 'subs', 'looks', 'days', 'settings']", "['items', 'sets', 'days', 'trips', 'settings']");
store = swap(store, "indexedDB.open('my-closet', 1)", "indexedDB.open('my-collection', 1)");
store = swap(store, "new BroadcastChannel('my-closet')", "new BroadcastChannel('my-collection')");
store = swap(store, "window.claude = { net: true, sample,", "window.claude = { net: true, photo: pic, sample,");
store = swap(store, "if (after >= c.batch) return null;\n    c.items = c.items.filter(([, d]) => d.batch > after); const need = new Set(c.items.map(([, d]) => d.photo));", 'const need = new Set(c.items.flatMap(([, d]) => d.photos.map(p => p.id)));');
store = swap(store, "const out = { app: 'my-closet', version: 1, saved: new Date().toISOString(), data: {}, photos: {} };", "const out = { app: 'my-collection', version: 1, saved: new Date().toISOString(), data: {} }, parts = []; say('Gathering your photos…');");
store = swap(store, 'for (const [id, p] of await all(\'photos\')) out.photos[id] = await toData(p);', "let n = 0; for (const [id, p] of await all('photos')) parts.push(new Blob([(n++ ? ',' : '') + JSON.stringify(id) + ':' + JSON.stringify(await toData(p))]));");
store = store.replace(/^.*sharedPhotos\[it\.photo\]\) \{.*\n/m, '');
store = swap(store, "`My closet backup ${out.saved.slice(0, 10)}.json`, data: new Blob([JSON.stringify(out)], ", "`My collection backup ${out.saved.slice(0, 10)}.json`, data: new Blob([JSON.stringify(out).slice(0, -1), ',\"photos\":{', ...parts, '}}'], ");
store = swap(store, "${count(out.data.looks.length, 'outfit')}. Keep", "${count(n, 'photo')}. Keep");
store = swap(store, "const b = JSON.parse(await f.text()); const other = b.app == 'wardrobe-studio'; // the stylist app's pieces, collections and looks fit here too", 'const b = JSON.parse(await f.text()), other = false;');
store = swap(store, "b.app != 'my-closet'", "b.app != 'my-collection'");
store = swap(store, "${count(n.looks, 'outfit')} and ${count(n.days, 'day')} of history", "${count(photos.length, 'photo')} and ${count(n.days, 'day')} of history");
store = swap(store, 'not a closet backup', 'not a backup of this app');
if (/my-closet|My closet/.test(store)) throw new Error('storage still named after the personal app');
writeFileSync(join(OUT, 'app/platform.js'), store);

let page = read('collection/index.html');
page = swap(page, '<meta name="viewport" content="width=device-width,initial-scale=1">\n', read('collection/head.html'));
page = swap(page, '<main>', read('app/update.html') + '<main>');
page = swap(page, '</main>', read('collection/foot.html'));
page = swap(page, '</nav>', '\n' + read('app/tab.html').trim());
page = swap(page, '<script type="module" src="app.js"></script>', '<script src="app/platform.js"></script>\n<script type="module" src="app.js"></script>');
writeFileSync(join(OUT, 'index.html'), page);

mkdirSync(join(OUT, 'sample/photos'), { recursive: true });
const photos = {}, base = Date.UTC(2026, 11, 26);
const list = items.map(([id, d], n) => { for (const p of d.photos) { cpSync('collection/sample/photos/' + p.file, join(OUT, 'sample/photos', p.file)); photos[p.id] = 'sample/photos/' + p.file; }
  return ['s-' + id, { ...d, photos: d.photos.map(({ file, ...p }) => p), added: base - (n % 3 ? 40 : 130) * 864e5 - n * 6e4 }]; });
writeFileSync(join(OUT, 'sample/closet.json'), JSON.stringify({ groups, items: list, sets: sets.map(([i, d], n) => [i, { ...d, added: base - n * 6e4 }]), trips: trips.map(([i, d]) => [i, { ...d, added: base }]), wears, photos }));

const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = Object.fromEntries(walk(OUT).sort().map(f => [relative(OUT, f).replaceAll('\\', '/'), 'sha256-' + createHash('sha256').update(readFileSync(f)).digest('base64')]));
const worker = swap(read('app/sw.js'), "'wardrobe-studio-app-'", "'my-collection-app-'"), names = JSON.stringify(files, null, 2),
  build = version + '-' + createHash('sha256').update(names + worker).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'sw.js'), swap(worker, '__FILES__', names).replaceAll('__BUILD__', build));
const outside = walk(OUT).filter(f => /\.(js|css|html)$/.test(f) && /(?:src|href|url)\s*[=(]\s*["']?https?:|import\s*\(?\s*['"]https?:/i.test(read(f)));
if (outside.length) throw new Error('loads something from another site: ' + outside.join(', '));
console.log(`${OUT}/ is version ${version}, build ${build}, ${Object.keys(files).length} files`);
