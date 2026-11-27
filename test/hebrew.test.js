import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { lcm } from '../src/core/math.js';
import * as Q from '../src/core/rational.js';
import {
  LEAP_CYCLES, isCycleLeapYear, unitsBeforeYear, dayOfWeekFromFixed,
  SUNDAY, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY,
} from '../src/core/cycles.js';
import { clockFromMoment } from '../src/core/time.js';
import { fixedFromGregorian, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { fixedFromJulian, julianFromFixed } from '../src/calendars/julian.js';
import {
  hebrew, HEBREW_EPOCH, NISAN, IYYAR, TISHRI, MARHESHVAN, KISLEV, TEVET, SHEVAT, ADAR, ADARII,
  isHebrewLeapYear, lastMonthOfHebrewYear, isHebrewSabbaticalYear, molad, hebrewCalendarElapsedDays,
  hebrewNewYear, daysInHebrewYear, lastDayOfHebrewMonth, isLongMarheshvan, isShortKislev,
  fixedFromHebrew, hebrewFromFixed, hebrewMonthName,
} from '../src/calendars/hebrew.js';
import { sweep, icuDate } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });

describe('epoch (7.17)', () => {
  test('Tishri 1, A.M. 1 = October 7, 3761 B.C.E. (Julian) = R.D. −1,373,427 (Table 1.2)', () => {
    expect(HEBREW_EPOCH).toBe(-1373427);
    expect(HEBREW_EPOCH).toBe(EPOCHS.hebrew.rd);
    expect(gregorianFromFixed(HEBREW_EPOCH)).toEqual({ year: -3760, month: 9, day: 7 });
    expect(hebrewFromFixed(HEBREW_EPOCH)).toEqual({ year: 1, month: TISHRI, day: 1 });
    expect(dayOfWeekFromFixed(HEBREW_EPOCH)).toBe(MONDAY);
  });

  test('molad beharad: Sunday night, 5 hours 204 parts after 6 p.m. = 11:11:20 p.m. (p. 92)', () => {
    const t = molad(TISHRI, 1);
    expect(Math.floor(t)).toBe(HEBREW_EPOCH - 1);
    expect(dayOfWeekFromFixed(Math.floor(t))).toBe(SUNDAY);
    expect(clockFromMoment(t, { roundToSecond: true })).toEqual({ hour: 23, minute: 11, second: 20 });
  });
});

describe('structure (7.14)–(7.16), (7.23)–(7.26)', () => {
  test('leap years 3, 6, 8, 11, 14, 17, 19 of the 19-year cycle; (1.70) with c = 19, l = 7, Δ = 11', () => {
    const leaps = [];
    for (let y = 1; y <= 19; y += 1) if (isHebrewLeapYear(y)) leaps.push(y);
    expect(leaps).toEqual([3, 6, 8, 11, 14, 17, 19]);
    for (let y = -200; y <= 200; y += 1) expect(isHebrewLeapYear(y)).toBe(isCycleLeapYear(y, LEAP_CYCLES.hebrewMonths));
  });

  test('months before year y: ⌊(7y − 6)/19⌋ + 12(y − 1) = ⌊(235y − 234)/19⌋ (p. 95)', () => {
    for (let y = -100; y <= 6000; y += 1) {
      expect(Math.floor((235 * y - 234) / 19)).toBe(unitsBeforeYear(y, LEAP_CYCLES.hebrewMonths));
    }
  });

  test('last month and sabbatical years', () => {
    expect(lastMonthOfHebrewYear(5784)).toBe(ADARII);
    expect(lastMonthOfHebrewYear(5785)).toBe(ADAR);
    expect(isHebrewSabbaticalYear(5782)).toBe(true);
    expect(isHebrewSabbaticalYear(5783)).toBe(false);
  });

  test('years last 353–355 or 383–385 days; Rosh ha-Shanah is never Sunday, Wednesday, or Friday', () => {
    const lengths = new Set();
    const bad = [];
    for (let y = 1; y <= 12000; y += 1) {
      const length = daysInHebrewYear(y);
      lengths.add(length);
      const allowed = isHebrewLeapYear(y) ? [383, 384, 385] : [353, 354, 355];
      const weekday = dayOfWeekFromFixed(hebrewNewYear(y));
      if (!allowed.includes(length) || [SUNDAY, WEDNESDAY, FRIDAY].includes(weekday)) bad.push({ y, length, weekday });
    }
    expect(bad).toEqual([]);
    expect([...lengths].sort()).toEqual([353, 354, 355, 383, 384, 385]);
  });

  test('only 14 of the 4 × 2 × 3 = 24 kinds of year occur (p. 108)', () => {
    const kinds = new Set();
    for (let y = 1; y <= 20000; y += 1) {
      kinds.add(`${dayOfWeekFromFixed(hebrewNewYear(y))}-${daysInHebrewYear(y)}`);
    }
    expect(kinds.size).toBe(14);
  });

  test('month lengths add up to the year length; Marḥeshvan and Kislev vary with it', () => {
    for (let y = 5700; y <= 5900; y += 1) {
      const months = hebrew.structure(y);
      expect(months).toHaveLength(isHebrewLeapYear(y) ? 13 : 12);
      expect(months[0].month).toBe(TISHRI);
      expect(months.reduce((s, m) => s + m.days, 0)).toBe(daysInHebrewYear(y));
      expect(lastDayOfHebrewMonth(MARHESHVAN, y)).toBe(isLongMarheshvan(y) ? 30 : 29);
      expect(lastDayOfHebrewMonth(KISLEV, y)).toBe(isShortKislev(y) ? 29 : 30);
      expect(lastDayOfHebrewMonth(ADAR, y)).toBe(isHebrewLeapYear(y) ? 30 : 29);
    }
  });
});

