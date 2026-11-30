// "The peoples of …": the backstory side of each planet page, from
// docs/planet-backstories.md. A speculative setting on real astronomy: the
// settlers who keep each planetary calendar, the indigenous people who were
// there first (each in a habitat drawn from a published hypothesis), where
// their reckonings meet, and holidays from real cycles with live dates where
// the astronomy gives them.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { planetary as P, gregorianFromFixed, gregorian, fixedFromGregorian } from '../src/index.js';

export const fmtDate = (t) => { const g = gregorianFromFixed(Math.floor(t)); return `${g.day} ${gregorian.monthName(g.month)} ${g.year}`; };
const years = (days) => days / 365.2422;
export const until = (t, now) => {
  const d = t - now;
  if (d < 1) return 'today';
  if (d < 60) return `in ${Math.round(d)} days`;
  if (d < 730) return `in ${Math.round(d / 30.44)} months`;
  return `in ${Math.round(years(d))} years`;
};
const lsDiff = (a, b) => ((a - b + 540) % 360) - 180;

/** The next moment after t when the planet's solar longitude reaches ls. */
function nextLs(planet, t, ls) {
  const { orbit } = P.PERIODS[planet];
  const step = orbit / 360;
  let a = t;
  let fa = lsDiff(P.sunFromPlanet(planet, a).ls, ls);
  for (let i = 0; i < 400; i += 1) {
    const b = a + step;
    const fb = lsDiff(P.sunFromPlanet(planet, b).ls, ls);
    if (fa < 0 && fb >= 0) {
      let [lo, hi] = [a, b];
      for (let k = 0; k < 40; k += 1) {
        const mid = (lo + hi) / 2;
        if (lsDiff(P.sunFromPlanet(planet, mid).ls, ls) < 0) lo = mid; else hi = mid;
      }
      return hi;
    }
    [a, fa] = [b, fb];
  }
  return null;
}

/** The next perihelion (sign 1) or aphelion (sign −1) after t. */
function nextApsis(planet, t, sign) {
  const { orbit } = P.PERIODS[planet];
  const step = orbit / 720;
  const f = (x) => sign * P.sunFromPlanet(planet, x).distance;
  let prev = f(t);
  let x = t + step;
  let cur = f(x);
  for (let i = 0; i < 1500; i += 1) {
    const next = f(x + step);
    if (cur <= prev && cur <= next && x > t + step / 2) {
      let [lo, hi] = [x - step, x + step];
      for (let k = 0; k < 50; k += 1) {
        const m1 = lo + (hi - lo) / 3;
        const m2 = hi - (hi - lo) / 3;
        if (f(m1) < f(m2)) hi = m2; else lo = m1;
      }
      return (lo + hi) / 2;
    }
    [prev, cur] = [cur, next];
    x += step;
  }
  return null;
}

/** The next moment from a fixed epoch repeating every period days. */
const nextCycle = (t, epoch, period) => epoch + Math.ceil((t - epoch) / period) * period;

const VENUS_INFERIOR = fixedFromGregorian({ year: 2025, month: 3, day: 23 }); // inferior conjunction, 2025
const NEPTUNE_FOUND = fixedFromGregorian({ year: 1846, month: 9, day: 23 });

