#!/usr/bin/env node
// Import the Maya glyph packs into the viewer: navy #002663 ink for the light
// theme and blue #006FCF ink for the dark theme, both on transparent
// backgrounds. Each 1024 × 1024 PNG is scaled to 256 × 256 (macOS `sips`,
// alpha preserved), every set is renumbered 01…NN (the packs number Haab'
// from 00), and a manifest is written for the credits page.
//
//   node scripts/import-glyphs.js [lightPackDir] [darkPackDir]

import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKS = {
  light: resolve(process.argv[2] ?? join(ROOT, 'glyphs', 'maya-calendar-glyphs-002663')),
  dark: resolve(process.argv[3] ?? join(ROOT, 'glyphs', 'maya-calendar-glyphs-006fcf')),
};
const OUT = join(ROOT, 'viewer', 'img', 'maya');
const SIZE = 256;

const manifests = {};
for (const [ink, dir] of Object.entries(PACKS)) {
  manifests[ink] = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
}
if (!manifests.light.every((e, i) => e.source === manifests.dark[i]?.source)) {
  throw new Error('The light and dark packs list different glyphs');
}

await rm(OUT, { recursive: true, force: true });
const entries = [];
manifests.light.forEach((item, i) => {
  const number = item.group === 'haab' ? item.index + 1 : item.index; // 1-based everywhere
  const name = `${item.group}/${String(number).padStart(2, '0')}.png`;
  for (const [ink, dir] of Object.entries(PACKS)) {
    const src = manifests[ink][i];
    execFileSync('mkdir', ['-p', join(OUT, ink, item.group)]);
    execFileSync('sips', ['-Z', String(SIZE), join(dir, src.png), '--out', join(OUT, ink, name)], { stdio: 'ignore' });
  }
  entries.push({
    group: item.group,
    number,
    label: item.label,
    file: name, // under light/ and dark/
    source: item.source,
    author: item.author ?? null,
    licenses: item.licenses ?? [],
    licenseUrls: item.license_urls ?? [],
    changes: [manifests.light[i].changes, manifests.dark[i].changes].filter(Boolean).join(' / '),
  });
});

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'manifest.json'), `${JSON.stringify(entries, null, 2)}\n`);
const groups = [...new Set(entries.map((e) => e.group))];
console.log(`Imported ${entries.length} glyphs × 2 inks at ${SIZE}px into viewer/img/maya/{light,dark}: ${groups.map((g) => `${g} ${entries.filter((e) => e.group === g).length}`).join(', ')}`);
