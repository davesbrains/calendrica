import { describe, test, expect } from '@jest/globals';
import {
  fixedFromGregorian, gregorianFromFixed, hinduSolarFromFixed, fixedFromHinduSolar, hinduLunarFromFixed, fixedFromHinduLunar,
  astroHinduLunarFromFixed, fixedFromAstroHinduLunar, astroHinduSolarFromFixed, fixedFromAstroHinduSolar, meshaSamkranti,
  diwali, shiva, rama, hinduLunarNewYear, hinduLunarHoliday, hinduSineTable, karana, panchang, hinduLunarMonthModel,
  hinduLunarYearMonths, hinduFullmoonFromFixed, fixedFromHinduFullmoon, UJJAIN,
} from '../src/index.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const ymd = (rd) => { const d = gregorianFromFixed(rd); return `${d.year}-${d.month}-${d.day}`; };

describe('modern Hindu calendars (CC ch. 18)', () => {
  test('Mesha saṃkrānti 2000 matches the book’s exact value (p. 304)', () => {
    const book = Number(3042337758710946759352142472473n * 10n ** 9n / 4166308986365952000000000n) / 1e9;
    expect(Math.abs(meshaSamkranti(2000) - book) * 86400).toBeLessThan(1);
    expect(ymd(Math.floor(meshaSamkranti(2000)))).toBe('2000-4-13');
  });
  test('Ujjain is in its own local mean time, 5 461/9000 h (18.25)', () => {
    expect(UJJAIN.zone * 24).toBeCloseTo(5 + 461 / 9000, 10);
  });
  test('sine table (18.7): radius 3438', () => {
    expect(hinduSineTable(24) * 3438).toBe(3438);
    expect(hinduSineTable(8) * 3438).toBe(1719);
  });
  test('round trips 1700–2300 for all four calendars', () => {
    for (const [from, to] of [[hinduSolarFromFixed, fixedFromHinduSolar], [hinduLunarFromFixed, fixedFromHinduLunar],
      [astroHinduSolarFromFixed, fixedFromAstroHinduSolar], [astroHinduLunarFromFixed, fixedFromAstroHinduLunar]]) {
      expect(sweep(g(1700, 1, 1), g(2300, 1, 1), 29, (rd) => [to(from(rd)), rd])).toEqual([]);
    }
    expect(sweep(g(2000, 1, 1), g(2030, 1, 1), 7, (rd) => [fixedFromHinduFullmoon(hinduFullmoonFromFixed(rd)), rd])).toEqual([]);
  });
  test('25 Nov 2025: 10 Vṛścika 1947 Śaka; Mārgaśīrṣa śukla 5, 2082 Vikrama', () => {
    expect(hinduSolarFromFixed(g(2025, 11, 25))).toEqual({ year: 1947, month: 8, day: 10 });
    expect(hinduLunarFromFixed(g(2025, 11, 25))).toEqual({ year: 2082, month: 9, leapMonth: false, day: 5, leapDay: false });
  });
  test('festivals agree with published dates, 2023–2026', () => {
    expect([2023, 2024, 2025, 2026].map((y) => diwali(y).map(ymd)[0])).toEqual(['2023-11-14', '2024-11-2', '2025-10-22', '2026-11-10']);
    expect([2023, 2024, 2025, 2026].map((y) => shiva(y).map(ymd)[0])).toEqual(['2023-2-18', '2024-3-8', '2025-2-26', '2026-2-15']);
    expect([2023, 2024, 2025, 2026].map((y) => rama(y).map(ymd)[0])).toEqual(['2023-3-30', '2024-4-17', '2025-4-6', '2026-3-26']);
    expect([2024, 2025, 2026].map((y) => ymd(hinduLunarNewYear(y)))).toEqual(['2024-4-9', '2025-3-30', '2026-3-19']);
    expect(hinduLunarHoliday(12, 15, 2025).map(ymd)).toEqual(['2025-3-14']); // Holī
  });
  test('2026 has a leap (adhika) month; the year has 13 months', () => {
    const months = hinduLunarYearMonths(2083);
    expect(months).toHaveLength(13);
    expect(months.filter((m) => m.leap)).toHaveLength(1);
  });
  test('month model for the dial: days, tithis and the saṃkrānti', () => {
    const model = hinduLunarMonthModel(g(2025, 11, 25));
    expect(model.month).toBe(9);
    expect(model.days.length).toBeGreaterThanOrEqual(29);
    expect(model.sankranti?.solarMonth).toBe(9);
  });
  test('karaṇa (18.63) and the pañcāṅga', () => {
    expect([1, 2, 8, 9, 57, 58, 60].map(karana)).toEqual([0, 1, 7, 1, 7, 8, 10]);
    const p = panchang(g(2025, 11, 25));
    expect(p.tithi).toBe(5);
    expect(p.nakshatra.name).toBeTruthy();
  });
});
