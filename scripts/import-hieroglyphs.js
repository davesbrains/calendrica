#!/usr/bin/env node
// Import the Egyptian hieroglyph packs into the viewer: navy #002663 ink for
// the light theme, blue #006FCF for the dark theme, on transparent
// backgrounds. Only the signs the Egyptian dates use are copied. Each
// 1024 × 1024 PNG (one em of the font) is cropped to its ink and scaled by
// 1/4 with ImageMagick, so signs keep their relative sizes. The manifest,
// keyed by character, records each sign's ink box in ems for the quadrat
// layout in viewer/egypt.js. The font's licence is copied alongside.
//
//   node scripts/import-hieroglyphs.js [lightPackDir] [darkPackDir]

import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EGYPTIAN_SEASONS, EGYPTIAN_DATE_SIGNS, hieroglyphicNumeral, egyptianQuadrats } from '../src/calendars/egyptian.js';

/** Every sign used by the quadrat layouts of all dates. */
function quadratSigns() {
  const out = new Set();
  const walk = (t) => (typeof t === 'string' ? out.add(t) : t.c ? out.add(t.c) : (t.h ?? t.v).forEach(walk));
  for (let month = 1; month <= 12; month += 1) for (let day = 1; day <= 30; day += 1) egyptianQuadrats({ month, day }).forEach((q) => walk(q.tree));
  return out;
}

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKS = {
  light: resolve(process.argv[2] ?? join(ROOT, 'glyphs', 'egyptian-hieroglyphs-002663')),
  dark: resolve(process.argv[3] ?? join(ROOT, 'glyphs', 'egyptian-hieroglyphs-006fcf')),
};
const OUT = join(ROOT, 'viewer', 'img', 'egypt');
const SCALE = 0.25;

// Every sign used in dates: the season groups, month and day, numerals 1–99.
const groups = [
  ...EGYPTIAN_SEASONS.map((s) => s.glyph),
  ...Object.values(EGYPTIAN_DATE_SIGNS),
  ...Array.from({ length: 99 }, (_, i) => hieroglyphicNumeral(i + 1)).flat(),
];
const wanted = new Set(groups.flatMap((g) => [...g.text]));
for (const ch of quadratSigns()) wanted.add(ch);

const packManifest = JSON.parse(await readFile(join(PACKS.light, 'manifest.json'), 'utf8'));
const byChar = new Map(packManifest.signs.map((s) => [s.character, s]));

await rm(join(OUT, 'light'), { recursive: true, force: true });
await rm(join(OUT, 'dark'), { recursive: true, force: true });
const signs = {};
for (const ch of wanted) {
  const entry = byChar.get(ch);
  if (!entry) throw new Error(`Sign ${ch} (U+${ch.codePointAt(0).toString(16)}) is not in the pack`);
  const file = entry.png.replace(/^png\//, '');
  const out = {};
  for (const [ink, dir] of Object.entries(PACKS)) {
    await mkdir(join(OUT, ink), { recursive: true });
    const src = join(dir, entry.png);
    // Ink bounding box WxH+X+Y, padded slightly; sizes recorded in ems.
    const [w, h, x, y] = execFileSync('magick', [src, '-format', '%@', 'info:']).toString().match(/\d+/g).map(Number);
    const pad = 8;
    const left = Math.max(0, x - pad);
    const top = Math.max(0, y - pad);
    const width = Math.min(1024 - left, w + 2 * pad);
    const height = Math.min(1024 - top, h + 2 * pad);
    execFileSync('magick', [src, '-crop', `${width}x${height}+${left}+${top}`, '+repage', '-resize', `${SCALE * 100}%`, '-strip', join(OUT, ink, file)]);
    out[ink] = `${ink}/${file}`;
    if (ink === 'light') Object.assign(out, { w: +(width / 1024).toFixed(4), h: +(height / 1024).toFixed(4) });
  }
  signs[ch] = { codepoint: entry.codepoint, gardiner: entry.gardiner, ...out };
}

await copyFile(join(PACKS.light, 'OFL.txt'), join(OUT, 'OFL.txt'));
await writeFile(join(OUT, 'manifest.json'), `${JSON.stringify({
  about: 'Egyptian hieroglyphs for the viewer’s dates, imported by scripts/import-hieroglyphs.js. Rendered from Noto Sans Egyptian Hieroglyphs 2.002 (SIL Open Font License 1.1, see OFL.txt); cropped to the ink and scaled by 1/4; w and h are the ink box in ems. Keys are characters; a sign missing here is drawn with the web font.',
  font: packManifest.font,
  source: packManifest.source,
  signs,
}, null, 2)}\n`);
console.log(`Imported ${Object.keys(signs).length} signs into ${OUT}`);
