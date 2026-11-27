import { describe, test, expect } from '@jest/globals';
import { WEEKDAY_NAMES, dayOfWeekFromFixed, SUNDAY } from '../src/core/cycles.js';
import { fixedFromGregorian, gregorianFromFixed, MONTH_NAMES } from '../src/calendars/gregorian.js';
import { julianFromFixed } from '../src/calendars/julian.js';
import { fixedFromHebrew, NISAN } from '../src/calendars/hebrew.js';
import { passover } from '../src/holidays/hebrew.js';
import {
  orthodoxPaschalMoon, orthodoxEaster, altOrthodoxPaschalMoon, altOrthodoxEaster, paschalMoon, easter,
  pentecost, movableFeasts, EASTER_OFFSETS, orthodoxLentBegins, feastOfOrthodoxy, fastOfTheApostles,
} from '../src/holidays/christian.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const julianText = (rd) => {
  const j = julianFromFixed(rd);
  return `${WEEKDAY_NAMES[dayOfWeekFromFixed(rd)]}, ${MONTH_NAMES[j.month - 1]} ${j.day}`;
};

// Table 8.1 (p. 120), the three columns computable from chapters 7–8:
// [Julian year, Passover Eve (arithmetic), Easter full moon (Orthodox), Easter full moon (Gregorian)].
const TABLE_8_1 = [
  [9, 'Friday, March 29', 'Wednesday, March 27', 'Friday, March 29'],
  [10, 'Wednesday, April 16', 'Tuesday, April 15', 'Thursday, April 17'],
  [11, 'Monday, April 6', 'Saturday, April 4', 'Monday, April 6'],
  [12, 'Friday, March 25', 'Thursday, March 24', 'Saturday, March 26'],
  [13, 'Friday, April 14', 'Wednesday, April 12', 'Friday, April 14'],
  [14, 'Monday, April 2', 'Sunday, April 1', 'Tuesday, April 3'],
  [15, 'Friday, March 22', 'Thursday, March 21', 'Saturday, March 23'],
  [16, 'Friday, April 10', 'Thursday, April 9', 'Saturday, April 11'],
  [17, 'Wednesday, March 31', 'Monday, March 29', 'Wednesday, March 31'],
  [18, 'Saturday, March 19', 'Sunday, April 17', 'Tuesday, April 19'],
  [19, 'Friday, April 7', 'Wednesday, April 5', 'Friday, April 7'],
  [20, 'Wednesday, March 27', 'Monday, March 25', 'Wednesday, March 27'],
  [21, 'Monday, April 14', 'Sunday, April 13', 'Tuesday, April 15'],
  [22, 'Saturday, April 4', 'Thursday, April 2', 'Saturday, April 4'],
  [23, 'Wednesday, March 24', 'Monday, March 22', 'Wednesday, March 24'],
  [24, 'Wednesday, April 12', 'Monday, April 10', 'Wednesday, April 12'],
  [25, 'Monday, April 2', 'Friday, March 30', 'Sunday, April 1'],
  [26, 'Friday, March 22', 'Thursday, April 18', 'Saturday, April 20'],
  [27, 'Wednesday, April 9', 'Monday, April 7', 'Wednesday, April 9'],
  [28, 'Monday, March 29', 'Saturday, March 27', 'Monday, March 29'],
  [29, 'Saturday, April 16', 'Friday, April 15', 'Sunday, April 17'],
  [30, 'Wednesday, April 5', 'Tuesday, April 4', 'Thursday, April 6'],
  [31, 'Monday, March 26', 'Saturday, March 24', 'Monday, March 26'],
  [32, 'Monday, April 14', 'Saturday, April 12', 'Monday, April 14'],
  [33, 'Friday, April 3', 'Wednesday, April 1', 'Friday, April 3'],
  [34, 'Monday, March 22', 'Sunday, March 21', 'Tuesday, March 23'],
  [35, 'Monday, April 11', 'Saturday, April 9', 'Monday, April 11'],
  [36, 'Friday, March 30', 'Thursday, March 29', 'Saturday, March 31'],
  [37, 'Wednesday, March 20', 'Wednesday, April 17', 'Friday, April 19'],
  [38, 'Monday, April 7', 'Saturday, April 5', 'Monday, April 7'],
  [39, 'Friday, March 27', 'Wednesday, March 25', 'Friday, March 27'],
  [40, 'Friday, April 15', 'Wednesday, April 13', 'Friday, April 15'],
];

describe('Table 8.1 (p. 120), Julian dates for 9–40 C.E.', () => {
  test.each(TABLE_8_1)('%i C.E.: Orthodox Easter full moon %#', (year, _, orthodox) => {
    expect(julianText(orthodoxPaschalMoon(year))).toBe(orthodox);
  });

  test.each(TABLE_8_1)('%i C.E.: Gregorian-rule Easter full moon', (year, _p, _o, gregorian) => {
    expect(julianText(paschalMoon(year))).toBe(gregorian);
  });

  test.each(TABLE_8_1)('%i C.E.: Passover Eve (Nisan 14), arithmetic calendar', (year, passoverEve) => {
    expect(julianText(fixedFromHebrew({ year: year + 3760, month: NISAN, day: 14 }))).toBe(passoverEve);
  });

  test('18 C.E.: the arithmetic calendar runs a month ahead of the classical one (March 19 vs April 19)', () => {
    expect(julianText(fixedFromHebrew({ year: 18 + 3760, month: NISAN, day: 14 }))).toBe('Saturday, March 19');
  });
});

