// Hebrew holidays, fast days, personal days, and possible weekdays
// (Calendrical Calculations §7.3–7.5, pp. 101–110). Each holiday function
// takes a Gregorian year and returns a fixed date (or a list, where noted).
// Every Hebrew holiday begins at sunset the evening before the date returned.

import { listRange } from '../core/search.js';
import {
  SUNDAY, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, dayOfWeekFromFixed, kdayBefore,
} from '../core/cycles.js';
import { gregorianYearFromFixed, gregorianNewYear, gregorianYearRange } from '../calendars/gregorian.js';
import {
  NISAN, IYYAR, SIVAN, TAMMUZ, AV, ELUL, TISHRI, MARHESHVAN, KISLEV, TEVET, SHEVAT, ADAR, ADARII,
  HEBREW_EPOCH, fixedFromHebrew, hebrewFromFixed, isHebrewLeapYear, lastMonthOfHebrewYear,
  isLongMarheshvan, isShortKislev,
} from '../calendars/hebrew.js';
import { copticFromFixed, copticInGregorian } from '../calendars/coptic.js';

const EPOCH_GREGORIAN_YEAR = gregorianYearFromFixed(HEBREW_EPOCH); // −3760

/** Hebrew year beginning in the fall of Gregorian year g (p. 101): g + 3761. */
export const hebrewYearInFall = (gYear) => 1 + gYear - EPOCH_GREGORIAN_YEAR;

/** Hebrew year whose spring falls in Gregorian year g (p. 102): g + 3760. */
export const hebrewYearInSpring = (gYear) => gYear - EPOCH_GREGORIAN_YEAR;

const fall = (month, day) => (gYear) => fixedFromHebrew({ year: hebrewYearInFall(gYear), month, day });
const spring = (month, day) => (gYear) => fixedFromHebrew({ year: hebrewYearInSpring(gYear), month, day });

/** Move a Saturday to the following Sunday (the rule for most fast days, p. 103). */
const postponeSabbath = (date) => (dayOfWeekFromFixed(date) === SATURDAY ? date + 1 : date);

// Fall holidays (7.29) and those “identically determined” (p. 102).
export const roshHaShanah = fall(TISHRI, 1);
export const yomKippur = fall(TISHRI, 10); // (7.29)
export const sukkot = fall(TISHRI, 15);
export const hoshanaRabba = fall(TISHRI, 21);
export const sheminiAzeret = fall(TISHRI, 22);
export const simhatTorah = fall(TISHRI, 23); // outside Israel
export const hanukkah = fall(KISLEV, 25); // first of 8 days

// Spring and summer holidays (7.30) and those determined similarly.
export const passover = spring(NISAN, 15); // (7.30)
export const passoverEnd = spring(NISAN, 21);
export const shavuot = spring(SIVAN, 6);
export const tuBShevat = spring(SHEVAT, 15);

/** omer (7.31): [weeks, days] of the omer count, or null (the book's bogus) outside it. */
export function omer(date) {
  const c = date - passover(gregorianYearFromFixed(date));
  return c >= 1 && c <= 49 ? [Math.floor(c / 7), c % 7] : null;
}

/** purim (7.32): Adar 14, or Adar II 14 in a leap year. */
export function purim(gYear) {
  const hYear = hebrewYearInSpring(gYear);
  return fixedFromHebrew({ year: hYear, month: lastMonthOfHebrewYear(hYear), day: 14 });
}

/** ta-anit-esther (7.33): the day before Purim, or Thursday when Purim is Sunday. */
export function taAnitEsther(gYear) {
  const purimDate = purim(gYear);
  return dayOfWeekFromFixed(purimDate) === SUNDAY ? purimDate - 3 : purimDate - 1;
}

/** Shushan Purim, celebrated in Jerusalem: the day after Purim, Saturday moved to Sunday (p. 103). */
export const shushanPurim = (gYear) => postponeSabbath(purim(gYear) + 1);

/** tishah-be-av (7.34): Av 9, moved to Sunday when it falls on Saturday. */
export const tishahBeAv = (gYear) => postponeSabbath(spring(AV, 9)(gYear));

/** Tzom Gedaliah: Tishri 3, moved to Sunday when it falls on Saturday (p. 103). */
export const tzomGedaliah = (gYear) => postponeSabbath(fall(TISHRI, 3)(gYear));

/** Tzom Tammuz: Tammuz 17, moved to Sunday when it falls on Saturday (p. 103). */
export const tzomTammuz = (gYear) => postponeSabbath(spring(TAMMUZ, 17)(gYear));

/**
 * Fixed dates of Hebrew month/day within a Gregorian year: 0, 1, or 2 of
 * them. The book leaves Tzom Tevet to the reader, to be handled like the
 * Islamic holidays (p. 104); this is that generalization.
 */
export function hebrewInGregorian(hMonth, hDay, gYear) {
  const y = hebrewFromFixed(gregorianNewYear(gYear)).year;
  const dates = [y - 1, y, y + 1].map((year) => fixedFromHebrew({ year, month: hMonth, day: hDay }));
  const [a, b] = gregorianYearRange(gYear);
  return listRange(dates, a, b);
}

/** Tzom Tevet: Tevet 10, which never falls on Saturday. A list: 0, 1, or 2 dates (p. 104). */
export const tzomTevet = (gYear) => hebrewInGregorian(TEVET, 10, gYear);

/**
 * Yom ha-Shoah: Nisan 27, postponed to Monday when it falls on Sunday
 * (p. 104). This follows the book's text, which mentions only the Sunday case.
 */
