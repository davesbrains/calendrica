import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { fixedFromJd } from '../src/core/time.js';
import { fixedFromGregorian } from '../src/calendars/gregorian.js';
import {
  julian, JULIAN_EPOCH, isJulianLeapYear, fixedFromJulian, julianFromFixed,
  KALENDS, NONES, IDES, idesOfMonth, nonesOfMonth, fixedFromRoman, romanFromFixed, formatRoman,
  toRomanNumeral, YEAR_ROME_FOUNDED, julianYearFromAucYear, aucYearFromJulianYear,
} from '../src/calendars/julian.js';
import { sweep } from './helpers.js';

// Independent oracle: Meeus, Astronomical Algorithms ch. 7, julian day of a
// Julian-calendar date (valid for astronomical years ≥ −4712). The book's
// B.C.E. year −n is astronomical year 1 − n.
function oracleFixed({ year, month, day }) {
  let y = year < 0 ? year + 1 : year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day - 1524.5;
  return fixedFromJd(jd + 0.5); // jd is midnight; any moment within the day floors to it
}

describe('epoch (3.2) and leap rule (3.1)', () => {
  test('julian-epoch = December 30, 0 (Gregorian) = R.D. −1 (Table 1.2)', () => {
    expect(JULIAN_EPOCH).toBe(-1);
    expect(JULIAN_EPOCH).toBe(EPOCHS.julian.rd);
    expect(julianFromFixed(-1)).toEqual({ year: 1, month: 1, day: 1 });
  });

  test('R.D. 1 is January 3, 1 C.E. (Julian) (p. 64)', () => {
    expect(julianFromFixed(1)).toEqual({ year: 1, month: 1, day: 3 });
  });

  test.each([[4, true], [100, true], [1900, true], [3, false], [-1, true], [-5, true], [-4, false], [-2, false]])(
    'julian-leap-year?(%i) is %s', (year, leap) => {
      expect(isJulianLeapYear(year)).toBe(leap);
    },
  );
});

describe('no year 0', () => {
  test('December 31, 1 B.C.E. is followed by January 1, 1 C.E.', () => {
    expect(julianFromFixed(JULIAN_EPOCH - 1)).toEqual({ year: -1, month: 12, day: 31 });
  });

  test('year 0 dates are invalid', () => {
    expect(julian.isValid({ year: 0, month: 6, day: 1 })).toBe(false);
    expect(julian.isValid({ year: -1, month: 2, day: 29 })).toBe(true); // 1 B.C.E. is leap
  });

  test('fromFixed never yields year 0', () => {
    expect(sweep(JULIAN_EPOCH - 2000, JULIAN_EPOCH + 2000, 1, (rd) => [julianFromFixed(rd).year === 0, false])).toEqual([]);
  });
});

describe('conversions', () => {
  test('agree with the Meeus julian-day formula from 4712 B.C.E. to 3000 C.E.', () => {
    const start = fixedFromJulian({ year: -4712, month: 1, day: 1 });
    const end = fixedFromJulian({ year: 3000, month: 12, day: 31 });
    expect(sweep(start, end, 11, (rd) => [oracleFixed(julianFromFixed(rd)), rd])).toEqual([]);
  });

  test('agree with the Meeus formula on every day from 100 B.C.E. to 100 C.E.', () => {
    const start = fixedFromJulian({ year: -100, month: 1, day: 1 });
    const end = fixedFromJulian({ year: 100, month: 12, day: 31 });
    expect(sweep(start, end, 1, (rd) => [oracleFixed(julianFromFixed(rd)), rd])).toEqual([]);
  });

  test('fixed → date → fixed round-trips over ±4000 years', () => {
    expect(sweep(-1500000, 1500000, 7, (rd) => [fixedFromJulian(julianFromFixed(rd)), rd])).toEqual([]);
  });

  test('February 29 exists in 1900 (Julian) but not in 1901', () => {
    expect(julian.isValid({ year: 1900, month: 2, day: 29 })).toBe(true);
    expect(julian.isValid({ year: 1901, month: 2, day: 29 })).toBe(false);
  });
});

