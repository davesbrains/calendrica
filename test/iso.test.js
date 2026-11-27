import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { dayOfWeekFromFixed, MONDAY, SUNDAY } from '../src/core/cycles.js';
import { fixedFromGregorian, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { iso, ISO_EPOCH, fixedFromIso, isoFromFixed, isIsoLongYear } from '../src/calendars/iso.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });

// Independent oracle: the usual "Thursday rule" with JavaScript's Date.
// The ISO year is the Gregorian year of this week's Thursday.
function oracleIso(rd) {
  const weekday = dayOfWeekFromFixed(rd) || 7; // Monday 1 … Sunday 7
  const thursday = rd + 4 - weekday;
  const year = gregorianFromFixed(thursday).year;
  const week = Math.floor((thursday - fixedFromGregorian({ year, month: 1, day: 1 })) / 7) + 1;
  return { year, week, day: weekday };
}

describe('epoch and structure', () => {
  test('ISO epoch is R.D. 1, a Monday (p. 79, Table 1.2)', () => {
    expect(ISO_EPOCH).toBe(EPOCHS.iso.rd);
    expect(isoFromFixed(1)).toEqual({ year: 1, week: 1, day: 1 });
    expect(dayOfWeekFromFixed(1)).toBe(MONDAY);
  });

  test('day 7 is Sunday (amod, p. 80)', () => {
    const sunday = g(2025, 11, 16);
    expect(dayOfWeekFromFixed(sunday)).toBe(SUNDAY);
    expect(isoFromFixed(sunday).day).toBe(7);
  });

  test('2025-11-12 is 2025-W46-3', () => {
    expect(iso.format(isoFromFixed(g(2025, 11, 12)))).toBe('2025-W46-3');
  });
});

describe('conversions', () => {
  test('agree with the Thursday rule on every day 1600–2400', () => {
    expect(sweep(g(1600, 1, 1), g(2400, 12, 31), 1, (rd) => [isoFromFixed(rd), oracleIso(rd)])).toEqual([]);
  });

  // Strides coprime to 7 visit every weekday and every year boundary.
  test('round-trip over ±4000 years', () => {
    expect(sweep(-1500000, 1500000, 11, (rd) => [fixedFromIso(isoFromFixed(rd)), rd])).toEqual([]);
  });

  test('the self-contained year estimate of p. 80 gives the same dates', () => {
    expect(sweep(-800000, 800000, 5, (rd) => [isoFromFixed(rd, { selfContained: true }), isoFromFixed(rd)])).toEqual([]);
    expect(sweep(-146097, 146097, 1, (rd) => [isoFromFixed(rd, { selfContained: true }), isoFromFixed(rd)])).toEqual([]);
  });

  test('an ISO year starts on a Monday between December 29 and January 4 (p. 79)', () => {
    for (let y = -500; y <= 3000; y += 1) {
      const start = fixedFromIso({ year: y, week: 1, day: 1 });
      expect(dayOfWeekFromFixed(start)).toBe(MONDAY);
      const offset = start - g(y, 1, 1);
      expect(offset).toBeGreaterThanOrEqual(-3);
      expect(offset).toBeLessThanOrEqual(3);
    }
  });
});

describe('long years (5.3)', () => {
  test('a 400-year cycle has 71 long years and 329 short ones (p. 81)', () => {
    let long = 0;
    for (let y = 2001; y <= 2400; y += 1) if (isIsoLongYear(y)) long += 1;
    expect(long).toBe(71);
    expect(400 - long).toBe(329);
    expect(52 * 329 + 53 * 71).toBe(20871);
    expect(7 * 20871).toBe(146097);
  });

  test('a year is long exactly when it has 53 weeks', () => {
    for (let y = 1900; y <= 2100; y += 1) {
      const weeks = (fixedFromIso({ year: y + 1, week: 1, day: 1 }) - fixedFromIso({ year: y, week: 1, day: 1 })) / 7;
      expect(weeks).toBe(isIsoLongYear(y) ? 53 : 52);
      expect(iso.structure(y)).toHaveLength(weeks);
      expect(iso.daysInYear(y)).toBe(weeks * 7);
    }
  });

  test('week 53 is valid only in long years', () => {
    expect(isIsoLongYear(2020)).toBe(true);
    expect(iso.isValid({ year: 2020, week: 53, day: 7 })).toBe(true);
    expect(iso.isValid({ year: 2021, week: 53, day: 1 })).toBe(false);
    expect(iso.isValid({ year: 2021, week: 1, day: 8 })).toBe(false);
  });
});
