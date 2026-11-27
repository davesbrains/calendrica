#!/usr/bin/env node
// Import the Norse rune packs for the Pagan calendar: Younger Futhark (long
// branch), the three extra calendar signs for Golden Numbers 17–19, in three
// inks (#002663 light, #006FCF dark, white). Each rune is cropped to its ink
// horizontally and keeps its full height, so runes share a common height, then
// scaled to 160 px high. The manifest is keyed by character.
//
//   node scripts/import-runes.js

import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKS = { light: 'glyphs/norse-rune-glyphs-002663', dark: 'glyphs/norse-rune-glyphs-006fcf', white: 'glyphs/norse-rune-glyphs-white' };
const OUT = join(ROOT, 'viewer', 'img', 'runes');
const SETS = new Set(['younger-long-branch', 'calendar-signs']);

const manifest = JSON.parse(await readFile(join(ROOT, PACKS.light, 'manifest.json'), 'utf8'));
const list = Object.values(manifest).find(Array.isArray);
await rm(OUT, { recursive: true, force: true });
const runes = {};
for (const g of list.filter((x) => SETS.has(x.set))) {
  const file = `${g.set}-${g.png.split('/').pop()}`;
  for (const [ink, pack] of Object.entries(PACKS)) {
    await mkdir(join(OUT, ink), { recursive: true });
    const src = join(ROOT, pack, g.png);
    const [w, , x] = execFileSync('magick', [src, '-format', '%@', 'info:']).toString().match(/\d+/g).map(Number);
    const left = Math.max(0, x - 40);
    const width = Math.min(1024 - left, w + 80);
    execFileSync('magick', [src, '-crop', `${width}x1024+${left}+0`, '+repage', '-resize', 'x160', '-strip', join(OUT, ink, file)]);
  }
  const [w, h] = execFileSync('magick', [join(OUT, 'light', file), '-format', '%w %h', 'info:']).toString().split(' ').map(Number);
  runes[g.character] = { file, aspect: +(w / h).toFixed(4), set: g.set, name: g.unicode_name ?? g.label, value: g.transliteration ?? g.label };
}
await copyFile(join(ROOT, PACKS.light, 'OFL.txt'), join(OUT, 'OFL.txt'));
await writeFile(join(OUT, 'manifest.json'), `${JSON.stringify({
  about: 'Norse runes for the Pagan calendar, imported by scripts/import-runes.js from the norse-rune-glyphs packs (rendered from Noto Sans Runic, SIL Open Font License 1.1, see OFL.txt). Younger Futhark (long branch) and the calendar signs for Golden Numbers 17–19; cropped to the ink horizontally, 160 px high.',
  runes,
}, null, 2)}\n`);
console.log(`Imported ${Object.keys(runes).length} runes`);
