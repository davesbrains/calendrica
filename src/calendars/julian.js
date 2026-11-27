// The Julian calendar, Roman nomenclature, and A.U.C. years
// (Calendrical Calculations ch. 3, pp. 63–71).
//
// There is no year 0: year −1 is 1 B.C.E. and is followed by year 1 C.E.
// Days begin at midnight. Month numbering is shared with the Gregorian.

import { mod, amod, quotient } from '../core/math.js';
import { romanNumeral } from '../core/numerals.js';
import { defineCalendar, assertFields } from './define.js';
import {
  JANUARY, FEBRUARY, MARCH, MAY, JULY, OCTOBER, DECEMBER, MONTH_NAMES,
  fixedFromGregorian, daysBeforeMonthIf30DayFebruary, monthLengths,
} from './gregorian.js';

/** julian-leap-year? (3.1): (1.69) for C.E. years, (1.70) with Δ = 1 for B.C.E. */
export function isJulianLeapYear(jYear) {
  return mod(jYear, 4) === (jYear > 0 ? 0 : 3);
}

/** julian-epoch (3.2): January 1, 1 C.E. (Julian) = December 30, 0 (Gregorian) = R.D. −1. */
export const JULIAN_EPOCH = fixedFromGregorian({ year: 0, month: DECEMBER, day: 30 });

/** fixed-from-julian (3.3) */
export function fixedFromJulian({ year, month, day }) {
  const y = year < 0 ? year + 1 : year;
  return (
    JULIAN_EPOCH - 1
    + 365 * (y - 1)
    + quotient(y - 1, 4)
    + daysBeforeMonthIf30DayFebruary(month)
    + (month <= 2 ? 0 : isJulianLeapYear(year) ? -1 : -2)
    + day
  );
}

/** julian-from-fixed (3.4) */
export function julianFromFixed(date) {
  const approx = quotient(4 * (date - JULIAN_EPOCH) + 1464, 1461);
  const year = approx <= 0 ? approx - 1 : approx;
  const priorDays = date - fixedFromJulian({ year, month: JANUARY, day: 1 });
  const correction = date < fixedFromJulian({ year, month: MARCH, day: 1 })
    ? 0
    : isJulianLeapYear(year) ? 1 : 2;
  const month = quotient(12 * (priorDays + correction) + 373, 367);
  const day = date - fixedFromJulian({ year, month, day: 1 }) + 1;
  return { year, month, day };
}

/** Julian year following jYear, skipping the nonexistent year 0. */
const nextJulianYear = (jYear) => (jYear === -1 ? 1 : jYear + 1);

// ---------------------------------------------------------------------------
// §3.2 Roman nomenclature

export const KALENDS = 1; // (3.5)
export const NONES = 2; // (3.6)
export const IDES = 3; // (3.7)

/** ides-of-month (3.8): the 15th in March, May, July, October; otherwise the 13th. */
export const idesOfMonth = (month) => ([MARCH, MAY, JULY, OCTOBER].includes(month) ? 15 : 13);

/** nones-of-month (3.9): 8 days before the ides. */
export const nonesOfMonth = (month) => idesOfMonth(month) - 8;

/**
 * fixed-from-roman (3.10). A Roman date is
 * { year, month, event, count, leap }: `count` days (inclusive) before the
 * event of that month, with `leap` marking the bissextile day.
 */
export function fixedFromRoman({ year, month, event, count, leap }) {
  const eventDay = event === KALENDS ? 1 : event === NONES ? nonesOfMonth(month) : idesOfMonth(month);
  const insideLeapWindow = isJulianLeapYear(year) && month === MARCH && event === KALENDS
    && count <= 16 && count >= 6;
  return fixedFromJulian({ year, month, day: eventDay }) - count + (insideLeapWindow ? 0 : 1) + (leap ? 1 : 0);
}

