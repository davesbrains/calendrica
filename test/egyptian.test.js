import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import {
  egyptian, armenian, zoroastrian, EGYPTIAN_EPOCH, fixedFromArmenian, armenianFromFixed, egyptianDating, egyptianRegnalDate,
} from '../src/calendars/egyptian.js';
import { fixedFromJulian } from '../src/calendars/julian.js';
import { convert, getCalendar, listCalendars, allFromFixed } from '../src/calendars/index.js';

const FAMILY = [egyptian, armenian, zoroastrian];
const byId = FAMILY.map((cal) => [cal.id, cal]);

describe('epochs agree with Table 1.2', () => {
  test('Egyptian epoch from JD 1,448,638 (1.38)', () => {
    expect(EGYPTIAN_EPOCH).toBe(EPOCHS.egyptian.rd);
  });

  test.each(byId)('%s epoch is 1/1/1', (id, cal) => {
    expect(cal.epoch).toBe(EPOCHS[id].rd);
    expect(cal.toFixed({ year: 1, month: 1, day: 1 })).toBe(cal.epoch);
    expect(cal.fromFixed(cal.epoch)).toEqual({ year: 1, month: 1, day: 1 });
  });
});

// Values computed by hand from (1.39)–(1.43). The first row is believed to
// match Appendix C’s first sample date; confirm against the book.
describe.each([
  { rd: -214193, egyptian: { year: 161, month: 7, day: 15 }, armenian: { year: -1138, month: 4, day: 10 } },
  { rd: 710347, egyptian: { year: 2694, month: 7, day: 10 }, armenian: { year: 1395, month: 4, day: 5 } },
])('sample R.D. $rd', ({ rd, egyptian: e, armenian: a }) => {
  test('Egyptian', () => {
    expect(egyptian.fromFixed(rd)).toEqual(e);
    expect(egyptian.toFixed(e)).toBe(rd);
  });

  test('Armenian', () => {
    expect(armenian.fromFixed(rd)).toEqual(a);
    expect(armenian.toFixed(a)).toBe(rd);
  });
});

describe.each(byId)('%s', (_, cal) => {
  const { year } = cal.fromFixed(0);

  test('the epagomenal thirteenth month has five days', () => {
    expect(cal.isValid({ year, month: 13, day: 5 })).toBe(true);
    const months = cal.structure(year);
    expect(months).toHaveLength(13);
    expect(months.reduce((s, m) => s + m.days, 0)).toBe(365);
    expect(cal.daysInYear(year)).toBe(365);
  });

  test.each([
    [{ month: 13, day: 6 }, 'day 6 of month 13'],
    [{ month: 12, day: 31 }, 'day 31'],
    [{ month: 14, day: 1 }, 'month 14'],
    [{ month: 1, day: 0 }, 'day 0'],
  ])('rejects %o (%s)', (fields) => {
    expect(cal.isValid({ year, ...fields })).toBe(false);
  });

  test('rejects non-integer fields', () => {
    expect(cal.isValid({ year: 1.5, month: 1, day: 1 })).toBe(false);
  });

  test('toFixed is lenient like the book: 13/6 lands on 1/1 of the next year', () => {
    expect(cal.toFixed({ year, month: 13, day: 6 })).toBe(cal.toFixed({ year: year + 1, month: 1, day: 1 }));
  });

  test('fixed → date → fixed round-trips around the epoch', () => {
    for (let rd = cal.epoch - 3000; rd <= cal.epoch + 3000; rd += 1) {
      const date = cal.fromFixed(rd);
      expect(cal.isValid(date)).toBe(true);
      expect(cal.toFixed(date)).toBe(rd);
    }
  });

  test('date → fixed → date round-trips for years −2…2', () => {
    for (const y of [-2, -1, 0, 1, 2]) {
      for (const [month, days] of [[1, 30], [7, 30], [13, 5]]) {
        for (let day = 1; day <= days; day += 1) {
          const date = { year: y, month, day };
          expect(cal.fromFixed(cal.toFixed(date))).toEqual(date);
        }
      }
    }
  });
});

