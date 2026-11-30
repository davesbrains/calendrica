import { describe, test, expect } from '@jest/globals';
import { siriusRising, MEMPHIS, ALEXANDRIA, ELEPHANTINE, YAZD } from '../src/astronomy/sirius.js';
import { fixedFromJulian, CALENDARS, holidaysForCalendar, fixedFromGregorian } from '../src/index.js';

const jd = (year, month, day) => fixedFromJulian({ year, month, day });

describe('heliacal rising of Sirius', () => {
  test('139 C.E.: 20 July at Alexandria, as Censorinus gives it (the calibration), and 1 Thoth that year', () => {
    expect(siriusRising(139, ALEXANDRIA)).toBe(jd(139, 7, 20));
    expect(CALENDARS.egyptian.fromFixed(jd(139, 7, 20))).toMatchObject({ month: 1, day: 1 });
  });
  test('farther south it comes earlier: Memphis 19 July, Elephantine 14 July (139 C.E.)', () => {
    expect(siriusRising(139, MEMPHIS)).toBe(jd(139, 7, 19));
    expect(siriusRising(139, ELEPHANTINE)).toBe(jd(139, 7, 14));
  });
  test('Illahun papyrus: IV Peret 16 in 1872 B.C.E. at Memphis (Parker’s date for year 7 of Senusret III)', () => {
    const rd = siriusRising(1 - 1872); // astronomical year −1871
    expect(CALENDARS.egyptian.fromFixed(rd)).toMatchObject({ month: 8, day: 16 });
  });
  test('the rising drifts later in the Julian calendar only slowly (precession and proper motion)', () => {
    const julianDay = (y) => { const rd = siriusRising(y); return rd - jd(y < 1 ? y - 1 : y, 7, 1); };
    expect(julianDay(-2999)).toBeGreaterThanOrEqual(13);
    expect(julianDay(1000)).toBeLessThanOrEqual(21);
  });
  test('it is a holiday on the Egyptian and Zoroastrian calendars', () => {
    const [a, b] = [fixedFromGregorian({ year: 2026, month: 1, day: 1 }), fixedFromGregorian({ year: 2026, month: 12, day: 31 })];
    expect(holidaysForCalendar('egyptian', a, b).find((h) => h.name.startsWith('Rising of Sopdet')).rd).toBe(siriusRising(2026));
    expect(holidaysForCalendar('zoroastrian', a, b).find((h) => h.name.startsWith('Rising of Tishtrya')).rd).toBe(siriusRising(2026, YAZD));
  });
});