describe('Orthodox Easter (8.1)–(8.2)', () => {
  test('the alternative formula (8.2) agrees with (8.1) for 1–3000', () => {
    const bad = [];
    for (let y = 1; y <= 3000; y += 1) if (altOrthodoxPaschalMoon(y) !== orthodoxPaschalMoon(y)) bad.push(y);
    expect(bad).toEqual([]);
    expect(altOrthodoxEaster(2026)).toBe(orthodoxEaster(2026));
  });

  test('Easter falls between March 22 and April 25 (Julian), always on Sunday (p. 115)', () => {
    for (let y = 1; y <= 3000; y += 1) {
      const e = orthodoxEaster(y);
      const j = julianFromFixed(e);
      expect(dayOfWeekFromFixed(e)).toBe(SUNDAY);
      expect(j.month * 100 + j.day).toBeGreaterThanOrEqual(322);
      expect(j.month * 100 + j.day).toBeLessThanOrEqual(425);
    }
  });

  test('Orthodox Easter coincided with (or fell before) Passover until 783, and not since (p. 115)', () => {
    // “Coincided”: Easter Sunday on the first day of Passover (Nisan 15).
    const coincidences = [];
    for (let y = 400; y <= 2100; y += 1) if (orthodoxEaster(y) === passover(y)) coincidences.push(y);
    expect(Math.max(...coincidences)).toBe(783);
  });

  test.each([[2024, 5, 5], [2025, 4, 20], [2026, 4, 12]])('Orthodox Easter %i = %i/%i (Gregorian)', (y, m, d) => {
    expect(orthodoxEaster(y)).toBe(g(y, m, d));
  });
});

describe('Gregorian Easter (8.3)', () => {
  test.each([[1818, 3, 22], [1943, 4, 25], [2000, 4, 23], [2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2038, 4, 25], [2285, 3, 22]])(
    'Easter %i = %i/%i', (y, m, d) => {
      expect(easter(y)).toBe(g(y, m, d));
    },
  );

  test('always a Sunday between March 22 and April 25', () => {
    for (let y = 1583; y <= 5000; y += 1) {
      const e = easter(y);
      const d = gregorianFromFixed(e);
      expect(dayOfWeekFromFixed(e)).toBe(SUNDAY);
      expect(d.month * 100 + d.day).toBeGreaterThanOrEqual(322);
      expect(d.month * 100 + d.day).toBeLessThanOrEqual(425);
    }
  });

  test('Easter and Passover coincided in 1609, 1805, 1825, five times in the 20th century, and next in 2123 (p. 117)', () => {
    const years = [];
    for (let y = 1583; y <= 2130; y += 1) if (easter(y) === passover(y)) years.push(y);
    expect(years.filter((y) => y < 1700)).toEqual([1609]);
    expect(years.filter((y) => y >= 1800 && y < 1900)).toEqual([1805, 1825]);
    expect(years.filter((y) => y >= 1900 && y < 2000)).toHaveLength(5);
    expect(years.filter((y) => y >= 2000)).toEqual([2123]);
  });

  test('the lunar month implied by the 5,700,000-year cycle is ≈ 29.530587 days (p. 117)', () => {
    expect(2081882250 / 70499183).toBeCloseTo(29.530587, 6);
    expect(2081882250 / 5700000).toBeCloseTo(365.2425, 4);
  });
});

describe('movable feasts (8.4) and Orthodox days (p. 121)', () => {
  test('Pentecost is Easter + 49; offsets from Easter', () => {
    expect(pentecost(2026)).toBe(easter(2026) + 49);
    const feasts = movableFeasts(2026);
    expect(feasts.ashWednesday).toBe(g(2026, 2, 18));
    expect(feasts.goodFriday).toBe(g(2026, 4, 3));
    expect(feasts.pentecost).toBe(g(2026, 5, 24));
    expect(EASTER_OFFSETS.shroveTuesday).toBe(-47);
    expect(dayOfWeekFromFixed(feasts.ashWednesday)).toBe(3);
  });

  test('Orthodox Lent begins on Monday, 48 days before Easter; the Feast of Orthodoxy is a Sunday', () => {
    for (let y = 1900; y <= 2100; y += 1) {
      expect(dayOfWeekFromFixed(orthodoxLentBegins(y))).toBe(1);
      expect(dayOfWeekFromFixed(feastOfOrthodoxy(y))).toBe(SUNDAY);
    }
  });

  test('the Fast of the Apostles ends on June 28 (Julian)', () => {
    const [first, last] = fastOfTheApostles(2026);
    expect(julianFromFixed(last)).toMatchObject({ month: 6, day: 28 });
    expect(first).toBeLessThan(last);
  });
});
