import { describe, test, expect } from '@jest/globals';
import { CALENDARS, fixedFromGregorian, gregorian, julian, egyptian, iso, hebrew } from '../src/index.js';
import { dayOfWeekFromFixed } from '../src/core/cycles.js';
import {
  supportsYearWheel, todayFixed, addYears, yearModel, yearDays, monthGrid, shiftDate,
} from '../viewer/model.js';
import { sweep } from './helpers.js';

const all = Object.values(CALENDARS).filter(supportsYearWheel).map((cal) => [cal.id, cal]);

test('the long count and the lunisolar Hindu calendar are not drawn as year wheels', () => {
  expect(supportsYearWheel(CALENDARS.mayan)).toBe(false);
  expect(supportsYearWheel(CALENDARS['old-hindu-lunar'])).toBe(false);
});

describe.each(all)('%s', (_, cal) => {
  test('is drawable as a year wheel', () => {
    expect(supportsYearWheel(cal)).toBe(true);
  });

  test('yearModel covers the whole year contiguously and locates the selected day', () => {
    const failures = sweep(-3000, 3000, 17, (rd) => {
      const model = yearModel(cal, rd);
      const days = yearDays(model);
      const next = cal.fromFixed(model.firstRd + model.length);
      const before = cal.fromFixed(model.firstRd - 1);
      return [
        {
          length: model.length,
          contiguous: days.every((d, i) => d.rd === model.firstRd + i && d.index === i),
          selected: days[model.selectedIndex].rd,
          startsYear: cal.fromFixed(model.firstRd).day === 1 && cal.fromFixed(model.firstRd).month === model.months[0].month,
          nextYearDiffers: next.year !== model.year && before.year !== model.year,
        },
        { length: cal.daysInYear(model.year), contiguous: true, selected: rd, startsYear: true, nextYearDiffers: true },
      ];
    });
    expect(failures).toEqual([]);
  });

  test('monthGrid rows are weeks starting on the calendar’s week start (or sevens from day 1)', () => {
    for (const rd of [0, 710347, 739580, -1]) {
      const { month, weeks, columns } = monthGrid(cal, rd);
      if (cal.monthLayout === 'sevens') {
        // No named week: rows of seven from day 1, so the 7th, 14th, 21st and 28th end the rows.
        expect(weeks[0][0].day).toBe(1);
        for (const week of weeks) week.forEach((cell, column) => { if (cell) expect((cell.day - 1) % 7).toBe(column); });
        expect(weeks.flat().filter(Boolean)).toHaveLength(month.days);
        continue;
      }
      expect(columns[0]).toBe(cal.weekStart ?? 0);
      const cells = weeks.flat().filter(Boolean);
      expect(cells).toHaveLength(month.days);
      for (const week of weeks) {
        expect(week).toHaveLength(7);
        week.forEach((cell, column) => {
          if (cell) expect(dayOfWeekFromFixed(cell.rd)).toBe(columns[column]);
        });
      }
    }
  });
});

describe('addYears', () => {
  test('skips year 0 on the Julian calendar', () => {
    expect(addYears(julian, -1, 1)).toBe(1);
    expect(addYears(julian, 1, -1)).toBe(-1);
    expect(addYears(julian, -2, 3)).toBe(2);
  });

  test('keeps year 0 on the Gregorian calendar', () => {
    expect(addYears(gregorian, -1, 1)).toBe(0);
  });
});

describe('shiftDate', () => {
  const g = (year, month, day) => fixedFromGregorian({ year, month, day });

  test('clamps the day to the target month', () => {
    expect(shiftDate(gregorian, g(2024, 1, 31), { months: 1 })).toBe(g(2024, 2, 29));
    expect(shiftDate(gregorian, g(2023, 1, 31), { months: 1 })).toBe(g(2023, 2, 28));
    expect(shiftDate(gregorian, g(2024, 2, 29), { years: 1 })).toBe(g(2025, 2, 28));
  });

  test('carries across years in both directions', () => {
    expect(shiftDate(gregorian, g(2026, 12, 15), { months: 1 })).toBe(g(2027, 1, 15));
    expect(shiftDate(gregorian, g(2026, 1, 15), { months: -1 })).toBe(g(2025, 12, 15));
    expect(shiftDate(gregorian, g(2026, 5, 15), { months: -25 })).toBe(g(2024, 4, 15));
  });

  test('steps through the Egyptian epagomenal month', () => {
    const rd = egyptian.toFixed({ year: 100, month: 12, day: 30 });
    expect(egyptian.fromFixed(shiftDate(egyptian, rd, { months: 1 }))).toEqual({ year: 100, month: 13, day: 5 });
    expect(egyptian.fromFixed(shiftDate(egyptian, rd, { months: 2 }))).toEqual({ year: 101, month: 1, day: 30 });
  });

  test('crosses from 1 B.C.E. to 1 C.E. on the Julian calendar', () => {
    const rd = julian.toFixed({ year: -1, month: 12, day: 25 });
    expect(julian.fromFixed(shiftDate(julian, rd, { months: 1 }))).toEqual({ year: 1, month: 1, day: 25 });
    expect(julian.fromFixed(shiftDate(julian, rd, { years: 1 }))).toEqual({ year: 1, month: 12, day: 25 });
  });
});

describe('new calendar shapes', () => {
  test('ISO: the "month" is a week, and its grid is one Monday-first row', () => {
    const rd = fixedFromGregorian({ year: 2025, month: 11, day: 12 });
    const model = yearModel(iso, rd);
    expect(model.unit).toBe('week');
    expect(model.selectedMonth.key).toBe(46);
    const { weeks, columns } = monthGrid(iso, rd);
    expect(weeks).toHaveLength(1);
    expect(columns).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  test('ISO: shifting a year from week 53 falls back to week 52', () => {
    const rd = iso.toFixed({ year: 2020, week: 53, day: 3 });
    expect(iso.fromFixed(shiftDate(iso, rd, { years: 1 }))).toEqual({ year: 2021, week: 52, day: 3 });
  });

  test('Hebrew: the wheel starts at Tishri; Adar II shifts to Adar in a common year', () => {
    const rd = hebrew.toFixed({ year: 5784, month: 13, day: 10 });
    const model = yearModel(hebrew, rd);
    expect(model.months[0].key).toBe(7);
    expect(model.firstRd).toBe(hebrew.toFixed({ year: 5784, month: 7, day: 1 }));
    expect(hebrew.fromFixed(shiftDate(hebrew, rd, { years: 1 }))).toEqual({ year: 5785, month: 12, day: 10 });
    // Elul → Tishri crosses into the next year.
    const elul = hebrew.toFixed({ year: 5785, month: 6, day: 5 });
    expect(hebrew.fromFixed(shiftDate(hebrew, elul, { months: 1 }))).toEqual({ year: 5786, month: 7, day: 5 });
  });
});

test('todayFixed uses the host-local Gregorian date', () => {
  expect(todayFixed(new Date(1945, 10, 12, 23, 30))).toBe(710347);
});