/** roman-from-fixed (3.11) */
export function romanFromFixed(date) {
  const { year, month, day } = julianFromFixed(date);
  const roman = (y, m, event, count, leap = false) => ({ year: y, month: m, event, count, leap });

  if (day === 1) return roman(year, month, KALENDS, 1);
  if (day <= nonesOfMonth(month)) return roman(year, month, NONES, nonesOfMonth(month) - day + 1);
  if (day <= idesOfMonth(month)) return roman(year, month, IDES, idesOfMonth(month) - day + 1);

  if (month !== FEBRUARY || !isJulianLeapYear(year)) {
    const nextMonth = amod(month + 1, 12);
    const nextYear = nextMonth !== 1 ? year : nextJulianYear(year);
    const kalends1 = fixedFromRoman(roman(nextYear, nextMonth, KALENDS, 1));
    return roman(nextYear, nextMonth, KALENDS, kalends1 - date + 1);
  }
  if (day < 25) return roman(year, MARCH, KALENDS, 30 - day);
  return roman(year, MARCH, KALENDS, 31 - day, day === 25);
}

const ROMAN_NUMERALS = [
  [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
];

/** Lowercase Roman numeral, as in Table 3.1 (counts run 3 … 19). */
export function toRomanNumeral(n) {
  let rest = n;
  let out = '';
  for (const [value, glyph] of ROMAN_NUMERALS) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

export const ROMAN_EVENT_NAMES = Object.freeze({ [KALENDS]: 'Kalends', [NONES]: 'Nones', [IDES]: 'Ides' });
const EVENT_ABBREVIATIONS = Object.freeze({ [KALENDS]: 'Kal.', [NONES]: 'Non.', [IDES]: 'Id.' });
export const ROMAN_MONTH_ABBREVIATIONS = Object.freeze([
  'Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.',
]);

/**
 * Abbreviated Roman name in the style of Table 3.1, e.g. "a.d. iii Kal.",
 * "pridie Non.", "Ides", "a.d. bis vi Kal.". With `withMonth`, the event's
 * month is appended: "a.d. iii Kal. Nov.", "pridie Non. Jul.", "Ides Mar.".
 */
export function formatRoman({ month, event, count, leap }, { withMonth = false } = {}) {
  const suffix = withMonth ? ` ${ROMAN_MONTH_ABBREVIATIONS[month - 1]}` : '';
  if (count === 1) return `${ROMAN_EVENT_NAMES[event]}${suffix}`;
  if (count === 2) return `pridie ${EVENT_ABBREVIATIONS[event]}${suffix}`;
  return `a.d. ${leap ? 'bis ' : ''}${toRomanNumeral(count)} ${EVENT_ABBREVIATIONS[event]}${suffix}`;
}

// ---------------------------------------------------------------------------
// §3.3 Roman years (A.U.C.)

/** year-rome-founded (3.12): 753 B.C.E., stored as −753. */
export const YEAR_ROME_FOUNDED = -753;

/** julian-year-from-auc-year (3.13). No year 0 on either count. */
export function julianYearFromAucYear(year) {
  return year >= 1 && year <= -YEAR_ROME_FOUNDED ? year + YEAR_ROME_FOUNDED - 1 : year + YEAR_ROME_FOUNDED;
}

/** auc-year-from-julian-year (3.14) */
export function aucYearFromJulianYear(year) {
  return year >= YEAR_ROME_FOUNDED && year <= -1 ? year - YEAR_ROME_FOUNDED + 1 : year - YEAR_ROME_FOUNDED;
}

// ---------------------------------------------------------------------------
// Latin rendering (not in the book): Roman day name, Latin month, A.U.C. year

export const LATIN_MONTH_NAMES = Object.freeze([
  'Ianuarius', 'Februarius', 'Martius', 'Aprilis', 'Maius', 'Iunius',
  'Iulius', 'Augustus', 'September', 'October', 'November', 'December',
]);
const LATIN_MONTH_ABBREVIATIONS = Object.freeze([
  'Ian.', 'Feb.', 'Mart.', 'Apr.', 'Mai.', 'Iun.', 'Iul.', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.',
]);

/**
 * A Roman date in Latin style: “Kal. Ian.”, “prid. Non. Iul.”,
 * “a.d. III Kal. Nov.”, “a.d. bis VI Kal. Mart.”.
 */
export function formatRomanLatin({ month, event, count, leap }) {
  const m = LATIN_MONTH_ABBREVIATIONS[month - 1];
  const e = EVENT_ABBREVIATIONS[event];
  if (count === 1) return `${e} ${m}`;
  if (count === 2) return `prid. ${e} ${m}`;
  return `a.d. ${leap ? 'bis ' : ''}${romanNumeral(count)} ${e} ${m}`;
}

/** Latin date with the year Ab Urbe Condita in Roman numerals. */
export function formatJulianLatin(date) {
  const roman = romanFromFixed(fixedFromJulian(date));
  const auc = aucYearFromJulianYear(roman.year);
  return `${formatRomanLatin(roman)} ${auc >= 1 && auc <= 3999 ? romanNumeral(auc) : auc} A.U.C.`;
}

// ---------------------------------------------------------------------------
// Adapter

const formatJulianYear = (year) => (year > 0 ? `${year} C.E.` : `${-year} B.C.E.`);

/**
 * The Roman planetary weekday names (Sunday first), in use alongside the
 * Julian calendar from the first century C.E. (earlier, Romans counted an
 * eight-day market cycle, the nundinae). The script form is in inscriptional
 * capitals, with V for U. Not in the book.
 */
export const JULIAN_WEEKDAYS = Object.freeze([
  ['dies Solis', 'Sun'], ['dies Lunae', 'Moon'], ['dies Martis', 'Mars'], ['dies Mercurii', 'Mercury'],
  ['dies Iovis', 'Jupiter'], ['dies Veneris', 'Venus'], ['dies Saturni', 'Saturn'],
].map(([name, planet]) => Object.freeze({ name, meaning: `day of ${planet}`, native: name.toUpperCase().replaceAll('U', 'V') })));

export const julian = defineCalendar({
  id: 'julian',
  name: 'Julian',
  epoch: JULIAN_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'roman',
  kind: 'solar',
  dayStart: 'midnight',
  yearNumbering: 'no-year-zero',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 3, pages: '63–71' },
  notes: 'No year 0: year −1 is 1 B.C.E. Leap years were applied inconsistently before 8 C.E.',
  supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
  toFixed: fixedFromJulian,
  fromFixed: julianFromFixed,
  isLeapYear: isJulianLeapYear,
  weekdayNames: JULIAN_WEEKDAYS,
  daysInYear: (year) => (isJulianLeapYear(year) ? 366 : 365),
  structure: (year) => monthLengths(isJulianLeapYear(year)).map((days, i) => ({
    month: i + 1,
    name: MONTH_NAMES[i],
    days,
  })),
  monthName: (month) => MONTH_NAMES[month - 1] ?? null,
  /**
   * How the Romans named this day, for compact display: the count before the
   * next Kalends/Nones/Ides in Roman numerals (“IV”, “bis VI”), “prid.” for
   * the day before, or the event itself. `event` is set on the three named days.
   */
  dayLabel: (date) => {
    const roman = romanFromFixed(fixedFromJulian(date));
    const abbreviation = EVENT_ABBREVIATIONS[roman.event];
    if (roman.count === 1) return { main: ROMAN_EVENT_NAMES[roman.event], sub: null, event: roman.event };
    if (roman.count === 2) return { main: 'prid.', sub: abbreviation, event: null };
    return { main: `${roman.leap ? 'bis ' : ''}${romanNumeral(roman.count)}`, sub: abbreviation, event: null };
  },
  /** Roman name of the day, e.g. "Ides Mar." */
  dayName: (date) => {
    assertFields(date, ['year', 'month', 'day'], 'julian');
    return formatRoman(romanFromFixed(fixedFromJulian(date)), { withMonth: true });
  },
  native: Object.freeze({
    script: 'Latin',
    lang: 'la',
    dir: 'ltr',
    monthName: (month) => LATIN_MONTH_NAMES[month - 1] ?? null,
    format: formatJulianLatin,
    includesDayName: true, // the Latin form already gives the Roman day name
    source: 'Roman reckoning from §3.2–3.3; Latin month names and Roman-numeral years not in the book',
  }),
  format: ({ year, month, day }) => `${day} ${MONTH_NAMES[month - 1]} ${formatJulianYear(year)}`,
});
