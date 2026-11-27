// The arithmetic Islamic calendar (Calendrical Calculations ch. 6, pp. 83–87).
//
// Strictly lunar: twelve months alternating 30 and 29 days, with a 30th day
// added to Dhu al-Ḥijja in 11 years of every 30. Days begin at sunset.
// Religious practice mostly follows observation of the crescent moon, so these
// dates can differ by a day or two from those actually observed (p. 86).

import { mod, quotient } from '../core/math.js';
import { listRange } from '../core/search.js';
import { arabicIndicNumeral } from '../core/numerals.js';
import { defineCalendar } from './define.js';
import { JULY, gregorianNewYear, gregorianYearRange } from './gregorian.js';
import { fixedFromJulian } from './julian.js';

/** islamic-epoch (6.1): Friday, July 16, 622 C.E. (Julian) = R.D. 227,015. */
export const ISLAMIC_EPOCH = fixedFromJulian({ year: 622, month: JULY, day: 16 });

/** islamic-leap-year? (6.2): leap years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29 of 30. */
export const isIslamicLeapYear = (iYear) => mod(14 + 11 * iYear, 30) < 11;

/** fixed-from-islamic (6.3) */
export function fixedFromIslamic({ year, month, day }) {
  return ISLAMIC_EPOCH - 1
    + (year - 1) * 354
    + quotient(3 + 11 * year, 30)
    + 29 * (month - 1)
    + quotient(month, 2)
    + day;
}

/** islamic-from-fixed (6.4) */
export function islamicFromFixed(date) {
  const year = quotient(30 * (date - ISLAMIC_EPOCH) + 10646, 10631);
  const priorDays = date - fixedFromIslamic({ year, month: 1, day: 1 });
  const month = quotient(11 * priorDays + 330, 325);
  const day = 1 + date - fixedFromIslamic({ year, month, day: 1 });
  return { year, month, day };
}

// ---------------------------------------------------------------------------
// Names (pp. 83–84)

export const ISLAMIC_MONTHS = Object.freeze([
  { name: 'Muḥarram', native: 'محرم' },
  { name: 'Ṣafar', native: 'صفر' },
  { name: 'Rabīʿ I', long: 'Rabīʿ al-Awwal', native: 'ربيع الأول' },
  { name: 'Rabīʿ II', long: 'Rabīʿ al-Āḫir', native: 'ربيع الآخر' },
  { name: 'Jumādā I', long: 'Jumādā al-Ūlā', native: 'جمادى الأولى' },
  { name: 'Jumādā II', long: 'Jumādā al-Āḫira', native: 'جمادى الآخرة' },
  { name: 'Rajab', native: 'رجب' },
  { name: 'Shaʿbān', native: 'شعبان' },
  { name: 'Ramaḍān', native: 'رمضان' },
  { name: 'Shawwāl', native: 'شوال' },
  { name: 'Dhu al-Qaʿda', native: 'ذو القعدة' },
  { name: 'Dhu al-Ḥijja', native: 'ذو الحجة' },
].map(Object.freeze));

export const ISLAMIC_WEEKDAYS = Object.freeze([
  { name: 'yaum al-aḥad', meaning: 'the first day', native: 'يوم الأحد' },
  { name: 'yaum al-ithnayna', meaning: 'the second day', native: 'يوم الاثنين' },
  { name: 'yaum ath-thalāthāʾ', meaning: 'the third day', native: 'يوم الثلاثاء' },
  { name: 'yaum al-arbaʿāʾ', meaning: 'the fourth day', native: 'يوم الأربعاء' },
  { name: 'yaum al-ḫamīs', meaning: 'the fifth day', native: 'يوم الخميس' },
  { name: 'yaum al-jumʿa', meaning: 'the day of assembly', native: 'يوم الجمعة' },
  { name: 'yaum as-sabt', meaning: 'the sabbath day', native: 'يوم السبت' },
].map(Object.freeze));

