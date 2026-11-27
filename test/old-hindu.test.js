import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { mod } from '../src/core/math.js';
import * as Q from '../src/core/rational.js';
import { dayOfWeekFromFixed, FRIDAY, isMeanLeapYear, LEAP_CYCLES } from '../src/core/cycles.js';
import { gregorianFromFixed } from '../src/calendars/gregorian.js';
import { julianFromFixed } from '../src/calendars/julian.js';
import {
  HINDU_EPOCH, hinduDayCount, ARYA_SOLAR_YEAR, ARYA_SOLAR_MONTH, ARYA_LUNAR_MONTH, ARYA_LUNAR_DAY,
  jovianYear, fixedFromOldHinduSolar, oldHinduSolarFromFixed, oldHinduLunarFromFixed, fixedFromOldHinduLunar,
  isOldHinduLunarLeapYear, oldHinduSolar, oldHinduLunar, hinduLunarDayLabel, SAMVATSARAS, HINDU_WEEKDAYS,
  oldHinduLunarMonthModel, oldHinduLunarYearMonths,
} from '../src/calendars/old-hindu.js';
import { sweep } from './helpers.js';

describe('epoch and constants', () => {
  test('hindu-epoch (9.1): Friday, February 18, 3102 B.C.E. (Julian) = January 23, −3101 = R.D. −1,132,959', () => {
    expect(HINDU_EPOCH).toBe(-1132959);
    expect(HINDU_EPOCH).toBe(EPOCHS.hinduKaliYuga.rd);
    expect(julianFromFixed(HINDU_EPOCH)).toEqual({ year: -3102, month: 2, day: 18 });
    expect(gregorianFromFixed(HINDU_EPOCH)).toEqual({ year: -3101, month: 1, day: 23 });
    expect(dayOfWeekFromFixed(HINDU_EPOCH)).toBe(FRIDAY);
    expect(hinduDayCount(HINDU_EPOCH)).toBe(0);
  });

  test('arya-solar-year = 365 149/576 ≈ 365.258680555 days (9.3)', () => {
    expect(Q.compare(ARYA_SOLAR_YEAR, Q.rational(365 * 576 + 149, 576))).toBe(0);
    expect(Q.toNumber(ARYA_SOLAR_YEAR)).toBeCloseTo(365.258680555, 8);
  });

  test('solar month ≈ 30.438, lunar month ≈ 29.53058181, lunar day ≈ 0.98435 days', () => {
    expect(Q.toNumber(ARYA_SOLAR_MONTH)).toBeCloseTo(30.438, 3);
    expect(Q.toNumber(ARYA_LUNAR_MONTH)).toBeCloseTo(29.53058181, 8);
    expect(Q.toNumber(ARYA_LUNAR_DAY)).toBeCloseTo(0.98435, 5);
  });

  test('60 samvatsaras and 7 weekday names (Tables 9.1, p. 124)', () => {
    expect(SAMVATSARAS).toHaveLength(60);
    expect(SAMVATSARAS[0].name).toBe('Prabhava');
    expect(SAMVATSARAS[59].native).toBe('क्षय');
    expect(HINDU_WEEKDAYS[dayOfWeekFromFixed(HINDU_EPOCH)].name).toBe('Śukravāra');
  });

  test('jovian-year (9.5) stays in 1–60 and advances about once a solar year', () => {
    const seen = new Set();
    for (let d = 0; d < 365 * 70; d += 30) {
      const y = jovianYear(d);
      expect(y).toBeGreaterThanOrEqual(1);
      expect(y).toBeLessThanOrEqual(60);
      seen.add(y);
    }
    expect(seen.size).toBe(60);
  });
});

