// The planets' own scripts (Planetary Script Kit: viewer/fonts/planetary/):
// fourteen faces, one for each people, settler and indigenous, of each planet.
// The script follows the lens: the Science and Settlers lenses use the
// settlers' script, the Indigenous lens the native people's.
//   · Alphabets spell the English directly (A–Z, digits).
//   · Syllabaries spell it syllable by syllable, as katakana spells foreign
//     words: consonants the script lacks become their nearest neighbours, and a
//     consonant with no vowel after it takes an echo vowel (u, or o).
//   · Pictographic peoples write a sign for each word or phrase that has one,
//     and borrow the settlers' script for the rest, as a run of its own (a
//     face is never applied to a mixed-script string).
// Every face has its own digits on 0–9.

let map = null;
export const nativeReady = fetch(new URL('./fonts/planetary/glyph-map.json', import.meta.url))
  .then((r) => (r.ok ? r.json() : null))
  .then((m) => { map = m; })
  .catch(() => {});

const SCRIPT = {
  mercury: { settlers: 'hinge-alphabet', indigenous: 'boundary-signs' },
  venus: { settlers: 'drift-hand', indigenous: 'layer-signs' },
  mars: { settlers: 'gate-script', indigenous: 'pressure-marks' },
  jupiter: { settlers: 'transit-alphabet', indigenous: 'wake-signs' },
  saturn: { settlers: 'ring-syllabary', indigenous: 'edge-signs' },
  uranus: { settlers: 'panel-alphabet', indigenous: 'route-stacks' },
  neptune: { settlers: 'harbor-hand', indigenous: 'echo-syllabary' },
};

/** Our names for things, in the signs of each pictographic people (English phrase → sign). */
const ALIASES = {
  'boundary-signs': { 'deep cold': 'sun-hidden', stirring: 'second-dawn', warming: 'first-light', glow: 'sun-high', cooling: 'last-light', 'hot noon': 'sun-high', pulse: 'cycle', beat: 'cycle', dawn: 'first-light', dusk: 'last-light', noon: 'sun-high', midnight: 'sun-hidden', night: 'sun-hidden', day: 'sun-high', orbit: 'complete-cycle', year: 'complete-cycle', halt: 'halt' },
  'layer-signs': { open: 'station-dawn', bask: 'clear', fold: 'station-dusk', dream: 'hold-watch', turn: 'circuit-begins', shimmer: 'station-dawn', westrise: 'station-dawn', visitor: 'above-cloud', 'the visitor': 'above-cloud', cloud: 'cloud-heavy', clouds: 'cloud-heavy', wind: 'wind-shear', winds: 'wind-shear', drift: 'drift', day: 'station-dawn', night: 'station-dusk', orbit: 'circuit-ends', year: 'circuit-ends' },
  'pressure-marks': { 'deep exhale': 'deep-exhale', 'full breath': 'deep-inhale', 'lesser exhale': 'shallow-inhale', 'lesser fullness': 'pressure-high', 'long exhale': 'pressure-fall', 'great inhale': 'deep-inhale', 'great exhale': 'pressure-fall', 'lesser inhale': 'pressure-rise', breath: 'recurring-breath', inhale: 'pressure-rise', exhale: 'pressure-fall', hush: 'held-breath', swell: 'pressure-rise', crest: 'pressure-high', ebb: 'pressure-fall', still: 'pressure-steady', seep: 'inlet', spill: 'outlet', settle: 'slow-release', pool: 'sealed-pocket', calm: 'pressure-steady', front: 'pressure-variable', tide: 'recurring-breath', year: 'recurring-breath', begins: 'breath-begins', ends: 'breath-ends' },
  'wake-signs': { squeeze: 'shadow-crossing', shadow: 'shadow-crossing', tide: 'wake-forming', tides: 'wake-forming', watch: 'watch-begins', 'long watch': 'long-watch', year: 'long-watch', orbit: 'long-watch', day: 'short-watch' },
  'edge-signs': { 'thin day': 'edge-on', rings: 'rings-wide', 'rings open': 'rings-opening', 'rings close': 'rings-closing', 'long rains': 'equinox-passed', equinox: 'equinox-approaches', year: 'cycle-complete', orbit: 'cycle-complete', season: 'station-hold', station: 'station-hold' },
  'route-stacks': { turning: 'transition-panel', 'the turning': 'transition-panel', spring: 'spring-panel', summer: 'summer-panel', autumn: 'autumn-panel', winter: 'winter-panel', dawn: 'first-brightness', light: 'full-light', dark: 'deep-dark', dusk: 'fading-light', 'long day': 'full-light', 'long night': 'deep-dark', year: 'generational-return', orbit: 'generational-return', panel: 'transition-panel', stay: 'long-stay' },
};

/**
 * Each face's ink, measured at 100 px: the top of its glyphs above the
 * baseline, and the bottom (negative: the glyphs sit above the baseline).
 * Lettering is sized so the ink, not the em box, matches the label height.
 */
const INK = {
  'hinge-alphabet': [75, -8], 'boundary-signs': [56, -22], 'drift-hand': [61, -19], 'layer-signs': [69, -23],
  'gate-script': [68, -27], 'pressure-marks': [68, -13], 'transit-alphabet': [69, -22], 'wake-signs': [65, -28],
  'ring-syllabary': [59, -23], 'edge-signs': [63, -14], 'panel-alphabet': [71, -12], 'route-stacks': [63, -15],
  'harbor-hand': [67, -15], 'echo-syllabary': [56, -27],
};
/** For a run in a face: the font size giving ink of height h, and where its baseline sits below the top of the ink. */
export function inkFit(family, h) {
  const slug = map?.scripts.find((x) => x.family === family)?.slug;
  const [top, bottom] = INK[slug] ?? [70, 0];
  const size = (h * 100) / (top + bottom);
  return { size, baseline: (top * size) / 100 };
}

