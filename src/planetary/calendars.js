// The planetary calendars of markdowns/Planetary_Calendars_Transcription.md (Earth's is left out: the
// Earth calendars cover it). Each pairs a
// planetary cycle with a civil clock, shows the longest cycle first, and is
// lettered in its peoples' own scripts in the viewer. The script assignments,
// civil rules and epochs are design proposals; the astronomy is real.
//
// Conventions (where the design leaves them open):
// - Years begin at the planet's northern spring equinox (Ls = 0°) and are
//   counted from the same epoch as the Gregorian calendar: year 1 begins at
//   the first equinox on or after 1 January 1 C.E. (the planets are as old as
//   Earth; only the count's starting point is shared). Mercury, which has no
//   seasons, counts its years from perihelion and its solar cycles from the
//   same epoch. Mars also shows the scientific Mars Year (Piqueux 2015).
// - Day and station cycles use real periods: Mercury's solar day (175.94 d),
//   a Venus cloud-top station (the 4-day super-rotation), Mars sols, the
//   solar days of the giant planets, Titan's orbit (15.945 d) and Triton's
//   (5.877 d). Station cycles are counted from the start of each year.

import { mod } from '../core/math.js';
import { gregorianFromFixed, gregorian } from '../calendars/gregorian.js';
import { makeMoonCalendars } from './moons.js';
import { sunFromPlanet, localSolarTime, solarDayLength, PERIODS, angleCrossing, heliocentricLongitude } from './bodies.js';
import {
  marsDateFromMoment, marsYearMonths, formatMarsDate, formatMarsTime, marsStamp, MARS_MONTH_GATES, marsSolarLongitude,
  marsSolarLongitudeAtOrAfter, MARS_YEAR_1_START, MARS_YEAR_DAYS,
} from './mars.js';
import { jovianEvents, galileanMoons } from './jupiter-moons.js';
import { galacticDate } from './galactic.js';

/** The Galactic Standard overlay for a date (galactic.js). */
const withGalactic = (date, fraction, dayOfYear, yearDays, unit) => ({ ...date, galactic: { ...galacticDate(fraction, dayOfYear, yearDays), unit } });

const ls = (planet) => (t) => sunFromPlanet(planet, t).ls;

/** Last moment at or before t when f reaches target (f an angle increasing once per period). */
export function crossingAtOrBefore(f, target, t, period) {
  let c = angleCrossing(f, target, t - 1.02 * period, period);
  if (c > t) c = angleCrossing(f, target, t - 2.02 * period, period);
  for (let next = angleCrossing(f, target, c + period / 2, period); next <= t; next = angleCrossing(f, target, c + period / 2, period)) c = next;
  return c;
}

const cache = new Map();
const memo = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };

/** The shared epoch of the year counts: 1 January 1 C.E. (R.D. 1). */
export const PLANETARY_EPOCH = 1;
/** Start of year 1: the first crossing on or after the epoch. */
const yearOneStart = (key, f, period) => memo(`y1-${key}`, () => angleCrossing(f, 0, PLANETARY_EPOCH, period));

/** { year, start, end } of the year containing t, for angle f (0 at the start of the year). */
function yearOf(key, f, period, t) {
  const start = crossingAtOrBefore(f, 0, t, period);
  const end = angleCrossing(f, 0, start + period / 2, period);
  const y1 = yearOneStart(key, f, period);
  return { year: Math.round((start - y1) / period) + 1, start, end };
}

const fmtUT = (t) => {
  const g = gregorianFromFixed(Math.floor(t));
  const m = Math.floor(mod(t, 1) * 1440);
  return `${g.day} ${gregorian.monthName(g.month)} ${g.year}, ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} UT`;
};
export { fmtUT };

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const seasonOfLs = (x) => SEASONS[Math.floor(mod(x, 360) / 90)];

// ---------------------------------------------------------------------------

/** Start of Mercury's solar cycle 1: the first local midnight at the prime meridian on or after the epoch. */
const mercuryCycleOne = () => memo('mercury-cycle1', () => angleCrossing((x) => localSolarTime('mercury', x) * 15, 0, PLANETARY_EPOCH, solarDayLength('mercury')));

