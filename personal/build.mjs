/* Makes docs/my-closet/, the personal version. It borrows the photo tools, tags and outfit board from studio/ and the offline
   layer from app/, and has its own page, storage, icon and version number. Nothing it does changes the stylist app.
   Run `node personal/build.mjs` after any change, or `node personal/build.mjs 1.1.0` to give it a new version number. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OUT = 'docs/my-closet', read = f => readFileSync(f, 'utf8');
if (process.argv[2]) {
  if (!/^\d+\.\d+\.\d+$/.test(process.argv[2])) throw new Error('a version looks like 1.2.3');
  writeFileSync('personal/version.txt', process.argv[2] + '\n');
}
const version = read('personal/version.txt').trim();
const swap = (text, from, to) => { if (text.split(from).length !== 2) throw new Error('expected exactly one: ' + from); return text.replace(from, () => to); };

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'app'), { recursive: true });
for (const f of ['link.js', 'board.js', 'tags.js', 'price.js', 'cutout.onnx', 'type.onnx', 'ort.wasm']) cpSync('studio/' + f, join(OUT, f));
for (const f of ['app.js', 'days.js', 'picture.js', 'manifest.webmanifest']) cpSync('personal/' + f, join(OUT, f));
for (const f of ['fonts', 'app.css', 'ort.mjs', 'ort-wasm-simd-threaded.mjs']) cpSync('app/' + f, join(OUT, 'app', f), { recursive: true });
cpSync('personal/icons', join(OUT, 'app/icons'), { recursive: true });
writeFileSync(join(OUT, 'vision.js'), read('studio/vision.js').replace(/^const ORT='[^']*';/m, () => "const ORT='./app/ort.mjs';"));
writeFileSync(join(OUT, 'app/platform.js'), swap(read('personal/platform.js'), '__VERSION__', version));

let page = read('personal/index.html');
page = swap(page, '<meta name="viewport" content="width=device-width,initial-scale=1">\n', read('personal/head.html'));
page = swap(page, '<main>', read('app/update.html') + '<main>');
page = swap(page, '</main>', read('personal/foot.html')); // the Settings page and the end of <main>
page = swap(page, '</nav>', '\n' + read('app/tab.html').trim());
page = swap(page, '<script type="module" src="app.js"></script>', '<script src="app/platform.js"></script>\n<script type="module" src="app.js"></script>');
writeFileSync(join(OUT, 'index.html'), page);

/* The sample closet: the pieces of the shared one, without clients, prices kept, each in a likely place, with some wear history. */
const c = JSON.parse(read('closet/closet.json')), drawer = /\btee\b|jean|sweater|rib crew|crewneck|sock|belt|watch|bracelet|cuff|sunglasses|beanie|scarf|\bties?\b|\bshorts\b/i;
const name = u => u.split('/').pop(), items = c.data.items.map(([id, d]) => [id, { ...d, sample: true, place: d.type === 'Outerwear' ? 'wardrobe' : drawer.test(d.name) ? 'dresser' : 'closet' }]);
const looks = c.data.looks.map(([id, { status, wardrobe, ...d }]) => [id, { ...d, note: /Marcus|Andrew|client|\b(he|him|his|she|her)\b/i.test(d.note || '') ? '' : d.note || '', sample: true }]);
mkdirSync(join(OUT, 'sample'));
cpSync('closet/photos', join(OUT, 'sample/photos'), { recursive: true });
const at = Date.UTC(2026, 11, 26); // a fixed day, so the same closet always builds to the same file
for (const [i, [, d]] of items.entries()) d.added = at - (i % 3 ? 40 : 130) * 864e5 - i * 6e4, d.batch = { c4: 2, c5: 3 }[items[i][0].split('-')[0]] || 1; // which update a piece arrived in
writeFileSync(join(OUT, 'sample/closet.json'), JSON.stringify({
  batch: Math.max(...items.map(([, d]) => d.batch)), items, looks, subs: c.data.subs.map(([id, d]) => [id, { ...d, sample: true }]),
  wears: [1, 2, 4, 5, 7, 9, 12, 16, 20, 25].map((back, i) => [back, looks[(i * 2) % looks.length][0]]),
  photos: Object.fromEntries(Object.entries(c.photos).map(([id, u]) => [id, 'sample/photos/' + name(u)])),
}));

const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = Object.fromEntries(walk(OUT).sort().map(f => [relative(OUT, f).replaceAll('\\', '/'), 'sha256-' + createHash('sha256').update(readFileSync(f)).digest('base64')]));
const worker = swap(read('app/sw.js'), "'wardrobe-studio-app-'", "'my-closet-app-'"), list = JSON.stringify(files, null, 2),
  build = version + '-' + createHash('sha256').update(list + worker).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'sw.js'), swap(worker, '__FILES__', list).replaceAll('__BUILD__', build));

const outside = walk(OUT).filter(f => /\.(js|css|html)$/.test(f) && /(?:src|href|url)\s*[=(]\s*["']?https?:|import\s*\(?\s*['"]https?:/i.test(read(f)));
if (outside.length) throw new Error('loads something from another site: ' + outside.join(', '));
console.log(`${OUT}/ is version ${version}, build ${build}, ${Object.keys(files).length} files`);
