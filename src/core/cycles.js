// Cycles of days, simultaneous cycles, and cycles of years
// (Calendrical Calculations §1.10–§1.12, pp. 27–39).

import { mod, amod, gcd, lcm, modInverse } from './math.js';
import * as Q from './rational.js';

// ---------------------------------------------------------------------------
// §1.10 Cycles of days

export const SUNDAY = 0; // (1.44)
export const MONDAY = 1; // (1.45)
export const TUESDAY = 2; // (1.46)
export const WEDNESDAY = 3; // (1.47)
export const THURSDAY = 4; // (1.48)
export const FRIDAY = 5; // (1.49)
export const SATURDAY = 6; // (1.50)

export const WEEKDAY_NAMES = Object.freeze([
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
]);

/** day-of-week-from-fixed (1.51). R.D. 1 is a Monday. */
export const dayOfWeekFromFixed = (date) => mod(date - 0 - SUNDAY, 7);

/** kday-on-or-before (1.53): weekday k in the 7-day period ending on date. */
export const kdayOnOrBefore = (k, date) => date - dayOfWeekFromFixed(date - k);

/** kday-on-or-after (1.58) */
export const kdayOnOrAfter = (k, date) => kdayOnOrBefore(k, date + 6);

/** kday-nearest (1.59) */
export const kdayNearest = (k, date) => kdayOnOrBefore(k, date + 3);

/** kday-before (1.60) */
export const kdayBefore = (k, date) => kdayOnOrBefore(k, date - 1);

/** kday-after (1.61) */
export const kdayAfter = (k, date) => kdayOnOrBefore(k, date + 7);

/**
 * Last day (or moment) on or before d carrying label k in an m-cycle where
 * day 0 has label `shift` (Δ): d − ((d + Δ − k) mod m) (1.54).
 * Valid for non-integer d, k, Δ and m, and for cycles based at any a.
 */
export const cycleOnOrBefore = (d, k, m, shift = 0) => d - mod(d + shift - k, m);

/** First label-k moment at or after d: d + ((k − d − Δ) mod m) (1.57). */
export const cycleOnOrAfter = (d, k, m, shift = 0) => d + mod(k - d - shift, m);

// ---------------------------------------------------------------------------
// §1.11 Simultaneous cycles

/**
 * Label of day n in two simultaneous cycles of lengths c and d (1.63).
 * Day 0 has label ⟨Γ, Δ⟩. With base 1 the labels run 1…c and 1…d via amod,
 * e.g. the Mayan tzolkin is cycleLabel(n, {c:13, d:20, gamma:3, delta:19, base:1}).
 */
export function cycleLabel(n, { c, d, gamma = 0, delta = 0, base = 0 }) {
  const wrap = base === 1 ? amod : mod;
  return [wrap(n + gamma, c), wrap(n + delta, d)];
}

/**
 * True when ⟨a, b⟩ can occur at all (1.67): gcd(c, d) divides b − a + Γ − Δ.
 * The test is the same for 0- and 1-based labels.
 */
export function isPossibleCyclePair(a, b, { c, d, gamma = 0, delta = 0 }) {
  return mod(b - a + gamma - delta, gcd(c, d)) === 0;
}

/**
 * Position n in [0, lcm(c, d)) of the day labeled ⟨a, b⟩ (1.65), or null if
 * the pair never occurs. Labels are given in the cycle's own base, so this
 * inverts `cycleLabel` with the same spec.
 *
 * For base 1, label = ((n + Γ − 1) mod c) + 1, i.e. a 0-based cycle with
 * label a − 1 and shift Γ − 1. The base cancels in a − Γ and b − a + Γ − Δ,
 * so (1.65) applies to the raw labels unchanged.
 */
export function cyclePosition(a, b, { c, d, gamma = 0, delta = 0 }) {
  const spec = { c, d, gamma, delta };
  if (!isPossibleCyclePair(a, b, spec)) return null;
  const g = gcd(c, d);
  const k = d / g === 1 ? 0 : modInverse(c / g, d / g);
  return mod(a - gamma + (c * k * (b - a + gamma - delta)) / g, lcm(c, d));
}

// ---------------------------------------------------------------------------
// §1.12 Cycles of years: l leap years spread evenly over a c-year cycle,
// with year 0 at position Δ in the cycle, ordinary years of L units.
// Table 1.4 supplies the constants; see `LEAP_CYCLES` below.

