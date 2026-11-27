import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { fixedFromGregorian, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { julianFromFixed } from '../src/calendars/julian.js';
import { jdFromFixed } from '../src/core/time.js';
import { dayOfWeekFromFixed, MONDAY } from '../src/core/cycles.js';
import {
  mayan, MAYAN_EPOCH, fixedFromMayanLongCount, mayanLongCountFromFixed, mayanHaabOrdinal, MAYAN_HAAB_EPOCH,
  mayanHaabFromFixed, mayanHaabOnOrBefore, mayanTzolkinOrdinal, MAYAN_TZOLKIN_EPOCH, mayanTzolkinFromFixed,
  mayanTzolkinOnOrBefore, mayanYearBearerFromFixed, mayanCalendarRoundOnOrBefore, mayanCalendarRoundDay,
  formatLongCount, formatHaab, formatTzolkin, TZOLKIN_NAMES, HAAB_MONTHS, AZTEC_CORRELATION,
  AZTEC_XIHUITL_CORRELATION, AZTEC_TONALPOHUALLI_CORRELATION, aztecXihuitlFromFixed, aztecXihuitlOnOrBefore,
  aztecTonalpohualliFromFixed, aztecTonalpohualliOnOrBefore, aztecXiuhmolpilliFromFixed,
  aztecXihuitlTonalpohualliOnOrBefore, formatTonalpohualli, CYCLES, mayanNumeralChar, mayanYearBearerFromFixedAsPrinted,
} from '../src/calendars/mayan.js';
import { mayaNumeral } from '../src/core/numerals.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const lc = (s) => {
  const [baktun, katun, tun, uinal, kin] = s.split('.').map(Number);
  return { baktun, katun, tun, uinal, kin };
};

describe('§10.1 long count', () => {
  test('epoch (10.1): JD 584,283 = R.D. −1,137,142 = Monday, August 11, −3113 = September 6, 3114 B.C.E. (Julian)', () => {
    expect(MAYAN_EPOCH).toBe(-1137142);
    expect(MAYAN_EPOCH).toBe(EPOCHS.mayan.rd);
    expect(jdFromFixed(MAYAN_EPOCH) + 0.5).toBe(584283);
    expect(gregorianFromFixed(MAYAN_EPOCH)).toEqual({ year: -3113, month: 8, day: 11 });
    expect(julianFromFixed(MAYAN_EPOCH)).toEqual({ year: -3114, month: 9, day: 6 });
    expect(dayOfWeekFromFixed(MAYAN_EPOCH)).toBe(MONDAY);
  });

  test('R.D. 0 is 7.17.18.13.2 (p. 138)', () => {
    expect(formatLongCount(mayanLongCountFromFixed(0))).toBe('7.17.18.13.2');
  });

  test('12.16.11.16.6 is 1,847,486 days (p. 138)', () => {
    expect(fixedFromMayanLongCount(lc('12.16.11.16.6')) - MAYAN_EPOCH).toBe(1847486);
  });

  test('13.0.0.0.0 is December 21, 2012', () => {
    expect(formatLongCount(mayanLongCountFromFixed(g(2012, 12, 21)))).toBe('13.0.0.0.0');
  });

  test('units: an alautun is about 63,081,377 solar years (p. 138)', () => {
    // The book's figure implies a year of ≈365.2423 days; within 0.001% of 365.2422.
    expect(Math.abs(23040000000 / 365.2422 - 63081377) / 63081377).toBeLessThan(1e-5);
  });

  test('round-trips and validity', () => {
    expect(sweep(-1500000, 1500000, 7, (rd) => [fixedFromMayanLongCount(mayanLongCountFromFixed(rd)), rd])).toEqual([]);
    expect(mayan.isValid(lc('13.0.13.4.17'))).toBe(true);
    expect(mayan.isValid(lc('13.0.13.18.0'))).toBe(false); // 18 uinal make a tun
    expect(mayan.isValid(lc('13.0.13.4.20'))).toBe(false);
  });
});

