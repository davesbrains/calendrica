import { describe, test, expect } from '@jest/globals';
import {
  fixedFromGregorian, gregorianFromFixed, fixedFromPersian, persianFromFixed, fixedFromArithmeticPersian, arithmeticPersianFromFixed,
  isArithmeticPersianLeapYear, nawRuz, fixedFromTibetan, tibetanFromFixed, tibetanNewYear, tibetanYearName, tibetanView,
  baliPawukonFromFixed, baliOnOrBefore, baliDayFromFixed, kajengKeliwon, tumpek, galungan, kuningan, pawukonNames,
} from '../src/index.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const ymd = (rd) => { const x = gregorianFromFixed(rd); return `${x.year}-${x.month}-${x.day}`; };

describe('Persian (CC ch. 14)', () => {
  // Table 14.1: years where the astronomical and arithmetic New Years differ.
  test.each([[1016, 597616, 597617], [1243, 680526, 680527], [1404, 739331, 739330], [1796, 882506, 882505]])('Table 14.1 year %i', (y, astro, arith) => {
    expect(fixedFromPersian({ year: y, month: 1, day: 1 })).toBe(astro);
    expect(fixedFromArithmeticPersian({ year: y, month: 1, day: 1 })).toBe(arith);
  });
  test('round trips, both forms', () => {
    expect(sweep(g(1900, 1, 1), g(2100, 1, 1), 11, (rd) => [fixedFromPersian(persianFromFixed(rd)), rd])).toEqual([]);
    expect(sweep(g(1000, 1, 1), g(3000, 1, 1), 97, (rd) => [fixedFromArithmeticPersian(arithmeticPersianFromFixed(rd)), rd])).toEqual([]);
  });
  test('683 leap years in the 2820-year cycle', () => {
    let n = 0;
    for (let y = 475; y < 475 + 2820; y += 1) if (isArithmeticPersianLeapYear(y)) n += 1;
    expect(n).toBe(683);
  });
  test('Nowruz 2025 is 21 March', () => expect(ymd(nawRuz(2025))).toBe('2025-3-21'));
  test('agrees with ICU around Nowruz, 1950–2050', () => {
    const f = new Intl.DateTimeFormat('en-u-ca-persian', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
    const icu = (rd) => { const p = f.formatToParts(new Date((rd - 719163) * 86400000 + 43200000)); const v = (t) => +p.find((x) => x.type === t).value.replace(/[^0-9]/g, ''); return [v('year'), v('month'), v('day')]; };
    const bad = [];
    for (let y = 1950; y < 2050; y += 1) for (const rd of [g(y, 3, 19), g(y, 3, 20), g(y, 3, 21), g(y, 3, 22)]) {
      const c = persianFromFixed(rd);
      if (String([c.year, c.month, c.day]) !== String(icu(rd))) bad.push(ymd(rd));
    }
    expect(bad).toEqual([]);
  });
});

describe('Tibetan (CC ch. 19)', () => {
  test('Losar 2003 is 3 March', () => expect(tibetanNewYear(2003).map(ymd)).toEqual(['2003-3-3']));
  test('round trips', () => {
    expect(sweep(g(1900, 1, 1), g(2100, 1, 1), 5, (rd) => [fixedFromTibetan(tibetanFromFixed(rd)), rd])).toEqual([]);
  });
  test('view round trips across leap months', () => {
    expect(sweep(g(1990, 1, 1), g(2040, 1, 1), 3, (rd) => [tibetanView.toFixed(tibetanView.fromFixed(rd)), rd])).toEqual([]);
  });
  test('2026 is the Fire-Horse year', () => {
    const n = tibetanYearName(tibetanFromFixed(g(2026, 6, 1)).year);
    expect([n.element.english, n.animal.english]).toEqual(['Fire', 'Horse']);
  });
});

describe('Balinese Pawukon (CC ch. 11)', () => {
  test('cycle positions match Table 11.2 for week 1', () => {
    const p = baliPawukonFromFixed(baliOnOrBefore({ pancawara: 2, sadwara: 1, saptawara: 1 }, g(2026, 1, 1)));
    expect(baliDayFromFixed(baliOnOrBefore({ pancawara: 2, sadwara: 1, saptawara: 1 }, g(2026, 1, 1)))).toBe(0);
    // Redite of Sinta: triwara 1, pancawara 2, caturwara 1, dwiwara 1, sangawara 1, asatawara 1, dasawara 5, sadwara 1.
    expect([p.triwara, p.pancawara, p.caturwara, p.dwiwara, p.sangawara, p.asatawara, p.dasawara, p.sadwara]).toEqual([1, 2, 1, 1, 1, 1, 5, 1]);
    expect(pawukonNames(p).saptawara).toBe('Redite');
  });
  test('on-or-before inverts the cycle', () => {
    expect(sweep(g(2000, 1, 1), g(2002, 1, 1), 1, (rd) => [baliOnOrBefore(baliPawukonFromFixed(rd), rd + 100), rd])).toEqual([]);
  });
  test('Kajeng-Keliwon every 15 days, Tumpek on Saturdays', () => {
    const kk = kajengKeliwon(2025);
    expect(kk.slice(1).every((d, i) => d - kk[i] === 15)).toBe(true);
    expect(tumpek(2025).every((d) => baliPawukonFromFixed(d).saptawara === 7 && baliPawukonFromFixed(d).pancawara === 5)).toBe(true);
  });
  test('Galungan and Kuningan are 10 days apart, on Wednesday and Saturday', () => {
    expect(kuningan(2025).map((d, i) => d - galungan(2025)[i])).toEqual([10, 10]);
    expect(galungan(2025).map((d) => baliPawukonFromFixed(d).saptawara)).toEqual([4, 4]);
  });
});