function mercury(t) {
  // The solar cycle: local midnight to midnight at the prime meridian, two orbits.
  const lst = (x) => localSolarTime('mercury', x) * 15; // degrees of the solar day
  const solarDay = solarDayLength('mercury');
  const cycleStart = crossingAtOrBefore(lst, 0, t, solarDay);
  const noon = angleCrossing(lst, 180, cycleStart, solarDay);
  const ring = t < noon ? 1 : 2;
  const ringStart = ring === 1 ? cycleStart : noon;
  const y1 = mercuryCycleOne();
  const hour = lst(t) / 15;
  const phases = [[0, 'before dawn'], [6, 'morning'], [12, 'afternoon'], [18, 'evening']];
  const year = yearOf('mercury-peri', (x) => mod(heliocentricLongitude('mercury', x) - 77.4578, 360), PERIODS.mercury.orbit, t);
  return withGalactic({
    cycle: Math.round((cycleStart - y1) / solarDay) + 1,
    ring,
    day: Math.floor(t - ringStart) + 1,
    hour,
    part: phases.reduce((best, p) => (hour >= p[0] ? p : best), phases[0])[1],
    orbitFraction: (t - year.start) / (year.end - year.start),
    year: year.year,
    ringStart,
    cycleStart,
    yearStart: year.start,
    yearEnd: year.end,
  }, (t - year.start) / (year.end - year.start), Math.floor(t - year.start) + 1, Math.round(year.end - year.start), 'Earth day');
}

function venus(t) {
  const year = yearOf('venus', ls('venus'), PERIODS.venus.orbit, t);
  const habitat = 1 / (1 / 4.0 + 1 / PERIODS.venus.orbit); // a station drifting with the 4-day cloud tops
  const elapsed = t - year.start;
  const cycle = Math.floor(elapsed / habitat) + 1;
  const phase = mod(elapsed / habitat, 1); // 0 = station dawn
  return withGalactic({ year: year.year, cycle, hour: phase * 24, lit: phase < 0.5, ls: sunFromPlanet('venus', t).ls, habitat, yearStart: year.start, yearEnd: year.end },
    elapsed / (year.end - year.start), cycle, Math.round((year.end - year.start) / habitat), 'station day');
}


/** Common-era Mars year of Mars Year (Piqueux) 1, which began on 11 April 1955. */
const marsEraOffset = () => memo('mars-era', () => {
  const y1 = marsSolarLongitudeAtOrAfter(0, PLANETARY_EPOCH);
  return Math.round((MARS_YEAR_1_START - y1) / MARS_YEAR_DAYS);
});

function mars(t) {
  const md = marsDateFromMoment(t);
  const months = marsYearMonths(md.year);
  const next = marsYearMonths(md.year + 1)[0];
  const yearStart = months[0].crossing;
  const base = { ...md, year: md.year + marsEraOffset(), marsYear: md.year, yearStart, yearEnd: next.crossing };
  const d = withGalactic(base, (t - yearStart) / (next.crossing - yearStart), md.msd - months[0].startSol + 1, next.startSol - months[0].startSol, 'sol');
  return { ...d, stamp: marsStamp(d), gate: MARS_MONTH_GATES[d.month - ((d.month - 1) % 3)], season: seasonOfLs(d.ls) };
}

function giant(planet) {
  return (t) => {
    const f = ls(planet);
    const year = yearOf(planet, f, PERIODS[planet].orbit, t);
    const sun = sunFromPlanet(planet, t);
    const solarDay = solarDayLength(planet);
    const hour = localSolarTime(planet, t);
    const hour0 = localSolarTime(planet, year.start);
    const sol = Math.round(((t - year.start) - ((hour - hour0) / 24) * solarDay) / solarDay) + 1;
    return withGalactic({ year: year.year, ls: sun.ls, declination: sun.declination, season: seasonOfLs(sun.ls), sol, hour, yearStart: year.start, yearEnd: year.end },
      (t - year.start) / (year.end - year.start), sol, Math.round((year.end - year.start) / solarDay), 'sol');
  };
}

function jupiter(t) {
  const base = giant('jupiter')(t);
  return { ...base, moons: galileanMoons(t).moons };
}

const TITAN = 15.945421;
function saturn(t) {
  const base = giant('saturn')(t);
  const quarter = Math.floor(base.ls / 90) + 1;
  const elapsed = t - base.yearStart;
  return { ...base, quarter, titanCycle: Math.floor(elapsed / TITAN) + 1, titanDay: Math.floor(mod(elapsed, TITAN)) + 1, ringOpening: base.declination };
}