// Each planet: settlers and indigenous people, where they meet, holidays and deep time.
// `when` is the cycle in words; `next(t)` gives the next moment, where computable.
const STORIES = {
  mercury: {
    settlers: {
      name: 'The Dawnwalkers',
      where: 'Rail habitats creeping west along the terminator',
      story: 'The first settlers worked the dark side and rode the terminator to reach the mines as they came into shade. The terminator moves about 3.6 km/h at the equator, about walking pace, so whole habitats now creep west to stay in the twilight, and a “day” is a journey around the world.',
      time: 'Orbit 1 and Orbit 2 are not arbitrary: because Mercury turns three times in two orbits, the fierce perihelion noon alternates between the two hot poles at longitudes 0° and 180°. The orbit number says which hemisphere takes it.',
      voice: 'We do not say a man is forty years old. We say he has walked the world twenty times.',
    },
    native: {
      name: 'The Underfrost',
      where: 'Ice in permanently shadowed polar craters',
      basis: 'MESSENGER confirmed water ice in polar craters that never see the sun and stay below about −170 °C.',
      story: 'Slow colonies of chemical life spread through the crater ice, living on the gap between the frozen floor and the scorched rim. They have never seen the sun. They feel the heat pulse: every 176 days the warmth of the hot noon soaks down through the rock, weeks late and blurred.',
      humans: 'Frantic and hot-blooded, and they mine the polar ice, which to the Underfrost is their bodies.',
      today: (c) => `The last perihelion was ${Math.round(c.t - c.lastPeri)} days ago; its heat is still sinking toward the crater floors.`,
    },
    meet: 'The Underfrost count the alternation of the hot poles as breathing in and breathing out: the same Orbit 1 and Orbit 2 the settlers use, reached from below. Their calendar runs late, so treaties are dated twice: “Hot Noon, and its arrival”.',
    holidays: [
      { name: 'Hot Noon', people: 'Dawnwalkers', when: 'perihelion, every 88 days; a fast day spent in shade', next: (t) => nextApsis('mercury', t, 1) },
      { name: 'The Double Dawn', people: 'Dawnwalkers', when: 'near perihelion, where the sun rises, backs down and rises again', next: (t) => nextApsis('mercury', t, 1) },
      { name: 'Long Shade', people: 'Dawnwalkers', when: 'aphelion; the season for repairs and weddings', next: (t) => nextApsis('mercury', t, -1) },
      { name: 'The Arrival', people: 'Underfrost', when: 'weeks after each Hot Noon, when its warmth reaches the ice' },
    ],
    deep: 'Mercury’s day was once thought to be its year, until radar in 1965 found the 3 : 2 spin. The Dawnwalkers tell it as “the day the sun began to move”.',
  },
  venus: {
    settlers: {
      name: 'The Cloudborne',
      where: 'Floating stations at 50–55 km, about 1 bar and 0–50 °C',
      story: 'Stations ride the clouds, which circle the planet in about 4 Earth days. A station sees the sun every ~4 days, not every 117, so two clocks matter: the station’s quick drift-day above, and the planet’s slow day below.',
      time: 'Earth and Venus line up every 584 days. Five alignments take almost exactly 8 Earth years and 13 Venus years, and trace a pentagram around the sun. Supply launches and family visits follow that rhythm.',
      voice: 'Down there the day lasts a season. Children ask why the ground is so slow. We tell them it’s tired.',
    },
    native: {
      name: 'The Veil',
      where: 'Floating colonies in the cloud deck',
      basis: 'Sagan and Morowitz (1967) proposed life in the clouds’ droplets; the 2020 phosphine report revived the idea and remains disputed.',
      story: 'Acid-proof colonies kilometres across ride the same 4-day winds as the stations. Each is a slow, spread-out mind that thinks over many circuits. They never go near the ground and ignore its 117-day day entirely.',
      humans: 'Small, heavy, hurried things that cling to hard shells and fall if they let go. The Veil find it remarkable that humans live inside their homes rather than being them.',
      today: (c) => `Earth returns ${until(c.nextVenusEarth, c.t)}: the Veil’s “visitor that returns five ways”.`,
    },
    meet: 'Westrise was a Veil observance first: the colonies brighten their pigments to catch the returning sun. The first stations saw them shimmer on schedule and set their clocks by them.',
    holidays: [
      { name: 'The Pentagram', people: 'Cloudborne', when: 'each Earth–Venus alignment, every 584 days (mean cycle; within a few days)', approx: true, next: (t) => nextCycle(t, VENUS_INFERIOR, 583.924) },
      { name: 'Westrise', people: 'Veil, then Cloudborne', when: 'every ~4 days, when the drift carries a station back into sunlight' },
      { name: 'Ground Noon', people: 'Cloudborne', when: 'noon of the 117-day day on the ground below; ceremonial' },
      { name: 'The Feast of the Door', people: 'Cloudborne', when: 'a movable feast: the first drift-day after Earth’s closest pass', approx: true, next: (t) => nextCycle(t, VENUS_INFERIOR, 583.924) + 2 },
    ],
    deep: 'Venus may once have spun fast and been slowed by the sun’s tides and its own thick air. Cloudborne myth says the planet “turned its back” on the sun, which is why it rises in the west.',
  },
  mars: {
    settlers: {
      name: 'The Gatekeepers',
      where: 'Farming domes in the northern lowlands',
      story: 'Mars has two kinds of season. Its tilt gives north and south opposite seasons, as on Earth; its stretched orbit brings a dust-storm season to the whole planet when it swings closest to the Sun. So the Gatekeepers split their year by the weather into six stations, Thaw, Cloudbelt, Stillness, Dustrise, Storm and Settling, instead of into equal months.',
      time: 'They count sols in weeks of five, the Deimos week, because the little moon Deimos comes back to the same place in their sky about every 5.3 sols. The 3 or 4 sols left over at the end of the year are Gate Days, belonging to no week.',
      voice: 'The northern farmers will tell you First Light is the New Year. The calendar council sits in the north. You can guess whose New Year won.',
    },
    native: {
      name: 'The Deep Brine',
      where: 'Salt-water aquifers kilometres down',
      basis: 'Mars Express radar reported a possible brine lake under the south polar cap (2018, disputed). The Viking landers measured the air pressure swinging about 25–30% as carbon dioxide freezes onto each pole in winter.',
      story: 'A slow, many-bodied people of the aquifers who sense the sky only as pressure. The planet breathes: the air is thinnest around Lₛ 150°, when the south cap is largest, and fullest around Lₛ 250°. That breath is their year, split into four breaths; the daily rise and fall of the air is their day, and passing weather fronts their weeks.',
      humans: 'Surface creatures living in thin, poisonous air who burn their lives away in a few dozen orbits — and the first beings the Deep Brine have met who live above them.',
      today: (c) => {
        const ls = c.ls;
        const phase = ls >= 150 && ls < 250 ? 'the Great Inhale: the air thickens toward its fullest'
          : ls >= 250 && ls < 345 ? 'the Great Exhale: the north cap freezes and the air thins'
            : ls >= 345 || ls < 60 ? 'the Lesser Inhale, a shallow breath in, as the north cap gives back its frost'
              : 'the Long Exhale, toward the thinnest air of the year';
        return `Lₛ ${ls.toFixed(0)}°: ${phase}.`;
      },
    },
    meet: 'The Gatekeepers’ legends of the Great Winters are borrowed from the Deep Brine, whose memory runs through the layered ice. The four Gates come from the tilt; the Breaths come from pressure; they don’t line up, and the north has argued with the Deep Brine for generations over whether the year turns at First Light or at the Deep Exhale.',
    holidays: [
      { name: 'First Light (New Year)', people: 'Gatekeepers', when: 'Lₛ 0°, the northern spring equinox', next: (t) => nextLs('mars', t, 0) },
      { name: 'The Deep Exhale', people: 'Deep Brine', when: 'the thinnest air of the year, near Lₛ 150°', next: (t) => nextLs('mars', t, 150) },
      { name: 'Stormclose', people: 'Gatekeepers', when: 'Lₛ 180°: the dust season opens; domes sealed, seed counted', next: (t) => nextLs('mars', t, 180) },
      { name: 'The Southern Burn', people: 'Gatekeepers', when: 'perihelion, near Lₛ 251°: late southern spring, the sun at its fiercest just before southern summer begins (Lₛ 270°)', next: (t) => nextApsis('mars', t, 1) },
      { name: 'Clear Sky', people: 'Gatekeepers', when: 'Lₛ 330°: the dust season ends; the most joyful festival', next: (t) => nextLs('mars', t, 330) },
      { name: 'The Settling Feast', people: 'Gatekeepers', when: 'a movable feast, like Easter: the first Watchsol of the Settling on which Deimos is high at midnight (modelled; some years have none)', next: (t) => P.nextSettlingFeast(t)?.start ?? null },
      { name: 'The Gate Days', people: 'Gatekeepers', when: 'the 3 or 4 sols at the end of the year that belong to no week, before First Light', next: (t) => nextLs('mars', t, 0) - 4 },
      { name: 'The Full Breath', people: 'Deep Brine', when: 'the fullest air of the year, near Lₛ 250°', next: (t) => nextLs('mars', t, 250) },
      { name: 'The Lesser Exhale', people: 'Deep Brine', when: 'the air dips again as the north cap freezes, near Lₛ 345°', next: (t) => nextLs('mars', t, 345) },
      { name: 'The Lesser Fullness', people: 'Deep Brine', when: 'the smaller swell of the air, near Lₛ 60°', next: (t) => nextLs('mars', t, 60) },
    ],
    deep: 'With no large moon to steady it, Mars’s tilt has swung between roughly 15° and 45° over the last ten million years. Both peoples remember the Great Winters, when polar ice spread to the middle latitudes, and the Bland Years, when the seasons nearly vanished.',
  },
  jupiter: {
    settlers: {
      name: 'The Cloud Divers',
      where: 'Floating stations in Jupiter’s water-cloud layer, about 100 km below the cloud tops',
      story: 'Jupiter has no surface, but deep in its clouds, where the pressure is several times Earth’s, it is close to room temperature. The stations float there on balloons of hot hydrogen, because only Jupiter’s own air, heated, is light enough to float in it. Jupiter’s pull is 2.4 times Earth’s, so no one stays long: crews come from Callisto for tours of a few months, then go home to recover.',
      time: 'Jupiter turns in under ten hours, too fast to live by, so the Divers sleep one turn and work the next: two turns make a “double”, 19.9 hours. They keep the Jovian civil week (one orbit of Ganymede) and the great month of seven weeks, shared with Callisto.',
      voice: 'Everyone gets heavy down here. You learn to sit down slowly, and to stand up slower.',
    },
    native: {
      name: 'The Floaters',
      where: 'The rim of the Great Red Spot',
      basis: 'In 1976 Carl Sagan and Edwin Salpeter imagined life in Jupiter’s air: tiny “sinkers”, “floaters” the size of cities, and “hunters”. The Great Red Spot is a real storm wider than Earth, watched since at least 1831.',
      story: 'The Floaters are living gas bags that ride the Great Red Spot’s rim winds, keeping to the narrow band where it is neither too hot below nor too cold above. Their whole world is the storm. They feel Jupiter’s quick turns as warmth and light, and see the four big moons as lights crossing the sky.',
      humans: 'Heavy, slow shapes that hang in the air and do not ride the wind. The Floaters think the Divers must be ill, because they always sink back home.',
      today: (c) => `Jupiter is ${c.distance.toFixed(2)} AU from the Sun: ${c.distance < 5.2 ? 'the long warmth, near its closest' : 'the long cool, far from the Sun'}.`,
    },
    meet: 'The Divers found the Floaters by accident, when a station’s balloon snagged on one. The Floaters now keep clear of the stations, but follow them at a distance, curious about anything that does not drift.',
    holidays: [
      { name: 'Shadow Day', people: 'Cloud Divers', when: 'two moons’ shadows cross the clouds at once, a double shadow transit (marked on the card)' },
      { name: 'The Great Passing Dark', people: 'Floaters', when: 'the same double shadows, sweeping over the Spot' },
      { name: 'The Three Who Never Meet', people: 'Cloud Divers and Floaters', when: 'Io, Europa and Ganymede at their nearest to lining up, every 7.05 days; they never quite meet' },
      { name: 'Jovian New Year', people: 'Cloud Divers', when: 'Jupiter’s northern spring equinox, once every 11.9 years', next: (t) => nextLs('jupiter', t, 0) },
    ],
    deep: 'Jupiter probably formed first among the planets, and its gravity shaped the rest of the solar system. The Great Red Spot has been shrinking for over a century; the Floaters do not know where they will go when it is gone.',
  },
  saturn: {
    settlers: {
      name: 'The Ring Stations',
      where: 'Floating cities in Saturn’s upper air, under the rings',
      story: 'At Saturn’s cloud tops gravity is almost exactly Earth’s (1.07 times), which makes it one of the most comfortable places in the outer solar system, if you can float. The ring stations hang on hot-hydrogen balloons, with the rings arching across the sky and their shadow darkening each hemisphere through its winter.',
      time: 'Saturn turns every 10 hours 40 minutes; the stations count those turns, but keep the civil calendar shared with Titan: a month of one Titan orbit (16 days) in four haze weeks. The Thin Day, when the rings turn edge-on and all but vanish, comes every 14.7 years.',
      voice: 'My father saw the Thin Day twice. The second time he cried, because he knew he would not see a third.',
    },
    native: {
      name: 'The Hexagon Riders',
      where: 'The six-sided jet stream around Saturn’s north pole',
      basis: 'Voyager and Cassini photographed a real hexagon of jet-stream winds around Saturn’s north pole, each side about 14,500 km long, wider than Earth. Giant storms, the Great White Spots, have broken out about once a Saturn year, usually in northern summer (1876, 1903, 1933, 1960, 1990, 2010).',
      story: 'The Riders are long, ribbon-like drifters that live in the Hexagon’s jet, going round and round the pole. Each corner of the Hexagon is a sharp turn they feel in their bodies, so they count time in sides. At 78° north they live through about fifteen years of polar night and fifteen of endless day.',
      humans: 'Beings who live under the rings and never come to the pole. The Riders call the stations “the ones who stay where it is easy”.',
      today: (c) => `${c.decl < -12 ? 'Polar night over the Hexagon' : c.decl > 12 ? 'The Sun never sets over the Hexagon' : 'Days and nights over the Hexagon'}: the Sun stands ${Math.abs(c.decl).toFixed(0)}° ${c.decl >= 0 ? 'north' : 'south'} of Saturn’s equator.`,
    },
    meet: 'The ring stations never go near the pole. The Hexagon Riders were found by a probe sent to photograph a Great White Storm; the two peoples talk only by radio, and save their longest messages for the Thin Day.',
    holidays: [
      { name: 'The Thin Day', people: 'everyone', when: 'the ring-plane crossing at each equinox, about every 14.7 years', next: (t) => Math.min(nextLs('saturn', t, 0), nextLs('saturn', t, 180)) },
      { name: 'Pole Dawn', people: 'Hexagon Riders', when: 'the Sun rises over the north pole after about fifteen years of night (the northern spring equinox)', next: (t) => nextLs('saturn', t, 0) },
      { name: 'The Great White Storm', people: 'Hexagon Riders', when: 'a giant storm in northern summer, about once a Saturn year (last in 2010)' },
      { name: 'The Emergence', people: 'ring stations', when: 'the day the Sun clears the rings on its way to summer, at a station’s latitude' },
    ],
    deep: 'The rings may be only a few hundred million years old, and they are slowly raining down onto Saturn. In a hundred million years or so they may be gone, and the ring stations’ great clock with them.',
  },
  uranus: {
    settlers: {
      name: 'The Driftholds',
      where: 'Floating stations at 30° north, in the cold blue haze',
      story: 'At Uranus’s cloud tops gravity is a little less than Earth’s (0.9 times), and the air, hydrogen and helium tinted blue by methane, is about −197 °C. The Driftholds float there on heated balloons. Because Uranus lies on its side, at their latitude the Sun stays up for years in summer and is gone for years in winter, with ordinary days and nights only around the equinoxes.',
      time: 'Uranus turns every 17.2 hours, backwards. They count turns in tens: a tenday is 7.2 Earth days, close enough to an Earth week for talking to home, and four tendays make a month. Their seasons are named for the light: Lengthening, Endless Day, Shortening, Endless Night.',
      voice: 'You can be born in the endless night and be twenty before you see a sunset. We have a word for that first one. It does not translate.',
    },
    native: {
      name: 'The Storm Singers',
      where: 'Deep in the warm water clouds, far below any sunlight',
      basis: 'Uranus has layered clouds: methane near the top, hydrogen sulfide below it (detected in 2018), and, in models, water clouds far deeper, where it is warm enough for liquid droplets. Telescopes have watched huge bright storms flare up around its 2007 equinox and again in 2014.',
      story: 'The Storm Singers drift in the dark water clouds, where thunder rolls through the thick air. They never see light; they know their world by sound, and feel the planet turn through the rhythm of distant storms. Their years are storm seasons: the great storms that rise as the light crosses the equator.',
      humans: 'Quiet things far above, who make no thunder. The Singers tried to teach the Driftholds to sing; the Driftholds learned to count in tens instead.',
      today: (c) => { const s = (1 + Math.cos((2 * c.ls * Math.PI) / 180)) / 2; return `Lₛ ${c.ls.toFixed(0)}°: ${s > 0.75 ? 'the great storms' : s > 0.35 ? 'the storms rising or falling' : 'the deep calm'}.`; },
    },
    meet: 'The Driftholds heard the Singers before they found them: a low, patterned rumble in the radio noise of the deep storms. They borrowed the Singers’ count of ten for their own week.',
    holidays: [
      { name: 'The Long Dawn', people: 'Driftholds', when: 'the equinox: ordinary days and nights return after decades of endless day or night', next: (t) => Math.min(nextLs('uranus', t, 0), nextLs('uranus', t, 180)) },
      { name: 'Sunstand', people: 'Driftholds', when: 'the middle of the endless day (the northern summer solstice)', next: (t) => nextLs('uranus', t, 90) },
      { name: 'The Great Storms', people: 'Storm Singers', when: 'storms flare around each equinox (seen in 2007 and 2014)' },
    ],
    deep: 'Something huge probably knocked Uranus onto its side billions of years ago. The Storm Singers have a song about it: the Blow, when the world rolled over.',
  },
  neptune: {
    settlers: {
      name: 'The Windriders',
      where: 'Stations carried backwards round the planet by the equatorial wind',
      story: 'Neptune has the fastest winds in the solar system: at the equator they blow about 1,400 km/h, backwards against the planet’s spin. Its gravity at the cloud tops is a little more than Earth’s (1.14 times). The Windriders’ stations let the wind carry them, right round the planet backwards every 4.5 days.',
      time: 'Riding the wind against the spin stretches their day from Neptune’s 16.1 hours to about 18.9, close enough to live by. They keep the Triton week and its five-week quintet, shared with the Archivists, and celebrate every lap of the planet.',
      voice: 'The wind never stops. When it slows, we worry.',
    },
    native: {
      name: 'The Dark Spot Folk',
      where: 'Inside Neptune’s great dark storms',
      basis: 'Voyager 2 photographed the Great Dark Spot in 1989, a storm about the size of Earth; by 1994 Hubble found it gone. New dark spots appeared in 2015 and 2018. Bright white clouds of methane ice often ride along their edges.',
      story: 'The Dark Spot Folk live inside the dark storms, circling with their winds. A storm lasts only a few years, so their history is a chain of storms: when one fades, they ride the winds to find or seed the next. They count time from their storm’s birth.',
      humans: 'Riders of the straight wind, who never circle. The Folk think it a brave and lonely way to live.',
      today: (c) => `Their storm, the dark spot of 2018, is ${((c.t - fixedFromGregorian({ year: 2018, month: 9, day: 1 })) / 365.25).toFixed(1)} years old.`,
    },
    meet: 'The Windriders pass the dark spots every lap, and leave radio beacons at their edges. When a storm dies, the beacons help the Folk find the next one.',
    holidays: [
      { name: 'Return Day', people: 'Windriders', when: 'Neptune back where it was discovered (1846, 2011, …), kept with the Archivists of Triton', next: (t) => nextCycle(t, NEPTUNE_FOUND, P.PERIODS.neptune.orbit) },
      { name: 'Lap Day', people: 'Windriders', when: 'every 4.5 days, when the wind has carried a station right round Neptune (marked on the card)' },
      { name: 'Spot Birth', people: 'Dark Spot Folk', when: 'a new dark storm forms, every few years, never foretold' },
    ],
    deep: 'Neptune was found by mathematics before anyone saw it: Le Verrier and Adams worked out where an unseen planet must be from the way Uranus wandered, and Galle saw it in 1846, almost exactly where predicted.',
  },
  // The moon peoples (on their moons' tabs), kept with their own stories.
  callisto: {
    settlers: {
      name: 'The Almanac-keepers of Callisto',
      where: 'Callisto, the one large moon outside the radiation belts',
      story: 'Jupiter is tilted only 3°, so it has almost no seasons and its year is bookkeeping. What matters is the moons, and the calendar is an almanac of their eclipses, transits and conjunctions.',
      time: 'Ganymede’s orbit, 7.15 Earth days, is nearly an Earth week. It is the civil week, with Europa’s half-week and Io’s quarter-week as work shifts, all locked together by the 1 : 2 : 4 resonance.',
      voice: 'On Earth they ask what season it is. Here we ask whose shadow it is.',
    },
    native: {
      name: 'The Tideborn of Europa',
      where: 'Europa’s ocean, under 10–30 km of ice',
      basis: 'Europa has a salt-water ocean kept liquid by tidal heat from the resonance (Galileo, Juno). Sagan and Salpeter (1976) also imagined “sinkers, floaters and hunters” in Jupiter’s own atmosphere.',
      story: 'A people of the vents on the ocean floor, who have never seen Jupiter. Their clock is the tide: Europa’s slightly oval orbit squeezes the ocean every 3.55 days, in a pattern set by the resonance that repeats but never quite closes. Their music is built on that beat.',
      humans: 'Creatures of the cold, empty outside, beyond the ice; their word for humans means “those who have no water around them”.',
    },
    meet: 'The Three Who Never Meet is the Tideborn’s oldest story: Io, Europa and Ganymede can never all line up. The Callistans keep the resonance by sight, the Tideborn by feel, and when the two disagree the Tideborn are usually right.',
    holidays: [
      { name: 'The Three Who Never Meet', people: 'Tideborn, then Callistans', when: 'the near-alignment of Io, Europa and Ganymede, every 7.05 days; they never quite meet' },
      { name: 'Ganymede’s Shadow', people: 'Callistans', when: 'a shadow transit of Ganymede, seen from Callisto' },
      { name: 'The Squeeze', people: 'Tideborn', when: 'Europa’s closest approach to Jupiter, every 3.55 days' },
      { name: 'Jovian New Year', people: 'Callistans', when: 'almost unmarked: “Jupiter has no seasons, only paperwork”', next: (t) => nextLs('jupiter', t, 0) },
    ],
    deep: 'Io’s volcanoes are powered by the resonance’s tidal flexing. Callistan stories make Io the sibling who burns because she is pulled from both sides.',
  },
  europa: {
    settlers: {
      name: 'The Almanac-keepers of Callisto',
      where: 'Callisto, the one large moon outside the radiation belts',
      story: 'Jupiter is tilted only 3°, so it has almost no seasons and its year is bookkeeping. What matters is the moons, and the calendar is an almanac of their eclipses, transits and conjunctions.',
      time: 'Ganymede’s orbit, 7.15 Earth days, is nearly an Earth week. It is the civil week, with Europa’s half-week and Io’s quarter-week as work shifts, all locked together by the 1 : 2 : 4 resonance.',
      voice: 'On Earth they ask what season it is. Here we ask whose shadow it is.',
    },
    native: {
      name: 'The Tideborn of Europa',
      where: 'Europa’s ocean, under 10–30 km of ice',
      basis: 'Europa has a salt-water ocean kept liquid by tidal heat from the resonance (Galileo, Juno). Sagan and Salpeter (1976) also imagined “sinkers, floaters and hunters” in Jupiter’s own atmosphere.',
      story: 'A people of the vents on the ocean floor, who have never seen Jupiter. Their clock is the tide: Europa’s slightly oval orbit squeezes the ocean every 3.55 days, in a pattern set by the resonance that repeats but never quite closes. Their music is built on that beat.',
      humans: 'Creatures of the cold, empty outside, beyond the ice; their word for humans means “those who have no water around them”.',
    },
    meet: 'The Three Who Never Meet is the Tideborn’s oldest story: Io, Europa and Ganymede can never all line up. The Callistans keep the resonance by sight, the Tideborn by feel, and when the two disagree the Tideborn are usually right.',
    holidays: [
      { name: 'The Three Who Never Meet', people: 'Tideborn, then Callistans', when: 'the near-alignment of Io, Europa and Ganymede, every 7.05 days; they never quite meet' },
      { name: 'Ganymede’s Shadow', people: 'Callistans', when: 'a shadow transit of Ganymede, seen from Callisto' },
      { name: 'The Squeeze', people: 'Tideborn', when: 'Europa’s closest approach to Jupiter, every 3.55 days' },
      { name: 'Jovian New Year', people: 'Callistans', when: 'almost unmarked: “Jupiter has no seasons, only paperwork”', next: (t) => nextLs('jupiter', t, 0) },
    ],
    deep: 'Io’s volcanoes are powered by the resonance’s tidal flexing. Callistan stories make Io the sibling who burns because she is pulled from both sides.',
  },
  titan: {
    settlers: {
      name: 'The Titan Settlers',
      where: 'Domed towns on Titan’s lakeshores',
      story: 'Titan has a thick atmosphere, methane rain and lakes. The settlers’ working calendar counts Titan days of 16 Earth days (their months), nested in Saturn’s 7.4-year seasons, with Saturn hanging fixed in the sky above the near side. The ring stations floating in Saturn’s air keep the same civil calendar.',
      time: 'Each long day is split by the light under the orange haze into four weeks, Glimmer, Amber, Rust and Murk, and a leap long day, the Lantern Day, is added in four years of every seven.',
      voice: 'On Earth you can tell the time by the Sun. Here you tell it by the colour of the haze.',
    },
    native: {
      name: 'The Slow Ones of Titan',
      where: 'Titan’s methane and ethane lakes, at −179 °C',
      basis: 'McKay and Smith (2005) proposed methane-based life on Titan, breathing hydrogen and eating acetylene. Chemistry that cold would run very slowly.',
      story: 'Their bodies run so slowly that a 16-day Titan day passes like an hour, and a 7.4-year Saturn season feels like an Earth season does to us. Of all the peoples, only they find the planet’s own year a natural, human-scale year: rain moving pole to pole is their spring and autumn, lakes filling and drying their harvest.',
      humans: 'A blur. Humans arrive, build, argue and die between two of the Slow Ones’ meals. The first Slow One to speak with humans is still mid-sentence, three human generations later.',
      today: (c) => `To the Slow Ones it is ${c.seasonName}, ${Math.round(c.seasonFraction * 100)}% of the way through.`,
    },
    meet: 'The settlers’ Titan days are too quick for the Slow Ones to perceive. The Thin Day falls about twice in a Slow One’s year; they call it “the ring closing its eye”.',
    holidays: [
      { name: 'The Thin Day', people: 'everyone', when: 'the ring-plane crossing at each equinox, ~every 14.7 years', next: (t) => Math.min(nextLs('saturn', t, 0), nextLs('saturn', t, 180)) },
      { name: 'The Emergence', people: 'ring stations', when: 'the day the sun clears the rings on its way to summer, at a station’s latitude' },
      { name: 'Titan’s Dark', people: 'Titan settlers', when: 'near equinox, when Saturn eclipses the sun once every Titan day' },
      { name: 'The Lantern Day', people: 'Titan settlers', when: 'the leap long day, a 675th Titan day added at the end of four years in every seven' },
      { name: 'The Long Rains', people: 'Slow Ones', when: 'northern summer on Titan, when the northern lakes fill', next: (t) => nextLs('saturn', t, 90) },
    ],
    deep: 'The rings may be only a few hundred million years old and are slowly raining onto Saturn. A Titan sect preaches that the calendar must one day be rewritten without them.',
  },
  titania: {
    settlers: {
      name: 'The Generations',
      where: 'Titania and orbiting habitats',
      story: 'The year is longer than a life, so the calendar’s four panels are generations: you belong to the panel you were born in. Each pole gets about 42 years of light, then 42 of night. Contracts, land and debts are written in panels, not years.',
      time: 'The equinox of 2007 opened the current Uranus year; its northern midsummer falls in 2030.',
      voice: 'You are a Third-Panel child: born into northern summer, raised in long light. Your grandparents speak of the dark with the reverence of people who survived it.',
    },
    native: {
      name: 'The Migrants',
      where: 'Titania’s thin ocean under the ice',
      basis: 'The most speculative of the seven. Models (2023) suggest Uranus’s larger moons, Titania among them, could hold thin oceans. Sunlight here is about 1/400 of Earth’s.',
      story: 'They feed on a faint warmth that follows the sun, where 42 years of light thin the ice above. So they migrate toward the sunlit pole, a journey longer than a life: each generation is born on the march. Their calendar is a route, not a cycle; only the equinox, when the light changes hemispheres and the whole people turns around, is fixed.',
      humans: 'People who stay still — the strangest thing about humans, and frightening, since staying still means freezing.',
      today: (c) => `The light is on the ${c.decl >= 0 ? 'north' : 'south'}; the march heads ${c.decl >= 0 ? 'north' : 'south'}. The Turning comes ${until(c.nextEquinox, c.t)}.`,
    },
    meet: 'The Generations’ four panels are, unknowingly, the Migrants’ four stages of the march. When the settlers learned this, the Turning became a shared festival: one people celebrates, the other turns around.',
    holidays: [
      { name: 'The Turning', people: 'Generations and Migrants', when: 'each equinox, ~42 years apart', next: (t) => Math.min(nextLs('uranus', t, 0), nextLs('uranus', t, 180)) },
      { name: 'Midsummer at the Pole', people: 'Generations', when: 'each solstice: a pilgrimage season to the sunlit hemisphere', next: (t) => Math.min(nextLs('uranus', t, 90), nextLs('uranus', t, 270)) },
      { name: 'The Eclipse Years', people: 'Generations', when: 'around each equinox, when the moons eclipse one another' },
    ],
    deep: 'Something knocked Uranus on its side long ago. The Generations call it “the Blow”, and say “a Uranus year” for any great upheaval.',
  },
  triton: {
    settlers: {
      name: 'The Archivists of Triton',
      where: 'Triton, the most remote settlement',
      story: 'One Neptune year, 164.8 Earth years, outlasts anyone alive. The calendar is an archive: an orbital arc measured in centuries, with the station date and a Triton track at the centre. The keepers tend a record no one alive will see completed.',
      time: 'Triton orbits backwards every 5.88 days. Its week runs “the wrong way” against every other clock in the system, and feast days count down, not up.',
      voice: 'Nothing we write here will be read by anyone who remembers us. We write anyway. The archive is a letter to the ring.',
    },
    native: {
      name: 'The Fallen',
      where: 'Triton’s buried ocean',
      basis: 'Triton may hold an ocean warmed by the tides of its capture; Voyager 2 saw nitrogen geysers in 1989; and Triton is spiralling slowly inward.',
      story: 'Their origin myth is true: their world was captured from the outer dark and orbits backwards. Triton’s orbit is nearly round, so they feel no short tide; they keep time by Triton’s long seasons, the Sun’s slow swing between its poles that wakes the southern geysers. Through the slow tightening of their orbit over the ages, they know they are falling. Their story ends in the ring.',
      humans: 'Newcomers to the end of the world, who came to watch a story with only one ending. The Fallen find this either very rude or very kind, and have not decided which.',
    },
    meet: 'The Archivists’ vow, “until the ring”, is the Fallen’s phrase, taken up when the Archivists learned the Fallen had been keeping a record far longer than humans have existed. The backward-counting week is borrowed too.',
    holidays: [
      { name: 'Return Day', people: 'Archivists', when: 'Neptune back where it was discovered (1846, 2011, …)', next: (t) => nextCycle(t, NEPTUNE_FOUND, P.PERIODS.neptune.orbit) },
      { name: 'The Backward Week', people: 'Fallen, then Archivists', when: 'every 5.88 days, counted down' },
      { name: 'Geyser Season', people: 'Fallen', when: 'when the summer sun reaches Triton’s southern cap and the plumes erupt' },
    ],
    deep: 'Triton is falling. In a few billion years it will be torn apart and may become rings. Every archive closes with the phrase “until the ring”.',
  },
};

