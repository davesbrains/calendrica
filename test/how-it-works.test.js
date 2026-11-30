import { describe, test, expect } from '@jest/globals';
import { CALENDARS, fixedFromGregorian, gregorianFromFixed, julianFromFixed } from '../src/index.js';
import { lunationLength } from '../src/prehistoric/lunar-tally.js';
import { pawukonEvents } from '../src/calendars/balinese.js';
import { HOW_IT_WORKS, HOW_HISTORY, HOW_QUESTIONS } from '../viewer/how-it-works.js';

const EARTH = [...Object.keys(CALENDARS), 'balinese'];
const g = (y, m, d) => fixedFromGregorian({ year: y, month: m, day: d });
const greg = (rd) => gregorianFromFixed(rd);

describe('How this calendar works', () => {
  test('six shared questions, in order', () => {
    expect(HOW_QUESTIONS).toEqual(['What is it counting?', 'When does a new day begin?', 'What starts a new month?', 'What starts a new year?', 'What happens when the counts don’t line up?', 'What would people use it to decide?']);
  });
  test.each(EARTH)('%s has every part', (id) => {
    const h = HOW_IT_WORKS[id];
    expect(h).toBeDefined();
    expect(h.qa).toHaveLength(6);
    for (const a of h.qa) expect(a.length).toBeGreaterThan(20);
    for (const k of ['status', 'sky', 'why']) expect(h[k].length).toBeGreaterThan(20);
    expect(HOW_HISTORY[id].length).toBeGreaterThan(50);
    expect(Number.isSafeInteger(h.tryIt.rd)).toBe(true);
    expect(h.distinctive.length).toBeGreaterThanOrEqual(1);
    expect(h.distinctive.length).toBeLessThanOrEqual(2);
  });
  test('only Earth calendars have entries', () => {
    expect(Object.keys(HOW_IT_WORKS).sort()).toEqual([...EARTH].sort());
  });
});