test('consecutive fixed days advance the date by one day', () => {
  let prev = egyptian.fromFixed(EGYPTIAN_EPOCH - 800);
  for (let rd = EGYPTIAN_EPOCH - 799; rd <= EGYPTIAN_EPOCH + 800; rd += 1) {
    const cur = egyptian.fromFixed(rd);
    const lastOfMonth = prev.day === (prev.month === 13 ? 5 : 30);
    let expected;
    if (!lastOfMonth) expected = { year: prev.year, month: prev.month, day: prev.day + 1 };
    else if (prev.month < 13) expected = { year: prev.year, month: prev.month + 1, day: 1 };
    else expected = { year: prev.year + 1, month: 1, day: 1 };
    expect(cur).toEqual(expected);
    prev = cur;
  }
});

test('Armenian adapter matches the book’s epoch-shift formulas (1.42)–(1.43)', () => {
  for (let rd = -5000; rd <= 5000; rd += 37) {
    expect(armenian.fromFixed(rd)).toEqual(armenianFromFixed(rd));
    expect(fixedFromArmenian(armenianFromFixed(rd))).toBe(rd);
  }
});

describe('names and formatting', () => {
  test('month names', () => {
    expect(egyptian.monthName(1)).toBe('Thoth');
    expect(egyptian.monthName(13)).toBe('Epagomenae');
    expect(armenian.monthName(13)).toBe('Aweleach');
  });

  test('Zoroastrian day names', () => {
    expect(zoroastrian.dayName({ month: 3, day: 1 })).toBe('Hormuz');
    expect(zoroastrian.dayName({ month: 13, day: 5 })).toBe('Behesht');
  });

  test('format', () => {
    expect(egyptian.format({ year: 161, month: 7, day: 15 })).toBe('15 Phamenoth 161');
  });
});

describe('input validation', () => {
  test('missing field', () => {
    expect(() => egyptian.toFixed({ year: 1, month: 1 })).toThrow(TypeError);
  });

  test('non-integer fixed date', () => {
    expect(() => egyptian.fromFixed(1.5)).toThrow(TypeError);
  });

  test('null date', () => {
    expect(() => egyptian.toFixed(null)).toThrow(TypeError);
  });
});

describe('registry', () => {
  test('convert composes through R.D.', () => {
    expect(convert({ year: 161, month: 7, day: 15 }, 'egyptian', 'armenian')).toEqual({ year: -1138, month: 4, day: 10 });
  });

  test('unknown calendar', () => {
    expect(() => getCalendar('nope')).toThrow(RangeError);
  });

  test('listCalendars and allFromFixed include the Egyptian family', () => {
    const ids = ['egyptian', 'armenian', 'zoroastrian'];
    expect(listCalendars().map((c) => c.id)).toEqual(expect.arrayContaining(ids));
    expect(Object.keys(allFromFixed(0))).toEqual(expect.arrayContaining(ids));
  });
});

describe('Egyptian regnal years (pharaohs)', () => {
  const at = (bce, m = 6, d = 1) => egyptian.fromFixed(fixedFromJulian({ year: -bce, month: m, day: d }));
  test('Psamtik I’s year 1 is the civil year beginning in 664 B.C.E.', () => {
    const y = at(664, 12).year;
    expect(egyptianDating(y)).toMatchObject({ ruler: 'Psamtik I', regnalYear: 1, approx: false });
  });
  test('Ptolemy’s Canon years: Alexander the Great from 331, Cleopatra VII from 51, Augustus from 29 B.C.E.', () => {
    expect(egyptianDating(at(331, 12).year)).toMatchObject({ ruler: 'Alexander the Great', regnalYear: 1 });
    expect(egyptianDating(at(51, 12).year)).toMatchObject({ ruler: 'Cleopatra VII', regnalYear: 1 });
    expect(egyptianDating(at(29, 12).year)).toMatchObject({ ruler: 'Augustus', regnalYear: 1 });
  });
  test('earlier pharaohs are approximate, back to Djoser', () => {
    expect(egyptianDating(at(1270, 12).year)).toMatchObject({ ruler: 'Ramesses II', approx: true });
    expect(egyptianDating(at(2680, 12).year)).toMatchObject({ ruler: 'Djoser', approx: true });
  });
  test('years before the Nabonassar era are labelled by the Julian years they span', () => {
    const d = at(2600, 6);
    expect(egyptian.format(d)).toMatch(/2601\/2600 B\.C\.E\./);
    expect(egyptianRegnalDate(at(1270, 12))).toMatch(/^About year \d+ of Ramesses II, /);
  });
});