describe('§3.2 Roman nomenclature', () => {
  test('ides and nones (3.8)–(3.9)', () => {
    expect([3, 5, 7, 10].map(idesOfMonth)).toEqual([15, 15, 15, 15]);
    expect([1, 2, 4, 6, 8, 9, 11, 12].map(idesOfMonth)).toEqual(Array(8).fill(13));
    expect(nonesOfMonth(3)).toBe(7);
    expect(nonesOfMonth(1)).toBe(5);
  });

  test('Roman numerals', () => {
    expect([3, 4, 6, 9, 14, 16, 19].map(toRomanNumeral)).toEqual(['iii', 'iv', 'vi', 'ix', 'xiv', 'xvi', 'xix']);
  });

  // Table 3.1 (p. 67), column by column, days 1 … end of month.
  const N = (n) => `a.d. ${n} Non.`;
  const I = (n) => `a.d. ${n} Id.`;
  const K = (n) => `a.d. ${n} Kal.`;
  const TABLE_3_1 = {
    'January, August, December': ['Kalends', N('iv'), N('iii'), 'pridie Non.', 'Nones', I('viii'), I('vii'), I('vi'), I('v'), I('iv'), I('iii'), 'pridie Id.', 'Ides',
      K('xix'), K('xviii'), K('xvii'), K('xvi'), K('xv'), K('xiv'), K('xiii'), K('xii'), K('xi'), K('x'), K('ix'), K('viii'), K('vii'), K('vi'), K('v'), K('iv'), K('iii'), 'pridie Kal.'],
    'February (ordinary)': ['Kalends', N('iv'), N('iii'), 'pridie Non.', 'Nones', I('viii'), I('vii'), I('vi'), I('v'), I('iv'), I('iii'), 'pridie Id.', 'Ides',
      K('xvi'), K('xv'), K('xiv'), K('xiii'), K('xii'), K('xi'), K('x'), K('ix'), K('viii'), K('vii'), K('vi'), K('v'), K('iv'), K('iii'), 'pridie Kal.'],
    'February (leap)': ['Kalends', N('iv'), N('iii'), 'pridie Non.', 'Nones', I('viii'), I('vii'), I('vi'), I('v'), I('iv'), I('iii'), 'pridie Id.', 'Ides',
      K('xvi'), K('xv'), K('xiv'), K('xiii'), K('xii'), K('xi'), K('x'), K('ix'), K('viii'), K('vii'), K('vi'), 'a.d. bis vi Kal.', K('v'), K('iv'), K('iii'), 'pridie Kal.'],
    'March, May, July, October': ['Kalends', N('vi'), N('v'), N('iv'), N('iii'), 'pridie Non.', 'Nones', I('viii'), I('vii'), I('vi'), I('v'), I('iv'), I('iii'), 'pridie Id.', 'Ides',
      K('xvii'), K('xvi'), K('xv'), K('xiv'), K('xiii'), K('xii'), K('xi'), K('x'), K('ix'), K('viii'), K('vii'), K('vi'), K('v'), K('iv'), K('iii'), 'pridie Kal.'],
    'April, June, September, November': ['Kalends', N('iv'), N('iii'), 'pridie Non.', 'Nones', I('viii'), I('vii'), I('vi'), I('v'), I('iv'), I('iii'), 'pridie Id.', 'Ides',
      K('xviii'), K('xvii'), K('xvi'), K('xv'), K('xiv'), K('xiii'), K('xii'), K('xi'), K('x'), K('ix'), K('viii'), K('vii'), K('vi'), K('v'), K('iv'), K('iii'), 'pridie Kal.'],
  };
  const COLUMNS = [
    ['January, August, December', [1, 8, 12], 1],
    ['February (ordinary)', [2], 1],
    ['February (leap)', [2], 4],
    ['March, May, July, October', [3, 5, 7, 10], 1],
    ['April, June, September, November', [4, 6, 9, 11], 1],
  ];

  test.each(COLUMNS)('Table 3.1 column “%s”', (column, months, year) => {
    const expected = TABLE_3_1[column];
    for (const month of months) {
      const names = [];
      for (let day = 1; day <= julian.structure(year)[month - 1].days; day += 1) {
        names.push(formatRoman(romanFromFixed(fixedFromJulian({ year, month, day }))));
      }
      expect(names).toEqual(expected);
    }
  });

  test.each([
    [{ year: 44, month: 3, day: 15 }, 'Ides Mar.'],
    [{ year: 44, month: 1, day: 1 }, 'Kalends Jan.'],
    [{ year: 44, month: 1, day: 5 }, 'Nones Jan.'],
    [{ year: 44, month: 7, day: 6 }, 'pridie Non. Jul.'],
    [{ year: 44, month: 10, day: 30 }, 'a.d. iii Kal. Nov.'],
    [{ year: 4, month: 2, day: 24 }, 'a.d. vi Kal. Mar.'],
    [{ year: 4, month: 2, day: 25 }, 'a.d. bis vi Kal. Mar.'],
  ])('worked example %o is “%s” (p. 66)', (date, name) => {
    expect(julian.dayName(date)).toBe(name);
  });

  test('after the ides of December the following year is named; 1 B.C.E. → 1 C.E.', () => {
    expect(romanFromFixed(fixedFromJulian({ year: 1945, month: 12, day: 20 })))
      .toEqual({ year: 1946, month: 1, event: KALENDS, count: 13, leap: false });
    expect(romanFromFixed(fixedFromJulian({ year: -1, month: 12, day: 31 })))
      .toEqual({ year: 1, month: 1, event: KALENDS, count: 2, leap: false });
  });

  test('fixed-from-roman (3.10) inverts roman-from-fixed (3.11), including leap Februaries and B.C.E.', () => {
    const roundTrip = (rd) => [fixedFromRoman(romanFromFixed(rd)), rd];
    const day = (year, month, d) => fixedFromJulian({ year, month, day: d });
    expect(sweep(day(-100, 1, 1), day(100, 12, 31), 1, roundTrip)).toEqual([]);
    expect(sweep(day(1500, 1, 1), day(2100, 12, 31), 1, roundTrip)).toEqual([]);
  });

  test('event constants', () => {
    expect([KALENDS, NONES, IDES]).toEqual([1, 2, 3]);
  });
});