/**
 * The Titan settlers' reckoned year: whole long days (Titan orbits), 674 in a
 * common year and 675 in a leap year, four leap years in every seven — as the
 * Hebrew calendar puts seven leap months in nineteen years — so the count
 * keeps within about half a long day of the true Saturn year (674.57 long
 * days in this model). The 675th long day of a leap year is the Lantern Day.
 * Epoch: the start of Saturn Year 68 (August 2009).
 */
const TITAN_EPOCH = 722877.4284482626;
const TITAN_EPOCH_YEAR = 68;
const TITAN_PATTERN = [1, 0, 1, 0, 1, 0, 1];
const titanYearStart = (n) => { const q = Math.floor(n / 7); const r = n - 7 * q; return 674 * n + 4 * q + TITAN_PATTERN.slice(0, r).reduce((a, b) => a + b, 0); };
export const titanLeapYear = (year) => TITAN_PATTERN[mod(year - TITAN_EPOCH_YEAR, 7)] === 1;
export function titanReckoning(t) {
  const L = Math.floor((t - TITAN_EPOCH) / TITAN);
  let n = Math.floor(L / (674 + 4 / 7));
  while (titanYearStart(n) > L) n -= 1;
  while (titanYearStart(n + 1) <= L) n += 1;
  const year = n + TITAN_EPOCH_YEAR;
  const leap = titanLeapYear(year);
  const longDay = L - titanYearStart(n) + 1;
  const start = TITAN_EPOCH + L * TITAN;
  return { year, longDay, leap, length: leap ? 675 : 674, lantern: longDay === 675, start, day: Math.floor(t - start) + 1 };
}

/**
 * Neptune's Triton weeks grouped in fives (the Archivists' and Windriders'
 * quintets): Triton cycle c (from 1, counted from the equinox) is week
 * ((c − 1) mod 5) + 1 of quintet ⌊(c − 1) / 5⌋ + 1.
 */
export const tritonQuintet = (cycle) => ({ quintet: Math.floor((cycle - 1) / 5) + 1, week: ((cycle - 1) % 5) + 1 });

function uranus(t) {
  const base = giant('uranus')(t);
  const panel = Math.floor(base.ls / 90) + 1;
  const panelStart = crossingAtOrBefore(ls('uranus'), (panel - 1) * 90, t, PERIODS.uranus.orbit);
  const solarDay = solarDayLength('uranus');
  return { ...base, panel, panelStart, habitatDay: Math.floor((t - panelStart) / solarDay) + 1 };
}

const TRITON = 5.876854;
function neptune(t) {
  const base = giant('neptune')(t);
  const elapsed = t - base.yearStart;
  return { ...base, tritonCycle: Math.floor(elapsed / TRITON) + 1, tritonPhase: mod(elapsed / TRITON, 1), stationDay: Math.floor(mod(elapsed, TRITON)) + 1, orbitFraction: elapsed / (base.yearEnd - base.yearStart) };
}

// ---------------------------------------------------------------------------

/**
 * Each calendar: planet, script and lettering style, `dateAt(t)` (moment
 * U.T.), `format(date)` (the English date, longest cycle first), `short(date)`
 * (a compact numeric stamp for the native script) and design notes.
 */
