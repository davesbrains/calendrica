import { describe, test, expect } from '@jest/globals';
import {
  babylonian, fixedFromBabylonian, babylonianFromFixed, fixedFromJulian, julianFromFixed,
  isBabylonianLeapYear, babylonianLeapIsUlulu, babylonianStructure, babylonianDating, babylonianRecordsBetween, BABYLONIAN_EPOCH,
  babylonianNumeral, listCalendars,
} from '../src/index.js';

// Julian dates use the package's Julian calendar (no year 0: year −331 is 331 B.C.E.).
const jd = (bce, month, day) => fixedFromJulian({ year: -bce, month, day });

describe('Babylonian calendar: anchors from the record', () => {
  test('the epoch, Nisannu 1 of S.E. 1, is 3 April 311 B.C.E.', () => {
    expect(BABYLONIAN_EPOCH).toBe(jd(311, 4, 3));
    expect(fixedFromBabylonian({ year: 1, month: 1, day: 1 })).toBe(BABYLONIAN_EPOCH);
  });

  test('13 Ululu, year 5 of Darius III (the eclipse before Gaugamela) began the evening of 20 September 331 B.C.E.', () => {
    expect(babylonianDating(-19)).toEqual({ era: 'regnal', king: 'Darius III', regnalYear: 5 });
    expect(fixedFromBabylonian({ year: -19, month: 6, day: 13 })).toBe(jd(331, 9, 21));
  });

  test('29 Ayyaru, year 14 of Alexander (his death) ran from the evening of 10 June to that of 11 June 323 B.C.E.', () => {
    expect(babylonianDating(-11)).toEqual({ era: 'regnal', king: 'Alexander III', regnalYear: 14 });
    expect(fixedFromBabylonian({ year: -11, month: 2, day: 29 })).toBe(jd(323, 6, 11));
  });

  test('Nisannu 1 of S.E. 1–5 agrees with Parker and Dubberstein (311, 310, 309, 308, 307 B.C.E.)', () => {
    const pd = [[1, 311, 4, 3], [2, 310, 4, 22], [3, 309, 4, 10], [4, 308, 3, 30], [5, 307, 4, 18]];
    for (const [se, bce, m, d] of pd) expect(fixedFromBabylonian({ year: se, month: 1, day: 1 })).toBe(jd(bce, m, d));
  });

  test('regnal years follow Parker and Dubberstein’s year headings', () => {
    const cases = [[626, 'Nabopolassar', 0], [604, 'Nebuchadnezzar II', 1], [568, 'Nebuchadnezzar II', 37], [521, 'Darius I', 1], [485, 'Xerxes I', 1], [330, 'Alexander III', 7], [322, 'Philip Arrhidaeus', 2], [315, 'Alexander IV', 2]];
    for (const [bce, king, n] of cases) expect(babylonianDating(312 - bce)).toEqual({ era: 'regnal', king, regnalYear: n });
    expect(babylonianDating(212)).toEqual({ era: 'seleucid', se: 212, ae: 148 });
  });
});

describe('Babylonian calendar: structure', () => {
  test('seven leap years in nineteen, Ululu II in years ≡ 18 (mod 19)', () => {
    let leaps = 0;
    for (let y = 1; y <= 19; y += 1) leaps += isBabylonianLeapYear(y) ? 1 : 0;
    expect(leaps).toBe(7);
    expect(isBabylonianLeapYear(18)).toBe(true);
    expect(babylonianLeapIsUlulu(18)).toBe(true);
    expect(babylonianStructure(18).map((m) => m.month)).toEqual([1, 2, 3, 4, 5, 6, 13, 7, 8, 9, 10, 11, 12]);
    expect(babylonianStructure(18)[6].name).toBe('Ululu II');
  });

  test('months are 29 or 30 days; years 353–385 days', () => {
    for (const y of [-200, -19, 1, 18, 100, 300]) {
      const s = babylonianStructure(y);
      for (const m of s) expect([29, 30]).toContain(m.days);
      const len = s.reduce((a, m) => a + m.days, 0);
      expect(len).toBeGreaterThanOrEqual(353);
      expect(len).toBeLessThanOrEqual(385);
      expect(babylonian.daysInYear(y)).toBe(len);
    }
  });

  test('every day round-trips, and day 1 follows the last day of the month before', () => {
    let prev = babylonianFromFixed(-121000);
    for (let rd = -120999; rd < -120000; rd += 1) {
      const d = babylonianFromFixed(rd);
      expect(fixedFromBabylonian(d)).toBe(rd);
      if (d.day !== prev.day + 1) expect(d.day).toBe(1);
      prev = d;
    }
  });

  test('the dated records resolve to their days', () => {
    const titles = babylonianRecordsBetween(jd(331, 9, 21), jd(331, 9, 21)).map((r) => r.title);
    expect(titles).toContain('Lunar eclipse before Gaugamela');
    const comet = babylonianRecordsBetween(jd(164, 9, 25), jd(164, 9, 25));
    expect(comet.map((r) => r.title)).toContain('Halley’s comet');
    expect(julianFromFixed(comet[0].rd)).toEqual({ year: -164, month: 9, day: 22 });
  });
});

describe('Babylonian calendar: older history, numerals, order', () => {
  test('Ptolemy’s Canon dates 747–626 B.C.E.: Nabonassar’s year 1 is 747, Kandalanu’s is 647', () => {
    expect(babylonianDating(312 - 747)).toMatchObject({ era: 'canon', king: 'Nabonassar', regnalYear: 1, nabonassar: 1 });
    expect(babylonianDating(312 - 647)).toMatchObject({ era: 'canon', king: 'Kandalanu', regnalYear: 1 });
    expect(babylonianDating(312 - 704)).toMatchObject({ era: 'canon', king: null });
  });
  test('earlier kings are approximate (Hammurabi, middle chronology 1792–1750 B.C.E.)', () => {
    expect(babylonianDating(312 - 1780)).toMatchObject({ era: 'approximate', king: 'Hammurabi', regnalYear: 13 });
    expect(babylonianDating(312 - 1000)).toEqual({ era: 'none' });
  });
  test('months compute back to about 2000 B.C.E. and round-trip', () => {
    for (const rd of [-726000, -650000, -400000]) expect(fixedFromBabylonian(babylonianFromFixed(rd))).toBe(rd);
  });
  test('day numbers in cuneiform: tens wedges then units', () => {
    expect(babylonianNumeral(1)).toBe('\u{12079}');
    expect(babylonianNumeral(13)).toBe('\u{1230B}\u{12408}');
    expect(babylonianNumeral(30)).toBe('\u{1230D}');
  });
  test('the Babylonian calendar is listed before the Hebrew, its descendant', () => {
    const ids = listCalendars().map((c) => c.id);
    expect(ids.indexOf('babylonian')).toBeLessThan(ids.indexOf('hebrew'));
  });
});