describe('§3.3 A.U.C. years (3.12)–(3.14)', () => {
  test.each([
    [1, -753],
    [709, -45], // institution of the Julian calendar (p. 46 n. 1)
    [753, -1],
    [754, 1],
    [2779, 2026],
  ])('%i A.U.C. = Julian year %i', (auc, jYear) => {
    expect(julianYearFromAucYear(auc)).toBe(jYear);
    expect(aucYearFromJulianYear(jYear)).toBe(auc);
  });

  test('YEAR_ROME_FOUNDED is 753 B.C.E.', () => {
    expect(YEAR_ROME_FOUNDED).toBe(-753);
  });

  test('round-trips for years on both sides of the founding and of 1 C.E.', () => {
    for (let y = -2000; y <= 2000; y += 1) {
      if (y === 0) continue;
      expect(julianYearFromAucYear(aucYearFromJulianYear(y))).toBe(y);
    }
  });
});

describe('adapter', () => {
  test('metadata and formatting', () => {
    expect(julian.yearNumbering).toBe('no-year-zero');
    expect(julian.format({ year: -45, month: 1, day: 1 })).toBe('1 January 45 B.C.E.');
    expect(julian.format({ year: 1582, month: 10, day: 4 })).toBe('4 October 1582 C.E.');
  });

  test('structure has a 29-day February in leap years', () => {
    expect(julian.structure(1900)[1].days).toBe(29);
    expect(julian.structure(1901)[1].days).toBe(28);
    expect(julian.daysInYear(-1)).toBe(366);
  });

  test('Julian date is 13 days behind Gregorian in 2026', () => {
    expect(fixedFromJulian({ year: 2025, month: 12, day: 25 })).toBe(fixedFromGregorian({ year: 2026, month: 1, day: 7 }));
  });
});
