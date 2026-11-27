import { describe, test, expect } from '@jest/globals';
import { dayOfWeekFromFixed, MONDAY, THURSDAY, FRIDAY, WEDNESDAY, SUNDAY } from '../src/core/cycles.js';
import { EPOCHS } from '../src/core/epochs.js';
import {
  gregorian, GREGORIAN_EPOCH, isGregorianLeapYear, fixedFromGregorian, gregorianFromFixed,
  gregorianYearFromFixed, gregorianOrdinalDayFromFixed, gregorianNewYear, gregorianYearEnd,
  gregorianYearRange, gregorianDateDifference, dayNumber, daysRemaining, altFixedFromGregorian,
  altGregorianFromFixed, altGregorianYearFromFixed, zellerDayOfWeek, daysBeforeMonthIf30DayFebruary,
} from '../src/calendars/gregorian.js';
import { fixedFromJulian } from '../src/calendars/julian.js';
import { sweep } from './helpers.js';

// Independent oracle: JavaScript's Date is proleptic Gregorian with a year 0.
// setUTCFullYear avoids Date.UTC's mapping of years 0–99 to 1900–1999.
const RD_OF_UNIX_EPOCH = 719163;
function oracleFixed({ year, month, day }) {
  const t = new Date(0);
  t.setUTCFullYear(year, month - 1, day);
  return Math.round(t.getTime() / 86400000) + RD_OF_UNIX_EPOCH;
}
function oracleDate(rd) {
  const t = new Date((rd - RD_OF_UNIX_EPOCH) * 86400000);
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

describe('epoch and worked examples', () => {
  test('gregorian-epoch is R.D. 1 = January 1, 1 (2.3, Table 1.2)', () => {
    expect(GREGORIAN_EPOCH).toBe(EPOCHS.gregorian.rd);
    expect(gregorianFromFixed(1)).toEqual({ year: 1, month: 1, day: 1 });
  });

  test('November 12, 1945 is R.D. 710,347 (p. 49)', () => {
    expect(fixedFromGregorian({ year: 1945, month: 11, day: 12 })).toBe(710347);
    expect(gregorianFromFixed(710347)).toEqual({ year: 1945, month: 11, day: 12 });
  });

  test('R.D. 1970-01-01 matches the Unix epoch used by the oracle', () => {
    expect(fixedFromGregorian({ year: 1970, month: 1, day: 1 })).toBe(RD_OF_UNIX_EPOCH);
  });
});

describe('gregorian-leap-year? (2.16)', () => {
  test.each([[1900, false], [2000, true], [2024, true], [2023, false], [0, true], [-100, false], [-400, true]])(
    '%i → %s', (year, leap) => {
      expect(isGregorianLeapYear(year)).toBe(leap);
    },
  );

  test('the 400-year cycle has 146,097 days (p. 47)', () => {
    expect(gregorianNewYear(2001) - gregorianNewYear(1601)).toBe(146097);
    expect(gregorianNewYear(1) - gregorianNewYear(-399)).toBe(146097);
  });
});

describe('agreement with JavaScript Date (independent oracle)', () => {
  test('every day from 1500 to 2100', () => {
    const start = fixedFromGregorian({ year: 1500, month: 1, day: 1 });
    const end = fixedFromGregorian({ year: 2100, month: 12, day: 31 });
    expect(sweep(start, end, 1, (rd) => [gregorianFromFixed(rd), oracleDate(rd)])).toEqual([]);
  });

  test('sampled days from −10,000 to 10,000, including year 0 and negative years', () => {
    const start = fixedFromGregorian({ year: -10000, month: 1, day: 1 });
    const end = fixedFromGregorian({ year: 10000, month: 12, day: 31 });
    expect(sweep(start, end, 97, (rd) => [gregorianFromFixed(rd), oracleDate(rd)])).toEqual([]);
    expect(sweep(start, end, 97, (rd) => {
      const date = oracleDate(rd);
      return [fixedFromGregorian(date), oracleFixed(date)];
    })).toEqual([]);
  });
});

describe('round trips and validity', () => {
  test('fixed → date → fixed over 800 years around R.D. 0', () => {
    expect(sweep(-146097, 146097, 1, (rd) => [fixedFromGregorian(gregorianFromFixed(rd)), rd])).toEqual([]);
  });

  test.each([
    [{ year: 1900, month: 2, day: 29 }, false],
    [{ year: 2000, month: 2, day: 29 }, true],
    [{ year: 1990, month: 2, day: 29 }, false],
    [{ year: 2024, month: 12, day: 39 }, false],
    [{ year: 2024, month: 13, day: 1 }, false],
    [{ year: 0, month: 2, day: 29 }, true],
  ])('isValid(%o) is %s (p. 40)', (date, valid) => {
    expect(gregorian.isValid(date)).toBe(valid);
  });

  test('structure gives 12 months summing to the year length', () => {
    for (const year of [1900, 2000, 2023, 2024]) {
      const months = gregorian.structure(year);
      expect(months).toHaveLength(12);
      expect(months.reduce((s, m) => s + m.days, 0)).toBe(gregorian.daysInYear(year));
      expect(months[1].days).toBe(isGregorianLeapYear(year) ? 29 : 28);
    }
  });
});

describe('year functions (2.18)–(2.22), (2.24)–(2.26)', () => {
  test('new year, year end, and range', () => {
    expect(gregorianYearRange(1945)).toEqual([gregorianNewYear(1945), gregorianYearEnd(1945)]);
    expect(gregorianYearEnd(1945) - gregorianNewYear(1945)).toBe(364);
    expect(gregorianYearEnd(2000) - gregorianNewYear(2000)).toBe(365);
  });

  test('ordinal day (2.22), day-number (2.25), and days-remaining (2.26) agree', () => {
    for (let rd = -1000; rd <= 2000; rd += 1) {
      const date = gregorianFromFixed(rd);
      const ordinal = gregorianOrdinalDayFromFixed(rd);
      expect(dayNumber(date)).toBe(ordinal);
      expect(ordinal + daysRemaining(date)).toBe(gregorian.daysInYear(date.year));
      expect(gregorianYearFromFixed(rd)).toBe(date.year);
    }
  });

  test('ordinal day 366 at both leap-year branches of (2.22)', () => {
    expect(gregorianOrdinalDayFromFixed(gregorianYearEnd(2000))).toBe(366); // n100 = 4
    expect(gregorianOrdinalDayFromFixed(gregorianYearEnd(2004))).toBe(366); // n1 = 4
  });

  test('date difference (2.24)', () => {
    expect(gregorianDateDifference({ year: 1945, month: 11, day: 12 }, { year: 1946, month: 11, day: 12 })).toBe(365);
  });
});

describe('§2.3 alternative formulas', () => {
  test('alt-fixed-from-gregorian (2.27), alt-gregorian-from-fixed (2.28), and (2.29) match the primary functions', () => {
    expect(sweep(-146097, 146097, 1, (rd) => {
      const date = gregorianFromFixed(rd);
      return [
        [altFixedFromGregorian(date), altGregorianFromFixed(rd), altGregorianYearFromFixed(rd)],
        [rd, date, date.year],
      ];
    })).toEqual([]);
  });

  test('⌊C(m)⌋ table on p. 53', () => {
    const values = Array.from({ length: 12 }, (_, i) => Math.floor((7 * (i + 1) - 2) / 12));
    expect(values).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6]);
  });

  test('(2.1) equals ⌊(7m − 2)/12⌋ + 30(m − 1) and the 4/7 substitute (pp. 46, 52)', () => {
    for (let m = 1; m <= 12; m += 1) {
      const expected = Math.floor((7 * m - 2) / 12) + 30 * (m - 1);
      expect(daysBeforeMonthIf30DayFebruary(m)).toBe(expected);
      expect(Math.floor((214 * m - 211) / 7)).toBe(expected);
      expect(Math.floor((4 * m - 1) / 7) + 30 * (m - 1)).toBe(expected);
    }
  });

  test('(2.2) and its 4/7 substitute agree for every day of a 367-day pretend year', () => {
    for (let n = 0; n <= 366; n += 1) {
      expect(Math.floor((7 * n + 217) / 214)).toBe(Math.floor((12 * n + 373) / 367));
    }
  });

  test('March-based month offsets: ⌊(3m − 1)/5⌋ + 30(m − 1) = ⌊(153m − 151)/5⌋ (p. 54)', () => {
    for (let m = 1; m <= 12; m += 1) {
      expect(Math.floor((3 * m - 1) / 5) + 30 * (m - 1)).toBe(Math.floor((153 * m - 151) / 5));
    }
  });

  test('the largest shortfall behind 365.2425n is 1.4775 days at n = 303 (p. 56)', () => {
    let worst = { n: 0, gap: -Infinity };
    for (let n = 1; n <= 400; n += 1) {
      const days = 365 * n + Math.floor(n / 4) - Math.floor(n / 100) + Math.floor(n / 400);
      const gap = 365.2425 * n - days;
      if (gap > worst.gap) worst = { n, gap };
    }
    expect(worst.n).toBe(303);
    expect(worst.gap).toBeCloseTo(1.4775, 9);
  });
});

