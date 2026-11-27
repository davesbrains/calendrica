import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { LEAP_CYCLES, isCycleLeapYear, dayOfWeekFromFixed } from '../src/core/cycles.js';
import { fixedFromGregorian, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { julianFromFixed } from '../src/calendars/julian.js';
import {
  coptic, ethiopic, COPTIC_EPOCH, ETHIOPIC_EPOCH, isCopticLeapYear, fixedFromCoptic, copticFromFixed,
  fixedFromEthiopic, ethiopicFromFixed, copticInGregorian, ethiopicInGregorian, copticChristmas,
  COPTIC_WEEKDAYS, ETHIOPIC_WEEKDAYS,
} from '../src/calendars/coptic.js';
import { sweep, icuDate } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });

describe('epochs (4.1), (4.5)', () => {
  test('Coptic: August 29, 284 C.E. (Julian) = R.D. 103,605 (Table 1.2)', () => {
    expect(COPTIC_EPOCH).toBe(103605);
    expect(COPTIC_EPOCH).toBe(EPOCHS.coptic.rd);
    expect(copticFromFixed(COPTIC_EPOCH)).toEqual({ year: 1, month: 1, day: 1 });
  });

  test('Ethiopic: August 29, 8 C.E. (Julian) = R.D. 2,796 (Table 1.2)', () => {
    expect(ETHIOPIC_EPOCH).toBe(2796);
    expect(ETHIOPIC_EPOCH).toBe(EPOCHS.ethiopic.rd);
    expect(ethiopicFromFixed(ETHIOPIC_EPOCH)).toEqual({ year: 1, month: 1, day: 1 });
  });

  test('the two eras are exactly 276 Julian years apart, so month/day always align', () => {
    expect(COPTIC_EPOCH - ETHIOPIC_EPOCH).toBe(276 * 365.25);
  });
});

describe('leap years (4.2)', () => {
  test('year mod 4 = 3, which is (1.70) with c = 4, l = 1, Δ = 1', () => {
    for (let y = -100; y <= 100; y += 1) {
      expect(isCopticLeapYear(y)).toBe(isCycleLeapYear(y, LEAP_CYCLES.coptic));
    }
    expect([1739, 1740, 1741, 1742].map(isCopticLeapYear)).toEqual([true, false, false, false]);
  });

  test.each([[coptic], [ethiopic]])('%s: the 13th month has 6 days only in leap years', (cal) => {
    expect(cal.isValid({ year: 1739, month: 13, day: 6 })).toBe(true);
    expect(cal.isValid({ year: 1740, month: 13, day: 6 })).toBe(false);
    expect(cal.isValid({ year: 1740, month: 13, day: 5 })).toBe(true);
    expect(cal.isValid({ year: 1740, month: 12, day: 31 })).toBe(false);
    for (const year of [1739, 1740]) {
      const months = cal.structure(year);
      expect(months).toHaveLength(13);
      expect(months.reduce((s, m) => s + m.days, 0)).toBe(cal.daysInYear(year));
      expect(months[12].epagomenal).toBe(true);
    }
  });
});

describe('conversions', () => {
  test('round-trip over ±3000 years, including negative years', () => {
    expect(sweep(-1100000, 1100000, 1, (rd) => [fixedFromCoptic(copticFromFixed(rd)), rd])).toEqual([]);
    expect(sweep(-1100000, 1100000, 7, (rd) => [fixedFromEthiopic(ethiopicFromFixed(rd)), rd])).toEqual([]);
  });

  test('agree with ICU on every day 1900–2100', () => {
    const start = g(1900, 1, 1);
    const end = g(2100, 12, 31);
    expect(sweep(start, end, 1, (rd) => [copticFromFixed(rd), icuDate('coptic', rd)])).toEqual([]);
    expect(sweep(start, end, 1, (rd) => [ethiopicFromFixed(rd), icuDate('ethiopic', rd)])).toEqual([]);
  });

  test('agree with ICU on sampled days from the Coptic epoch to 3000 C.E.', () => {
    const end = g(3000, 12, 31);
    expect(sweep(COPTIC_EPOCH, end, 29, (rd) => [copticFromFixed(rd), icuDate('coptic', rd)])).toEqual([]);
  });
});

describe('§4.3 holidays', () => {
  test('Coptic Christmas, Koiak 29, is always Julian December 25 or 26 (p. 77)', () => {
    for (let y = 1000; y <= 3000; y += 1) {
      for (const rd of copticChristmas(y)) {
        const j = julianFromFixed(rd);
        expect(j.month).toBe(12);
        expect([25, 26]).toContain(j.day);
      }
    }
  });

  test('Coptic Christmas falls on January 7 (Gregorian) in 2026', () => {
    expect(copticChristmas(2026)).toEqual([g(2026, 1, 7)]);
  });

  test('Ethiopic holidays fall on the same dates as Coptic ones with the same month/day (p. 77)', () => {
    for (let y = 1900; y <= 2100; y += 1) {
      expect(ethiopicInGregorian(4, 29, y)).toEqual(copticInGregorian(4, 29, y));
      expect(ethiopicInGregorian(1, 17, y)).toEqual(copticInGregorian(1, 17, y));
    }
  });

  test('every result lies in the requested Gregorian year', () => {
    for (let y = 1900; y <= 2100; y += 1) {
      for (const rd of copticInGregorian(13, 6, y)) expect(gregorianFromFixed(rd).year).toBe(y);
    }
  });
});

describe('adapters', () => {
  test('names and formatting', () => {
    expect(coptic.monthName(4)).toBe('Koiak');
    expect(ethiopic.monthName(13)).toBe('Pāguemēn');
    expect(coptic.format({ year: 1742, month: 3, day: 3 })).toBe('3 Athōr 1742 A.M.');
    expect(ethiopic.format({ year: 2018, month: 3, day: 3 })).toBe('3 Ḥedār 2018 E.E.');
  });

  test('weekday names start on Sunday', () => {
    expect(COPTIC_WEEKDAYS[dayOfWeekFromFixed(g(2025, 11, 12))].name).toBe('Peftoou');
    expect(ETHIOPIC_WEEKDAYS[0].native).toBe('እሑድ');
    expect(coptic.dayStart).toBe('sunset');
  });
});