describe('§9.2 solar calendar', () => {
  test('R.D. 0 is Makara 19, 3101 K.Y. (p. 126)', () => {
    expect(oldHinduSolarFromFixed(0)).toEqual({ year: 3101, month: 10, day: 19 });
    expect(oldHinduSolar.format(oldHinduSolarFromFixed(0))).toBe('19 Makara 3101 K.Y.');
  });

  test('round-trips over ±4000 years and every day near the epoch', () => {
    expect(sweep(-1500000, 1500000, 13, (rd) => [fixedFromOldHinduSolar(oldHinduSolarFromFixed(rd)), rd])).toEqual([]);
    expect(sweep(HINDU_EPOCH - 3000, HINDU_EPOCH + 3000, 1, (rd) => [fixedFromOldHinduSolar(oldHinduSolarFromFixed(rd)), rd])).toEqual([]);
  });

  test('months have 30 or 31 days and years 365 or 366', () => {
    for (let y = 3000; y <= 5200; y += 1) {
      const months = oldHinduSolar.structure(y);
      for (const m of months) expect([30, 31]).toContain(m.days);
      expect([365, 366]).toContain(oldHinduSolar.daysInYear(y));
    }
  });
});

describe('§9.3 lunisolar calendar', () => {
  test('R.D. 0 is Pauṣa 19 (dark 4), 3101 K.Y. (p. 129)', () => {
    expect(oldHinduLunarFromFixed(0)).toEqual({ year: 3101, month: 10, leap: false, day: 19 });
    expect(oldHinduLunar.dayName(oldHinduLunarFromFixed(0))).toBe('Kṛṣṇa 4');
  });

  test('(9.13) and (9.14) are inverse over ±4000 years and every day near the epoch', () => {
    expect(sweep(-1500000, 1500000, 13, (rd) => [fixedFromOldHinduLunar(oldHinduLunarFromFixed(rd)), rd])).toEqual([]);
    expect(sweep(HINDU_EPOCH - 3000, HINDU_EPOCH + 3000, 1, (rd) => [fixedFromOldHinduLunar(oldHinduLunarFromFixed(rd)), rd])).toEqual([]);
  });

  test('days are lost: some day numbers are skipped, none repeated (p. 129)', () => {
    let skipped = 0;
    let prev = oldHinduLunarFromFixed(700000);
    for (let rd = 700001; rd <= 710000; rd += 1) {
      const cur = oldHinduLunarFromFixed(rd);
      if (cur.month === prev.month && cur.leap === prev.leap) {
        expect(cur.day).toBeGreaterThan(prev.day);
        if (cur.day - prev.day === 2) skipped += 1;
      }
      prev = cur;
    }
    // A lunar day is ~0.98435 days, so about 1.6% of days skip a number.
    expect(skipped / 10000).toBeCloseTo(1 - Q.toNumber(ARYA_LUNAR_DAY), 2);
  });

  test('a leap (adhika) month shares the name of the month after it', () => {
    let leapSeen = 0;
    let prev = oldHinduLunarFromFixed(600000);
    for (let rd = 600001; rd <= 620000; rd += 1) {
      const cur = oldHinduLunarFromFixed(rd);
      if (prev.leap && !cur.leap && cur.day === 1) {
        expect(cur.month).toBe(prev.month);
        leapSeen += 1;
      }
      prev = cur;
    }
    expect(leapSeen).toBeGreaterThan(15); // ~7 leap months per 19 years
  });

  test('(9.11) leap-year test matches years whose months include a leap month', () => {
    for (let y = 3100; y <= 3300; y += 1) {
      const start = fixedFromOldHinduLunar({ year: y, month: 1, leap: false, day: 1 });
      const next = fixedFromOldHinduLunar({ year: y + 1, month: 1, leap: false, day: 1 });
      let hasLeap = false;
      for (let rd = start; rd < next; rd += 15) if (oldHinduLunarFromFixed(rd).leap) hasLeap = true;
      // Year counts begin at 0 and the first lunar year began a month early, so a
      // leap month counted by (9.11) for year y can lie at the start of year y + 1.
      expect(isOldHinduLunarLeapYear(y) || isOldHinduLunarLeapYear(y + 1) || !hasLeap).toBe(true);
    }
  });

  test('(9.11) agrees with the integer form on p. 37 via (1.79)', () => {
    for (let y = 0; y < 2000; y += 1) {
      expect(isMeanLeapYear(y + 1, LEAP_CYCLES.oldHinduLunisolarMonths))
        .toBe(mod(2093611 + 796668 * y, 2160000) >= 1363332);
    }
  });

  test('fortnight labels', () => {
    expect(hinduLunarDayLabel(5)).toMatchObject({ paksha: 'śukla', number: 5 });
    expect(hinduLunarDayLabel(19)).toMatchObject({ paksha: 'kṛṣṇa', number: 4 });
    expect(hinduLunarDayLabel(30)).toMatchObject({ paksha: 'kṛṣṇa', number: 15 });
  });

  test('isValid accepts a boolean leap field and rejects a non-boolean', () => {
    expect(oldHinduLunar.isValid({ year: 3101, month: 10, leap: false, day: 19 })).toBe(true);
    expect(oldHinduLunar.isValid({ year: 3101, month: 10, leap: 0, day: 19 })).toBe(false);
  });
});

