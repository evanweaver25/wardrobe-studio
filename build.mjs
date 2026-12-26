/* Makes docs/, the folder GitHub Pages serves: the studio as it is, plus the app/ layer that installs it and runs it offline.
   Run `node build.mjs` after any change, or `node build.mjs 1.2.0` to give it a new version number. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const OUT = 'docs', read = f => readFileSync(f, 'utf8');
if (process.argv[2]) {
  if (!/^\d+\.\d+\.\d+$/.test(process.argv[2])) throw new Error('a version looks like 1.2.3');
  writeFileSync('app/version.txt', process.argv[2] + '\n');
}
const version = read('app/version.txt').trim();
function swap(text, from, to) {
  if (text.split(from).length !== 2) throw new Error('expected exactly one: ' + from);
  return text.replace(from, () => to);
}

mkdirSync(OUT, { recursive: true });
const APART = ['my-closet', 'my-collection']; // the two personal apps, built by personal/build.mjs and collection/build.mjs. They are not part of this one
for (const f of readdirSync(OUT)) if (!APART.includes(f)) rmSync(join(OUT, f), { recursive: true, force: true });
cpSync('studio', OUT, { recursive: true });
cpSync('app', join(OUT, 'app'), { recursive: true });
cpSync('closet', join(OUT, 'closet'), { recursive: true });
cpSync('app/manifest.webmanifest', join(OUT, 'manifest.webmanifest')); // beside the page: its addresses are read from where it is
for (const f of ['sw.js', 'version.txt', 'manifest.webmanifest', 'head.html', 'foot.html', 'tab.html', 'update.html']) rmSync(join(OUT, 'app', f));

/* The page: no outside fonts, no claude.ai tags, and the app's own head, footer and script. */
let page = read('studio/index.html').split('\n').filter(l => !/fonts\.(googleapis|gstatic)\.com|name="claude:/.test(l)).join('\n');
page = swap(page, '<meta name="viewport" content="width=device-width,initial-scale=1">\n', read('app/head.html'));
page = swap(page, '<main>', read('app/update.html') + '<main>');
page = swap(page, '</main>', read('app/foot.html')); // the Settings page, which only this version has, and the end of <main>
page = swap(page, '</nav>', '\n' + read('app/tab.html').trim());
page = swap(page, '<script type="module" src="app.js"></script>', '<script src="app/platform.js"></script>\n<script type="module" src="app.js"></script>');
writeFileSync(join(OUT, 'index.html'), page);
writeFileSync(join(OUT, 'app/platform.js'), swap(read('app/platform.js'), '__VERSION__', version));
writeFileSync(join(OUT, 'vision.js'), read('studio/vision.js').replace(/^const ORT='[^']*';/m, () => "const ORT='./app/ort.mjs';"));

/* The offline worker, last: it lists everything else. */
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = Object.fromEntries(walk(OUT).filter(f => !APART.some(a => relative(OUT, f).startsWith(a))).sort().map(f => [relative(OUT, f).replaceAll('\\', '/'), 'sha256-' + createHash('sha256').update(readFileSync(f)).digest('base64')]));
const worker = read('app/sw.js'), list = JSON.stringify(files, null, 2),
  build = version + '-' + createHash('sha256').update(list + worker).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'sw.js'), swap(worker, '__FILES__', list).replaceAll('__BUILD__', build));
writeFileSync(join(OUT, '.nojekyll'), ''); // GitHub Pages: serve the files exactly as they are

const outside = walk(OUT).filter(f => /\.(js|css|html)$/.test(f) && /(?:src|href|url)\s*[=(]\s*["']?https?:|import\s*\(?\s*['"]https?:/i.test(read(f)));
if (outside.length) throw new Error('loads something from another site: ' + outside.join(', '));
console.log(`docs/ is version ${version}, build ${build}, ${Object.keys(files).length} files`);
