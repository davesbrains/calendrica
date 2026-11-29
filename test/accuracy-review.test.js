// Regression tests for the Calendar Wheel accuracy review: planetary epochs
// and labels, Mars event predictions, the fitted range of the planet model,
// and calendar status labels.
import { describe, test, expect } from '@jest/globals';
import {
  fixedFromGregorian, gregorianFromFixed, astronomy as A, planetary as P,
  tibetan, TIBETAN_EPOCH, pagan, prehistoric,
} from '../src/index.js';

const { megalithic, lunarTally } = prehistoric;

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const ymd = (t) => { const d = gregorianFromFixed(Math.floor(t)); return `${d.year}-${d.month}-${d.day}`; };
const BASELINE = 739947; // 27 November 2026, the audited deep link

describe('Mars at the audited baseline (R.D. 739947)', () => {
  const mars = P.planetaryCalendar('planet-mars');
  const d = mars.dateAt(BASELINE + 0.5);

  test('baseline is 27 November 2026', () => {
    expect(ymd(BASELINE)).toBe('2026-11-27');
  });

  test('civil year 1078, month 1, sol 57; scientific Mars Year 39', () => {
    expect(d.year).toBe(1078);
    expect(d.month).toBe(1);
    expect(d.sol).toBe(57);
    expect(d.marsYear).toBe(39);
  });

  test('Mars Years begin on the published dates (Planetary Society table)', () => {
    const myOn = (y, m, day) => mars.dateAt(g(y, m, day) + 0.5).marsYear;
    expect(myOn(2024, 11, 11)).toBe(37);
    expect(myOn(2024, 11, 13)).toBe(38);
    expect(myOn(2026, 9, 29)).toBe(38);
    expect(myOn(2026, 10, 1)).toBe(39);
    expect(myOn(2028, 8, 16)).toBe(39);
    expect(myOn(2028, 8, 18)).toBe(40);
  });

  test('the civil count is the scientific count plus a fixed offset, stated in the year rule', () => {
    const offset = d.year - d.marsYear;
    expect(offset).toBe(1039);
    expect(mars.yearRule()).toContain(`civil year = Mars Year + ${offset}`);
    expect(mars.yearRule()).toContain('1 January 1 C.E.');
    expect(mars.yearRule()).not.toContain('January 2000');
  });
});

describe('planetary year rules come from the year-count definitions', () => {
  test.each(P.PLANETARY_CALENDARS.map((c) => [c.planet, c]))('%s: count 1 begins on or after 1 January 1 C.E.', (planet, c) => {
    const start = c.firstCountStart();
    expect(start).toBeGreaterThanOrEqual(P.PLANETARY_EPOCH);
    expect(start - P.PLANETARY_EPOCH).toBeLessThan(Math.max(P.PERIODS[planet].orbit, P.solarDayLength(planet)) + 1);
    expect(c.yearRule()).toContain(P.PLANETARY_EPOCH_TEXT);
  });

  test('each planet’s year rolls over at its year-1 rule (year 2 one orbit after year 1)', () => {
    for (const c of P.PLANETARY_CALENDARS.filter((x) => x.planet !== 'mercury' && x.planet !== 'mars')) {
      const now = c.dateAt(BASELINE + 0.5);
      const before = c.dateAt(now.yearStart - 0.5);
      const after = c.dateAt(now.yearStart + 0.5);
      expect(after.year).toBe(before.year + 1);
      expect(after.year).toBe(now.year);
    }
  });
});

describe('Mars events: one calculation everywhere', () => {
  const t = BASELINE + 0.5;
  const em = P.earthMars(t);

  test('opposition on 19 February 2027, 84 days after the baseline', () => {
    expect(ymd(em.nextOpposition)).toBe('2027-2-19');
    expect(Math.round(em.nextOpposition - t)).toBe(84);
  });

  test('the sky panel’s event search gives the same opposition', () => {
    expect(A.nextSynodicEvent('mars', t, 0.5)).toBeCloseTo(em.nextOpposition, 6);
  });

  test('closest approach is a separate moment: 20 February 2027 (UTC)', () => {
    expect(ymd(em.nextClosestApproach)).toBe('2027-2-20');
    expect(em.nextClosestApproach).toBeGreaterThan(em.nextOpposition);
  });

  test('the idealized transfer marker is the moment Mars leads Earth by 44°', () => {
    expect(P.earthMars(em.nextTransferMarker).angle).toBeCloseTo(44, 3);
    expect(em.nextTransferMarker).toBeGreaterThan(t);
  });

  test('the mean-cycle estimate would be weeks off for eccentric Mars', () => {
    const phase = A.synodicPhase('mars', t);
    const meanEstimate = (0.5 - phase) * A.MAYA_CYCLES.mars.mean;
    expect(Math.abs(meanEstimate - (em.nextOpposition - t))).toBeGreaterThan(10);
  });

  test('the synodic event search finds conjunctions and oppositions for every planet', () => {
    for (const planet of A.PLANETS) {
      for (const target of [0, 0.5]) {
        const at = A.nextSynodicEvent(planet, t, target);
        expect(at).toBeGreaterThan(t);
        const phase = A.synodicPhase(planet, at);
        expect(Math.min(Math.abs(phase - target), 1 - Math.abs(phase - target))).toBeLessThan(1e-6);
      }
    }
  });
});

describe('the planet model’s fitted range', () => {
  test('JPL approximate elements, Table 1: 1800–2050', () => {
    expect(A.PLANET_MODEL_RANGE.from).toBe(1800);
    expect(A.PLANET_MODEL_RANGE.to).toBe(2050);
  });

  test('dates outside 1800–2050 are flagged as extrapolated', () => {
    expect(A.isExtrapolated(g(1799, 12, 31))).toBe(true);
    expect(A.isExtrapolated(g(1800, 1, 1))).toBe(false);
    expect(A.isExtrapolated(BASELINE)).toBe(false);
    expect(A.isExtrapolated(g(2050, 12, 31))).toBe(false);
    expect(A.isExtrapolated(g(2051, 1, 1))).toBe(true);
    expect(P.isExtrapolated).toBe(A.isExtrapolated);
  });
});

describe('conventions made visible', () => {
  test('Tibetan epoch: astronomical year −127, which is 128 B.C.E.', () => {
    expect(TIBETAN_EPOCH).toBe(-46410);
    expect(gregorianFromFixed(TIBETAN_EPOCH)).toEqual({ year: -127, month: 12, day: 7 });
    expect(tibetan.notes).toContain('−127');
    expect(tibetan.notes).toContain('128 B.C.E.');
    expect(tibetan.notes).not.toContain('127 B.C.E., and');
  });

  test('status labels for the views whose status is easiest to miss', () => {
    expect(pagan.status).toBe('Modern tradition');
    expect(megalithic.status).toBe('Hypothetical reconstruction');
    expect(lunarTally.status).toBe('Modern tally inspired by historical evidence');
  });
});