describe('every “Try it” claim holds', () => {
  const at = (id) => CALENDARS[id].fromFixed(HOW_IT_WORKS[id].tryIt.rd);
  const rd = (id) => HOW_IT_WORKS[id].tryIt.rd;
  test('gregorian: 29 Feb 2000 exists; 1900 goes 28 Feb → 1 Mar', () => {
    expect(at('gregorian')).toEqual({ year: 2000, month: 2, day: 29 });
    expect(greg(g(1900, 2, 28) + 1)).toEqual({ year: 1900, month: 3, day: 1 });
    expect(g(1900, 2, 28)).toBe(693654);
  });
  test('julian: 29 Feb 1900 Julian = 13 Mar 1900 Gregorian', () => {
    expect(at('julian')).toEqual({ year: 1900, month: 2, day: 29 });
    expect(greg(rd('julian'))).toEqual({ year: 1900, month: 3, day: 13 });
  });
  test('iso: 1 Jan 2021 is 2020-W53-5', () => expect(at('iso')).toEqual({ year: 2020, week: 53, day: 5 }));
  test('babylonian: 29 Ayyaru, year 14 of Alexander', () => {
    expect(at('babylonian')).toMatchObject({ year: -11, month: 2, day: 29 });
    expect(CALENDARS.babylonian.format(at('babylonian'))).toMatch(/year 14 of Alexander/);
  });
  test('hebrew: 1 Adar II 5784, a 383-day year', () => {
    expect(CALENDARS.hebrew.format(at('hebrew'))).toMatch(/^1 Adar II 5784/);
    expect(CALENDARS.hebrew.daysInYear(5784)).toBe(383);
  });
  test('islamic: 1 Ramadan 1447 on 18 Feb 2026, 1448 on 8 Feb 2027', () => {
    expect(at('islamic')).toEqual({ year: 1447, month: 9, day: 1 });
    expect(greg(CALENDARS.islamic.toFixed({ year: 1448, month: 9, day: 1 }))).toEqual({ year: 2027, month: 2, day: 8 });
  });
  test('persian: Nowruz 1405 on 21 Mar 2026; 1403 on 20 Mar 2024', () => {
    expect(at('persian')).toEqual({ year: 1405, month: 1, day: 1 });
    expect(greg(CALENDARS.persian.toFixed({ year: 1403, month: 1, day: 1 }))).toEqual({ year: 2024, month: 3, day: 20 });
  });
  test('chinese: leap 6th month of 2025', () => expect(at('chinese')).toMatchObject({ month: 6, leap: true, day: 1 }));
  test('tibetan: day 13 skipped, day 25 doubled in month 12', () => {
    const t = CALENDARS.tibetan;
    expect(at('tibetan')).toMatchObject({ month: 12, day: 14 });
    expect(t.fromFixed(rd('tibetan') - 1)).toMatchObject({ month: 12, day: 12 });
    expect(t.fromFixed(g(2026, 2, 11))).toMatchObject({ day: 25 });
    expect(t.fromFixed(g(2026, 2, 12))).toMatchObject({ day: 25 });
  });
  test('coptic: 6th epagomenal day, then Nayrouz 1740 on 12 Sept', () => {
    expect(at('coptic')).toEqual({ year: 1739, month: 13, day: 6 });
    expect(CALENDARS.coptic.fromFixed(rd('coptic') + 1)).toEqual({ year: 1740, month: 1, day: 1 });
    expect(greg(rd('coptic') + 1)).toEqual({ year: 2023, month: 9, day: 12 });
  });
  test('ethiopic: 1 Meskerem 2019 = 11 Sept 2026', () => {
    expect(at('ethiopic')).toEqual({ year: 2019, month: 1, day: 1 });
    expect(greg(rd('ethiopic'))).toEqual({ year: 2026, month: 9, day: 11 });
  });
  test('mayan: 13.0.0.0.0 on 21 Dec 2012', () => {
    expect(CALENDARS.mayan.format(at('mayan'))).toBe('13.0.0.0.0');
    expect(greg(rd('mayan'))).toEqual({ year: 2012, month: 12, day: 21 });
  });
  test('hindu-solar: New Year on 14 Apr 2026, months 29–32 days', () => {
    const d = at('hindu-solar');
    expect(d).toMatchObject({ month: 1, day: 1 });
    const lengths = CALENDARS['hindu-solar'].structure(d.year).map((m) => m.days);
    expect(Math.max(...lengths)).toBe(32);
    expect(Math.min(...lengths)).toBe(29);
  });
  test('hindu-lunar: adhika Jyeshtha begins 17 May 2026', () => expect(at('hindu-lunar')).toMatchObject({ month: 3, leapMonth: true, day: 1 }));
  test('old-hindu-solar: mean New Year on 17 Apr 2026, three days after the modern one', () => {
    expect(at('old-hindu-solar')).toMatchObject({ month: 1, day: 1 });
    expect(rd('old-hindu-solar') - rd('hindu-solar')).toBe(3);
  });
  test('old-hindu-lunar: leap Vaiśākha (month 2) begins 17 Apr 2026', () => expect(at('old-hindu-lunar')).toMatchObject({ month: 2, leap: true, day: 1 }));
  test('egyptian: 1 Thoth 887 = 20 July 139 Julian', () => {
    expect(at('egyptian')).toEqual({ year: 887, month: 1, day: 1 });
    expect(julianFromFixed(rd('egyptian'))).toEqual({ year: 139, month: 7, day: 20 });
  });
  test('armenian: 1 Navasard 1476 = 21 July 2026', () => {
    expect(at('armenian')).toEqual({ year: 1476, month: 1, day: 1 });
    expect(greg(rd('armenian'))).toEqual({ year: 2026, month: 7, day: 21 });
  });
  test('zoroastrian: Farvardin day of Farvardin 1397 (3 Aug 2027)', () => {
    expect(at('zoroastrian')).toEqual({ year: 1397, month: 1, day: 19 });
    expect(CALENDARS.zoroastrian.format(at('zoroastrian'))).toMatch(/Farvard.n 1397 \(Farvard.n\)/);
  });
  test('pagan: Yule on 21 Dec 2026', () => expect(CALENDARS.pagan.format(at('pagan'))).toMatch(/^Day 1 of Yule/));
  test('megalithic: 29 Feb 2028 in month 16, which has 24 days', () => {
    expect(at('megalithic')).toMatchObject({ year: 2027, month: 16 });
    expect(CALENDARS.megalithic.structure(2027)[15].days).toBe(24);
    expect(CALENDARS.megalithic.structure(2028)[15].days).toBe(23);
  });
  test('lunar tally: lunation 1285 starts 9 Nov 2026, 30 days; the next 29', () => {
    expect(at('lunar-tally')).toEqual({ lunation: 1285, day: 1 });
    expect(lunationLength(1285)).toBe(30);
    expect(lunationLength(1286)).toBe(29);
  });
  test('balinese: Galungan on 13 Jan 2027, Kuningan ten days later', () => {
    expect(pawukonEvents(rd('balinese'))).toContain('Galungan');
    expect(pawukonEvents(rd('balinese') + 10).join(' ')).toMatch(/Kuningan/);
  });
});