describe('lunar month anatomy (for the tithi dial)', () => {
  test('every civil day of the month is listed once, with its own tithi, sunrises in order', () => {
    for (let rd = 700000; rd < 700400; rd += 7) {
      const m = oldHinduLunarMonthModel(rd);
      expect(m.days.map((d) => d.rd)).toContain(rd);
      m.days.forEach((d, i) => {
        if (i) {
          expect(d.rd).toBe(m.days[i - 1].rd + 1);
          expect(d.fraction).toBeGreaterThan(m.days[i - 1].fraction);
        }
        expect(d.fraction).toBeGreaterThanOrEqual(0);
        expect(d.fraction).toBeLessThan(1);
        expect(d.tithi).toBe(oldHinduLunarFromFixed(d.rd).day);
        expect(oldHinduLunarFromFixed(d.rd)).toMatchObject({ month: m.month, leap: m.leap, year: m.year });
      });
      expect([29, 30]).toContain(m.days.length);
    }
  });

  test('lost tithis are exactly those no sunrise takes; 29-day months lose one', () => {
    for (let rd = 700000; rd < 702000; rd += 29) {
      const m = oldHinduLunarMonthModel(rd);
      const taken = new Set(m.days.map((d) => d.tithi));
      expect(m.tithis.filter((t) => t.lost).map((t) => t.number)).toEqual(
        Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => !taken.has(n)),
      );
      expect(m.tithis.filter((t) => t.lost).length).toBe(30 - m.days.length);
    }
  });

  test('a month is leap exactly when no saṃkrānti falls in it', () => {
    let leaps = 0;
    for (let rd = 600000; rd < 610000; rd += 10) {
      const m = oldHinduLunarMonthModel(rd);
      expect(m.sankranti === null).toBe(m.leap);
      if (m.leap) leaps += 1;
      else expect(m.sankranti.fraction).toBeLessThan(1);
    }
    expect(leaps).toBeGreaterThan(0);
  });

  test('the saṃkrānti in a regular month starts the solar month whose number names the next month', () => {
    // (9.12): the lunar month takes the number of the solar month in effect at its end.
    for (let rd = 600000; rd < 601000; rd += 15) {
      const m = oldHinduLunarMonthModel(rd);
      if (!m.leap) expect(m.sankranti.solarMonth).toBe(m.month);
    }
  });

  test('a lunar year has 12 months, or 13 with one adhika month preceding its namesake', () => {
    for (let y = 3100; y <= 3200; y += 1) {
      const months = oldHinduLunarYearMonths(y);
      const leapIndex = months.findIndex((m) => m.leap);
      expect(months.length).toBe(leapIndex >= 0 ? 13 : 12);
      if (leapIndex >= 0) expect(months[leapIndex + 1]).toMatchObject({ month: months[leapIndex].month, leap: false });
      months.forEach((m, i) => {
        if (i) expect(m.startRd).toBe(months[i - 1].startRd + months[i - 1].days);
        expect(oldHinduLunarFromFixed(m.startRd)).toMatchObject({ year: y, month: m.month, leap: m.leap });
      });
    }
  });

  test('year 3101 K.Y. has an adhika Pauṣa (p. 129: R.D. 0 is Pauṣa 19, 3101)', () => {
    const months = oldHinduLunarYearMonths(3101);
    expect(months.filter((m) => m.leap).map((m) => m.month)).toEqual([10]);
  });
});
