import { describe, test, expect } from '@jest/globals';
import { CALENDARS, fixedFromGregorian, gregorianFromFixed, sabbatDate, sabbat, holidaysForCalendar, setWiccanObserver, wiccanMoonPhaseOn, toYoungerFuthark, runicDayLetter, goldenNumber, goldenNumberRune, astronomy as A } from '../src/index.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const wiccan = CALENDARS.pagan;

describe('Pagan Wheel of the Year', () => {
  test('the year begins at Samhain, 31 October', () => {
    expect(wiccan.fromFixed(g(2025, 10, 31))).toEqual({ year: 2025, month: 1, day: 1 });
    expect(wiccan.fromFixed(g(2025, 10, 30)).year).toBe(2024);
  });
  test('solstices and equinoxes are the astronomical ones (U.T. date)', () => {
    expect(gregorianFromFixed(sabbatDate(2, 2025))).toEqual({ year: 2025, month: 12, day: 21 }); // Yule
    expect(gregorianFromFixed(sabbatDate(4, 2025))).toEqual({ year: 2026, month: 3, day: 20 }); // Ostara
    expect(gregorianFromFixed(sabbatDate(6, 2025))).toEqual({ year: 2026, month: 6, day: 21 }); // Litha
    const mabon = sabbatDate(8, 2025);
    expect(Math.floor(A.seasonInGregorian(A.AUTUMN, 2026))).toBe(mabon);
  });
  test('astronomical cross-quarters fall a few days after the traditional dates', () => {
    const gap = sabbatDate(1, 2025, { crossQuarters: 'astronomical' }) - sabbatDate(1, 2025);
    expect(gap).toBeGreaterThanOrEqual(5);
    expect(gap).toBeLessThanOrEqual(9);
  });
  test('round trip; eight periods summing to the year', () => {
    expect(sweep(g(1800, 1, 1), g(2200, 1, 1), 17, (rd) => [wiccan.toFixed(wiccan.fromFixed(rd)), rd])).toEqual([]);
    for (const y of [1999, 2025, 2100]) {
      const total = wiccan.structure(y).reduce((s, m) => s + m.days, 0);
      expect(total).toBe(wiccan.daysInYear(y));
    }
  });
  test('sabbats and esbats in the holiday catalogue', () => {
    const list = holidaysForCalendar('pagan', g(2026, 1, 1), g(2026, 12, 31));
    expect(list.filter((h) => !h.name.startsWith('Esbat'))).toHaveLength(8);
    expect(list.filter((h) => h.name.startsWith('Esbat')).length).toBeGreaterThanOrEqual(12);
    expect(list.find((h) => h.name.startsWith('Esbat'))?.name).toBe('Esbat · Wolf Moon');
  });

  test('southern hemisphere: the wheel turns half a year', () => {
    expect(gregorianFromFixed(sabbatDate(1, 2026, { hemisphere: 'south' }))).toEqual({ year: 2026, month: 5, day: 1 });
    expect(gregorianFromFixed(sabbatDate(2, 2026, { hemisphere: 'south' }))).toEqual({ year: 2026, month: 6, day: 21 });
    setWiccanObserver({ hemisphere: 'south' });
    try {
      expect(CALENDARS.pagan.fromFixed(g(2026, 5, 1))).toEqual({ year: 2026, month: 1, day: 1 });
      expect(sweep(g(2020, 1, 1), g(2030, 1, 1), 7, (rd) => [CALENDARS.pagan.toFixed(CALENDARS.pagan.fromFixed(rd)), rd])).toEqual([]);
    } finally {
      setWiccanObserver({ hemisphere: 'north' });
    }
  });
  test('solstices are dated in the observer’s zone; the moment is kept separately', () => {
    // The June solstice of 2026 is at 08:24 U.T. on 21 June; at U.T. − 10 it is still 20 June.
    const s = sabbat(6, 2025, { zone: -10 / 24 });
    expect(gregorianFromFixed(s.date)).toEqual({ year: 2026, month: 6, day: 20 });
    expect(s.method).toBe('astronomical');
    expect(Math.floor(s.moment)).toBe(g(2026, 6, 21));
    expect(sabbat(1, 2025).moment).toBeNull();
  });
  test('the four phases of the moon on the grid; full moons are esbats', () => {
    expect(wiccanMoonPhaseOn(g(2025, 12, 4))).toMatch(/Full moon/);
    expect(wiccanMoonPhaseOn(g(2025, 12, 20))).toMatch(/New moon/);
  });

  test('runes: Younger Futhark spelling, day letters, Golden Numbers', () => {
    expect(toYoungerFuthark('samhain')).toBe('ᛋᛅᛘᚼᛅᛁᚾ');
    expect(toYoungerFuthark('jól')).toBe('ᛁᚬᛚ');
    expect(toYoungerFuthark('beltane')).toBe('ᛒᛁᛚᛏᛅᚾᛁ');
    expect(toYoungerFuthark('liþa')).toBe('ᛚᛁᚦᛅ');
    expect(runicDayLetter(g(2026, 1, 1))).toBe('ᚠ');
    expect(runicDayLetter(g(2026, 1, 8))).toBe('ᚠ');
    expect(runicDayLetter(g(2026, 1, 3))).toBe('ᚦ');
    expect(goldenNumber(2025)).toBe(12);
    expect(goldenNumber(2026)).toBe(13);
    expect(goldenNumberRune(13)).toBe('ᛒ');
    expect(CALENDARS.pagan.weekdayNames[3]).toMatchObject({ name: 'Óðinsdagr', native: 'ᚬᚦᛁᚾᛋᛏᛅᚴᚱ' });
    expect(goldenNumberRune(19)).toBe('ᛰ');
    expect(CALENDARS.pagan.native.format(CALENDARS.pagan.fromFixed(g(2025, 10, 31)))).toMatch(/ᛋᛅᛘᚼᛅᛁᚾ/);
  });
});