const SEASONS = ['northern spring', 'northern summer', 'northern autumn', 'northern winter'];

function context(planet, rd) {
  const t = rd + 0.5;
  const sun = P.sunFromPlanet(planet, t);
  const c = { t, ls: sun.ls, decl: sun.declination, distance: sun.distance };
  c.seasonName = SEASONS[Math.floor(sun.ls / 90)];
  c.seasonFraction = (sun.ls % 90) / 90;
  if (planet === 'mercury') c.lastPeri = nextApsis('mercury', t - P.PERIODS.mercury.orbit, 1);
  if (planet === 'mercury' && c.lastPeri > t) c.lastPeri -= P.PERIODS.mercury.orbit;
  if (planet === 'venus') c.nextVenusEarth = nextCycle(t, VENUS_INFERIOR, 583.924);
  if (planet === 'uranus') c.nextEquinox = Math.min(nextLs('uranus', t, 0), nextLs('uranus', t, 180));
  return c;
}

export function peopleCard(parent, p, kind, c) {
  const card = parent.append('article').attr('class', `story-people ${kind}`);
  card.append('p').attr('class', 'story-kicker').text(kind === 'indigenous' ? 'Indigenous people' : 'Settlers');
  card.append('h4').text(p.name);
  card.append('p').attr('class', 'story-where').text(p.where);
  if (p.basis) card.append('p').attr('class', 'story-basis').html('<strong>Real basis:</strong> ').append('span').text(p.basis);
  card.append('p').text(p.story);
  if (p.time) card.append('p').text(p.time);
  if (p.humans) card.append('p').html('<strong>How they see humans:</strong> ').append('span').text(p.humans);
  if (p.today) card.append('p').attr('class', 'story-today').html('<strong>Today:</strong> ').append('span').text(p.today(c));
  if (p.voice) card.append('blockquote').text(p.voice);
}

