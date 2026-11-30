import { describe, test, expect } from '@jest/globals';
import { HOLIDAYS } from '../src/holidays/catalog.js';
import { HOLIDAY_NOTES, holidayNote } from '../viewer/holiday-notes.js';

describe('holiday notes', () => {
  test('every catalog holiday has a rule and a description from the celebrants’ view', () => {
    const missing = HOLIDAYS.filter((h) => !holidayNote(h)).map((h) => `${h.tradition}|${h.name}`);
    expect(missing).toEqual([]);
    for (const h of HOLIDAYS) {
      const n = holidayNote(h);
      expect(n.rule.length).toBeGreaterThan(5);
      expect(n.about.length).toBeGreaterThan(140);
    }
  });
  test('no note is left over for a holiday the catalog no longer has', () => {
    const keys = new Set(HOLIDAYS.map((h) => `${h.tradition}|${h.name}`));
    expect(Object.keys(HOLIDAY_NOTES).filter((k) => !keys.has(k))).toEqual([]);
  });
});