describe('§10.2 haab', () => {
  test('0.0.0.0.0 is 8 Cumku (10.5)', () => {
    expect(mayanHaabFromFixed(MAYAN_EPOCH)).toEqual({ month: 18, day: 8 });
    expect(MAYAN_HAAB_EPOCH).toBe(MAYAN_EPOCH - mayanHaabOrdinal({ month: 18, day: 8 }));
  });

  test('days count from 0: 19 Pop is followed by 0 Uo; the 5th Uayeb day by 0 Pop (p. 140)', () => {
    const pop19 = mayanHaabOnOrBefore({ month: 1, day: 19 }, 0);
    expect(mayanHaabFromFixed(pop19 + 1)).toEqual({ month: 2, day: 0 });
    const uayeb4 = mayanHaabOnOrBefore({ month: 19, day: 4 }, 0);
    expect(mayanHaabFromFixed(uayeb4 + 1)).toEqual({ month: 1, day: 0 });
  });

  test('on-or-before (10.7) finds the latest occurrence within 365 days', () => {
    for (let d = -1000; d <= 1000; d += 37) {
      const haab = { month: 7, day: 3 };
      const found = mayanHaabOnOrBefore(haab, d);
      expect(mayanHaabFromFixed(found)).toEqual(haab);
      expect(d - found).toBeGreaterThanOrEqual(0);
      expect(d - found).toBeLessThan(365);
    }
  });
});

describe('§10.2 tzolkin', () => {
  test('0.0.0.0.0 is 4 Ahau (10.8)', () => {
    expect(mayanTzolkinFromFixed(MAYAN_EPOCH)).toEqual({ number: 4, name: 20 });
    expect(MAYAN_TZOLKIN_EPOCH).toBe(MAYAN_EPOCH - mayanTzolkinOrdinal({ number: 4, name: 20 }));
  });

  test('13 Etznab precedes 1 Cauac, then 2 Ahau, then 3 Imix (p. 142)', () => {
    const start = mayanTzolkinOnOrBefore({ number: 13, name: 18 }, 0);
    expect([0, 1, 2, 3].map((i) => formatTzolkin(mayanTzolkinFromFixed(start + i))))
      .toEqual(['13 Etznab', '1 Cauac', '2 Ahau', '3 Imix']);
  });

  test('ordinal (10.10) inverts the 260-day cycle, using k = −3 as inverse of 13 mod 20', () => {
    for (let n = 0; n < 260; n += 1) {
      const t = { number: (n % 13) + 1, name: (n % 20) + 1 };
      expect(mayanTzolkinOrdinal(t)).toBe(n);
    }
    expect(((-3 * 13) % 20 + 20) % 20).toBe(1);
  });

  test('on-or-before (10.11)', () => {
    const t = { number: 9, name: 4 };
    const found = mayanTzolkinOnOrBefore(t, 5000);
    expect(mayanTzolkinFromFixed(found)).toEqual(t);
    expect(5000 - found).toBeLessThan(260);
  });
});

describe('year bearers and calendar round', () => {
  test('only Ik, Manik, Eb, and Caban bear years; none during Uayeb (10.12)', () => {
    const bearers = new Set();
    for (let d = -20000; d <= 20000; d += 1) {
      const b = mayanYearBearerFromFixed(d);
      if (mayanHaabFromFixed(d).month === 19) expect(b).toBeNull();
      else bearers.add(TZOLKIN_NAMES[b - 1].name);
    }
    expect([...bearers].sort()).toEqual(['Caban', 'Eb', 'Ik', 'Manik']);
  });

  test('the year bearer is the tzolkin name of that year’s 0 Pop, on every day of the year', () => {
    const pop0 = mayanHaabOnOrBefore({ month: 1, day: 0 }, 1000);
    for (let i = 0; i < 360; i += 1) expect(mayanYearBearerFromFixed(pop0 + i)).toBe(mayanTzolkinFromFixed(pop0).name);
  });

  test('(10.12) as printed gives the next year’s bearer except on 0 Pop itself', () => {
    const pop0 = mayanHaabOnOrBefore({ month: 1, day: 0 }, 1000);
    expect(mayanYearBearerFromFixedAsPrinted(pop0)).toBe(mayanTzolkinFromFixed(pop0).name);
    expect(mayanYearBearerFromFixedAsPrinted(pop0 + 1)).toBe(mayanTzolkinFromFixed(pop0 + 365).name);
  });

  test('calendar round on-or-before (10.13) finds 4 Ahau 8 Cumku at the epoch, 18,980 days apart', () => {
    const haab = { month: 18, day: 8 };
    const tzolkin = { number: 4, name: 20 };
    expect(mayanCalendarRoundOnOrBefore(haab, tzolkin, MAYAN_EPOCH)).toBe(MAYAN_EPOCH);
    expect(mayanCalendarRoundOnOrBefore(haab, tzolkin, MAYAN_EPOCH - 1)).toBe(MAYAN_EPOCH - 18980);
  });

  test('calendar round on-or-before agrees with brute force; impossible pairs give null', () => {
    for (const d of [0, 12345, -54321]) {
      for (let back = 0; back < 18980; back += 997) {
        const target = d - back;
        const found = mayanCalendarRoundOnOrBefore(mayanHaabFromFixed(target), mayanTzolkinFromFixed(target), d);
        expect(found).toBe(target);
      }
    }
    expect(mayanCalendarRoundOnOrBefore({ month: 1, day: 0 }, { number: 1, name: 1 }, 0)).toBeNull();
  });

  test('calendar round day numbers run 1 … 18,980 from 4 Ahau 8 Cumku', () => {
    expect(mayanCalendarRoundDay(MAYAN_EPOCH)).toBe(1);
    expect(mayanCalendarRoundDay(MAYAN_EPOCH + 18979)).toBe(18980);
    expect(mayanCalendarRoundDay(MAYAN_EPOCH + 18980)).toBe(1);
  });

  test('adapter dayName shows the round: 13.0.0.0.0 is 4 Ahau 3 Kankin', () => {
    expect(mayan.dayName(lc('13.0.0.0.0'))).toBe('4 Ahau 3 Kankin');
    expect(formatHaab({ month: 19, day: 4 })).toBe('4 Uayeb');
    expect(HAAB_MONTHS).toHaveLength(19);
  });
});

