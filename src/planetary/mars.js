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