/** The backstory section for a planet page. */
/** Whose holidays are whose: the names the holiday table uses for each people. */
const KEPT_BY = {
  mercury: { settlers: ['Dawnwalkers'], indigenous: ['Underfrost'] },
  venus: { settlers: ['Cloudborne'], indigenous: ['Veil'] },
  mars: { settlers: ['Gatekeepers'], indigenous: ['Deep Brine'] },
  jupiter: { settlers: ['Cloud Divers'], indigenous: ['Floaters'] },
  saturn: { settlers: ['ring stations'], indigenous: ['Hexagon Riders'] },
  uranus: { settlers: ['Driftholds'], indigenous: ['Storm Singers'] },
  neptune: { settlers: ['Windriders'], indigenous: ['Dark Spot Folk'] },
  callisto: { settlers: ['Callistans'] },
  europa: { indigenous: ['Tideborn'] },
  titan: { settlers: ['Titan settlers'], indigenous: ['Slow Ones'] },
  titania: { settlers: ['Generations'], indigenous: ['Migrants'] },
  triton: { settlers: ['Archivists'], indigenous: ['Fallen'] },
};

/**
 * The people of the current lens (Settlers or Indigenous): who they are, how
 * they met the other people, and the holidays they keep. The Science lens has
 * no peoples section.
 */
