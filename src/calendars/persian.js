// The Persian calendar (Calendrical Calculations ch. 14, pp. 217–226): the
// modern Iranian solar calendar of 1925. The astronomical form (14.1–14.6):
// the year begins on the day the vernal equinox falls before true noon in
// Tehran. The arithmetic form of Birashk (14.7–14.10): a 2820-year cycle
// with 683 leap years. Holidays (14.11) and the traditional festivals.

import { mod, round } from '../core/math.js';
import { searchMin } from '../core/search.js';
import { defineCalendar } from './define.js';
import { fixedFromJulian } from './julian.js';
import { gregorianYearFromFixed, fixedFromGregorian } from './gregorian.js';
import { location, hr, universalFromStandard, midday } from '../astronomy/basics.js';
import { solarLongitude, estimatePriorSolarLongitude, SPRING, MEAN_TROPICAL_YEAR } from '../astronomy/sun.js';
import { persianNumeral } from '../core/numerals.js';

/** (14.1) 1 Farvardīn 1 A.P.: the vernal equinox before the Islamic epoch. */
export const PERSIAN_EPOCH = fixedFromJulian({ year: 622, month: 3, day: 19 });

/** (14.2) Tehran: 35.68° N, 51.42° E, 1100 m, U.T. + 3½ h. */
export const TEHRAN = location(35.68, 51.42, 1100, hr(3.5));

/** (14.3) */
export const middayInTehran = (date) => universalFromStandard(midday(date, TEHRAN), TEHRAN);

/** (14.4) The New Year on or before date: the first day whose true noon follows the equinox. */
export function persianNewYearOnOrBefore(date) {
  const approx = estimatePriorSolarLongitude(SPRING, middayInTehran(date));
  return searchMin(Math.floor(approx) - 1, (day) => solarLongitude(middayInTehran(day)) <= SPRING + 2);
}

const dayOfYearBefore = (month) => (month <= 7 ? 31 * (month - 1) : 30 * (month - 1) + 6);

/** (14.5) */
export function fixedFromPersian({ year, month, day }) {
  const newYear = persianNewYearOnOrBefore(PERSIAN_EPOCH + 180 + Math.floor(MEAN_TROPICAL_YEAR * (year > 0 ? year - 1 : year)));
  return newYear - 1 + dayOfYearBefore(month) + day;
}

const monthOfDay = (dayOfYear) => (dayOfYear <= 186 ? Math.ceil(dayOfYear / 31) : Math.ceil((dayOfYear - 6) / 30));

/** (14.6) */
export function persianFromFixed(date) {
  const newYear = persianNewYearOnOrBefore(date);
  const y = round((newYear - PERSIAN_EPOCH) / MEAN_TROPICAL_YEAR) + 1;
  const year = y > 0 ? y : y - 1;
  const month = monthOfDay(1 + date - newYear);
  return { year, month, day: date - fixedFromPersian({ year, month, day: 1 }) + 1 };
}

// ---------------------------------------------------------------------------
// The arithmetic calendar (14.7–14.10)

const cycleYear = (pYear) => mod(pYear > 0 ? pYear - 474 : pYear - 473, 2820) + 474;

/** (14.7) */
export const isArithmeticPersianLeapYear = (pYear) => mod((cycleYear(pYear) + 38) * 31, 128) < 31;

/** (14.8) */
export function fixedFromArithmeticPersian({ year: pYear, month, day }) {
  const y = pYear > 0 ? pYear - 474 : pYear - 473;
  const year = mod(y, 2820) + 474;
  return PERSIAN_EPOCH - 1 + 1029983 * Math.floor(y / 2820) + 365 * (year - 1) + Math.floor((31 * year - 5) / 128) + dayOfYearBefore(month) + day;
}

/** (14.9) */
export function arithmeticPersianYearFromFixed(date) {
  const d0 = date - fixedFromArithmeticPersian({ year: 475, month: 1, day: 1 });
  const n2820 = Math.floor(d0 / 1029983);
  const d1 = mod(d0, 1029983);
  const y2820 = d1 === 1029982 ? 2820 : Math.floor((128 * d1 + 46878) / 46751);
  const year = 474 + 2820 * n2820 + y2820;
  return year > 0 ? year : year - 1;
}

/** (14.10) */
export function arithmeticPersianFromFixed(date) {
  const year = arithmeticPersianYearFromFixed(date);
  const month = monthOfDay(1 + date - fixedFromArithmeticPersian({ year, month: 1, day: 1 }));
  return { year, month, day: date - fixedFromArithmeticPersian({ year, month, day: 1 }) + 1 };
}

// ---------------------------------------------------------------------------
// Names (p. 218) and holidays (§14.4)

