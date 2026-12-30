/* Makes docs/cellar-book/ from this folder. `node cellar/build.mjs` after a change, or with a version like 1.1.0. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const OUT = '../docs/cellar-book', read = f => readFileSync(f, 'utf8');
if (process.argv[2]) {
  if (!/^\d+\.\d+\.\d+$/.test(process.argv[2])) throw new Error('a version looks like 1.2.3');
  writeFileSync('version.txt', process.argv[2] + '\n');
}
const version = read('version.txt').trim();
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
for (const f of ['index.html', 'app.js', 'app.css', 'device.js', 'device.css', 'map.js', 'draw.js', 'regions.js', 'styles.js', 'places.js', 'map.json', 'shapes.json', 'manifest.webmanifest', 'fonts', 'icons']) cpSync(f, join(OUT, f), { recursive: true });
writeFileSync(join(OUT, 'device.js'), read('device.js').replace('__VERSION__', version));
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = Object.fromEntries(walk(OUT).sort().map(f => [relative(OUT, f).replaceAll('\\', '/'), 'sha256-' + createHash('sha256').update(readFileSync(f)).digest('base64')]));
const worker = read('sw.js'), list = JSON.stringify(files, null, 2), build = version + '-' + createHash('sha256').update(list + worker).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'sw.js'), worker.replace('__FILES__', () => list).replaceAll('__BUILD__', build));
console.log(`docs/cellar-book/ is version ${version}, build ${build}`);
