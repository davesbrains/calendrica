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

const months = (list) => list.map((x) => (Array.isArray(x) ? n(...x) : n(x)));

Object.assign(NAMES, {
  venus: {
    science: { orbit: n('ORBIT'), year: n('YEAR'), light: n('LIGHT'), dark: n('DARK'), west: n('SUN RISES WEST'), day: n('DAY'), night: n('NIGHT') },
    settlers: {
      people: 'the Cloudborne',
      orbit: n('THE ROUND'), year: n('YEAR'), light: n('DRIFT DAY'), dark: n('DRIFT NIGHT'), west: n('WESTRISE'), day: n('DRIFT DAY'), night: n('DRIFT NIGHT'),
      notes: {
        orbit: 'the orbit, cut into the five Doors (the Cloudborne’s months) at the five points where Earth passes closest, one every 584 days; joined up over eight years they draw a five-pointed star',
        light: 'the station’s ~4-day drift around the planet; Westrise is the moment it carries the station back into sunlight',
      },
      holidays: { west: 'Westrise: the station drifts back into sunlight — kept every ~4 days, like a weekend', align: 'The Pentagram: Earth and Venus align' },
    },
    indigenous: {
      people: 'the Veil',
      orbit: n('THE LONG TURN'), year: n('TURN'), light: n('OPEN'), dark: n('FOLDED'), west: n('THE SHIMMER'), day: n('OPEN'), night: n('FOLDED'),
      notes: {
        orbit: 'the orbit, cut into the Five Embraces (the Veil’s months: Aru, Ilo, Sela, Vey, Nima) at the five points where the Visitor, Earth, comes closest',
        light: 'the Veil colonies open to the light and fold in the dark; the shimmer at dawn is the brightening the stations first set their clocks by',
      },
      holidays: { west: 'The Shimmer: the colonies brighten to catch the returning sun', align: 'The Visitor returns: Earth at its closest' },
    },
  },
  mars: {
    science: { months: null, peri: n('PERIHELION'), aph: n('APHELION') },
    settlers: {
      people: 'the Gatekeepers',
      months: months(['THAW', 'SOWING', 'GREENING', 'HIGH SUN', 'LONG LIGHT', 'REAPING', 'DUSTFALL', 'SEALED', 'BURNING', 'LONG NIGHT', 'DEEP DUST', 'CLEAR SKY']),
      peri: n('SOUTHERN BURN'), aph: n('FAR POINT'),
      // The five sols of the Deimos week, named for the moon's nominal course: rising, high, setting, then two sols below the horizon.
      deimosDays: months([['RISESOL', 'Risesol'], ['HIGHSOL', 'Highsol'], ['SETSOL', 'Setsol'], ['DARKSOL', 'Darksol'], ['WATCHSOL', 'Watchsol']]),
      holidays: [
        [0, 'First Light: the New Year, at the northern spring equinox'],
        [180, 'Stormclose: the dust season opens; domes sealed, seed counted, grudges settled'],
        [251, 'The Southern Burn: perihelion (Lₛ 251°), late southern spring, when the sun burns fiercest just before southern summer begins at Lₛ 270°; the north keeps it in mourning'],
        [330, 'Clear Sky: the dust season ends; the most joyful festival'],
      ],
    },
    indigenous: {
      people: 'the Deep Brine',
      months: null,
      peri: n('PERIHELION'), aph: n('APHELION'),
      breaths: [[60, n('LESSER FULLNESS', 'Lesser Fullness')], [150, n('DEEP EXHALE', 'Deep Exhale')], [250, n('FULL BREATH', 'Full Breath')], [345, n('LESSER EXHALE', 'Lesser Exhale')]],
      holidays: [
        [60, 'The Lesser Fullness: the smaller swell of the air, as the north cap gives up its frost'],
        [150, 'The Deep Exhale: the thinnest air of the year, when the south cap is largest — the Deep Brine’s holiest day'],
        [250, 'The Full Breath: the air at its thickest'],
        [345, 'The Lesser Exhale: the north cap freezes and the air thins again'],
      ],
    },
  },
  jupiter: {
    science: { year: n('JOVIAN YEAR'), moons: months(['IO', 'EUROPA', 'GANYMEDE', 'CALLISTO']), laplace: n('LAPLACE') },
    settlers: {
      people: 'the Cloud Divers',
      year: n('JOVIAN YEAR'), moons: months(['IO', 'EUROPA', ['GANYMEDE WEEK', 'Ganymede week'], ['CALLISTO PORT', 'Callisto port']]), laplace: n('NEVER MEET'), week: n('GANYMEDE WEEK'),
      holidays: { shadow: 'Shadow Day: a moon’s shadow races across the clouds below the stations', never: 'The Three Who Never Meet: Io, Europa and Ganymede can never all line up — a story every Jovian people shares' },
    },
    indigenous: {
      people: 'the Floaters',
      year: n('LONG WARMTH', 'Long warmth'), moons: months([['FAST LIGHT', 'Fast light'], ['BRIGHT LIGHT', 'Bright light'], ['SLOW LIGHT', 'Slow light'], ['DIM LIGHT', 'Dim light']]), laplace: n('THREE LIGHTS', 'Three lights'), week: n('SPOT CIRCUIT', 'Spot circuit'),
      holidays: { shadow: 'The Passing Dark: a moon’s shadow sweeping over the cloud tops', never: 'The Lights that Never Meet: the three fast lights can never line up' },
    },
  },
  saturn: {
    science: { marks: months(['EQUINOX', 'SOLSTICE', 'EQUINOX', 'SOLSTICE']), year: n('YEAR') },
    settlers: {
      people: 'the ring stations',
      marks: months(['THIN DAY', 'WIDE RINGS', 'THIN DAY', 'WIDE RINGS']), year: n('YEAR'),
      holidays: { 0: 'The Thin Day: the rings edge-on to the sun and all but gone — once a generation', 180: 'The Thin Day: the rings edge-on to the sun and all but gone — once a generation' },
    },
    indigenous: {
      people: 'the Hexagon Riders',
      marks: months([['POLE DAWN', 'Pole dawn'], ['LONG DAY', 'Long day'], ['POLE DUSK', 'Pole dusk'], ['LONG NIGHT', 'Long night']]), year: n('POLE YEAR', 'Pole year'),
      holidays: { 0: 'Pole Dawn: the Sun rises over the north pole after about fifteen years of night', 90: 'The Great White Storm: a giant storm breaks out about once a Saturn year, in northern summer (1876, 1903, 1933, 1960, 1990, 2010)' },
    },
  },
  uranus: {
    science: { panels: months(['SPRING', 'SUMMER', 'AUTUMN', 'WINTER']), year: n('URANUS YEAR'), panel: n('PANEL') },
    settlers: {
      people: 'the Driftholds',
      panels: months([['LENGTHENING', 'Lengthening'], ['ENDLESS DAY', 'Endless day'], ['SHORTENING', 'Shortening'], ['ENDLESS NIGHT', 'Endless night']]), year: n('URANUS YEAR'), panel: n('PANEL'),
      holidays: ['The Long Dawn: the equinox, when days and nights come back after decades of night', 'Sunstand: the middle of the endless day', 'The Long Dusk: the equinox, before decades of night', 'Deepnight: the middle of the endless night'],
    },
    indigenous: {
      people: 'the Storm Singers',
      panels: months([['STORM RISE', 'Storm rise'], ['DEEP CALM', 'Deep calm'], ['STORM RISE', 'Storm rise'], ['DEEP CALM', 'Deep calm']]), year: n('LONG SONG', 'Long song'), panel: n('VERSE', 'Verse'),
      holidays: ['The Great Storms: storms flare as the light crosses the equator', null, 'The Great Storms', null],
    },
  },
  neptune: {
    science: { marks: months(['EQUINOX', 'SOLSTICE', 'EQUINOX', 'SOLSTICE']), year: n('YEAR'), triton: n('TRITON') },
    settlers: {
      people: 'the Windriders',
      marks: months(['EQUINOX', ['NORTH SUN', 'North sun'], 'EQUINOX', ['SOUTH SUN', 'South sun']]), year: n('LONG ORBIT', 'Long orbit'), triton: n('TRITON WEEK', 'Triton week'),
      holidays: { found: 'Return Day: Neptune back where it was discovered — kept with the Archivists of Triton' },
    },
    indigenous: {
      people: 'the Dark Spot Folk',
      marks: months(['CALM', 'STORMS', 'CALM', 'STORMS']), year: n('LONG TURN', 'Long turn'), triton: n('TRITON'),
      holidays: { storm: 'Spot Birth: a new dark storm forms — every few years, never foretold' },
    },
  },

  // The moon peoples (their own tabs in the Moons row), keyed by moon.
  callisto: {
    science: { year: n('JOVIAN YEAR'), moons: months(['IO', 'EUROPA', 'GANYMEDE', 'CALLISTO']), laplace: n('LAPLACE') },
    settlers: {
      people: 'the Callistans',
      year: n('LEDGER YEAR'), moons: months(['IO SHIFT', 'EUROPA HALF', 'GANYMEDE WEEK', 'CALLISTO HOME']), laplace: n('NEVER MEET'), week: n('GANYMEDE WEEK'),
      holidays: { shadow: 'Ganymede’s Shadow: a rest day when Ganymede crosses Jupiter’s shadow, as seen from Callisto', never: 'The Three Who Never Meet: Io, Europa and Ganymede at their nearest to lining up — a Tideborn story the Callistans took up' },
    },
  },
  europa: {
    science: { year: n('JOVIAN YEAR'), moons: months(['IO', 'EUROPA', 'GANYMEDE', 'CALLISTO']), laplace: n('LAPLACE') },
    indigenous: {
      people: 'the Tideborn',
      year: n('DEEP YEAR'), moons: months(['BURNER', 'HOME', 'SLOW PULL', 'SILENT ONE']), laplace: n('THREE TIDES'), week: n('SQUEEZE'),
      holidays: { shadow: 'The Squeeze: Europa’s tide, every 3.55 days', never: 'The Three Who Never Meet: the three tides that can never all peak together — the Tideborn’s oldest story' },
    },
  },
  titan: {
    science: { marks: months(['EQUINOX', 'SOLSTICE', 'EQUINOX', 'SOLSTICE']), year: n('YEAR') },
    settlers: {
      people: 'the ring stations',
      marks: months(['THIN DAY', 'WIDE RINGS', 'THIN DAY', 'WIDE RINGS']), year: n('YEAR'),
      holidays: { 0: 'The Thin Day: the rings edge-on to the sun and all but gone — once a generation', 180: 'The Thin Day: the rings edge-on to the sun and all but gone — once a generation' },
    },
    indigenous: {
      people: 'the Slow Ones',
      marks: months(['EYE CLOSING', 'NORTH RAINS', 'EYE CLOSING', 'SOUTH RAINS']), year: n('RAIN'),
      holidays: { 90: 'The Long Rains: the rain reaches the northern lakes', 270: 'The Long Rains of the south' },
    },
  },
  titania: {
    science: { panels: months(['SPRING', 'SUMMER', 'AUTUMN', 'WINTER']), year: n('URANUS YEAR'), panel: n('PANEL') },
    settlers: {
      people: 'the Generations',
      panels: months([['DAWN BORN', 'Dawn-born'], ['LIGHT BORN', 'Light-born'], ['DUSK BORN', 'Dusk-born'], ['DARK BORN', 'Dark-born']]), year: n('URANUS YEAR'), panel: n('PANEL'),
      holidays: ['The Turning: the equinox, when the light changes hemispheres — once or twice in a life', 'Midsummer at the Pole: a pilgrimage season to the sunlit hemisphere', 'The Turning', 'Midsummer at the Pole'],
    },
    indigenous: {
      people: 'the Migrants',
      panels: months(['NORTHBOUND', 'NORTH HOLD', 'SOUTHBOUND', 'SOUTH HOLD']), year: n('MARCH'), panel: n('STAGE'),
      holidays: ['The Turning: the whole people turns around to follow the light south', null, 'The Turning: the whole people turns around to follow the light north', null],
    },
  },
  triton: {
    science: { marks: months(['EQUINOX', 'SOLSTICE', 'EQUINOX', 'SOLSTICE']), year: n('YEAR'), triton: n('TRITON') },
    settlers: {
      people: 'the Archivists',
      marks: months(['NORTH WAKES', 'HIGH NORTH', 'SOUTH WAKES', 'HIGH SOUTH']), year: n('VOLUME'), triton: n('BACKWARD WEEK'),
      holidays: { found: 'Return Day: Neptune back where it was discovered — the archive’s founding feast, once a Neptune year' },
    },
    indigenous: {
      people: 'the Fallen',
      marks: months(['QUIET', 'VENTS', 'QUIET', 'GEYSERS']), year: n('DESCENT'), triton: n('TRITON DAYS'),
      holidays: { geyser: 'Geyser Season: the summer sun reaches the southern cap and the plumes erupt' },
    },
  },
});