export function yomHaShoah(gYear) {
  const nisan27 = spring(NISAN, 27)(gYear);
  return dayOfWeekFromFixed(nisan27) === SUNDAY ? nisan27 + 1 : nisan27;
}

/** yom-ha-zikkaron (7.35): Iyyar 4, moved to Wednesday from Thursday or Friday, to Monday from Sunday. */
export function yomHaZikkaron(gYear) {
  const iyyar4 = spring(IYYAR, 4)(gYear);
  const weekday = dayOfWeekFromFixed(iyyar4);
  if (weekday === THURSDAY || weekday === FRIDAY) return kdayBefore(WEDNESDAY, iyyar4);
  if (weekday === SUNDAY) return iyyar4 + 1;
  return iyyar4;
}

/** sh-ela (7.36): start of the request for rain outside Israel, Coptic Athōr 26. A list. */
export const shEla = (gYear) => copticInGregorian(3, 26, gYear);

/**
 * birkath-ha-hama (7.37): the blessing of the sun, on Coptic Paremotep 30
 * in years ≡ 17 (mod 28) of the solar cycle. A list, empty 27 years in 28.
 */
export function birkathHaHama(gYear) {
  const dates = copticInGregorian(7, 30, gYear);
  return dates.length > 0 && copticFromFixed(dates[0]).year % 28 === 17 ? dates : [];
}

// ---------------------------------------------------------------------------
// §7.4 Personal days

/** hebrew-birthday (7.38): the anniversary of a Hebrew birth date in Hebrew year h-year. */
export function hebrewBirthday({ year: birthYear, month: birthMonth, day: birthDay }, hYear) {
  if (birthMonth === lastMonthOfHebrewYear(birthYear)) {
    return fixedFromHebrew({ year: hYear, month: lastMonthOfHebrewYear(hYear), day: birthDay });
  }
  return fixedFromHebrew({ year: hYear, month: birthMonth, day: 1 }) + birthDay - 1;
}

function anniversariesInGregorian(anniversary, date, gYear) {
  const y = hebrewFromFixed(gregorianNewYear(gYear)).year;
  const [a, b] = gregorianYearRange(gYear);
  return listRange([anniversary(date, y), anniversary(date, y + 1)], a, b);
}

/** hebrew-birthday-in-gregorian (7.39): a list of 1 or 2 dates. */
export const hebrewBirthdayInGregorian = (birthDate, gYear) =>
  anniversariesInGregorian(hebrewBirthday, birthDate, gYear);

/** yahrzeit (7.40): the anniversary of a date of death, by Ashkenazic practice (p. 108 n. 16). */
export function yahrzeit({ year: deathYear, month: deathMonth, day: deathDay }, hYear) {
  if (deathMonth === MARHESHVAN && deathDay === 30 && !isLongMarheshvan(deathYear + 1)) {
    return fixedFromHebrew({ year: hYear, month: KISLEV, day: 1 }) - 1;
  }
  if (deathMonth === KISLEV && deathDay === 30 && isShortKislev(deathYear + 1)) {
    return fixedFromHebrew({ year: hYear, month: TEVET, day: 1 }) - 1;
  }
  if (deathMonth === ADARII) {
    return fixedFromHebrew({ year: hYear, month: lastMonthOfHebrewYear(hYear), day: deathDay });
  }
  if (deathDay === 30 && deathMonth === ADAR && !isHebrewLeapYear(hYear)) {
    return fixedFromHebrew({ year: hYear, month: SHEVAT, day: 30 });
  }
  return fixedFromHebrew({ year: hYear, month: deathMonth, day: 1 }) + deathDay - 1;
}

/** yahrzeit-in-gregorian (7.41): a list of 1 or 2 dates. */
export const yahrzeitInGregorian = (deathDate, gYear) =>
  anniversariesInGregorian(yahrzeit, deathDate, gYear);

// ---------------------------------------------------------------------------
// §7.5 Possible days of the week

/** shift-days (7.43): the weekdays of each list element advanced by Δ days. */
export const shiftDays = (list, delta) => list.map((d) => dayOfWeekFromFixed(d + delta));

/**
 * possible-hebrew-days (7.44): the weekdays (unsorted, as in the book) on
 * which a Hebrew month/day can fall, shifted from Nisan 1 of the maximal
 * 385-day year 5–6 A.M.
 *
 * Corrected from the printed formula, which over-counts in two places:
 * for Kislev 1–29 it adds both ⟨sun, wed, fri⟩ and ⟨mon⟩ (all 7 days), and
 * for Adar I 30 it adds a Monday. The extra weekdays used here reproduce
 * exactly the weekdays observed for every month/day over 4,000 years
 * (test/hebrew-holidays.test.js), and follow p. 109's reasoning that Kislev
 * dates behave as if Nisan 1 fell one day later, which drops Sunday.
 */
export function possibleHebrewDays(hMonth, hDay) {
  const hDate0 = { year: 5, month: NISAN, day: 1 };
  const hYear = hMonth > ELUL ? 6 : 5;
  const n = fixedFromHebrew({ year: hYear, month: hMonth, day: hDay }) - fixedFromHebrew(hDate0);
  const tueThuSat = [TUESDAY, THURSDAY, SATURDAY];
  let extra;
  if (hMonth === MARHESHVAN && hDay === 30) extra = [];
  else if (hMonth === KISLEV && hDay < 30) extra = [MONDAY, WEDNESDAY, FRIDAY];
  else if (hMonth === KISLEV) extra = [MONDAY];
  else if (hMonth === TEVET || hMonth === SHEVAT || (hMonth === ADAR && hDay < 30)) extra = [SUNDAY, MONDAY];
  else extra = [SUNDAY];
  return shiftDays([...tueThuSat, ...extra], n);
}
