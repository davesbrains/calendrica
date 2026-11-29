// The Martian calendar of markdowns/Planetary_Calendars_Transcription.md: the year begins at the
// northern spring equinox (Ls = 0°); twelve months each span 30° of solar
// longitude (46 to 67 sols); a new month begins on the sol containing the
// crossing at the reference meridian (Airy-0); sols are counted in
// Coordinated Mars Time (MTC). Mars Years follow Piqueux et al. (2015): Mars
// Year 1 began on 11 April 1955.
//
// Solar longitude, Mars Sol Date and MTC follow Allison & McEwen (2000), the
// algorithm of NASA GISS's Mars24 (with the corrections of its web notes).

import { mod } from '../core/math.js';
import { ephemerisCorrection } from '../astronomy/basics.js';
import { fixedFromGregorian } from '../calendars/gregorian.js';

const D = Math.PI / 180;
const JD_FROM_RD = 1721424.5;
const MARS_SOL = 1.0274912517; // Earth days per sol
export const MARS_YEAR_DAYS = 686.9726; // mean tropical year, Earth days
export const MARS_YEAR_SOLS = MARS_YEAR_DAYS / MARS_SOL; // ≈ 668.59

const jdTT = (t) => t + ephemerisCorrection(t) + JD_FROM_RD;

/** Allison & McEwen (2000): Ls in degrees at moment t (U.T., R.D.). */
export function marsSolarLongitude(t) {
  const dt = jdTT(t) - 2451545.0;
  const m = 19.3871 + 0.52402073 * dt;
  const alphaFMS = 270.3871 + 0.524038496 * dt;
  const PBS = [
    [0.0071, 2.2353, 49.409], [0.0057, 2.7543, 168.173], [0.0039, 1.1177, 191.837], [0.0037, 15.7866, 21.736],
    [0.0021, 2.1354, 15.704], [0.0020, 2.4694, 95.528], [0.0018, 32.8493, 49.095],
  ].reduce((sum, [a, tau, phi]) => sum + a * Math.cos(((0.985626 * dt) / tau + phi) * D), 0);
  const equationOfCenter = (10.691 + 3.0e-7 * dt) * Math.sin(m * D) + 0.623 * Math.sin(2 * m * D) + 0.050 * Math.sin(3 * m * D)
    + 0.005 * Math.sin(4 * m * D) + 0.0005 * Math.sin(5 * m * D) + PBS;
  return mod(alphaFMS + equationOfCenter, 360);
}

/** Mars Sol Date: sols since 29 December 1873 (MTC midnight), continuous. */
export const marsSolDate = (t) => (jdTT(t) - 2451549.5) / MARS_SOL + 44796.0 - 0.0009626;
/** Moment (U.T., R.D.) at a Mars Sol Date. */
export function momentFromMarsSolDate(msd) {
  let t = (msd - 44796.0 + 0.0009626) * MARS_SOL + 2451549.5 - JD_FROM_RD;
  for (let i = 0; i < 3; i += 1) t = (msd - 44796.0 + 0.0009626) * MARS_SOL + 2451549.5 - JD_FROM_RD - ephemerisCorrection(t);
  return t;
}
/** Coordinated Mars Time (hours) at moment t: mean solar time at Airy-0. */
export const coordinatedMarsTime = (t) => mod(24 * marsSolDate(t), 24);

/** Moment of Ls = λ at or after moment t (Ls increases through each Mars year). */
export function marsSolarLongitudeAtOrAfter(lambda, t) {
  const start = marsSolarLongitude(t);
  const need = mod(lambda - start, 360);
  if (need === 0) return t;
  const gained = (x) => mod(marsSolarLongitude(x) - start, 360);
  let lo = t;
  let hi = Math.min(t + (need / 360) * MARS_YEAR_DAYS + 90, t + MARS_YEAR_DAYS - 1);
  while (gained(hi) < need) hi = Math.min(hi + 10, t + MARS_YEAR_DAYS - 0.01);
  while (hi - lo > 1e-6) {
    const mid = (lo + hi) / 2;
    if (gained(mid) >= need) hi = mid; else lo = mid;
  }
  return hi;
}