/**
 * How each people counts its days and weeks, for the calendar card and the
 * face: the week's name, the names of its days (in order), and how long a
 * "day" is. Invented for the story; each is tied to something that people can
 * sense, explained in planet-grids.js.
 */
export const WEEKS = {
  mercury: {
    // The Dawnwalkers name each day by the pace the terminator sets (km/h over the equator); Standstill and Backstep are halt days.
    settlers: { unit: 'March', paces: [[5.5, 'Hurry'], [4.5, 'Press'], [2.5, 'Cruise'], [1, 'Ease'], [0, 'Standstill'], [-Infinity, 'Backstep']], dayWord: 'stride' },
    indigenous: { unit: 'Beat', days: ['Still', 'Stir', 'Seep', 'Warm', 'Glow', 'Hold', 'Ebb', 'Sink'], dayWord: 'pulse-day' },
  },
  venus: {
    settlers: { unit: 'Door', dayWord: 'drift-day' }, // months are the five Doors of the orbit; weeks are drift-days (planet-grids.js)
    indigenous: { unit: 'Swell', days: ['Open', 'Bask', 'Drink', 'Fold', 'Dream', 'Wake'], dayWord: 'turn' },
  },
  mars: {
    settlers: { unit: 'Deimos week', days: ['Risesol', 'Highsol', 'Setsol', 'Darksol', 'Watchsol'], dayWord: 'sol' },
    indigenous: { unit: 'Hand', days: ['Hush', 'Swell', 'Crest', 'Ebb', 'Still'], dayWord: 'sol' },
  },
  jupiter: {
    settlers: { unit: 'Ganymede week', days: ['Jovesday', 'Ioday', 'Europaday', 'Ganyday', 'Callistoday', 'Shadowday', 'Restday', 'Leapday'], dayWord: 'double' },
    indigenous: { unit: 'Spot circuit', rims: ['North rim', 'West rim', 'South rim', 'East rim'], dayWord: 'turn' },
  },
  saturn: {
    settlers: { unit: 'Long day', quarters: ['Glimmer', 'Amber', 'Rust', 'Murk'], dayWord: 'turn' },
    indigenous: { unit: 'Lap', days: ['First side', 'Second side', 'Third side', 'Fourth side', 'Fifth side', 'Sixth side'], dayWord: 'side' },
  },
  uranus: {
    settlers: { unit: 'Tenday', days: ['Firstturn', 'Secondturn', 'Thirdturn', 'Fourthturn', 'Fifthturn', 'Sixthturn', 'Seventhturn', 'Eighthturn', 'Ninthturn', 'Restturn'], dayWord: 'turn' },
    indigenous: { unit: 'Verse', dayWord: 'year' },
  },
  neptune: {
    settlers: { unit: 'Triton week', dayWord: 'station day' },
    indigenous: { unit: 'Loop', dayWord: 'turn' },
  },

  // The moon peoples' weeks.
  callisto: {
    settlers: { unit: 'Ganymede week', days: ['Jovesday', 'Ioday', 'Europaday', 'Ganyday', 'Callistoday', 'Shadowday', 'Restday', 'Leapday'], dayWord: 'day' },
  },
  europa: {
    indigenous: { unit: 'Slow pull', days: ['High', 'Drain', 'Low', 'Fill', 'High', 'Drain', 'Low', 'Fill'], dayWord: 'tide-day' },
  },
  titan: {
    settlers: { unit: 'Long day', quarters: ['Glimmer', 'Amber', 'Rust', 'Murk'], dayWord: 'day' },
    indigenous: { unit: 'Rain', days: ['Gathering', 'Falling', 'Pooling', 'Brimming', 'Settling', 'Drying', 'Waiting', 'Lingering'], dayWord: 'year' },
  },
  titania: {
    settlers: { unit: 'Age', rows: ['Cradle', 'Kindling', 'Keeping', 'Handing-on'], dayWord: 'year' },
    indigenous: { unit: 'Leg', days: ['Waking', 'Pressing', 'Reaching', 'Leaning', 'Resting', 'Following', 'Gathering'], dayWord: 'year' },
  },
  triton: {
    settlers: { unit: 'Backward week', days: ['Ledger', 'Index', 'Folio', 'Margin', 'Seal', 'Feast'], dayWord: 'day' },
    indigenous: { unit: 'Tide', days: ['Drift', 'Draw', 'Fall', 'Deep', 'Turn', 'Lift'], dayWord: 'day' },
  },
};

/** The next n Earth–Venus alignments (inferior conjunctions, mean cycle) from t. */
const VENUS_ALIGN = 739333; // 23 March 2025 (R.D.)
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
/**
 * The door (I–V) where the Earth–Venus alignment at moment ta happens,
 * numbered in the order Earth visits them: Door I is that of 23 March 2025,
 * II the next visit, and so on, Door I again eight years (five visits) later.
 */
/** The Veil's names for the Five Embraces (by visit order, I–V), with what each means to them. A week is its turn number and the Embrace's name, Maya-fashion: “9 Ilo”. */
export const EMBRACE_NAMES = Object.freeze({
  I: ['Aru', 'the Ember'], II: ['Ilo', 'the Pearl'], III: ['Sela', 'the Hush'], IV: ['Vey', 'the Spark'], V: ['Nima', 'the Drift'],
});
export const doorOfVisit = (ta) => ROMAN[(((Math.round((ta - VENUS_ALIGN) / 583.924)) % 5) + 5) % 5];
export const venusAlignments = (t, count = 5) => {
  const first = VENUS_ALIGN + Math.ceil((t - VENUS_ALIGN) / 583.924) * 583.924;
  return Array.from({ length: count }, (_, k) => first + k * 583.924);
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
