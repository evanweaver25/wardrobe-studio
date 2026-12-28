/* Makes closet/, the closet everyone with the link sees, from a backup file: node share.mjs "Wardrobe backup.json"
   This repo is public, so real clients lose their name, sizes, budget and brief here. Only clients marked "(example)" keep them.
   The cart, invoice details and client addresses are never shared. */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ME, isOld, toClients } from './studio/clients.js';

const b = JSON.parse(readFileSync(process.argv[2], 'utf8')), OUT = join(dirname(fileURLToPath(import.meta.url)), 'closet');
if (b.app !== 'wardrobe-studio') throw new Error('not a Wardrobe studio backup');
const pub = w => /\(example\)$/.test(w.client || '') ? w : { ...w, client: '', brief: '', budget: null, sizes: { top: '', bottom: '', shoe: '' } };
if (isOld(b.data)) Object.assign(b.data, toClients(b.data));
const example = new Set(b.data.wardrobes.filter(([, w]) => /\(example\)$/.test(w.client || '')).map(([id]) => id));   // only their packing lists are shared
const trips = (b.data.trips || []).filter(([, t]) => example.has(t.client)), listed = new Set(trips.map(([id]) => id));
const data = { items: b.data.items, subs: b.data.subs || [], wardrobes: b.data.wardrobes.map(([id, w]) => [id, w.self ? { ...w, client: 'Me', brief: '', sizes: { top: '', bottom: '', shoe: '' }, pieces: [], projects: [] } : pub(w)]),
  looks: b.data.looks.filter(([, l]) => l.wardrobe != ME).map(([id, l]) => [id, l.trip && !listed.has(l.trip) ? { ...l, trip: '' } : l]), trips };
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'photos'), { recursive: true });
const photos = {};
for (const [, it] of data.items) {
  const m = /^data:image\/(png|jpeg|webp);base64,(.*)$/.exec(b.photos[it.photo] || '');
  if (!m) throw new Error('no photo for ' + it.name);
  photos[it.photo] = `closet/photos/${it.photo}.${m[1]}`;
  writeFileSync(join(OUT, 'photos', `${it.photo}.${m[1]}`), Buffer.from(m[2], 'base64'));
}
const text = JSON.stringify({ data, photos }), rev = createHash('sha256').update(text).digest('hex').slice(0, 12);
writeFileSync(join(OUT, 'closet.json'), JSON.stringify({ rev, data, photos }, null, 1));
const names = b.data.wardrobes.map(([, w]) => w.client).filter(c => c && !/\(example\)$/.test(c));
const open = JSON.stringify(data); for (const n of names) if (new RegExp(`\\b${n.replace(/[^\w ]/g, '.')}\\b`, 'i').test(open)) console.warn(`Check this: "${n}" still appears in the shared closet`);
console.log(`closet/ has ${data.items.length} pieces, ${data.subs.length} collections, ${data.wardrobes.length - 1} clients, ${data.looks.length} looks, revision ${rev}`);
