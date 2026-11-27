// The ISO week calendar (Calendrical Calculations ch. 5, pp. 79–81).
//
// A date is { year, week, day } with day 1 = Monday … 7 = Sunday. Week 1 is
// the week containing the year's first Thursday, so an ISO year is 52 or 53
// whole weeks and may start up to 3 days before or after Gregorian January 1.

import { amod, quotient } from '../core/math.js';
import { SUNDAY, THURSDAY, dayOfWeekFromFixed } from '../core/cycles.js';
import { defineCalendar } from './define.js';
import {
  GREGORIAN_EPOCH, DECEMBER, gregorianYearFromFixed, gregorianNewYear, gregorianYearEnd, nthKday,
} from './gregorian.js';

/** ISO epoch: R.D. 1, because January 1, 1 (Gregorian) was a Monday (p. 79). */
export const ISO_EPOCH = GREGORIAN_EPOCH;

/** fixed-from-iso (5.1) */
export function fixedFromIso({ year, week, day }) {
  return nthKday(week, SUNDAY, { year: year - 1, month: DECEMBER, day: 28 }) + day;
}

/**
 * iso-from-fixed (5.2). The default estimate uses the Gregorian year of
 * date − 3; pass { selfContained: true } for the p. 80 alternative
 * ⌊(date − 4)/(146097/400)⌋ + 1, done as one integer division.
 */
export function isoFromFixed(date, { selfContained = false } = {}) {
  const approx = selfContained
    ? quotient(400 * (date - 4), 146097) + 1
    : gregorianYearFromFixed(date - 3);
  const year = date >= fixedFromIso({ year: approx + 1, week: 1, day: 1 }) ? approx + 1 : approx;
  const week = 1 + quotient(date - fixedFromIso({ year, week: 1, day: 1 }), 7);
  const day = amod(date - 0, 7);
  return { year, week, day };
}

/** iso-long-year? (5.3): 53 weeks when January 1 or December 31 is a Thursday. */
export function isIsoLongYear(iYear) {
  return dayOfWeekFromFixed(gregorianNewYear(iYear)) === THURSDAY
    || dayOfWeekFromFixed(gregorianYearEnd(iYear)) === THURSDAY;
}

export const ISO_DAY_NAMES = Object.freeze([
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
]);

/** Weeks of an ISO year, for drawing; `shortName` labels the wheel. */
const structure = (year) => Array.from({ length: isIsoLongYear(year) ? 53 : 52 }, (_, i) => ({
  week: i + 1,
  name: `Week ${i + 1}`,
  shortName: `W${i + 1}`,
  days: 7,
}));

export const iso = defineCalendar({
  id: 'iso',
  name: 'ISO week',
  epoch: ISO_EPOCH,
  fields: ['year', 'week', 'day'],
  family: 'gregorian',
  kind: 'week',
  dayStart: 'midnight',
  yearNumbering: 'astronomical',
  weekStart: 1, // weeks run Monday … Sunday
  yearKinds: ['short year', 'long year'],
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 5, pages: '79–81' },
  notes: 'ISO 8601 week dates: a representation of the Gregorian calendar by year, week, and weekday. Years have 52 weeks, or 53 (“long”) in 71 of every 400.',
  supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
  toFixed: fixedFromIso,
  fromFixed: (date) => isoFromFixed(date),
  isLeapYear: isIsoLongYear,
  daysInYear: (year) => (isIsoLongYear(year) ? 371 : 364),
  structure,
  monthName: (week) => `Week ${week}`,
  format: ({ year, week, day }) => `${year}-W${String(week).padStart(2, '0')}-${day}`,
});