/** Month lengths: odd months 30, even 29, Dhu al-Ḥijja 30 in leap years. */
export const islamicMonthLength = (year, month) =>
  (month % 2 === 1 || (month === 12 && isIslamicLeapYear(year)) ? 30 : 29);

export const islamic = defineCalendar({
  id: 'islamic',
  name: 'Islamic (arithmetic)',
  epoch: ISLAMIC_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'islamic',
  kind: 'lunar',
  dayStart: 'sunset',
  yearNumbering: 'astronomical',
  era: 'A.H.',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 6, pages: '83–87' },
  notes: 'The arithmetic (civil) calendar, counted from the Hijra, Friday July 16, 622 C.E. (Julian). Its 354- or 355-day year drifts through the seasons in about 32 solar years. Observed dates depend on sighting the crescent moon and can differ by a day or two.',
  supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
  toFixed: fixedFromIslamic,
  fromFixed: islamicFromFixed,
  isLeapYear: isIslamicLeapYear,
  daysInYear: (year) => (isIslamicLeapYear(year) ? 355 : 354),
  structure: (year) => ISLAMIC_MONTHS.map((m, i) => ({
    month: i + 1,
    name: m.name,
    native: m.native,
    days: islamicMonthLength(year, i + 1),
  })),
  monthName: (month) => ISLAMIC_MONTHS[month - 1]?.name ?? null,
  weekdayNames: ISLAMIC_WEEKDAYS,
  native: Object.freeze({
    script: 'Arabic',
    lang: 'ar',
    numeral: arabicIndicNumeral,
    dir: 'rtl',
    monthName: (month) => ISLAMIC_MONTHS[month - 1]?.native ?? null,
    format: ({ year, month, day }) =>
      `${arabicIndicNumeral(day)} ${ISLAMIC_MONTHS[month - 1].native} ${arabicIndicNumeral(year)} هـ`,
    source: 'month and weekday names from pp. 83–84; Arabic-Indic digits and the era mark هـ not in the book',
  }),
  format: ({ year, month, day }) => `${day} ${ISLAMIC_MONTHS[month - 1].name} ${year} A.H.`,
});

// ---------------------------------------------------------------------------
// §6.2 Holidays

/**
 * islamic-in-gregorian (6.5): every fixed date of Islamic month/day within a
 * Gregorian year. A Gregorian year spans parts of 2 or 3 Islamic years, so
 * the result has 1 or 2 dates.
 */
export function islamicInGregorian(iMonth, iDay, gYear) {
  const y = islamicFromFixed(gregorianNewYear(gYear)).year;
  const dates = [y, y + 1, y + 2].map((year) => fixedFromIslamic({ year, month: iMonth, day: iDay }));
  const [a, b] = gregorianYearRange(gYear);
  return listRange(dates, a, b);
}

/** mawlid-an-nabi (6.6): Rabīʿ I 12. */
export const mawlidAnNabi = (gYear) => islamicInGregorian(3, 12, gYear);

/** Principal holidays listed on p. 87. Each begins at sunset the evening before. */
export const ISLAMIC_HOLIDAYS = Object.freeze([
  { name: 'Islamic New Year', month: 1, day: 1 },
  { name: 'ʿAshūrāʾ', month: 1, day: 10 },
  { name: 'Mawlid an-Nabī', month: 3, day: 12 },
  { name: 'Lailat-al-Miʿrāj', month: 7, day: 27 },
  { name: 'Lailat-al-Barāʾa', month: 8, day: 15 },
  { name: 'Ramaḍān', month: 9, day: 1 },
  { name: 'Lailat-al-Kadr', month: 9, day: 27 },
  { name: 'ʿĪd-al-Fiṭr', month: 10, day: 1 },
  { name: 'ʿĪd-al-ʾAḍḥā', month: 12, day: 10 },
].map(Object.freeze));
