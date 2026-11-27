import { describe, test, expect } from '@jest/globals';
import { mod, amod, lcm } from '../src/core/math.js';
import * as Q from '../src/core/rational.js';
import {
  SUNDAY, MONDAY, THURSDAY, dayOfWeekFromFixed, kdayOnOrBefore, kdayOnOrAfter, kdayNearest,
  kdayBefore, kdayAfter, cycleOnOrBefore, cycleOnOrAfter, cycleLabel, cyclePosition,
  isPossibleCyclePair, isCycleLeapYear, leapYearsBefore, unitsBeforeYear, yearFromUnits,
  meanYearStart, isMeanLeapYear, meanYearFromUnits, offsetFromCycle, meanLengthFromCycle, LEAP_CYCLES,
} from '../src/core/cycles.js';

describe('§1.10 cycles of days', () => {
  test('R.D. 0 is Sunday, R.D. 1 is Monday; R.D. 710,347 (Nov 12, 1945) is Monday', () => {
    expect(dayOfWeekFromFixed(0)).toBe(SUNDAY);
    expect(dayOfWeekFromFixed(1)).toBe(MONDAY);
    expect(dayOfWeekFromFixed(710347)).toBe(MONDAY);
  });

  test('negative dates stay in 0…6', () => {
    expect(dayOfWeekFromFixed(-1)).toBe(6);
  });

  describe('kday functions (1.53), (1.58)–(1.61) around Monday R.D. 710,347', () => {
    const monday = 710347;
    test.each([
      ['kdayOnOrBefore Monday', () => kdayOnOrBefore(MONDAY, monday), monday],
      ['kdayOnOrBefore Thursday', () => kdayOnOrBefore(THURSDAY, monday), monday - 4],
      ['kdayOnOrAfter Thursday', () => kdayOnOrAfter(THURSDAY, monday), monday + 3],
      ['kdayBefore Monday', () => kdayBefore(MONDAY, monday), monday - 7],
      ['kdayAfter Monday', () => kdayAfter(MONDAY, monday), monday + 7],
      ['kdayNearest Thursday', () => kdayNearest(THURSDAY, monday), monday + 3],
      ['kdayNearest Sunday', () => kdayNearest(SUNDAY, monday), monday - 1],
    ])('%s', (_, fn, expected) => {
      expect(fn()).toBe(expected);
    });
  });

  test.each([[7, 0], [13, 3], [20, 19], [5.5, 1.25]])(
    'cycle formulas (1.54), (1.57) bracket d for m=%d, Δ=%d (incl. non-integers)',
    (m, shift) => {
      for (let d = -30; d <= 30; d += 0.5) {
        for (let k = 0; k < m; k += 1) {
          const before = cycleOnOrBefore(d, k, m, shift);
          expect(before).toBeLessThanOrEqual(d);
          expect(before).toBeGreaterThan(d - m);
          const label = mod(before + shift - k, m);
          expect(Math.min(label, m - label)).toBeCloseTo(0, 9);
          const after = cycleOnOrAfter(d, k, m, shift);
          expect(after).toBeGreaterThanOrEqual(d);
          expect(after).toBeLessThan(d + m);
        }
      }
    },
  );
});

describe('§1.11 simultaneous cycles', () => {
  test('Mayan tzolkin labels day 1 as ⟨4, 20⟩ (p. 30)', () => {
    expect(cycleLabel(1, { c: 13, d: 20, gamma: 3, delta: 19, base: 1 })).toEqual([4, 20]);
  });

  test.each([
    { c: 10, d: 12 },
    { c: 10, d: 12, base: 1 },
    { c: 13, d: 20, gamma: 3, delta: 19, base: 1 },
    { c: 4, d: 6, gamma: 1, delta: 3 },
  ])('inversion (1.65) round-trips over the whole cycle: %o', (spec) => {
    for (let n = 0; n < lcm(spec.c, spec.d); n += 1) {
      const [a, b] = cycleLabel(n, spec);
      expect(cyclePosition(a, b, spec)).toBe(n);
    }
  });

  test('Chinese year names follow (1.66); mixed-parity pairs never occur (1.67)', () => {
    const spec = { c: 10, d: 12, base: 1 };
    for (let a = 1; a <= 10; a += 1) {
      for (let b = 1; b <= 12; b += 1) {
        const n = cyclePosition(a, b, spec);
        if ((a - b) % 2 !== 0) {
          expect(n).toBeNull();
          expect(isPossibleCyclePair(a, b, spec)).toBe(false);
        } else {
          // (1.66) numbers the sexagesimal cycle 1…60; position 0 is year 60.
          expect(amod(n, 60)).toBe(mod(a - 1 + 25 * (b - a), 60) + 1);
        }
      }
    }
  });
});

