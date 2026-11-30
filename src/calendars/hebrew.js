// The Hebrew calendar (Calendrical Calculations ch. 7, §7.1–7.2, pp. 89–101).
//
// Lunisolar: 12 months in a common year, 13 in a leap year (7 of every 19).
// Months are numbered from Nisan (1), but the year begins on Tishri 1
// (month 7), the day of the mean conjunction (molad) of Tishri, subject to
// the four postponements of pp. 92–93. Days begin at sunset.

import { mod, quotient } from '../core/math.js';
import { searchMin, searchMax } from '../core/search.js';
import { hebrewNumeral } from '../core/numerals.js';
import { defineCalendar } from './define.js';
import { OCTOBER } from './gregorian.js';
import { fixedFromJulian } from './julian.js';

// (7.1)–(7.13)
export const NISAN = 1;
export const IYYAR = 2;
export const SIVAN = 3;
export const TAMMUZ = 4;
export const AV = 5;
export const ELUL = 6;
export const TISHRI = 7;
export const MARHESHVAN = 8;
export const KISLEV = 9;
export const TEVET = 10;
export const SHEVAT = 11;
export const ADAR = 12;
export const ADARII = 13;

/** hebrew-leap-year? (7.14): years 3, 6, 8, 11, 14, 17, 19 of the 19-year cycle. */
export const isHebrewLeapYear = (hYear) => mod(7 * hYear + 1, 19) < 7;

/** last-month-of-hebrew-year (7.15) */
export const lastMonthOfHebrewYear = (hYear) => (isHebrewLeapYear(hYear) ? ADARII : ADAR);

/** hebrew-sabbatical-year? (7.16) */
export const isHebrewSabbaticalYear = (hYear) => mod(hYear, 7) === 0;

/** hebrew-epoch (7.17): Tishri 1, A.M. 1 = October 7, 3761 B.C.E. (Julian) = R.D. −1,373,427. */
export const HEBREW_EPOCH = fixedFromJulian({ year: -3761, month: OCTOBER, day: 7 });

/** Months before year y: ⌊(235y − 234)/19⌋, formula (1.73) with c = 19, l = 7, Δ = 11. */
const monthsBeforeYear = (y) => quotient(235 * y - 234, 19);

/**
 * molad (7.19): the moment of the mean conjunction of a Hebrew month. A mean
 * month is 29 days 12 hours 793 parts; a part (ḥelek) is 1/1080 hour.
 */
export function molad(hMonth, hYear) {
  const y = hMonth < TISHRI ? hYear + 1 : hYear;
  const monthsElapsed = hMonth - TISHRI + monthsBeforeYear(y);
  return HEBREW_EPOCH - 876 / 25920 + monthsElapsed * (29 + 12 / 24 + 793 / 25920);
}

/**
 * hebrew-calendar-elapsed-days (7.20): days from the epoch to the molad of
 * Tishri, with the first two postponements (molad at or after noon;
 * lo iddo rosh: never Sunday, Wednesday, or Friday). Whole days and parts
 * are kept separate so the arithmetic stays exact.
 */
export function hebrewCalendarElapsedDays(hYear) {
  const monthsElapsed = monthsBeforeYear(hYear);
  const partsElapsed = 12084 + 13753 * monthsElapsed;
  const days = 29 * monthsElapsed + quotient(partsElapsed, 25920);
  return mod(3 * (days + 1), 7) < 3 ? days + 1 : days;
}

/**
 * hebrew-year-length-correction (7.21): the last two postponements, found by
 * checking for the forbidden year lengths 356 and 382.
 */
export function hebrewYearLengthCorrection(hYear) {
  const ny0 = hebrewCalendarElapsedDays(hYear - 1);
  const ny1 = hebrewCalendarElapsedDays(hYear);
  const ny2 = hebrewCalendarElapsedDays(hYear + 1);
  if (ny2 - ny1 === 356) return 2;
  if (ny1 - ny0 === 382) return 1;
  return 0;
}

