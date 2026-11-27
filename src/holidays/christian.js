// The ecclesiastical calendars: Easter and the movable feasts
// (Calendrical Calculations ch. 8, pp. 113–121). Each function takes a
// Gregorian year and returns a fixed date.

import { mod, quotient } from '../core/math.js';
import { SUNDAY, kdayAfter } from '../core/cycles.js';
import { APRIL, JUNE, fixedFromGregorian, gregorianNewYear } from '../calendars/gregorian.js';
import { fixedFromJulian } from '../calendars/julian.js';

/**
 * The Orthodox (Julian) paschal full moon: April 19 (Julian) minus the
 * shifted epact, the moon's age on April 5 (p. 115). Never April 19 itself.
 */
export function orthodoxPaschalMoon(gYear) {
  const shiftedEpact = mod(14 + 11 * mod(gYear, 19), 30);
  const jYear = gYear > 0 ? gYear : gYear - 1;
  return fixedFromJulian({ year: jYear, month: APRIL, day: 19 }) - shiftedEpact;
}

/** orthodox-easter (8.1): the Sunday after the Orthodox paschal full moon. */
export const orthodoxEaster = (gYear) => kdayAfter(SUNDAY, orthodoxPaschalMoon(gYear));

/** The paschal full moon of (8.2), counted from R.D. directly (p. 116). */
export function altOrthodoxPaschalMoon(gYear) {
  return 354 * gYear + 30 * quotient(7 * gYear + 8, 19) + quotient(gYear, 4) - quotient(gYear, 19) - 272;
}

/** alt-orthodox-easter (8.2) */
export const altOrthodoxEaster = (gYear) => kdayAfter(SUNDAY, altOrthodoxPaschalMoon(gYear));

/**
 * The Gregorian paschal full moon (p. 117): the epact corrected for the
 * century leap-year rule (−⌊3c/4⌋) and the Metonic drift (+⌊(5 + 8c)/25⌋),
 * then adjusted so it is never 0, and 1 only in the first half of the cycle.
 */
export function paschalMoon(gYear) {
  const century = quotient(gYear, 100) + 1;
  const shiftedEpact = mod(
    14 + 11 * mod(gYear, 19) - quotient(3 * century, 4) + quotient(5 + 8 * century, 25),
    30,
  );
  const adjustedEpact = shiftedEpact === 0 || (shiftedEpact === 1 && mod(gYear, 19) > 10)
    ? shiftedEpact + 1
    : shiftedEpact;
  return fixedFromGregorian({ year: gYear, month: APRIL, day: 19 }) - adjustedEpact;
}

/** easter (8.3): Gregorian Easter, used by Catholic and Protestant churches. */
export const easter = (gYear) => kdayAfter(SUNDAY, paschalMoon(gYear));

/** pentecost (8.4): 49 days after Easter. */
export const pentecost = (gYear) => easter(gYear) + 49;

/**
 * Movable feasts by their offset from Easter (pp. 119–121). Corpus Christi
 * is 63 days after Easter in the Catholic Church in the United States.
 */
export const EASTER_OFFSETS = Object.freeze({
  septuagesimaSunday: -63,
  sexagesimaSunday: -56,
  shroveSunday: -49,
  shroveMonday: -48,
  shroveTuesday: -47, // Mardi Gras
  ashWednesday: -46, // start of Lent
  passionSunday: -14,
  palmSunday: -7,
  maundyThursday: -3,
  goodFriday: -2,
  easter: 0,
  rogationSunday: 35,
  ascensionDay: 39,
  pentecost: 49,
  whitMonday: 50,
  trinitySunday: 56,
  corpusChristi: 60,
});

/** All movable feasts for a Gregorian year (Western rule), as { name: fixed date }. */
export function movableFeasts(gYear) {
  const e = easter(gYear);
  return Object.fromEntries(Object.entries(EASTER_OFFSETS).map(([name, offset]) => [name, e + offset]));
}

// Orthodox movable days (p. 121).

/** Orthodox Lent begins on Clean Monday, 48 days before Orthodox Easter. */
export const orthodoxLentBegins = (gYear) => orthodoxEaster(gYear) - 48;

/** Feast of Orthodoxy: the Sunday after Lent begins, 42 days before Orthodox Easter. */
export const feastOfOrthodoxy = (gYear) => orthodoxEaster(gYear) - 42;

/** Orthodox Pentecost: 49 days after Orthodox Easter. */
export const orthodoxPentecost = (gYear) => orthodoxEaster(gYear) + 49;

/**
 * The Orthodox Fast of the Apostles: from 8 days after Orthodox Pentecost
 * to June 28 (Julian). Returns [first, last] fixed dates; empty when Easter
 * is so late that the fast has no days.
 */
export function fastOfTheApostles(gYear) {
  const first = orthodoxPentecost(gYear) + 8;
  const jYear = gYear > 0 ? gYear : gYear - 1;
  const last = fixedFromJulian({ year: jYear, month: JUNE, day: 28 });
  return first <= last ? [first, last] : [];
}

/** The ecclesiastical year begins with Advent Sunday (p. 121), the Sunday nearest November 30. */
export { advent as ecclesiasticalNewYear } from './gregorian.js';

/** Day of the year of a fixed date (1-based), handy for Easter distribution counts. */
export const dayOfGregorianYear = (date, gYear) => date - gregorianNewYear(gYear) + 1;