describe('§1.12 cycles of years', () => {
  test('leap tests (1.70) match the book’s worked forms', () => {
    for (let y = -100; y <= 100; y += 1) {
      expect(isCycleLeapYear(y, LEAP_CYCLES.julianCE)).toBe(mod(y, 4) === 0);
      expect(isCycleLeapYear(y, LEAP_CYCLES.coptic)).toBe(mod(y, 4) === 3);
      expect(isCycleLeapYear(y, LEAP_CYCLES.islamic)).toBe(mod(11 * y + 14, 30) < 11);
    }
  });

  test('Islamic short gaps are 2, 6, 9 via c=11, l=3, Δ=2 (p. 34)', () => {
    const short = [];
    for (let g = 0; g < 11; g += 1) if (isCycleLeapYear(g, { c: 11, l: 3, delta: 2 })) short.push(g);
    expect(short).toEqual([2, 6, 9]);
  });

  test('leap and unit counts (1.72)–(1.73) match the book’s closed forms', () => {
    for (let y = -200; y <= 200; y += 1) {
      expect(leapYearsBefore(y, LEAP_CYCLES.julianCE)).toBe(Math.floor((y - 1) / 4));
      expect(leapYearsBefore(y, LEAP_CYCLES.islamic)).toBe(Math.floor((11 * y + 3) / 30));
      expect(leapYearsBefore(y, LEAP_CYCLES.coptic)).toBe(Math.floor(y / 4));
      expect(unitsBeforeYear(y, LEAP_CYCLES.hebrewMonths)).toBe(Math.floor((7 * y - 6) / 19) + 12 * (y - 1));
    }
  });

  const { oldHinduLunisolarMonths, ...integerCycles } = LEAP_CYCLES;

  test.each(Object.entries(integerCycles))('year-from-units (1.77) inverts (1.73): %s', (_, spec) => {
    for (let y = -60; y <= 60; y += 1) {
      const start = unitsBeforeYear(y, spec);
      const length = isCycleLeapYear(y, spec) ? spec.L + 1 : spec.L;
      expect(unitsBeforeYear(y + 1, spec) - start).toBe(length);
      expect(yearFromUnits(start, spec)).toBe(y);
      expect(yearFromUnits(start + length - 1, spec)).toBe(y);
    }
  });

  test.each(['julianCE', 'coptic', 'islamic', 'persianArithmetic'])(
    'mean-year formulas (1.78)–(1.81) agree with Δ formulas via (1.80): %s',
    (name) => {
      const spec = LEAP_CYCLES[name];
      const mean = { meanLength: meanLengthFromCycle(spec), offset: offsetFromCycle(spec) };
      for (let y = -60; y <= 60; y += 1) {
        expect(isMeanLeapYear(y, mean)).toBe(isCycleLeapYear(y, spec));
        expect(meanYearStart(y, mean) - meanYearStart(1, mean)).toBe(unitsBeforeYear(y, spec));
      }
      for (let n = -500; n <= 500; n += 7) {
        expect(meanYearFromUnits(n, mean)).toBe(yearFromUnits(n, spec));
      }
    },
  );

  test('Coptic δ = 1/4 (p. 38)', () => {
    expect(Q.compare(offsetFromCycle(LEAP_CYCLES.coptic), Q.rational(1, 4))).toBe(0);
  });

  test('old Hindu lunisolar leap test matches the integer form on p. 37', () => {
    for (let y = 0; y < 3000; y += 1) {
      // Hindu years count from 0, so book year y is formula year y + 1.
      const expected = mod(2093611 + 796668 * y, 2160000) >= 1363332;
      expect(isMeanLeapYear(y + 1, oldHinduLunisolarMonths)).toBe(expected);
    }
  });

  test('Ecclesiastical δ derived from its constants is 15/19, not the printed 1/19', () => {
    expect(Q.compare(offsetFromCycle(LEAP_CYCLES.ecclesiasticalMonths), Q.rational(15, 19))).toBe(0);
  });
});
