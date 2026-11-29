// Builds viewer/data/star-wheel.json, the Star Wheel's compact catalog, from
// the d3-celestial data files (Olaf Frohn, BSD-3-Clause; npm d3-celestial
// 0.7.35, data/): stars.6.json, starnames.json, constellations.json,
// constellations.lines.json. Keeps only what the wheel draws: stars to
// magnitude 5.0 (J2000 right ascension and declination, magnitude, Hipparcos
// number), proper names for those stars, and the 88 constellations' names,
// label points and figure lines. Usage:
//   node scripts/build-star-catalog.js <folder with the four files>

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/build-star-catalog.js <d3-celestial data folder>');
const read = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const LIMIT = 5.0;
const r3 = (x) => Math.round(x * 1000) / 1000;
const ra360 = (lon) => r3(((lon % 360) + 360) % 360);

const stars = read('stars.6.json').features
  .filter((f) => f.properties.mag <= LIMIT)
  .map((f) => [Number(f.id), ra360(f.geometry.coordinates[0]), r3(f.geometry.coordinates[1]), Math.round(f.properties.mag * 100) / 100])
  .sort((a, b) => a[3] - b[3]);
const kept = new Set(stars.map((s) => s[0]));
const names = Object.fromEntries(Object.entries(read('starnames.json'))
  .filter(([hip, n]) => kept.has(Number(hip)) && n.name)
  .map(([hip, n]) => [hip, n.name]));
const lines = Object.fromEntries(read('constellations.lines.json').features.map((f) => [f.id, f.geometry.coordinates.map((l) => l.map(([lon, lat]) => [ra360(lon), r3(lat)]))]));
const constellations = read('constellations.json').features.map((f) => [
  f.id, f.properties.name, Number(f.properties.rank), ra360(f.geometry.coordinates[0]), r3(f.geometry.coordinates[1]), lines[f.id] ?? [],
]);

const out = {
  about: {
    source: 'd3-celestial data files (Olaf Frohn), npm d3-celestial 0.7.35: stars.6.json, starnames.json, constellations.json, constellations.lines.json',
    license: 'BSD-3-Clause; see LICENSE-d3-celestial.txt beside this file',
    frame: 'J2000 equatorial (right ascension and declination in degrees)',
    magnitudeLimit: LIMIT,
    fields: { stars: '[hip, ra, dec, mag], brightest first', names: 'hip → proper name', constellations: '[id, name, rank (1 most prominent), label ra, label dec, lines: [[[ra, dec], …], …]]' },
  },
  stars,
  names,
  constellations,
};
writeFileSync(new URL('../viewer/data/star-wheel.json', import.meta.url), JSON.stringify(out));
console.log(`${stars.length} stars, ${Object.keys(names).length} names, ${constellations.length} constellations`);