/** Mars Year 1 began at Ls 0 on 11 April 1955 (Piqueux et al. 2015). */
export const MARS_YEAR_1_START = marsSolarLongitudeAtOrAfter(0, fixedFromGregorian({ year: 1955, month: 4, day: 1 }));

/** Mars Year containing moment t. */
export const marsYear = (t) => Math.floor((t - MARS_YEAR_1_START) / MARS_YEAR_DAYS - marsSolarLongitude(t) / 360 + 0.5) + 1;

export const MARS_MONTH_GATES = Object.freeze({
  1: { name: 'First Light', ls: 0, marker: 'open gate' },
  4: { name: 'High Sun', ls: 90, marker: 'raised point' },
  7: { name: 'Balance', ls: 180, marker: 'two equal opposing cuts' },
  10: { name: 'Long Night', ls: 270, marker: 'low, closed gate' },
});

/** Sol number (integer MSD) of the sol containing moment t. */
const solOf = (t) => Math.floor(marsSolDate(t));

/**
 * The Martian civil date of moment t: { year, month (1–12), sol (of month),
 * msd (sol number), mtc (hours), ls }.
 */
export function marsDateFromMoment(t) {
  const sol = solOf(t);
  const endOfSol = momentFromMarsSolDate(sol + 1);
  const lsEnd = marsSolarLongitude(endOfSol);
  const month = Math.floor(lsEnd / 30) + 1;
  // The month began on the sol containing the crossing of its boundary.
  const boundary = (month - 1) * 30;
  const crossing = marsSolarLongitudeAtOrAfter(boundary, endOfSol - 75);
  const startSol = solOf(crossing);
  return {
    year: marsYear(endOfSol),
    month,
    sol: sol - startSol + 1,
    msd: sol,
    mtc: coordinatedMarsTime(t),
    ls: marsSolarLongitude(t),
    monthStart: { sol: startSol, crossing },
  };
}

/** The twelve months of a Mars year: { month, ls, crossing (moment), startSol, sols }. */
export function marsYearMonths(year) {
  const start = MARS_YEAR_1_START + (year - 1) * MARS_YEAR_DAYS - 30;
  const crossings = [];
  let t = start;
  for (let k = 0; k <= 12; k += 1) {
    t = marsSolarLongitudeAtOrAfter(mod(k * 30, 360), t);
    crossings.push(t);
    t += 20;
  }
  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    ls: i * 30,
    crossing: crossings[i],
    startSol: solOf(crossings[i]),
    sols: solOf(crossings[i + 1]) - solOf(crossings[i]),
    gate: MARS_MONTH_GATES[i + 1] ?? null,
  }));
}

/** “42 · 08 · 12”: year, two-digit month and sol. */
export const formatMarsDate = ({ year, month, sol }) => `${year} · ${String(month).padStart(2, '0')} · ${String(sol).padStart(2, '0')}`;

