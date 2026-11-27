#!/usr/bin/env node
// Import the Aurebesh and Mandalorian glyph packs for the planetary calendars:
// letters A–Z, digits 0–9 and a little punctuation, in three inks (#002663 for
// light themes, #006FCF for dark, white for lettering on coloured faces).
// The packs scale each glyph to fill its 1024-px box, so wide letters come
// out short; here each glyph is cropped to its ink and scaled to a common
// height (as in the fonts, where letters share a cap height), keeping its
// shape. A manifest records each glyph's aspect ratio for layout.
//
//   node scripts/import-scripts.js

import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKS = { light: 'glyphs/star-wars-script-glyphs-002663', dark: 'glyphs/star-wars-script-glyphs-006fcf', white: 'glyphs/star-wars-script-glyphs-white' };
const OUT = join(ROOT, 'viewer', 'img', 'scripts');
const HEIGHT = 160;
const WANTED = new Set([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']); // separators are drawn by the viewer

const manifest = JSON.parse(await readFile(join(ROOT, PACKS.light, 'manifest.json'), 'utf8'));
await rm(OUT, { recursive: true, force: true });
const out = { aurebesh: {}, mandalorian: {} };
for (const g of manifest.glyphs) {
  if (g.variant !== 'regular' || !WANTED.has(g.input)) continue;
  const file = g.png.split('/').pop();
  for (const [ink, pack] of Object.entries(PACKS)) {
    const dir = join(OUT, ink, g.script);
    await mkdir(dir, { recursive: true });
    const src = join(ROOT, pack, g.png);
    execFileSync('magick', [src, '-trim', '+repage', '-bordercolor', 'none', '-border', '6', '-resize', `x${HEIGHT}`, '-strip', join(dir, file)]);
  }
  const [w, h] = execFileSync('magick', [join(OUT, 'light', g.script, file), '-format', '%w %h', 'info:']).toString().split(' ').map(Number);
  out[g.script][g.input] = { file, aspect: +(w / h).toFixed(4) };
}
await copyFile(join(ROOT, PACKS.light, 'README.md'), join(OUT, 'README-source.md'));
await writeFile(join(OUT, 'manifest.json'), `${JSON.stringify({
  about: 'Aurebesh and Mandalorian glyphs for the planetary calendars, imported by scripts/import-scripts.js from the star-wars-script-glyphs packs (fan fonts by AurekFonts, CC0: Aurebesh AF Canon, Mando AF). Each glyph is cropped to its ink and scaled to a common height; aspect = width / height. Inks: light #002663, dark #006FCF, white.',
  source: { aurebesh: 'https://aurekfonts.github.io/?font=AurebeshAF', mandalorian: 'https://aurekfonts.github.io/?font=MandoAF', license: 'CC0 1.0' },
  height: HEIGHT,
  scripts: out,
}, null, 2)}\n`);
console.log(`Imported ${Object.keys(out.aurebesh).length} Aurebesh and ${Object.keys(out.mandalorian).length} Mandalorian glyphs`);