export const PLANETARY_CALENDARS = Object.freeze([
  {
    id: 'planet-mercury', planet: 'mercury', name: 'Mercury',
    script: 'mandalorian', style: { width: 'narrow', weight: 'regular', spacing: 'tight', note: 'tall and narrow with sharp cuts and tight spacing' },
    clocks: '88-Earth-day orbit, 176-Earth-day solar day',
    design: 'Two concentric orbit rings form one solar cycle (176 Earth days, sunrise to sunrise at the reference meridian, longitude 0°); dawn, noon, dusk and midnight are marked there. The day count is Earth days since the current orbit began, not a habitat’s workday: each people keeps its own (see the Settlers and Indigenous views).',
    dateAt: mercury,
    format: (d) => `Solar cycle ${d.cycle} · Orbit ${d.ring} · Earth day ${d.day} of the orbit (${d.part} at the reference meridian)`,
    short: (d) => `${d.cycle} ${d.ring} ${String(d.day).padStart(2, '0')}`,
  },
  {
    id: 'planet-venus', planet: 'venus', name: 'Venus',
    script: 'aurebesh', style: { width: 'broad', weight: 'regular', spacing: 'generous', note: 'broad with generous spacing, pale lettering on deep navy' },
    clocks: '225-Earth-day orbit, 117-Earth-day solar day',
    design: 'Three clocks, kept apart: the outer dial is the orbital year (225 Earth days, from the northern spring equinox); the inner dial is the station cycle, the light-and-work cycle of a cloud-top station assumed to drift round Venus with the super-rotating winds once every ~94 hours (a model value; the cloud tops circle in about 4 Earth days); and the ground below keeps its own slow solar day of 117 Earth days. “Hour” counts hours since the start of the current station cycle.',
    dateAt: venus,
    format: (d) => `Year ${d.year} · Station cycle ${d.cycle} · Hour ${Math.floor(d.hour)} of ${Math.round(d.habitat * 24)} (station in ${d.lit ? 'sunlight' : 'darkness'})`,
    short: (d) => `${d.year} ${String(d.cycle).padStart(2, '0')} ${String(Math.floor(d.hour)).padStart(2, '0')}`,
  },
  {
    id: 'planet-mars', planet: 'mars', name: 'Mars',
    script: 'mandalorian', style: { width: 'wide', weight: 'heavy', spacing: 'even', note: 'stencil-cut with squared corners and wide counters' },
    clocks: 'about 668.6 sols per year, 24 h 39 m 35 s per sol',
    design: 'Science view: twelve months, each a 30° sector of solar longitude (Lₛ), with four seasonal gates; sols at the Airy-0 meridian govern dates. The Gatekeepers’ view divides the same year into six climate stations instead (Thaw Lₛ 0°, Cloudbelt 40°, Stillness 140°, Dustrise 180°, Storm 250°, Settling 330°), and the Deep Brine’s into four breaths: Month 1 and Thaw begin together at Lₛ 0°, then their numbering diverges (Thaw runs on to Lₛ 40°, through Month 2).',
    dateAt: mars,
    format: (d) => `Year ${d.year} · Month ${d.month} (Lₛ ${(d.month - 1) * 30}°–${d.month * 30}°) · Sol ${d.sol}`,
    short: formatMarsDate,
    months: (year) => marsYearMonths(year - marsEraOffset()),
    time: (d) => formatMarsTime(d.mtc),
  },
  {
    id: 'planet-jupiter', planet: 'jupiter', name: 'Jupiter',
    script: 'aurebesh', style: { width: 'compact', weight: 'heavy', spacing: 'tight', note: 'heavy and compact with aligned numeric columns' },
    clocks: '11.9-Earth-year orbit, roughly 10-hour rotation',
    design: 'A station almanac headed by the Jovian year, with rows for eclipses, transits and conjunctions of Io, Europa, Ganymede and Callisto.',
    dateAt: jupiter,
    format: (d) => `Jovian Year ${d.year} · Jovian day ${d.sol} (9.9-hour days since the equinox)`,
    short: (d) => `${d.year} ${d.sol}`,
    events: jovianEvents,
  },
  {
    id: 'planet-saturn', planet: 'saturn', name: 'Saturn',
    script: 'aurebesh', style: { width: 'regular', weight: 'light', spacing: 'generous', note: 'light strokes and generous spacing along shallow arcs' },
    clocks: '29.4-Earth-year orbit, roughly 10.7-hour rotation',
    design: 'A ring-shaped seasonal calendar marking the equinoxes, when sunlight strikes the rings edge-on; the centre holds a Titan-based working calendar. Two Titan counts: the Science count numbers Titan orbits from the equinox itself (Titan cycle); the civil count of the peoples numbers whole long days from a year start fixed by a leap rule (four leap years in seven), so the two can differ by one near the start of a year.',
    dateAt: saturn,
    format: (d) => `Saturn Year ${d.year} · ${d.season} · Titan cycle ${d.titanCycle} since the equinox · Earth day ${d.titanDay} of it`,
    short: (d) => `${d.year} ${d.quarter} ${d.titanCycle} ${d.titanDay}`,
  },
  {
    id: 'planet-uranus', planet: 'uranus', name: 'Uranus',
    script: 'mandalorian', style: { width: 'wide', weight: 'regular', spacing: 'wide', note: 'wide and low with blunt terminals and long horizontal rules' },
    clocks: '84-Earth-year orbit, roughly 17-hour retrograde rotation',
    design: 'Four seasonal panels (about 21 Earth years each) form a generational record. The everyday date is the habitat day, one turn of Uranus (17.2 hours), counted from the start of the panel; in the peoples’ views ten habitat days make a tenday or verse.',
    dateAt: uranus,
    format: (d) => `Uranus Year ${d.year} · Panel ${d.panel} (${d.season}) · Habitat day ${d.habitatDay} (17.2-hour Uranus days since the panel began)`,
    short: (d) => `${d.year} ${d.panel} ${d.habitatDay}`,
  },
  {
    id: 'planet-neptune', planet: 'neptune', name: 'Neptune',
    script: 'mandalorian', style: { width: 'compact', weight: 'heavy', spacing: 'archival', note: 'compact lettering with deep cuts and archival spacing' },
    clocks: '165-Earth-year orbit, roughly 16-hour rotation',
    design: 'A centuries-scale almanac of orbital position around an outer arc; the centre holds the station date and a Triton track. How the counts nest: Earth days 1–6 make a Triton cycle (Triton’s 5.88-day orbit, counted from the equinox); in the peoples’ views five cycles make a quintet (about 29 days), and a Neptune year is a volume (or long orbit) of 164.8 Earth years.',
    dateAt: neptune,
    format: (d) => `Neptune Year ${d.year} · Triton cycle ${d.tritonCycle} since the equinox · Earth day ${d.stationDay} of it`,
    short: (d) => `${d.year} ${d.tritonCycle} ${d.stationDay}`,
  },
].map((c) => Object.freeze({ ...c, firstCountStart: () => FIRST_COUNT[c.planet](), yearRule: () => yearRule(c.planet) })));

