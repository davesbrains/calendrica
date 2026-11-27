import { describe, test, expect } from '@jest/globals';
import {
  arabicIndicNumeral, persianNumeral, hebrewNumeral, geezNumeral, greekNumeral, armenianNumeral,
  copticNumeral, romanNumeral,
} from '../src/core/numerals.js';

describe('Arabic-Indic and Persian digits', () => {
  test.each([[1447, '١٤٤٧'], [21, '٢١'], [0, '٠']])('Arabic-Indic %i → %s', (n, s) => {
    expect(arabicIndicNumeral(n)).toBe(s);
  });

  test('Persian 1395 → ۱۳۹۵', () => {
    expect(persianNumeral(1395)).toBe('۱۳۹۵');
  });
});

describe('Hebrew', () => {
  test.each([
    [1, 'א׳'], [10, 'י׳'], [11, 'י״א'], [15, 'ט״ו'], [16, 'ט״ז'], [21, 'כ״א'], [30, 'ל׳'],
    [100, 'ק׳'], [400, 'ת׳'], [500, 'ת״ק'], [270, 'ע״ר'], [272, 'ער״ב'], [275, 'ער״ה'],
    [298, 'רח״צ'], [344, 'שד״מ'], [5786, 'ה׳תשפ״ו'], [5744, 'ה׳תשד״מ'], [5000, 'ה׳'], [5015, 'ה׳ט״ו'],
  ])('%i → %s', (n, s) => {
    expect(hebrewNumeral(n)).toBe(s);
  });

  test('short year form drops the thousands', () => {
    expect(hebrewNumeral(5786, { thousands: false })).toBe('תשפ״ו');
  });

  test('rejects 0', () => {
    expect(() => hebrewNumeral(0)).toThrow(RangeError);
  });
});

describe("Ge'ez", () => {
  test.each([
    [1, '፩'], [7, '፯'], [10, '፲'], [18, '፲፰'], [30, '፴'], [99, '፺፱'], [100, '፻'], [101, '፻፩'],
    [200, '፪፻'], [1000, '፲፻'], [2018, '፳፻፲፰'], [10000, '፼'], [10001, '፼፩'], [12345, '፼፳፫፻፵፭'],
    [1000000, '፻፼'],
  ])('%i → %s', (n, s) => {
    expect(geezNumeral(n)).toBe(s);
  });
});

describe('Greek, Armenian, Coptic, Roman', () => {
  test.each([[1, 'αʹ'], [6, 'ϛʹ'], [30, 'λʹ'], [999, 'ϡϟθʹ'], [2774, '͵βψοδʹ']])('Greek %i → %s', (n, s) => {
    expect(greekNumeral(n)).toBe(s);
  });

  test.each([[1, 'Ա'], [25, 'ԻԵ'], [1475, 'ՌՆՀԵ'], [2026, 'ՍԻԶ']])('Armenian %i → %s', (n, s) => {
    expect(armenianNumeral(n)).toBe(s);
  });

  test.each([[3, 'ⲅ̅'], [21, 'ⲕ̅ⲁ̅'], [30, 'ⲗ̅']])('Coptic %i → %s', (n, s) => {
    expect(copticNumeral(n)).toBe(s);
  });

  test.each([[4, 'IV'], [1945, 'MCMXLV'], [2779, 'MMDCCLXXIX']])('Roman %i → %s', (n, s) => {
    expect(romanNumeral(n)).toBe(s);
  });
});