test('Zeller’s congruence (p. 57) agrees with day-of-week-from-fixed', () => {
  // Every day of one full 400-year cycle (the congruence's period), then a sparse sweep across negative years.
  const zeller = (rd) => [zellerDayOfWeek(gregorianFromFixed(rd)), dayOfWeekFromFixed(rd)];
  expect(sweep(700000, 700000 + 146097, 1, zeller)).toEqual([]);
  expect(sweep(-800000, 800000, 13, zeller)).toEqual([]);
});

describe('historical dates from the text', () => {
  test('Thursday, October 4, 1582 (Julian) was followed by Friday, October 15, 1582 (p. 47)', () => {
    const lastJulian = fixedFromJulian({ year: 1582, month: 10, day: 4 });
    const firstGregorian = fixedFromGregorian({ year: 1582, month: 10, day: 15 });
    expect(firstGregorian).toBe(lastJulian + 1);
    expect(dayOfWeekFromFixed(lastJulian)).toBe(THURSDAY);
    expect(dayOfWeekFromFixed(firstGregorian)).toBe(FRIDAY);
  });

  test('October 25, 1917 (Julian) = November 7, 1917 (Gregorian) (p. 47)', () => {
    expect(fixedFromJulian({ year: 1917, month: 10, day: 25 })).toBe(fixedFromGregorian({ year: 1917, month: 11, day: 7 }));
  });

  test('Alaska: Friday, October 6, 1867 (Julian) and Friday, October 18, 1867 (Gregorian) (p. 47 n. 4)', () => {
    const rd = fixedFromGregorian({ year: 1867, month: 10, day: 18 });
    expect(fixedFromJulian({ year: 1867, month: 10, day: 6 })).toBe(rd);
    expect(dayOfWeekFromFixed(rd)).toBe(FRIDAY);
  });

  test('Philippines: Monday, December 30, 1844, then Wednesday, January 1, 1845 (p. 47 n. 4)', () => {
    expect(dayOfWeekFromFixed(fixedFromGregorian({ year: 1844, month: 12, day: 30 }))).toBe(MONDAY);
    expect(dayOfWeekFromFixed(fixedFromGregorian({ year: 1845, month: 1, day: 1 }))).toBe(WEDNESDAY);
  });

  test('JD 0 is a Monday (p. 16)', () => {
    expect(dayOfWeekFromFixed(Math.floor(EPOCHS.jd.rd))).toBe(MONDAY);
    expect(dayOfWeekFromFixed(SUNDAY)).toBe(SUNDAY);
  });
});

describe('adapter', () => {
  test('metadata and formatting', () => {
    expect(gregorian.id).toBe('gregorian');
    expect(gregorian.yearNumbering).toBe('astronomical');
    expect(gregorian.monthName(2)).toBe('February');
    expect(gregorian.format({ year: 1945, month: 11, day: 12 })).toBe('12 November 1945');
  });
});