/** Leap test (1.70): ((y + Δ) · l mod c) < l. */
export function isCycleLeapYear(y, { c, l, delta = 0 }) {
  return mod((y + delta) * l, c) < l;
}

/** Leap years in years 1 … y − 1 (1.72). Negative when y ≤ 0. */
export function leapYearsBefore(y, { c, l, delta = 0 }) {
  return Math.floor((l * y - l + mod(delta * l, c)) / c);
}

/** Units (days or months) in years 1 … y − 1 (1.73). Negative for y ≤ 0. */
export function unitsBeforeYear(y, spec) {
  return leapYearsBefore(y, spec) + spec.L * (y - 1);
}

/** Year containing unit n, counting n = 0 as the first unit of year 1 (1.77). */
export function yearFromUnits(n, { c, l, delta = 0, L }) {
  return Math.floor((c * n + c * L + l - 1 + c - mod(l * delta, c)) / (c * L + l));
}

// Mean-year formulation (1.78)–(1.81). L̄ and δ are exact rationals; build them
// with `rational(n, d)` from rational.js. Results are BigInt-exact and returned
// as Numbers when safe.

/** First unit of calendar year y: ⌊(y − 1)L̄ + δ⌋ (1.78). */
export function meanYearStart(y, { meanLength, offset }) {
  return Q.toSafeInteger(Q.floor(Q.add(Q.mul(y - 1, meanLength), offset)));
}

/** Leap test (1.79): ((δ + (y − 1)L̄) mod 1) ≥ 1 − (L̄ mod 1). */
export function isMeanLeapYear(y, { meanLength, offset }) {
  const position = Q.frac(Q.add(offset, Q.mul(y - 1, meanLength)));
  return Q.compare(position, Q.sub(1, Q.frac(meanLength))) >= 0;
}

/** Year containing unit n: ⌈(n + 1 − δ) / L̄⌉ (1.81). */
export function meanYearFromUnits(n, { meanLength, offset }) {
  return Q.toSafeInteger(Q.ceil(Q.div(Q.sub(n + 1, offset), meanLength)));
}

/** δ = (Δ · l / c) mod 1 (1.80): mean-year offset equivalent to a Δ cycle. */
export function offsetFromCycle({ c, l, delta = 0 }) {
  return Q.frac(Q.rational(delta * l, c));
}

/** L̄ = (cL + l) / c, the mean year length of a Δ cycle. */
export function meanLengthFromCycle({ c, l, L }) {
  return Q.rational(c * L + l, c);
}

/**
 * Constants of Table 1.4 (p. 33). Units are days unless noted.
 * The Ecclesiastical row's printed δ (1/19 month) disagrees with its own
 * rule, (13 × 7 / 19) mod 1 = 15/19; we store c, l, Δ and derive δ.
 * The old Hindu lunisolar row has no Δ and is stored in mean-year form.
 */
export const LEAP_CYCLES = Object.freeze({
  julianCE: Object.freeze({ c: 4, l: 1, delta: 0, L: 365, section: '3.1' }),
  julianBCE: Object.freeze({ c: 4, l: 1, delta: 1, L: 365, section: '3.1' }),
  coptic: Object.freeze({ c: 4, l: 1, delta: 1, L: 365, section: '4.1' }),
  islamic: Object.freeze({ c: 30, l: 11, delta: 4, L: 354, section: '6.1' }),
  islamicVariant: Object.freeze({ c: 30, l: 11, delta: 15, L: 354, section: '6.1' }),
  hebrewMonths: Object.freeze({ c: 19, l: 7, delta: 11, L: 12, unit: 'month', section: '7.1' }),
  ecclesiasticalMonths: Object.freeze({ c: 19, l: 7, delta: 13, L: 12, unit: 'month', section: '8.1' }),
  persianArithmetic: Object.freeze({ c: 128, l: 31, delta: 38, L: 365, section: '14.3' }),
  oldHinduLunisolarMonths: Object.freeze({
    meanLength: Q.rational(2226389, 180000),
    offset: Q.rational(2093611, 2160000),
    unit: 'month',
    yearZeroBased: true,
    section: '9.3',
  }),
});