describe('arithmetic claims (pp. 92–94)', () => {
  const PARTS_PER_DAY = 25920;
  const MONTH_PARTS = 29 * PARTS_PER_DAY + 12 * 1080 + 793; // 29d 12h 793p

  test('a mean month is 29 13,753/25,920 ≈ 29.530594 days', () => {
    expect(MONTH_PARTS - 29 * PARTS_PER_DAY).toBe(13753);
    expect(MONTH_PARTS / PARTS_PER_DAY).toBeCloseTo(29.530594, 6);
  });

  test('a 19-year cycle is 991 weeks, 2 days, 16 hours, 595 parts = 991 weeks + 69,715 parts', () => {
    const cycle = 235 * MONTH_PARTS;
    const week = 7 * PARTS_PER_DAY;
    expect(Math.floor(cycle / week)).toBe(991);
    expect(cycle % week).toBe(2 * PARTS_PER_DAY + 16 * 1080 + 595);
    expect(cycle % week).toBe(69715);
  });

  test('the calendar repeats after 36,288 cycles = 689,472 years', () => {
    expect(lcm(69715, 181440)).toBe(2529817920);
    expect(lcm(69715, 181440) / 69715).toBe(36288);
    expect(36288 * 19).toBe(689472);
  });

  test('mean year: 35,975,351/98,496 = 365 24,311/98,496 days', () => {
    const meanYear = Q.rational(235 * MONTH_PARTS, 19 * PARTS_PER_DAY);
    expect(Q.compare(meanYear, Q.rational(35975351, 98496))).toBe(0);
    expect(35975351 - 365 * 98496).toBe(24311);
  });

  test('the correspondence with the Gregorian calendar does not repeat every 19 years (p. 94)', () => {
    const shifts = new Set();
    for (let y = 5700; y <= 5800; y += 1) shifts.add(gregorianFromFixed(hebrewNewYear(y + 19)).day - gregorianFromFixed(hebrewNewYear(y)).day);
    expect(shifts.size).toBeGreaterThan(1);
  });
});