describe('§10.3 Aztec', () => {
  test('correlation (10.14): August 13, 1521 (Julian) = R.D. 555,403', () => {
    expect(AZTEC_CORRELATION).toBe(555403);
    expect(julianFromFixed(AZTEC_CORRELATION)).toEqual({ year: 1521, month: 8, day: 13 });
  });

  test('xihuitl (10.16) = R.D. 555,202; tonalpohualli (10.20) = R.D. 555,299', () => {
    expect(AZTEC_XIHUITL_CORRELATION).toBe(555202);
    expect(AZTEC_TONALPOHUALLI_CORRELATION).toBe(555299);
  });

  test('the correlation date is xihuitl month 11 day 2 and 1 Coatl', () => {
    expect(aztecXihuitlFromFixed(AZTEC_CORRELATION)).toEqual({ month: 11, day: 2 });
    expect(formatTonalpohualli(aztecTonalpohualliFromFixed(AZTEC_CORRELATION))).toBe('1 Coatl');
  });

  test('xihuitl days count 1–20; nemontemi has 5 days', () => {
    const lengths = new Map();
    for (let d = 0; d < 365; d += 1) {
      const x = aztecXihuitlFromFixed(d);
      lengths.set(x.month, Math.max(lengths.get(x.month) ?? 0, x.day));
      expect(x.day).toBeGreaterThanOrEqual(1);
    }
    expect(lengths.get(1)).toBe(20);
    expect(lengths.get(19)).toBe(5);
  });

  test('on-or-before functions and year names (10.18), (10.22)–(10.24)', () => {
    const x = { month: 5, day: 12 };
    expect(aztecXihuitlFromFixed(aztecXihuitlOnOrBefore(x, 600000))).toEqual(x);
    const t = { number: 7, name: 13 };
    expect(aztecTonalpohualliFromFixed(aztecTonalpohualliOnOrBefore(t, 600000))).toEqual(t);
    const names = new Set();
    for (let d = 550000; d < 570000; d += 1) {
      const y = aztecXiuhmolpilliFromFixed(d);
      if (aztecXihuitlFromFixed(d).month === 19) expect(y).toBeNull();
      else names.add(y.name);
    }
    expect([...names].sort((a, b) => a - b)).toEqual([3, 8, 13, 18]); // Calli, Tochtli, Acatl, Tecpatl
    const d = 560000;
    expect(aztecXihuitlTonalpohualliOnOrBefore(aztecXihuitlFromFixed(d), aztecTonalpohualliFromFixed(d), d + 100)).toBe(d);
  });
});

describe('numerals and cycles', () => {
  test('bar-and-dot numerals', () => {
    expect(mayaNumeral(0)).toEqual({ zero: true, bars: 0, dots: 0 });
    expect(mayaNumeral(13)).toEqual({ zero: false, bars: 2, dots: 3 });
    expect(mayaNumeral(19)).toEqual({ zero: false, bars: 3, dots: 4 });
    expect(() => mayaNumeral(20)).toThrow(RangeError);
  });

  test('Unicode Mayan numerals U+1D2E0–U+1D2F3', () => {
    expect(mayanNumeralChar(0).codePointAt(0)).toBe(0x1d2e0);
    expect(mayan.native.format(lc('13.0.13.4.17'))).toBe([13, 0, 13, 4, 17].map(mayanNumeralChar).join(' '));
  });

  test('cycle calendars label any day and find occurrences', () => {
    for (const c of Object.values(CYCLES)) {
      const label = c.fromFixed(123456);
      expect(c.fromFixed(c.onOrBefore(label, 123456 + 10))).toEqual(label);
      expect(typeof c.format(label)).toBe('string');
    }
  });
});