let current = null; // { slug, settlers }
export function setNativeScript(planet, lens) {
  const s = SCRIPT[planet];
  current = s ? { slug: lens === 'indigenous' ? s.indigenous : s.settlers, settlers: s.settlers } : null;
}
export const nativeActive = () => Boolean(current && map);

const info = (slug) => map?.scripts.find((s) => s.slug === slug);
export const familyOf = (slug) => info(slug)?.family ?? 'sans-serif';
const chr = (u) => String.fromCodePoint(parseInt(u.slice(2), 16));

// Consonants a syllabary may lack, and what to write instead, in order of preference.
const NEAR = { b: ['b', 'p'], d: ['d', 't'], g: ['g', 'k'], z: ['z', 's'], sh: ['sh', 's'], f: ['h', 'p'], v: ['b', 'w', 'p'], j: ['y'], c: ['k'], q: ['k'], x: ['k'] };

/** An English word, lower-case, respelt for syllabic writing. */
function respell(word) {
  return word.toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f').replace(/th/g, 't').replace(/ch/g, 'sh').replace(/ck/g, 'k').replace(/qu/g, 'kw').replace(/x/g, 'ks')
    .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
    .replace(/([bcdfghjklmnpqrstvwxz])\1/g, '$1')
    .replace(/y(?![aeiou])/g, 'i');
}

/** Spell a word in a syllabary's signs, by longest match on its romanization. */
function syllabify(word, slug) {
  const m = info(slug).mapping;
  const sylls = Object.keys(m).filter((k) => !k.includes('-') && /^[a-z]+$/.test(k));
  const has = (k) => sylls.includes(k);
  const cons = (c) => (NEAR[c] ?? [c]).find((x) => sylls.some((s) => s.startsWith(x) && s.length > x.length)) ?? 'h';
  const s = respell(word);
  const out = [];
  let i = 0;
  while (i < s.length) {
    // Longest romanized syllable that matches here (ta, ren, sha…).
    const hit = [4, 3, 2, 1].map((n) => s.slice(i, i + n)).find((k) => k.length && has(k) && (k.length > 1 || 'aeiou'.includes(k)));
    if (hit && !(hit.length === 3 && 'aeiou'.includes(s[i + 3] ?? ''))) { out.push(m[hit]); i += hit.length; continue; }
    const two = s.slice(i, i + 2);
    const c = two === 'sh' ? 'sh' : s[i];
    const v = s[i + c.length];
    const k = cons(c);
    if (v && 'aeiou'.includes(v)) {
      const syl = `${k}${v}`;
      if (has(syl)) { out.push(m[syl]); i += c.length + 1; continue; }
    }
    if ('aeiou'.includes(c)) { out.push(m[c]); i += 1; continue; }
    // A consonant with no vowel after it takes an echo vowel.
    const echo = [`${k}u`, `${k}o`, `${k}a`].find(has);
    if (echo) out.push(m[echo]);
    i += c.length;
  }
  return out.map(chr).join('');
}

/** Text in one face: letters for an alphabet, syllables for a syllabary (digits pass through). */
function spellIn(text, slug) {
  const s = info(slug);
  if (s.alphabet) return text.toUpperCase();
  return text.split(/(\s+|[0-9]+|[·:–\-/.,])/).map((w) => (/^[A-Za-z]+$/.test(w) ? syllabify(w, slug) : w)).join('');
}

/**
 * Runs of text, each in one face: [{ text, family }]. Pictographic peoples
 * write signs where they have them and the settlers' script for the rest.
 */
export function nativeRuns(text) {
  if (!nativeActive()) return null;
  const { slug, settlers } = current;
  const s = info(slug);
  if (!s) return null;
  if (s.kind !== 'Pictograms') return [{ text: spellIn(String(text), slug), family: s.family }];
  const words = String(text).toLowerCase().split(/\s+/).filter(Boolean);
  const dict = { ...Object.fromEntries(Object.keys(s.mapping).map((k) => [k.replace(/-/g, ' '), k])), ...(ALIASES[slug] ?? {}) };
  const runs = [];
  const push = (t, family) => {
    const last = runs[runs.length - 1];
    if (last && last.family === family) last.text += ` ${t}`;
    else runs.push({ text: t, family });
  };
  for (let i = 0; i < words.length;) {
    let matched = false;
    for (let n = Math.min(3, words.length - i); n >= 1 && !matched; n -= 1) {
      const phrase = words.slice(i, i + n).join(' ').replace(/[^a-z ]/g, '');
      if (dict[phrase] && s.mapping[dict[phrase]]) { push(chr(s.mapping[dict[phrase]]), s.family); i += n; matched = true; }
    }
    if (matched) continue;
    const w = words[i];
    if (/^[0-9.:]+$/.test(w)) push(w, s.family);
    else if (/^[·:–\-/]$/.test(w)) push(w, runs[runs.length - 1]?.family ?? s.family);
    else push(spellIn(w, settlers), info(settlers).family);
    i += 1;
  }
  return runs;
}