/** Hours to “hh:mm” in MTC. */
export const formatMarsTime = (hours) => {
  const m = Math.floor(hours * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/**
 * The compact stamp: the season gate marker of the month's quarter, the
 * month's position after that gate (0–2), and the sol as five-sol bars and
 * one-sol notches.
 */
export function marsStamp({ month, sol }) {
  const gateMonth = month - ((month - 1) % 3);
  return { gate: MARS_MONTH_GATES[gateMonth], afterGate: (month - 1) % 3, bars: Math.floor(sol / 5), notches: sol % 5 };
}

/**
 * The five-sol week of a month: sol 1–5 is week 1, sol 6–10 week 2, and so on,
 * with the day 1–5 within it. A proposal, not a Mars convention; five sols
 * because Deimos returns to the same place in the sky every ~5.3 sols. The
 * date stamp's five-sol bars count the same weeks.
 */
export const deimosWeekOf = (sol) => ({ week: Math.floor((sol - 1) / 5) + 1, day: ((sol - 1) % 5) + 1 });

/**
 * Divisions of the Mars year by solar longitude, like the months but of any
 * size: the division containing moment t (1-based index), the sol of it, and
 * its start and length in sols. As with the months, a division begins on the
 * sol (at Airy-0) containing the crossing of its starting Lₛ, judged by the
 * Lₛ at the end of the sol. boundaries: ascending starting Lₛ, the first 0.
 */
export function marsDivisionOf(t, boundaries) {
  const sol = solOf(t);
  const endOfSol = momentFromMarsSolDate(sol + 1);
  const ls = marsSolarLongitude(endOfSol);
  let index = boundaries.length - 1;
  while (index > 0 && ls < boundaries[index]) index -= 1;
  if (ls < boundaries[0]) index = boundaries.length - 1; // a division running over the new year
  const span = (i) => mod((boundaries[(i + 1) % boundaries.length] ?? 360) - boundaries[i] || 360, 360) || 360;
  const crossing = marsSolarLongitudeAtOrAfter(boundaries[index], endOfSol - MARS_YEAR_DAYS * (span(index) / 360 + 0.15));
  const next = marsSolarLongitudeAtOrAfter(boundaries[(index + 1) % boundaries.length], crossing + 1);
  const startSol = solOf(crossing);
  return { index: index + 1, sol: sol - startSol + 1, startSol, sols: solOf(next) - startSol, crossing };
}

/**
 * The six climate stations of the Mars year: the Gatekeepers' months, cut by
 * the weather rather than in twelve equal arcs. Unequal because Mars moves
 * slowly near aphelion (Lₛ 71°) and fast near perihelion (Lₛ 251°).
 */
export const MARS_STATIONS = Object.freeze([
  { name: 'Thaw', ls: 0, note: 'northern spring: the north polar frost sublimes' },
  { name: 'Cloudbelt', ls: 40, note: 'near aphelion: cold and calm, water-ice clouds over the tropics' },
  { name: 'Stillness', ls: 140, note: 'clear late northern summer, before the dust' },
  { name: 'Dustrise', ls: 180, note: 'the dust season opens; the south polar frost retreats' },
  { name: 'Storm', ls: 250, note: 'perihelion: regional and global dust storms' },
  { name: 'Settling', ls: 330, note: 'the dust settles toward the new year' },
].map(Object.freeze));

/** The climate station containing moment t: { index, station, sol, startSol, sols }. */
export const marsStationOf = (t) => {
  const d = marsDivisionOf(t, MARS_STATIONS.map((s) => s.ls));
  return { ...d, station: MARS_STATIONS[d.index - 1] };
};

/**
 * The Gatekeepers' weeks run through the whole year, five sols each; the
 * three or four sols left after the last full week (the year is 668.6 sols)
 * belong to no week: the Gate Days before First Light, like the Egyptian
 * epagomenal days or the Maya Wayeb. solOfYear counts from 1.
 */
export function marsYearWeek(solOfYear, yearSols) {
  const full = Math.floor(yearSols / 5) * 5;
  if (solOfYear > full) return { gate: solOfYear - full, gates: yearSols - full };
  return { week: Math.floor((solOfYear - 1) / 5) + 1, day: ((solOfYear - 1) % 5) + 1 };
}

/**
 * The Deep Brine's year: four breaths between the four turns of the air
 * pressure (marsPressureSchematic, after Viking) — the lesser fullness (Lₛ 60°),
 * the Deep Exhale (150°, the thinnest air, south cap largest), the Full Breath
 * (250°, the fullest) and the Lesser Exhale (345°). Nearly equal: 191, 166,
 * 154 and 157 sols. The Lesser Inhale runs over the settlers' new year.
 */
export const MARS_BREATHS = Object.freeze([
  { name: 'The Long Exhale', ls: 60, turn: 'Lesser Fullness', note: 'the air thins slowly toward its thinnest, as the south cap grows in the southern winter' },
  { name: 'The Great Inhale', ls: 150, turn: 'Deep Exhale', note: 'the air fills fast as the south cap returns its carbon dioxide in the southern spring' },
  { name: 'The Great Exhale', ls: 250, turn: 'Full Breath', note: 'from the fullest air, thinning as the north cap begins to freeze' },
  { name: 'The Lesser Inhale', ls: 345, turn: 'Lesser Exhale', note: 'a smaller filling, as the north cap gives back its frost in the northern spring' },
].map(Object.freeze));

/** The breath containing moment t: { index, breath, sol, startSol, sols }. */
export const marsBreathOf = (t) => {
  const d = marsDivisionOf(t, MARS_BREATHS.map((b) => b.ls));
  return { ...d, breath: MARS_BREATHS[d.index - 1] };
};

