import { describe, test, expect } from '@jest/globals';
import { dayOfWeekFromFixed, MONDAY, TUESDAY, SUNDAY, FRIDAY } from '../src/core/cycles.js';
import { fixedFromGregorian as g, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { fixedFromJulian } from '../src/calendars/julian.js';
import {
  nthKday, firstKday, lastKday, independenceDay, laborDay, memorialDay, electionDay,
  daylightSavingStart, daylightSavingEnd, christmas, advent, epiphany, unluckyFridaysInRange,
  julianInGregorian, easternOrthodoxChristmas,
} from '../src/holidays/index.js';

const date = (year, month, day) => g({ year, month, day });

describe('nth-kday (2.32)–(2.34)', () => {
  test('counts forward from the day before and backward from the day after', () => {
    // November 1, 2026 is a Sunday.
    expect(firstKday(SUNDAY, { year: 2026, month: 11, day: 1 })).toBe(date(2026, 11, 1));
    expect(nthKday(4, 4, { year: 2026, month: 11, day: 1 })).toBe(date(2026, 11, 26)); // Thanksgiving
    expect(lastKday(SUNDAY, { year: 2026, month: 11, day: 1 })).toBe(date(2026, 11, 1));
    expect(nthKday(-2, SUNDAY, { year: 2026, month: 11, day: 1 })).toBe(date(2026, 10, 25));
  });

  test('n = 0 is undefined in the book; we throw', () => {
    expect(() => nthKday(0, SUNDAY, { year: 2026, month: 1, day: 1 })).toThrow(RangeError);
  });
});

describe('U.S. and Christian holidays for 2026', () => {
  test.each([
    ['independence-day', independenceDay, [7, 4]],
    ['memorial-day', memorialDay, [5, 25]],
    ['labor-day', laborDay, [9, 7]],
    ['election-day', electionDay, [11, 3]],
    ['daylight-saving-start', daylightSavingStart, [3, 8]],
    ['daylight-saving-end', daylightSavingEnd, [11, 1]],
    ['christmas', christmas, [12, 25]],
    ['advent', advent, [11, 29]],
    ['epiphany', epiphany, [1, 4]],
  ])('%s', (_, fn, [month, day]) => {
    expect(fn(2026)).toBe(date(2026, month, day));
  });
});

describe('holiday rules hold for every year 1800–2200', () => {
  const years = Array.from({ length: 401 }, (_, i) => 1800 + i);

  test('Labor Day is the first Monday of September', () => {
    for (const y of years) {
      const d = gregorianFromFixed(laborDay(y));
      expect(dayOfWeekFromFixed(laborDay(y))).toBe(MONDAY);
      expect(d.month).toBe(9);
      expect(d.day).toBeLessThanOrEqual(7);
    }
  });

  test('Memorial Day is the last Monday of May', () => {
    for (const y of years) {
      const d = gregorianFromFixed(memorialDay(y));
      expect(dayOfWeekFromFixed(memorialDay(y))).toBe(MONDAY);
      expect(d.month).toBe(5);
      expect(d.day).toBeGreaterThan(24);
    }
  });

  test('Election Day is the Tuesday after the first Monday in November', () => {
    for (const y of years) {
      const firstMonday = firstKday(MONDAY, { year: y, month: 11, day: 1 });
      expect(electionDay(y)).toBe(firstMonday + 1);
      expect(dayOfWeekFromFixed(electionDay(y))).toBe(TUESDAY);
    }
  });

  test('Advent Sunday is within 3 days of November 30', () => {
    for (const y of years) {
      expect(dayOfWeekFromFixed(advent(y))).toBe(SUNDAY);
      expect(Math.abs(advent(y) - date(y, 11, 30))).toBeLessThanOrEqual(3);
    }
  });
});

describe('unlucky-fridays-in-range (2.43)', () => {
  test('Friday the 13ths in 2026 are February, March, and November', () => {
    const found = unluckyFridaysInRange([date(2026, 1, 1), date(2026, 12, 31)]);
    expect(found).toEqual([date(2026, 2, 13), date(2026, 3, 13), date(2026, 11, 13)]);
  });

  test('every result is a Friday the 13th and none are missed over a century', () => {
    const a = date(1901, 1, 1);
    const b = date(2000, 12, 31);
    const found = unluckyFridaysInRange([a, b]);
    const brute = [];
    for (let rd = a; rd <= b; rd += 1) {
      if (gregorianFromFixed(rd).day === 13 && dayOfWeekFromFixed(rd) === FRIDAY) brute.push(rd);
    }
    expect(found).toEqual(brute);
  });

  test('empty range', () => {
    expect(unluckyFridaysInRange([date(2026, 2, 14), date(2026, 3, 12)])).toEqual([]);
  });
});

describe('julian-in-gregorian (3.15) and Eastern Orthodox Christmas (3.16)', () => {
  test('Orthodox Christmas falls on January 7 in 2026', () => {
    expect(easternOrthodoxChristmas(2026)).toEqual([date(2026, 1, 7)]);
  });

  test('it does not occur at all in Gregorian 1100 (p. 70)', () => {
    expect(easternOrthodoxChristmas(1100)).toEqual([]);
  });

  test('it occurs exactly once in every year 1200–3000', () => {
    for (let y = 1200; y <= 3000; y += 1) expect(easternOrthodoxChristmas(y)).toHaveLength(1);
  });

  test('Julian February 28 occurs twice in Gregorian year 41104 (p. 71)', () => {
    const dates = julianInGregorian(2, 28, 41104);
    expect(dates).toHaveLength(2);
    for (const d of dates) expect(gregorianFromFixed(d).year).toBe(41104);
    expect(dates[0]).toBe(fixedFromJulian({ year: 41103, month: 2, day: 28 }));
  });

  test('handles the step from 1 B.C.E. to 1 C.E.', () => {
    // Gregorian year 1 begins on Julian January 3, 1 C.E.; Julian January 1, 1 C.E. falls in Gregorian 0.
    expect(julianInGregorian(1, 1, 0)).toEqual([fixedFromJulian({ year: 1, month: 1, day: 1 })]);
  });
});