export function drawStory(extra, cal, rd, lens, key = cal.planet) {
  const planet = cal.planet;
  const s = STORIES[key];
  if (!s || lens === 'science') return;
  const c = context(planet, rd);
  const p = lens === 'indigenous' ? s.native : s.settlers;
  const section = extra.append('section').attr('class', 'planet-story');
  section.append('p').attr('class', 'story-note')
    .text('A made-up setting built on real astronomy. Computed from published models (approximate): orbits, seasons, moon positions and the dates of events that follow from them. Invented: the peoples, their names, holidays and civil rules (weeks, months, leap rules). Lₛ is how far the planet has travelled around the Sun since its northern spring began, in degrees (0° to 360°).');
  peopleCard(section.append('div').attr('class', 'story-pair one'), p, lens, c);
  if (lens === 'indigenous') {
    section.append('h4').attr('class', 'story-sub').text('Meeting the settlers');
    section.append('p').text(s.meet);
  }
  const keys = KEPT_BY[key]?.[lens] ?? [];
  const mine = s.holidays.filter((h) => h.people === 'everyone' || keys.some((k) => h.people.includes(k)));
  if (mine.length) {
    section.append('h4').attr('class', 'story-sub').text('Their holidays');
    const table = section.append('table').attr('class', 'why-table story-holidays');
    table.append('thead').append('tr').selectAll('th').data(['Holiday', 'Kept by', 'When', 'Next']).join('th').text((x) => x);
    table.append('tbody').selectAll('tr').data(mine).join('tr').each(function row(h) {
      const tr = d3.select(this);
      const next = h.next ? h.next(c.t) : null;
      tr.append('td').text(h.name);
      tr.append('td').text(h.people);
      tr.append('td').text(h.when);
      tr.append('td').text(next ? `${h.approx ? 'about ' : ''}${fmtDate(next)} (${until(next, c.t)})` : '—');
    });
  }
  if (lens === 'settlers') {
    section.append('h4').attr('class', 'story-sub').text('Deep time');
    section.append('p').text(s.deep);
  }
}
