import { describe, test, expect } from '@jest/globals';
import { fixedFromGregorian, gregorianFromFixed, planetary as P } from '../src/index.js';

const rd = (year, month, day) => fixedFromGregorian({ year, month, day });
const mtcHours = (t) => (((24 * P.marsSolDate(t)) % 24) + 24) % 24;

describe('Mars time against NASA Mars24 (giss.nasa.gov/tools/mars24/help/algorithm.html)', () => {
  // Inputs are UTC moments; the package converts to TT with its own ΔT, which differs from Mars24's
  // 64.184 s by about a second here, so agreement is checked to 0.003 h (about 11 s).
  test('Example 1: 2000 Jan 6 00:00:00 UTC, Airy Mean Time 23.99425 h', () => {
    expect(Math.abs(mtcHours(rd(2000, 1, 6)) - 23.99425)).toBeLessThan(0.003);
  });
  test('Example 2 (Spirit landing): 2004 Jan 3 13:46:31 UTC, Airy Mean Time 13.16537 h', () => {
    const t = rd(2004, 1, 3) + (13 * 3600 + 46 * 60 + 31) / 86400;
    expect(Math.abs(mtcHours(t) - 13.16537)).toBeLessThan(0.003);
  });
});

describe('Mars: months and climate stations', () => {
  const cal = P.planetaryCalendar('planet-mars');
  test('Month 1 and the station Thaw begin together at Lₛ 0° and count the same sols', () => {
    const t = 739949.5; // 29 Nov 2026: month 1, Thaw
    const d = cal.dateAt(t);
    const st = P.marsStationOf(t);
    expect(d.month).toBe(1);
    expect(st.station.name).toBe('Thaw');
    expect(st.startSol).toBe(cal.months(d.year)[0].startSol);
    expect(st.sol).toBe(d.sol);
  });
  test('their numbering diverges at Lₛ 30°: Month 2 begins while Thaw runs on', () => {
    const m2 = cal.months(1078)[1];
    const t = P.momentFromMarsSolDate(m2.startSol) + 0.5;
    expect(cal.dateAt(t).month).toBe(2);
    expect(cal.dateAt(t).sol).toBe(1);
    const st = P.marsStationOf(t);
    expect(st.station.name).toBe('Thaw');
    expect(st.sol).toBeGreaterThan(50);
  });
});

describe('Mars: the Settling Feast, one rule for the card and the holiday table', () => {
  const feast = P.settlingFeast(1078);
  test('in civil year 1078 it falls on 2 August 2028', () => {
    const g = gregorianFromFixed(Math.floor(feast.start));
    expect([g.year, g.month, g.day]).toEqual([2028, 8, 2]);
  });
  test('on the feast sol itself, the next feast is that one', () => {
    expect(P.nextSettlingFeast(feast.start + 0.5).msd).toBe(feast.msd);
  });
  test('after it, the next feast is in a later year', () => {
    expect(P.nextSettlingFeast(feast.end + 0.01).year).toBeGreaterThan(1078);
  });
  test('a year with no qualifying Watchsol has none, and the next is the following year’s', () => {
    expect(P.settlingFeast(1077)).toBeNull();
    const start1077 = P.momentFromMarsSolDate(P.planetaryCalendar('planet-mars').months(1077)[0].startSol) + 1;
    expect(P.nextSettlingFeast(start1077).year).toBe(1078);
  });
});

describe('Saturn: the Science Titan cycle and the civil (reckoned) long day', () => {
  test('are two counts that never differ by more than one', () => {
    const cal = P.planetaryCalendar('planet-saturn');
    for (let t = 735000.5; t < 760000.5; t += 37.3) {
      const d = cal.dateAt(t);
      const r = P.titanReckoning(t);
      const diff = r.year === d.year ? r.longDay - d.titanCycle : null;
      if (diff !== null) expect(Math.abs(diff)).toBeLessThanOrEqual(1);
    }
  });
});

describe('Neptune: Triton cycles and quintets', () => {
  test('five Triton cycles to a quintet, at the edges', () => {
    expect(P.tritonQuintet(9070)).toEqual({ quintet: 1814, week: 5 });
    expect(P.tritonQuintet(9071)).toEqual({ quintet: 1815, week: 1 });
    expect(P.tritonQuintet(9075)).toEqual({ quintet: 1815, week: 5 });
    expect(P.tritonQuintet(9076)).toEqual({ quintet: 1816, week: 1 });
  });
  test('the quintet turns over on the day the Triton cycle does', () => {
    const cal = P.planetaryCalendar('planet-neptune');
    let prev = cal.dateAt(739900.5);
    for (let t = 739901.5; t < 740000.5; t += 1) {
      const d = cal.dateAt(t);
      if (d.tritonCycle !== prev.tritonCycle) {
        expect(d.tritonCycle).toBe(prev.tritonCycle + 1);
        const q = P.tritonQuintet(d.tritonCycle);
        expect(q.quintet).toBe(P.tritonQuintet(prev.tritonCycle).quintet + (q.week === 1 ? 1 : 0));
      }
      prev = d;
    }
  });
});
