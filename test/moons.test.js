import { describe, test, expect } from '@jest/globals';
import { fixedFromGregorian, planetary as P, astronomy as A } from '../src/index.js';

const rd = (year, month, day) => fixedFromGregorian({ year, month, day });
const hoursApart = (a, b) => Math.abs(((a - b + 36) % 24) - 12);

describe('moon positions from JPL mean elements', () => {
  test('the Galilean moons agree with the package’s Galilean model within about 2°', () => {
    for (const t of [rd(2000, 1, 1), rd(2013, 6, 1), rd(2026, 11, 27), rd(2040, 3, 3)]) {
      const g = P.galileanMoons(t + 0.5).moons;
      ['io', 'europa', 'ganymede', 'callisto'].forEach((id, i) => {
        expect(hoursApart(P.moonSky(id, t + 0.5).localTime, (g[i].theta / 15 + 12) % 24) * 15).toBeLessThan(2);
      });
    }
  });

  test('from the Moon, Earth is new at full moon (local noon) and full at new moon (local midnight)', () => {
    const full = A.lunarPhaseAtOrAfter(180, rd(2026, 11, 27));
    const fresh = A.newMoonAtOrAfter(rd(2026, 11, 27));
    expect(P.moonSky('moon', full).planetLit).toBeLessThan(0.02);
    expect(hoursApart(P.moonSky('moon', full).localTime, 12)).toBeLessThan(0.5);
    expect(P.moonSky('moon', fresh).planetLit).toBeGreaterThan(0.98);
    expect(hoursApart(P.moonSky('moon', fresh).localTime, 0)).toBeLessThan(0.5);
  });

  test('the Moon’s eclipse seasons hold the real eclipses of 2027', () => {
    for (const [y, m, d] of [[2027, 2, 6], [2027, 2, 20], [2027, 8, 2], [2027, 8, 17]]) expect(P.eclipseSeason('moon', rd(y, m, d) + 0.5)).toBe(true);
    for (const [y, m, d] of [[2027, 5, 1], [2027, 11, 1]]) expect(P.eclipseSeason('moon', rd(y, m, d) + 0.5)).toBe(false);
  });

  test('Titan is eclipsed by Saturn only near Saturn’s equinoxes; Europa all year round', () => {
    expect(P.eclipseSeason('titan', rd(2009, 8, 11))).toBe(true);
    expect(P.eclipseSeason('titan', rd(2017, 5, 24))).toBe(false);
    for (const y of [2015, 2018, 2021, 2024]) expect(P.eclipseSeason('europa', rd(y, 1, 1))).toBe(true);
  });

  test('day lengths: one trip around the planet relative to the Sun', () => {
    expect(P.moonDayLength('moon')).toBeCloseTo(29.53, 2);
    expect(P.moonDayLength('europa')).toBeCloseTo(3.553, 2);
    expect(P.moonDayLength('titan')).toBeCloseTo(15.969, 2);
    expect(P.moonDayLength('triton')).toBeLessThan(5.8792);
  });

  test('moon calendars count days through the planet’s year', () => {
    const cal = P.moonCalendar('moon-europa');
    const a = cal.dateAt(rd(2026, 11, 27) + 0.5);
    const b = cal.dateAt(rd(2026, 11, 27) + 0.5 + P.moonDayLength('europa'));
    expect(b.day).toBe(a.day + 1);
    expect(a.year).toBe(P.planetaryCalendar('planet-jupiter').dateAt(rd(2026, 11, 27) + 0.5).year);
  });
});
