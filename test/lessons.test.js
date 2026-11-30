import { describe, test, expect } from '@jest/globals';
import { CALENDARS, gregorianFromFixed, dayOfWeekFromFixed } from '../src/index.js';
import { pawukonEvents, pawukonNames, baliPawukonFromFixed } from '../src/calendars/balinese.js';
import { LESSONS, lessonById } from '../viewer/lessons.js';
import { HOW_IT_WORKS } from '../viewer/how-it-works.js';

const greg = (rd) => gregorianFromFixed(rd);
const links = (id) => lessonById(id).steps.flatMap((s) => s.links);

describe('10-minute lessons', () => {
  test('three lessons, each Predict → Try it (2–3 steps) → Explain → Teacher notes', () => {
    expect(LESSONS.map((l) => l.id)).toEqual(['leap', 'seasons', 'names']);
    for (const l of LESSONS) {
      expect(l.predict.length).toBeGreaterThan(40);
      expect(l.steps.length).toBeGreaterThanOrEqual(2);
      expect(l.steps.length).toBeLessThanOrEqual(3);
      expect(l.explain.length).toBeGreaterThan(40);
      expect(l.teacher.length).toBeGreaterThan(0);
      for (const id of l.calendars) expect(HOW_IT_WORKS[id]).toBeDefined(); // background comes from “How this calendar works”
    }
  });
  test('leap: Gregorian 29 Feb 2000 then 1 March; Hebrew 5784 has 13 months (383 days), 5785 has 12 (355)', () => {
    const [a] = links('leap');
    const [, b] = links('leap');
    expect(CALENDARS.gregorian.fromFixed(a.rd)).toEqual({ year: 2000, month: 2, day: 29 });
    expect(greg(a.rd + 1)).toEqual({ year: 2000, month: 3, day: 1 });
    expect(CALENDARS.hebrew.format(CALENDARS.hebrew.fromFixed(b.rd))).toMatch(/^1 Adar II 5784/);
    expect(CALENDARS.hebrew.structure(5784)).toHaveLength(13);
    expect(CALENDARS.hebrew.daysInYear(5784)).toBe(383);
    expect(CALENDARS.hebrew.structure(5785)).toHaveLength(12);
    expect(CALENDARS.hebrew.daysInYear(5785)).toBe(355);
  });
  test('seasons: Ramadan 2000 → 2013 → 2026 moves through the year; Passover stays in spring', () => {
    const [r1, r2, r3, p1, p2, p3] = links('seasons');
    for (const [l, year] of [[r1, 1421], [r2, 1434], [r3, 1447]]) expect(CALENDARS.islamic.fromFixed(l.rd)).toEqual({ year, month: 9, day: 1 });
    expect([r1, r2, r3].map((l) => greg(l.rd))).toEqual([{ year: 2000, month: 11, day: 28 }, { year: 2013, month: 7, day: 9 }, { year: 2026, month: 2, day: 18 }]);
    for (const [l, year] of [[p1, 5760], [p2, 5773], [p3, 5786]]) expect(CALENDARS.hebrew.fromFixed(l.rd)).toMatchObject({ year, month: 1, day: 15 });
    expect([p1, p2, p3].map((l) => greg(l.rd))).toEqual([{ year: 2000, month: 4, day: 20 }, { year: 2013, month: 3, day: 26 }, { year: 2026, month: 4, day: 2 }]);
    expect(CALENDARS.hebrew.structure(5760)).toHaveLength(13); // the leap year the answer key names
  });
  test('names: one day after Galungan 8 of 10 names change; 210 days later all match and it is Galungan again', () => {
    const [gal, same, , later] = links('names');
    const n0 = pawukonNames(baliPawukonFromFixed(gal.rd));
    const n1 = pawukonNames(baliPawukonFromFixed(gal.rd + 1));
    expect(Object.keys(n0).filter((k) => n0[k] !== n1[k])).toHaveLength(8);
    expect(n1.ekawara).toBe(n0.ekawara);
    expect(n1.dwiwara).toBe(n0.dwiwara);
    expect(same.rd).toBe(gal.rd + 1); // the same-day Gregorian link is the day after Galungan
    expect(greg(same.rd)).toEqual({ year: 2027, month: 1, day: 14 });
    expect(later.rd).toBe(gal.rd + 210);
    expect(pawukonNames(baliPawukonFromFixed(later.rd))).toEqual(n0);
    expect(pawukonEvents(gal.rd)).toContain('Galungan');
    expect(pawukonEvents(later.rd)).toContain('Galungan');
    expect(dayOfWeekFromFixed(later.rd)).toBe(dayOfWeekFromFixed(gal.rd));
    expect(greg(later.rd)).toEqual({ year: 2027, month: 8, day: 11 });
  });
});
