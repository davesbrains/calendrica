// The naming lens on the planet faces: the same face labelled as science
// names it, as the settlers name it, or as the indigenous people reckon it
// (docs/planet-backstories.md). The science name stays as a caption under the
// other two. The choice is remembered per viewer.

export const LENSES = [['science', 'Science'], ['settlers', 'Settlers'], ['indigenous', 'Indigenous']];

let current = 'science';
try { current = localStorage.getItem('planetLens') ?? 'science'; } catch { /* default */ }
if (!LENSES.some(([id]) => id === current)) current = 'science';

export const getLens = () => current;
export function setLens(id) {
  current = id;
  try { localStorage.setItem('planetLens', id); } catch { /* not persisted */ }
}

/** A name in both forms: `s` for the script lettering (A–Z, digits, spaces), `en` for English. */
const n = (s, en) => ({ s, en: en ?? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) });

/**
 * Names per planet and lens. Science names are the face's existing labels;
 * planets without an entry show no lens bar yet.
 */
export const NAMES = {
  mercury: {
    science: {
      cycle: n('SOLAR CYCLE', 'Solar cycle'),
      rings: [n('ORBIT 1', 'Orbit 1'), n('ORBIT 2', 'Orbit 2')],
      marks: { MIDNIGHT: n('MIDNIGHT'), DAWN: n('DAWN'), NOON: n('NOON'), DUSK: n('DUSK') },
      parts: { 'before dawn': n('BEFORE DAWN'), morning: n('MORNING'), afternoon: n('AFTERNOON'), evening: n('EVENING') },
      peri: n('PERIHELION'),
      aph: n('APHELION'),
    },
    settlers: {
      people: 'the Dawnwalkers',
      cycle: n('WALK', 'Walk'),
      rings: [n('CALORIS BURN', 'Caloris Burn'), n('PRIME BURN', 'Prime Burn')],
      marks: { MIDNIGHT: n('DEEP SHADE'), DAWN: n('SHADES END', 'Shade’s End'), NOON: n('HIGH BURN'), DUSK: n('SHADES RETURN', 'Shade’s Return') },
      parts: { 'before dawn': n('DEEP SHADE'), morning: n('THE CLIMB'), afternoon: n('THE DESCENT'), evening: n('FIRST SHADE') },
      peri: n('HOT NOON'),
      aph: n('LONG SHADE'),
      ringNotes: [
        'perihelion noon falls on the 180° hot pole, beside the Caloris basin; the Dawnwalkers keep to the far side',
        'perihelion noon falls on the prime-meridian hot pole',
      ],
      cycleNote: 'one Walk: the terminator circles the planet in one solar day, and the rail habitats circle with it',
      holidays: {
        peri: 'Hot Noon: the hardest day of the cycle, a fast day kept in shade. Near it, at some longitudes, the Double Dawn',
        aph: 'Long Shade: the coldest, stillest point; the season for repairs and weddings',
      },
    },
    indigenous: {
      people: 'the Underfrost',
      cycle: n('PULSE', 'Pulse'),
      rings: [n('IN BREATH', 'In-breath'), n('OUT BREATH', 'Out-breath')],
      marks: { MIDNIGHT: n('STILL'), DAWN: n('WARM COMING', 'Warm-coming'), NOON: n('FULL WARM', 'Full warm'), DUSK: n('WARM GOING', 'Warm-going') },
      parts: { 'before dawn': n('STILLNESS'), morning: n('WARM COMING', 'Warm-coming'), afternoon: n('FULLNESS'), evening: n('WARM GOING', 'Warm-going') },
      peri: n('THE ARRIVAL'),
      aph: n('THE DEEP COLD'),
      lag: 21, // days for the heat to soak down to the ice: a story value, not a measurement
      ringNotes: ['the first half of the heat pulse, felt in the ice', 'the second half of the heat pulse'],
      cycleNote: 'one Pulse: the 176-day heat cycle, felt weeks late through the rock',
      holidays: {
        peri: 'The Arrival: the warmth of Hot Noon reaching the crater ice, about three weeks after the surface noon',
        aph: 'The Deep Cold: the cold of aphelion reaching the ice',
      },
    },
  },
};

export const lensNames = (planet, lens = current) => NAMES[planet]?.[lens] ?? NAMES[planet]?.science;
export const hasLens = (planet) => Boolean(NAMES[planet]);

/** The Science · Settlers · Indigenous control above a planet face. */
export function lensBar(wrap, planet, onChange) {
  let bar = wrap.select('.lens-bar');
  if (!hasLens(planet)) { bar.remove(); return; }
  if (bar.empty()) bar = wrap.insert('div', ':first-child').attr('class', 'lens-bar').attr('role', 'group').attr('aria-label', 'Names on the face');
  bar.selectAll('*').remove();
  bar.append('span').attr('class', 'lens-label').text('Names:');
  for (const [id, label] of LENSES) {
    const people = NAMES[planet][id]?.people;
    bar.append('button').attr('type', 'button').attr('class', 'lens-btn').attr('aria-pressed', String(id === current))
      .attr('title', people ? `As ${people} name it` : 'As astronomy names it')
      .text(people && id !== 'science' ? `${label} · ${people.replace(/^the /, '')}` : label)
      .on('click', () => { if (id !== current) { setLens(id); onChange(); } });
  }
}