describe('Passover 922 C.E. worked example (pp. 100–101)', () => {
  test('hebrew-calendar-elapsed-days for 4682, 4683, 4684', () => {
    expect([4682, 4683, 4684].map(hebrewCalendarElapsedDays)).toEqual([1709704, 1710087, 1710443]);
  });

  test('without the third delay, 4683 would be 356 days long', () => {
    expect(hebrewCalendarElapsedDays(4684) - hebrewCalendarElapsedDays(4683)).toBe(356);
  });

  test('the molad of Tishri 4682 fell on Wednesday, September 5, 921 (Julian), R.D. 336,276, at 5:51:46⅔ a.m.', () => {
    const t = molad(TISHRI, 4682);
    expect(Math.floor(t)).toBe(336276);
    expect(julianFromFixed(336276)).toEqual({ year: 921, month: 9, day: 5 });
    expect(dayOfWeekFromFixed(336276)).toBe(WEDNESDAY);
    const clock = clockFromMoment(t);
    expect([clock.hour, clock.minute]).toEqual([5, 51]);
    expect(clock.second).toBeCloseTo(46 + 2 / 3, 4);
  });

  test('the molad of Tishri 4683 fell on a Tuesday at 3:24:30 a.m.', () => {
    const t = molad(TISHRI, 4683);
    expect(dayOfWeekFromFixed(Math.floor(t))).toBe(TUESDAY);
    expect(clockFromMoment(t, { roundToSecond: true })).toEqual({ hour: 3, minute: 24, second: 30 });
  });

  test('printed “September 29, 922” for that molad is a misprint: it was Tuesday, September 24', () => {
    expect(julianFromFixed(Math.floor(molad(TISHRI, 4683)))).toEqual({ year: 922, month: 9, day: 24 });
    expect(dayOfWeekFromFixed(fixedFromJulian({ year: 922, month: 9, day: 29 }))).toBe(SUNDAY);
  });

  test('Tishri 1, 4683 was put off 2 days to Thursday, September 26, R.D. 336,662', () => {
    expect(hebrewNewYear(4683)).toBe(336662);
    expect(dayOfWeekFromFixed(336662)).toBe(THURSDAY);
    expect(julianFromFixed(336662)).toEqual({ year: 922, month: 9, day: 26 });
  });

  test('4682 is a 385-day leap year beginning R.D. 336,277, a Thursday', () => {
    expect(hebrewNewYear(4682)).toBe(336277);
    expect(dayOfWeekFromFixed(336277)).toBe(THURSDAY);
    expect(isHebrewLeapYear(4682)).toBe(true);
    expect(daysInHebrewYear(4682)).toBe(385);
  });

  test('Passover (Nisan 15, 4682) = R.D. 336,499 = Tuesday, April 16, 922 (Julian) = April 21, 922 (Gregorian)', () => {
    const rd = fixedFromHebrew({ year: 4682, month: NISAN, day: 15 });
    expect(rd).toBe(336277 + 208 + 14);
    expect(rd).toBe(336499);
    expect(dayOfWeekFromFixed(rd)).toBe(TUESDAY);
    expect(julianFromFixed(rd)).toEqual({ year: 922, month: 4, day: 16 });
    expect(gregorianFromFixed(rd)).toEqual({ year: 922, month: 4, day: 21 });
  });
});

describe('conversions', () => {
  test('agree with ICU on every day 1900–2100', () => {
    expect(sweep(g(1900, 1, 1), g(2100, 12, 31), 1, (rd) => [hebrewFromFixed(rd), icuDate('hebrew', rd)])).toEqual([]);
  });

  test('agree with ICU on sampled days from 1 C.E. to 4000 C.E.', () => {
    expect(sweep(g(1, 1, 1), g(4000, 1, 1), 31, (rd) => [hebrewFromFixed(rd), icuDate('hebrew', rd)])).toEqual([]);
  });

  test('round-trip from the epoch to 6000 C.E., and every day of 5700–5800 A.M.', () => {
    expect(sweep(HEBREW_EPOCH, g(6000, 1, 1), 37, (rd) => [fixedFromHebrew(hebrewFromFixed(rd)), rd])).toEqual([]);
    expect(sweep(hebrewNewYear(5700), hebrewNewYear(5800), 1, (rd) => [fixedFromHebrew(hebrewFromFixed(rd)), rd])).toEqual([]);
  });

  test('isValid rejects Adar II in a common year and Marḥeshvan 30 in a short year', () => {
    expect(hebrew.isValid({ year: 5784, month: ADARII, day: 1 })).toBe(true);
    expect(hebrew.isValid({ year: 5785, month: ADARII, day: 1 })).toBe(false);
    const shortYear = [5780, 5781, 5782, 5783, 5784, 5785, 5786].find((y) => !isLongMarheshvan(y));
    expect(hebrew.isValid({ year: shortYear, month: MARHESHVAN, day: 30 })).toBe(false);
  });
});

describe('adapter', () => {
  test('month names follow the year: Adar, Adar I, Adar II', () => {
    expect(hebrewMonthName(ADAR, 5785)).toBe('Adar');
    expect(hebrewMonthName(ADAR, 5784)).toBe('Adar I');
    expect(hebrewMonthName(ADARII, 5784)).toBe('Adar II');
    expect(hebrew.structure(5784).map((m) => m.name)).toEqual([
      'Tishri', 'Marḥeshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar I', 'Adar II',
      'Nisan', 'Iyyar', 'Sivan', 'Tammuz', 'Av', 'Elul',
    ]);
  });

  test('formatting', () => {
    expect(hebrew.format(hebrewFromFixed(g(2025, 11, 12)))).toBe('21 Marḥeshvan 5786 A.M.');
    expect(hebrew.format({ year: 5784, month: ADAR, day: 14 })).toBe('14 Adar I 5784 A.M.');
  });

  test('constants', () => {
    expect([NISAN, IYYAR, TISHRI, TEVET, SHEVAT, ADAR, ADARII]).toEqual([1, 2, 7, 10, 11, 12, 13]);
    expect([SATURDAY]).toEqual([6]);
  });
});