export const PERSIAN_MONTHS = Object.freeze([
  ['Farvardīn', 'فروردین'], ['Ordībehesht', 'اردیبهشت'], ['Xordād', 'خرداد'], ['Tīr', 'تیر'], ['Mordād', 'مرداد'], ['Shahrīvar', 'شهریور'],
  ['Mehr', 'مهر'], ['Ābān', 'آبان'], ['Āzar', 'آذر'], ['Dey', 'دی'], ['Bahman', 'بهمن'], ['Esfand', 'اسفند'],
].map(([name, native]) => Object.freeze({ name, native })));

/** The week begins on Saturday (p. 218); listed here Sunday first, like the other calendars. */
export const PERSIAN_WEEKDAYS = Object.freeze([
  ['Yek-shanbēh', 'یکشنبه', 'one-day'], ['Do-shanbēh', 'دوشنبه', 'two-day'], ['Se-shanbēh', 'سه‌شنبه', 'three-day'],
  ['Chār-shanbēh', 'چهارشنبه', 'four-day'], ['Panj-shanbēh', 'پنجشنبه', 'five-day'], ['Jom‘ēh', 'جمعه', 'assembly'], ['Shanbēh', 'شنبه', 'sabbath'],
].map(([name, native, meaning]) => Object.freeze({ name, native, meaning })));

/** The seasons: three months each from Nowruz. Not in the book. */
export const PERSIAN_SEASONS = Object.freeze([
  ['Bahār', 'بهار', 'spring'], ['Tābestān', 'تابستان', 'summer'], ['Pāyiz', 'پاییز', 'autumn'], ['Zemestān', 'زمستان', 'winter'],
].map(([name, native, english]) => Object.freeze({ name, native, english })));

const persianYearOf = (gYear) => {
  const py = 1 + gYear - gregorianYearFromFixed(PERSIAN_EPOCH);
  return py <= 0 ? py - 1 : py;
};

/** (14.11) Naw Ruz: Farvardīn 1 of the Persian year beginning in Gregorian year g-year. */
export const nawRuz = (gYear) => fixedFromPersian({ year: persianYearOf(gYear), month: 1, day: 1 });
export const arithmeticNawRuz = (gYear) => fixedFromArithmeticPersian({ year: persianYearOf(gYear), month: 1, day: 1 });
/** A Persian month and day in the Persian year beginning in Gregorian year g-year. */
export const persianInGregorian = (month, day, gYear) => fixedFromPersian({ year: persianYearOf(gYear), month, day });

export const persian = defineCalendar({
  id: 'persian',
  name: 'Persian',
  epoch: PERSIAN_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'persian',
  kind: 'solar',
  dayStart: 'midnight',
  yearNumbering: 'no-year-zero',
  weekStart: 6,
  eraLabel: (year) => (year > 0 ? `${year} A.P.` : `${-year} B.A.P.`),
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 14, pages: '217–226' },
  notes: 'The Iranian solar calendar of 1925, after the Jalālī calendar of Omar Khayyām’s committee: the year begins on the day the vernal equinox falls before true noon in Tehran (the astronomical form, as Taqizadeh held). Six months of 31 days, five of 30, and Esfand of 29 or 30. Years A.P. (Anno Persico) from 622 C.E.; no year 0; the week begins on Saturday.',
  supportedRange: { minFixed: fixedFromGregorian({ year: 1000, month: 1, day: 1 }), maxFixed: fixedFromGregorian({ year: 3000, month: 1, day: 1 }) },
  toFixed: fixedFromPersian,
  fromFixed: persianFromFixed,
  daysInYear: (year) => fixedFromPersian({ year: year === -1 ? 1 : year + 1, month: 1, day: 1 }) - fixedFromPersian({ year, month: 1, day: 1 }),
  structure: (year) => PERSIAN_MONTHS.map((m, i) => ({
    month: i + 1,
    name: m.name,
    days: i < 6 ? 31 : i < 11 ? 30 : fixedFromPersian({ year: year === -1 ? 1 : year + 1, month: 1, day: 1 }) - fixedFromPersian({ year, month: 12, day: 1 }),
  })),
  monthName: (month) => PERSIAN_MONTHS[month - 1]?.name ?? null,
  seasonOfMonth: (month) => PERSIAN_SEASONS[Math.floor((month - 1) / 3)],
  weekdayNames: PERSIAN_WEEKDAYS,
  native: Object.freeze({
    script: 'Arabic',
    lang: 'fa',
    dir: 'rtl',
    numeral: persianNumeral,
    monthName: (month) => PERSIAN_MONTHS[month - 1]?.native ?? null,
    format: ({ year, month, day }) => `${persianNumeral(day)} ${PERSIAN_MONTHS[month - 1].native} ${persianNumeral(year)}`,
    source: 'month and weekday names from p. 218; Persian (Eastern Arabic) digits',
  }),
  format: ({ year, month, day }) => `${day} ${PERSIAN_MONTHS[month - 1].name} ${year} A.P.`,
});