/** hebrew-new-year (7.22): the fixed date of Tishri 1. */
export const hebrewNewYear = (hYear) =>
  HEBREW_EPOCH + hebrewCalendarElapsedDays(hYear) + hebrewYearLengthCorrection(hYear);

/** days-in-hebrew-year (7.26): 353–355 or 383–385. */
export const daysInHebrewYear = (hYear) => hebrewNewYear(hYear + 1) - hebrewNewYear(hYear);

/** long-marheshvan? (7.24) */
export const isLongMarheshvan = (hYear) => [355, 385].includes(daysInHebrewYear(hYear));

/** short-kislev? (7.25) */
export const isShortKislev = (hYear) => [353, 383].includes(daysInHebrewYear(hYear));

/** Month length given the year's length and leap status; shared by (7.23) and the bulk helpers below. */
function monthLength(hMonth, leap, yearLength) {
  if ([IYYAR, TAMMUZ, ELUL, TEVET, ADARII].includes(hMonth)) return 29;
  if (hMonth === ADAR && !leap) return 29;
  if (hMonth === MARHESHVAN && ![355, 385].includes(yearLength)) return 29;
  if (hMonth === KISLEV && [353, 383].includes(yearLength)) return 29;
  return 30;
}

/** last-day-of-hebrew-month (7.23) */
export const lastDayOfHebrewMonth = (hMonth, hYear) =>
  monthLength(hMonth, isHebrewLeapYear(hYear), daysInHebrewYear(hYear));

/**
 * Month numbers in calendar order for a year: Tishri … Adar (or Adar II),
 * then Nisan … Elul.
 */
export function hebrewMonthsInOrder(hYear) {
  const last = lastMonthOfHebrewYear(hYear);
  const fall = Array.from({ length: last - TISHRI + 1 }, (_, i) => TISHRI + i);
  return [...fall, NISAN, IYYAR, SIVAN, TAMMUZ, AV, ELUL];
}

/**
 * fixed-from-hebrew (7.27). Adds the lengths of the months from Tishri that
 * precede the given month. The year's length is computed once rather than
 * once per month, as the book's literal sums would; the result is the same.
 */
export function fixedFromHebrew({ year, month, day }) {
  const leap = isHebrewLeapYear(year);
  const newYear = hebrewNewYear(year);
  const yearLength = hebrewNewYear(year + 1) - newYear;
  let total = 0;
  for (const m of hebrewMonthsInOrder(year)) {
    if (m === month) break;
    total += monthLength(m, leap, yearLength);
  }
  return newYear + day - 1 + total;
}

/** hebrew-from-fixed (7.28) */
export function hebrewFromFixed(date) {
  // ⌊(98496/35975351)·(date − epoch)⌋ + 1, as one exact integer division.
  const approx = quotient(98496 * (date - HEBREW_EPOCH), 35975351) + 1;
  const year = searchMax(approx - 1, (y) => hebrewNewYear(y) <= date, { limit: 4 });
  const start = date < fixedFromHebrew({ year, month: NISAN, day: 1 }) ? TISHRI : NISAN;
  const month = searchMin(
    start,
    (m) => date <= fixedFromHebrew({ year, month: m, day: lastDayOfHebrewMonth(m, year) }),
    { limit: 7 },
  );
  const day = 1 + date - fixedFromHebrew({ year, month, day: 1 });
  return { year, month, day };
}

// ---------------------------------------------------------------------------
// Names (pp. 89–90)