// ---------------------------------------------------------------------------
// The year counts, described from the same definitions that compute them.

const dayText = (t) => {
  const g = gregorianFromFixed(Math.floor(t));
  return `${g.day} ${gregorian.monthName(g.month)} ${g.year < 1 ? `${1 - g.year} B.C.E.` : `${g.year}${g.year < 1000 ? ' C.E.' : ''}`}`;
};
/** The shared epoch, in words. */
export const PLANETARY_EPOCH_TEXT = dayText(PLANETARY_EPOCH);

/** Moment at which count 1 begins, per planet: Mercury's solar cycle 1, the others' year 1. */
const FIRST_COUNT = {
  mercury: mercuryCycleOne,
  mars: () => memo('mars-y1', () => marsSolarLongitudeAtOrAfter(0, PLANETARY_EPOCH)),
  ...Object.fromEntries(['venus', 'jupiter', 'saturn', 'uranus', 'neptune'].map((p) => [p, () => yearOneStart(p, ls(p), PERIODS[p].orbit)])),
};

/** How a planet's count is numbered, generated from the epoch and year-start rule above. */
export function yearRule(planet) {
  const first = dayText(FIRST_COUNT[planet]());
  if (planet === 'mercury') {
    return `Solar cycles run from local midnight to midnight at the prime meridian; cycle 1 is the first to begin on or after ${PLANETARY_EPOCH_TEXT} (it began ${first}, proleptic Gregorian). Mercury’s years, perihelion to perihelion, are counted from the same epoch.`;
  }
  const base = `Civil year 1, a proposed count, begins at the first northern spring equinox (Lₛ 0°) on or after ${PLANETARY_EPOCH_TEXT} (it began ${first}, proleptic Gregorian).`;
  if (planet === 'mars') {
    return `${base} The scientific Mars Year is a separate count (Clancy et al. 2000, extended by Piqueux et al. 2015) in which Mars Year 1 began on 11 April 1955; civil year = Mars Year + ${marsEraOffset()}.`;
  }
  return base;
}

export const planetaryCalendar = (id) => PLANETARY_CALENDARS.find((c) => c.id === id);
export { marsSolarLongitude };

/** The moon calendars (moons.js), sharing each planet's year. */
export const MOON_CALENDARS = makeMoonCalendars(planetaryCalendar);
export const moonCalendar = (id) => MOON_CALENDARS.find((c) => c.id === id);
