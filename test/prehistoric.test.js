import { describe, test, expect } from '@jest/globals';
import { CALENDARS, fixedFromGregorian, gregorianFromFixed, prehistoric as P } from '../src/index.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const megalithic = CALENDARS.megalithic;
const tally = CALENDARS['lunar-tally'];

describe('Thom megalithic calendar (Table 9.1)', () => {
  test('months start on the dates of Table 9.1', () => {
    P.THOM_MONTH_STARTS.forEach(([month, day], i) => {
      const year = i >= 13 ? 2025 : 2024;
      expect(megalithic.fromFixed(g(year, month, day))).toEqual({ year: 2024, month: i + 1, day: 1 });
    });
  });
  test('16 months of 22–24 days; 365 or 366 days a year; leap day in month 16', () => {
    for (const year of [2023, 2024, 2027]) {
      const lengths = megalithic.structure(year).map((m) => m.days);
      expect(lengths).toHaveLength(16);
      expect(Math.min(...lengths)).toBeGreaterThanOrEqual(22);
      expect(Math.max(...lengths)).toBeLessThanOrEqual(24);
    }
    expect(megalithic.daysInYear(2023)).toBe(366); // contains 29 Feb 2024
    expect(megalithic.daysInYear(2024)).toBe(365);
    expect(megalithic.structure(2023)[15].days).toBe(24);
  });
  test('round trip', () => {
    expect(sweep(g(-2500, 1, 1), g(2100, 1, 1), 97, (rd) => [megalithic.toFixed(megalithic.fromFixed(rd)), rd])).toEqual([]);
  });
  test('the festival months', () => {
    expect(megalithic.fromFixed(g(2025, 11, 2)).month).toBe(11);
    expect(P.THOM_EVENTS[11]).toBe('Samhain');
    expect(P.THOM_LATER_FEASTS[15]).toBe('Candlemas');
  });
});

describe('lunar tally', () => {
  test('round trip, and lunations of 29 or 30 days', () => {
    expect(sweep(g(1900, 1, 1), g(2100, 1, 1), 37, (rd) => {
      const d = tally.fromFixed(rd);
      return [[tally.toFixed(d), [29, 30].includes(P.lunationLength(d.lunation))], [rd, true]];
    })).toEqual([]);
  });
  test('Brown lunation 1 began 17 January 1923', () => {
    expect(tally.fromFixed(g(1923, 1, 17))).toEqual({ lunation: 1, day: 1 });
  });
  test('full moon falls mid-lunation; crescents bracket the visible days', () => {
    for (let L = 1260; L < 1290; L += 1) {
      const l = P.lunationDays(L);
      expect(l.fullIndex).toBeGreaterThanOrEqual(12);
      expect(l.fullIndex).toBeLessThanOrEqual(16);
      expect(l.days.findIndex((d) => d.firstCrescent)).toBeLessThan(4);
      expect(l.days.findIndex((d) => d.lastCrescent)).toBeGreaterThan(l.length - 5);
    }
  });
});

describe('traditional full-moon names', () => {
  const nameOn = (y, m, d) => {
    const l = P.lunationDays(tally.fromFixed(g(y, m, d)).lunation);
    return { ...l.moonName, date: gregorianFromFixed(Math.floor(l.fullMoment)) };
  };
  test('Harvest and Hunter’s moons', () => {
    expect(nameOn(2025, 10, 7)).toMatchObject({ name: 'Harvest Moon', date: { year: 2025, month: 10, day: 7 } });
    expect(nameOn(2025, 11, 5).name).toBe('Hunter’s Moon');
    expect(nameOn(2025, 9, 7).name).toBe('Corn Moon');
    expect(nameOn(2024, 9, 18).name).toBe('Harvest Moon');
  });
  test('blue moon of 31 August 2023', () => {
    expect(nameOn(2023, 8, 31)).toMatchObject({ name: 'Sturgeon Moon', blue: true });
    expect(nameOn(2023, 8, 1).blue).toBe(false);
  });
});

describe('horizon astronomy', () => {
  test('Stonehenge solstice and equinox directions', () => {
    const now = Object.fromEntries(P.alignments(P.STONEHENGE, 2026).map((a) => [a.name, a.azimuth]));
    expect(now['Summer solstice sunrise']).toBeCloseTo(49.3, 0);
    expect(now['Winter solstice sunset']).toBeCloseTo(231.9, 0);
    expect(now['Equinox sunrise']).toBeLessThan(90); // refraction lifts the sun early, north of east
    const then = Object.fromEntries(P.alignments(P.STONEHENGE, -2499).map((a) => [a.name, a.azimuth]));
    expect(then['Summer solstice sunrise']).toBeLessThan(now['Summer solstice sunrise']); // larger obliquity
  });
  test('the selected day’s sunrise lies between the solstice limits', () => {
    expect(sweep(g(2026, 1, 1), g(2027, 1, 1), 11, (rd) => {
      const { sunriseAzimuth } = P.sunOnHorizon(rd, P.STONEHENGE);
      return [sunriseAzimuth > 49 && sunriseAzimuth < 129, true];
    })).toEqual([]);
  });
  test('New Grange is lit only around the winter solstice', () => {
    expect(P.newGrangeLit(g(2026, 12, 21)).lit).toBe(true);
    expect(P.newGrangeLit(g(2026, 12, 10)).lit).toBe(false);
    expect(P.newGrangeLit(g(2026, 6, 21)).lit).toBe(false);
  });
  test('station-stone rectangle: short sides along the solstice axis', () => {
    const s = P.STONEHENGE_PLAN.stationStones;
    expect(s[94][0] - s[93][0]).toBeCloseTo(s[92][0] - s[91][0], 5);
    const xy = ([az, r]) => [r * Math.sin((az * Math.PI) / 180), r * Math.cos((az * Math.PI) / 180)];
    const [x1, y1] = xy(s[92]);
    const [x2, y2] = xy(s[91]);
    const bearing = (Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI;
    expect(bearing).toBeCloseTo(P.STONEHENGE_AXIS, 5);
  });
});