export const HEBREW_MONTHS = Object.freeze({
  [NISAN]: { name: 'Nisan', native: 'ניסן' },
  [IYYAR]: { name: 'Iyyar', native: 'אייר' },
  [SIVAN]: { name: 'Sivan', native: 'סיון' },
  [TAMMUZ]: { name: 'Tammuz', native: 'תמוז' },
  [AV]: { name: 'Av', native: 'אב' },
  [ELUL]: { name: 'Elul', native: 'אלול' },
  [TISHRI]: { name: 'Tishri', native: 'תשרי' },
  [MARHESHVAN]: { name: 'Marḥeshvan', native: 'חשון' },
  [KISLEV]: { name: 'Kislev', native: 'כסלו' },
  [TEVET]: { name: 'Tevet', native: 'טבת' },
  [SHEVAT]: { name: 'Shevat', native: 'שבט' },
  [ADAR]: { name: 'Adar', native: 'אדר' },
  [ADARII]: { name: 'Adar II', native: 'אדר שני' },
});

/** Month name; month 12 is “Adar I” in a leap year and “Adar” otherwise. */
export function hebrewMonthName(month, year) {
  if (month === ADAR && year !== undefined && isHebrewLeapYear(year)) return 'Adar I';
  return HEBREW_MONTHS[month]?.name ?? null;
}

/** Month name in Hebrew script; month 12 is אדר ראשון in a leap year (p. 90). */
export function hebrewMonthNameNative(month, year) {
  if (month === ADAR && year !== undefined && isHebrewLeapYear(year)) return 'אדר ראשון';
  return HEBREW_MONTHS[month]?.native ?? null;
}

export const HEBREW_WEEKDAYS = Object.freeze([
  { name: 'yom rishon', meaning: 'first day', native: 'יום ראשון' },
  { name: 'yom sheni', meaning: 'second day', native: 'יום שני' },
  { name: 'yom shelishi', meaning: 'third day', native: 'יום שלישי' },
  { name: 'yom reviʿi', meaning: 'fourth day', native: 'יום רביעי' },
  { name: 'yom ḥamishi', meaning: 'fifth day', native: 'יום חמישי' },
  { name: 'yom shishi', meaning: 'sixth day', native: 'יום ששי' },
  { name: 'yom shabbat', meaning: 'sabbath day', native: 'יום שבת' },
].map(Object.freeze));

export const hebrew = defineCalendar({
  id: 'hebrew',
  name: 'Hebrew',
  epoch: HEBREW_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'hebrew',
  kind: 'lunisolar',
  dayStart: 'sunset',
  yearNumbering: 'astronomical',
  era: 'A.M.',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 7, pages: '89–110' },
  notes: 'Lunisolar, Anno Mundi. Its month names (Nisan, Iyyar, … Adar) and its 19-year leap cycle descend from the Babylonian calendar, adopted after the exile. Months are numbered from Nisan, but the year begins on Tishri 1, set by the molad of Tishri and four postponements. Leap years add Adar I in 7 years of every 19 (the Metonic cycle).',
  supportedRange: { minFixed: -1e9, maxFixed: 1e9 },
  toFixed: fixedFromHebrew,
  fromFixed: hebrewFromFixed,
  isLeapYear: isHebrewLeapYear,
  daysInYear: daysInHebrewYear,
  structure: (year) => {
    const leap = isHebrewLeapYear(year);
    const yearLength = daysInHebrewYear(year);
    return hebrewMonthsInOrder(year).map((m) => ({
      month: m,
      name: hebrewMonthName(m, year),
      native: hebrewMonthNameNative(m, year),
      days: monthLength(m, leap, yearLength),
    }));
  },
  monthName: hebrewMonthName,
  weekdayNames: HEBREW_WEEKDAYS,
  native: Object.freeze({
    script: 'Hebrew',
    lang: 'he',
    numeral: (n) => (n >= 1 && n <= 9999 ? hebrewNumeral(n) : String(n)),
    dir: 'rtl',
    monthName: hebrewMonthNameNative,
    format: ({ year, month, day }) =>
      `${hebrewNumeral(day)} ${hebrewMonthNameNative(month, year)} ${year >= 1 && year <= 9999 ? hebrewNumeral(year) : year}`,
    source: 'month and weekday names from pp. 89–90; Hebrew numerals not in the book',
  }),
  format: ({ year, month, day }) => `${day} ${hebrewMonthName(month, year)} ${year} A.M.`,
});
