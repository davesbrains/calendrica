import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { LEAP_CYCLES, isCycleLeapYear, unitsBeforeYear, yearFromUnits, dayOfWeekFromFixed, FRIDAY } from '../src/core/cycles.js';
import { fixedFromGregorian, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { julianFromFixed } from '../src/calendars/julian.js';
import {
  islamic, ISLAMIC_EPOCH, isIslamicLeapYear, fixedFromIslamic, islamicFromFixed, islamicInGregorian,
  mawlidAnNabi, islamicMonthLength,
} from '../src/calendars/islamic.js';
import { sweep, icuDate } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });

describe('epoch (6.1)', () => {
  test('Friday, July 16, 622 C.E. (Julian) = R.D. 227,015 (Table 1.2)', () => {
    expect(ISLAMIC_EPOCH).toBe(227015);
    expect(ISLAMIC_EPOCH).toBe(EPOCHS.islamic.rd);
    expect(dayOfWeekFromFixed(ISLAMIC_EPOCH)).toBe(FRIDAY);
    expect(julianFromFixed(ISLAMIC_EPOCH)).toEqual({ year: 622, month: 7, day: 16 });
    expect(islamicFromFixed(ISLAMIC_EPOCH)).toEqual({ year: 1, month: 1, day: 1 });
  });
});

describe('leap years (6.2)', () => {
  test('years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29 of the 30-year cycle (p. 84)', () => {
    const leaps = [];
    for (let y = 1; y <= 30; y += 1) if (isIslamicLeapYear(y)) leaps.push(y);
    expect(leaps).toEqual([2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29]);
  });

  test('matches (1.70) with c = 30, l = 11, Δ = 4', () => {
    for (let y = -300; y <= 300; y += 1) expect(isIslamicLeapYear(y)).toBe(isCycleLeapYear(y, LEAP_CYCLES.islamic));
  });

  test('average month 29.530555… and year 354 11/30 days', () => {
    expect(10631 / 360).toBeCloseTo(29.5305555, 6);
    expect(10631 / 30).toBeCloseTo(354 + 11 / 30, 12);
  });
});

describe('(6.3) and (6.4) derivations (p. 85)', () => {
  test('fixed-from-islamic equals (1.73) for years plus month offsets', () => {
    for (let y = -100; y <= 100; y += 1) {
      for (let m = 1; m <= 12; m += 1) {
        const expected = ISLAMIC_EPOCH - 1 + unitsBeforeYear(y, LEAP_CYCLES.islamic) + 29 * (m - 1) + Math.floor(m / 2) + 1;
        expect(fixedFromIslamic({ year: y, month: m, day: 1 })).toBe(expected);
      }
    }
  });

  test('⌊month/2⌋ may be replaced by ⌊(6·month − 1)/11⌋', () => {
    for (let m = 1; m <= 12; m += 1) expect(Math.floor((6 * m - 1) / 11)).toBe(Math.floor(m / 2));
  });

  test('the month formula ⌊(11n + 330)/325⌋ holds for 0 ≤ n ≤ 354 (c = 11, l = 6, Δ = 10)', () => {
    const spec = { c: 11, l: 6, delta: 10, L: 29 };
    for (let n = 0; n <= 354; n += 1) {
      const month = Math.floor((11 * n + 330) / 325);
      expect(yearFromUnits(n, spec)).toBe(month);
      const start = 29 * (month - 1) + Math.floor(month / 2);
      expect(n).toBeGreaterThanOrEqual(start);
      expect(n).toBeLessThan(start + islamicMonthLength(2, month)); // year 2 is leap
    }
  });
});

describe('conversions', () => {
  test('agree with ICU islamic-civil on every day 1900–2100', () => {
    expect(sweep(g(1900, 1, 1), g(2100, 12, 31), 1, (rd) => [islamicFromFixed(rd), icuDate('islamic-civil', rd)])).toEqual([]);
  });

  test('agree with ICU islamic-civil on sampled days from the epoch to 3000 C.E.', () => {
    expect(sweep(ISLAMIC_EPOCH, g(3000, 1, 1), 23, (rd) => [islamicFromFixed(rd), icuDate('islamic-civil', rd)])).toEqual([]);
  });

  test('round-trip over ±4000 years', () => {
    expect(sweep(-1500000, 1500000, 1, (rd) => [fixedFromIslamic(islamicFromFixed(rd)), rd])).toEqual([]);
  });

  test('month lengths alternate 30/29; Dhu al-Ḥijja has 30 days in leap years', () => {
    expect(islamic.structure(1446).map((m) => m.days)).toEqual([30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29]);
    // 1446 ≡ 6 (mod 30) is common; 1447 ≡ 7 is leap.
    expect(isIslamicLeapYear(1446)).toBe(false);
    expect(isIslamicLeapYear(1447)).toBe(true);
    expect(islamic.isValid({ year: 1447, month: 12, day: 30 })).toBe(true);
    expect(islamic.isValid({ year: 1446, month: 12, day: 30 })).toBe(false);
    expect(islamic.daysInYear(1447)).toBe(355);
  });
});

describe('§6.2 holidays', () => {
  test('Islamic New Year occurred twice in 1943: January 8 and December 28 (p. 86)', () => {
    expect(islamicInGregorian(1, 1, 1943)).toEqual([g(1943, 1, 8), g(1943, 12, 28)]);
  });

  test('every Islamic date occurs once or twice in each Gregorian year', () => {
    for (let y = 1900; y <= 2100; y += 1) {
      for (const [m, d] of [[1, 1], [9, 1], [10, 1], [12, 10]]) {
        const dates = islamicInGregorian(m, d, y);
        expect(dates.length).toBeGreaterThanOrEqual(1);
        expect(dates.length).toBeLessThanOrEqual(2);
        for (const rd of dates) {
          expect(gregorianFromFixed(rd).year).toBe(y);
          expect(islamicFromFixed(rd)).toMatchObject({ month: m, day: d });
        }
      }
    }
  });

  test('Mawlid an-Nabī (6.6) is Rabīʿ I 12', () => {
    for (const rd of mawlidAnNabi(2026)) expect(islamicFromFixed(rd)).toMatchObject({ month: 3, day: 12 });
  });
});

test('adapter formatting', () => {
  expect(islamic.format({ year: 1447, month: 5, day: 21 })).toBe('21 Jumādā I 1447 A.H.');
  expect(islamic.monthName(9)).toBe('Ramaḍān');
});
