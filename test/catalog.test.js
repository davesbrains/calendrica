import { describe, test, expect } from '@jest/globals';
import {
  fixedFromGregorian, gregorianFromFixed, holidaysBetween, holidaysForCalendar, HOLIDAYS, TRADITIONS,
  vedicOfSolarMonth, vedicOfLunarMonth, HINDU_SOLAR_MONTHS, CALENDARS,
} from '../src/index.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const when = (name, year, tradition) => holidaysBetween(g(year, 1, 1), g(year, 12, 31))
  .filter((h) => h.name === name && (!tradition || h.tradition === tradition)).map((h) => gregorianFromFixed(h.rd));

describe('holiday catalogue', () => {
  test('known 2025 dates', () => {
    expect(when('Rosh ha-Shanah', 2025)).toEqual([{ year: 2025, month: 9, day: 23 }]);
    expect(when('ʿĪd-al-Fiṭr', 2025)).toEqual([{ year: 2025, month: 3, day: 31 }]);
    expect(when('Easter', 2025, 'christian')).toEqual([{ year: 2025, month: 4, day: 20 }]);
    expect(when('Christmas (Julian)', 2025)).toEqual([{ year: 2025, month: 1, day: 7 }]);
    expect(when('Enkutatash (New Year)', 2025)).toEqual([{ year: 2025, month: 9, day: 11 }]);
  });
  test('Hindu (CC ch. 18) and Chinese festivals, 2025', () => {
    expect(when('Dīpāvalī', 2025)).toEqual([{ year: 2025, month: 10, day: 22 }]);
    expect(when('Holī', 2025)).toEqual([{ year: 2025, month: 3, day: 14 }]);
    expect(when('Makara Saṅkrānti', 2025)).toEqual([{ year: 2025, month: 1, day: 14 }]);
    expect(when('Mid-Autumn Festival', 2025)).toEqual([{ year: 2025, month: 10, day: 6 }]);
    expect(when('Spring Festival (New Year)', 2026)).toEqual([{ year: 2026, month: 2, day: 17 }]);
  });
  test('every holiday has a known tradition; major filter and calendar mapping', () => {
    for (const h of HOLIDAYS) expect(TRADITIONS[h.tradition]).toBeDefined();
    const major = holidaysBetween(g(2025, 1, 1), g(2025, 12, 31), { traditions: 'major' });
    expect(major.every((h) => h.major)).toBe(true);
    expect(holidaysForCalendar('hebrew', g(2025, 1, 1), g(2025, 12, 31)).every((h) => h.tradition === 'jewish')).toBe(true);
    expect(holidaysForCalendar('mayan', g(2025, 1, 1), g(2025, 12, 31))).toEqual([]);
  });
});

describe('Vedic month names (Table 9.2)', () => {
  test('solar months follow the table; lunar months via their solar partner', () => {
    HINDU_SOLAR_MONTHS.forEach((m, i) => expect(vedicOfSolarMonth(i + 1).name).toBe(m.vedic));
    expect(vedicOfLunarMonth(2).name).toBe('Madhu'); // Vaiśākha
    expect(vedicOfLunarMonth(1).name).toBe('Tapasya'); // Caitra
    expect(vedicOfSolarMonth(1).ritu.name).toBe('Vasanta');
  });
});

describe('traditional weekday names', () => {
  test('Julian and Armenian', () => {
    expect(CALENDARS.julian.weekdayNames[3]).toMatchObject({ name: 'dies Mercurii', native: 'DIES MERCVRII' });
    expect(CALENDARS.armenian.weekdayNames[0]).toMatchObject({ name: 'Kiraki', native: 'Կիրակի' });
    expect(CALENDARS.egyptian.weekdayNames).toBeUndefined();
  });
});

describe('Egyptian seasons and hieroglyphic dates', () => {
  const e = CALENDARS.egyptian;
  test('scribal date, decade and season', () => {
    expect(e.scribalDate({ year: 2775, month: 8, day: 13 })).toBe('IV Peret 13');
    expect(e.scribalDate({ year: 2775, month: 1, day: 1 })).toBe('I Akhet 1');
    expect(e.scribalDate({ year: 2775, month: 13, day: 3 })).toBe('Epagomenal day 3 (birth of Set)');
    expect(e.decadeOf({ year: 2775, month: 8, day: 13 })).toBe('middle');
    expect(e.seasonOfMonth(12).name).toBe('Shemu');
  });
  test('hieroglyphs: month sign, numeral, season group, day sign, numeral', () => {
    const groups = e.hieroglyphicDate({ year: 2775, month: 8, day: 13 });
    expect(groups.map((g) => g.text).join('')).toBe('𓇹𓇼𓏽𓉐𓂋𓏏𓇳𓇳𓎆𓏼');
    expect(groups.map((g) => g.id)).toEqual(['month', 'num-4', 'season-peret', 'day', 'num-10', 'num-3']);
    expect(e.hieroglyphicDate({ year: 2775, month: 13, day: 1 })).toBeNull();
  });
  test('seasons on the Coptic and Hindu calendars', () => {
    expect(CALENDARS.coptic.seasonOfMonth(1).name).toBe('Akhet');
    expect(CALENDARS['old-hindu-solar'].seasonOfMonth(1).name).toBe('Vasanta');
  });
});

describe('Egyptian quadrats', () => {
  test('numerals cluster as scribes grouped them', async () => {
    const { numeralQuadrat } = await import('../src/calendars/egyptian.js');
    const signs = (t) => (typeof t === 'string' ? [t] : t.c ? [t.c] : (t.h ?? t.v).flatMap(signs));
    expect(signs(numeralQuadrat(13))).toEqual(['𓎆', '𓏺', '𓏺', '𓏺']);
    expect(numeralQuadrat(4).v).toHaveLength(2); // 2 over 2
    expect(numeralQuadrat(9).v).toHaveLength(3); // 3 rows of 3
    expect(signs(numeralQuadrat(30))).toEqual(['𓎆', '𓎆', '𓎆']);
  });
  test('IV Peret 13 as five quadrats', () => {
    const q = CALENDARS.egyptian.hieroglyphicQuadrats({ year: 2775, month: 8, day: 13 });
    expect(q.map((x) => x.id)).toEqual(['month', 'month-number', 'season-peret', 'day', 'day-number']);
  });
});
