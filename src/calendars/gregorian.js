// The Gregorian calendar (Calendrical Calculations ch. 2, pp. 45–60).
//
// Proleptic, with a year 0 as astronomers use (p. 48): 1 B.C.E. is year 0,
// 2 B.C.E. is year −1. Days begin at midnight.

import { mod, amod, quotient } from '../core/math.js';
import { kdayBefore, kdayAfter } from '../core/cycles.js';
import { defineCalendar } from './define.js';

// (2.4)–(2.15) Month constants shared by the Gregorian and Julian calendars.
export const JANUARY = 1;
export const FEBRUARY = 2;
export const MARCH = 3;
export const APRIL = 4;
export const MAY = 5;
export const JUNE = 6;
export const JULY = 7;
export const AUGUST = 8;
export const SEPTEMBER = 9;
export const OCTOBER = 10;
export const NOVEMBER = 11;
export const DECEMBER = 12;

export const MONTH_NAMES = Object.freeze([
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]);

const ORDINARY_MONTH_LENGTHS = Object.freeze([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);

/** Month lengths for a year whose leap status is known (the {29} of p. 45). */
export function monthLengths(leap) {
  return ORDINARY_MONTH_LENGTHS.map((days, i) => (i === 1 && leap ? 29 : days));
}

/** gregorian-epoch (2.3) */
export const GREGORIAN_EPOCH = 1;

/** gregorian-leap-year? (2.16) */
export function isGregorianLeapYear(gYear) {
  return mod(gYear, 4) === 0 && ![100, 200, 300].includes(mod(gYear, 400));
}

/**
 * Days in months 1 … month − 1, pretending February has 30 days (2.1):
 * ⌊(367m − 362)/12⌋. Shared with the Julian calendar.
 */
export const daysBeforeMonthIf30DayFebruary = (month) => quotient(367 * month - 362, 12);

/** fixed-from-gregorian (2.17) */
export function fixedFromGregorian({ year, month, day }) {
  return (
    GREGORIAN_EPOCH - 1
    + 365 * (year - 1)
    + quotient(year - 1, 4)
    - quotient(year - 1, 100)
    + quotient(year - 1, 400)
    + daysBeforeMonthIf30DayFebruary(month)
    + (month <= 2 ? 0 : isGregorianLeapYear(year) ? -1 : -2)
    + day
  );
}

/** gregorian-new-year (2.18) */
export const gregorianNewYear = (gYear) => fixedFromGregorian({ year: gYear, month: JANUARY, day: 1 });

/** gregorian-year-end (2.19) */
export const gregorianYearEnd = (gYear) => fixedFromGregorian({ year: gYear, month: DECEMBER, day: 31 });

/** gregorian-year-range (2.20): [first, last] fixed dates of the year, inclusive. */
export const gregorianYearRange = (gYear) => [gregorianNewYear(gYear), gregorianYearEnd(gYear)];

/** Mixed-radix decomposition shared by (2.21) and (2.22). */
function gregorianCycles(date) {
  const d0 = date - GREGORIAN_EPOCH;
  const n400 = quotient(d0, 146097);
  const d1 = mod(d0, 146097);
  const n100 = quotient(d1, 36524);
  const d2 = mod(d1, 36524);
  const n4 = quotient(d2, 1461);
  const d3 = mod(d2, 1461);
  const n1 = quotient(d3, 365);
  const year = 400 * n400 + 100 * n100 + 4 * n4 + n1;
  return { n100, n1, d3, year };
}

/** gregorian-year-from-fixed (2.21) */
export function gregorianYearFromFixed(date) {
  const { n100, n1, year } = gregorianCycles(date);
  return n100 === 4 || n1 === 4 ? year : year + 1;
}

/** Ordinal day of date in its Gregorian year, 1 … 366 (2.22). */
export function gregorianOrdinalDayFromFixed(date) {
  const { n100, n1, d3 } = gregorianCycles(date);
  return n1 !== 4 && n100 !== 4 ? mod(d3, 365) + 1 : 366;
}

/** gregorian-from-fixed (2.23) */
export function gregorianFromFixed(date) {
  const year = gregorianYearFromFixed(date);
  const priorDays = date - gregorianNewYear(year);
  const correction = date < fixedFromGregorian({ year, month: MARCH, day: 1 })
    ? 0
    : isGregorianLeapYear(year) ? 1 : 2;
  const month = quotient(12 * (priorDays + correction) + 373, 367);
  const day = 1 + date - fixedFromGregorian({ year, month, day: 1 });
  return { year, month, day };
}

/** gregorian-date-difference (2.24): g-date₂ − g-date₁ in days. */
export const gregorianDateDifference = (gDate1, gDate2) =>
  fixedFromGregorian(gDate2) - fixedFromGregorian(gDate1);

/** day-number (2.25): ordinal day within the year. */
export const dayNumber = (gDate) => gregorianDateDifference(
  gregorianFromFixed(gregorianYearEnd(gDate.year - 1)),
  gDate,
);

/** days-remaining (2.26): days left in the year after g-date. */
export const daysRemaining = (gDate) => gregorianDateDifference(
  gDate,
  gregorianFromFixed(gregorianYearEnd(gDate.year)),
);

// ---------------------------------------------------------------------------
// §2.5 nth-kday family. Defined here, not in holidays/, because the ISO
// calendar (5.1) is built on nth-kday.

/**
 * nth-kday (2.32): the nth k-day on or after g-date when n > 0, or the |n|th
 * on or before it when n < 0. The book leaves n = 0 undefined (bogus); we throw.
 */
export function nthKday(n, k, gDate) {
  if (n === 0) throw new RangeError('nthKday: n must be nonzero');
  const date = fixedFromGregorian(gDate);
  return 7 * n + (n > 0 ? kdayBefore(k, date) : kdayAfter(k, date));
}

/** first-kday (2.33): first k-day on or after g-date. */
export const firstKday = (k, gDate) => nthKday(1, k, gDate);

/** last-kday (2.34): last k-day on or before g-date. */
export const lastKday = (k, gDate) => nthKday(-1, k, gDate);

// ---------------------------------------------------------------------------
// §2.3 Alternative formulas. Equivalent to the primary functions (tested);
// they count the year from March so February's length never matters.

/** alt-fixed-from-gregorian (2.27) */
export function altFixedFromGregorian({ year, month, day }) {
  const m = amod(month - 2, 12);
  const y = year + quotient(month + 9, 12);
  return (
    GREGORIAN_EPOCH - 1 - 306
    + 365 * (y - 1)
    + quotient(y - 1, 4)
    - quotient(y - 1, 100)
    + quotient(y - 1, 400)
    + quotient(3 * m - 1, 5)
    + 30 * (m - 1)
    + day
  );
}

/** alt-gregorian-from-fixed (2.28) */
export function altGregorianFromFixed(date) {
  const y = gregorianYearFromFixed(GREGORIAN_EPOCH - 1 + date + 306);
  const priorDays = date - fixedFromGregorian({ year: y - 1, month: MARCH, day: 1 });
  const month = amod(quotient(5 * priorDays + 2, 153) + 3, 12);
  const year = y - quotient(month + 9, 12);
  const day = date - fixedFromGregorian({ year, month, day: 1 }) + 1;
  return { year, month, day };
}

/**
 * alt-gregorian-year-from-fixed (2.29): estimate, then correct. The book's
 * (400/146097)·(…) is computed as one integer division to stay exact.
 */
export function altGregorianYearFromFixed(date) {
  const approx = quotient(400 * (date - GREGORIAN_EPOCH + 2), 146097);
  const start = GREGORIAN_EPOCH + 365 * approx + quotient(approx, 4)
    - quotient(approx, 100) + quotient(approx, 400);
  return date < start ? approx : approx + 1;
}

// ---------------------------------------------------------------------------
// §2.4 Zeller's congruence

/**
 * Day of the week by Zeller's congruence as derived on p. 57, numbered like
 * day-of-week-from-fixed (0 = Sunday). Zeller himself numbered 1–7.
 */
export function zellerDayOfWeek({ year, month, day }) {
  const mPrime = mod(month - 3, 12);
  const yPrime = year - quotient(mPrime, 10);
  const m = mPrime + 3; // March … February as 3 … 14
  const y = mod(yPrime, 100);
  const c = quotient(yPrime, 100);
  return mod(
    day - 1 + quotient((m + 1) * 26, 10) + y + quotient(y, 4) + quotient(c, 4) - 2 * c,
    7,
  );
}

// ---------------------------------------------------------------------------
// Adapter

export const gregorian = defineCalendar({
  id: 'gregorian',
  name: 'Gregorian',
  epoch: GREGORIAN_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'roman',
  kind: 'solar',
  dayStart: 'midnight',
  yearNumbering: 'astronomical',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 2, pages: '45–60' },
  notes: 'Proleptic before Friday, October 15, 1582. Year 0 = 1 B.C.E.',
  supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
  toFixed: fixedFromGregorian,
  fromFixed: gregorianFromFixed,
  isLeapYear: isGregorianLeapYear,
  daysInYear: (year) => (isGregorianLeapYear(year) ? 366 : 365),
  structure: (year) => monthLengths(isGregorianLeapYear(year)).map((days, i) => ({
    month: i + 1,
    name: MONTH_NAMES[i],
    days,
  })),
  monthName: (month) => MONTH_NAMES[month - 1] ?? null,
  format: ({ year, month, day }) => `${day} ${MONTH_NAMES[month - 1]} ${year}`,
});
