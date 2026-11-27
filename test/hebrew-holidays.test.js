import { describe, test, expect } from '@jest/globals';
import {
  dayOfWeekFromFixed, SUNDAY, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY,
} from '../src/core/cycles.js';
import { fixedFromGregorian, gregorianFromFixed } from '../src/calendars/gregorian.js';
import {
  hebrew, NISAN, IYYAR, SIVAN, AV, TISHRI, MARHESHVAN, KISLEV, TEVET, SHEVAT, ADAR, ADARII,
  fixedFromHebrew, hebrewFromFixed, isHebrewLeapYear, hebrewNewYear, isLongMarheshvan, isShortKislev,
  lastMonthOfHebrewYear,
} from '../src/calendars/hebrew.js';
import {
  hebrewYearInFall, hebrewYearInSpring, roshHaShanah, yomKippur, sukkot, hoshanaRabba, sheminiAzeret,
  simhatTorah, hanukkah, passover, passoverEnd, shavuot, tuBShevat, omer, purim, taAnitEsther,
  shushanPurim, tishahBeAv, tzomGedaliah, tzomTammuz, tzomTevet, yomHaShoah, yomHaZikkaron, shEla,
  birkathHaHama, hebrewBirthday, hebrewBirthdayInGregorian, yahrzeit, yahrzeitInGregorian, shiftDays,
  possibleHebrewDays,
} from '../src/holidays/hebrew.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const YEARS = Array.from({ length: 301 }, (_, i) => 1800 + i);
const weekday = (rd) => dayOfWeekFromFixed(rd);

describe('which Hebrew year (pp. 101–102)', () => {
  test('fall of Gregorian y is Hebrew y + 3761; spring is y + 3760', () => {
    expect(hebrewYearInFall(2025)).toBe(5786);
    expect(hebrewYearInSpring(2026)).toBe(5786);
    expect(hebrewYearInFall(1)).toBe(3762);
  });
});

describe('fixed-date holidays land on their Hebrew dates within the Gregorian year', () => {
  test.each([
    ['Rosh ha-Shanah', roshHaShanah, TISHRI, 1],
    ['Yom Kippur (7.29)', yomKippur, TISHRI, 10],
    ['Sukkot', sukkot, TISHRI, 15],
    ['Hoshana Rabba', hoshanaRabba, TISHRI, 21],
    ['Shemini Aẓeret', sheminiAzeret, TISHRI, 22],
    ['Simḥat Torah', simhatTorah, TISHRI, 23],
    ['Ḥanukkah', hanukkah, KISLEV, 25],
    ['Passover (7.30)', passover, NISAN, 15],
    ['end of Passover', passoverEnd, NISAN, 21],
    ['Shavuot', shavuot, SIVAN, 6],
    ['Tu B’Shevat', tuBShevat, SHEVAT, 15],
  ])('%s', (_, fn, month, day) => {
    for (const y of YEARS) {
      const rd = fn(y);
      expect(gregorianFromFixed(rd).year).toBe(y);
      expect(hebrewFromFixed(rd)).toMatchObject({ month, day });
    }
  });

  test('2026: Passover April 2, Rosh ha-Shanah September 12, Yom Kippur September 21, Ḥanukkah December 5', () => {
    expect(passover(2026)).toBe(g(2026, 4, 2));
    expect(roshHaShanah(2026)).toBe(g(2026, 9, 12));
    expect(yomKippur(2026)).toBe(g(2026, 9, 21));
    expect(hanukkah(2026)).toBe(g(2026, 12, 5));
  });
});

describe('Purim and fast days (7.32)–(7.34)', () => {
  test('Purim is the 14th of the last month (Adar, or Adar II in a leap year)', () => {
    for (const y of YEARS) {
      const h = hebrewFromFixed(purim(y));
      expect(h.day).toBe(14);
      expect(h.month).toBe(lastMonthOfHebrewYear(h.year));
    }
  });

  test('Ta’anit Esther is the day before Purim, or Thursday when Purim is Sunday', () => {
    let sawSunday = false;
    for (const y of YEARS) {
      const p = purim(y);
      if (weekday(p) === SUNDAY) {
        sawSunday = true;
        expect(taAnitEsther(y)).toBe(p - 3);
        expect(weekday(taAnitEsther(y))).toBe(THURSDAY);
      } else {
        expect(taAnitEsther(y)).toBe(p - 1);
      }
    }
    expect(sawSunday).toBe(true);
  });

  test.each([
    ['Tishah be-Av', tishahBeAv, hebrewYearInSpring, AV, 9],
    ['Tzom Gedaliah', tzomGedaliah, hebrewYearInFall, TISHRI, 3],
    ['Tzom Tammuz', tzomTammuz, hebrewYearInSpring, 4, 17],
  ])('%s never falls on Saturday; it moves to Sunday', (_, fn, hYearOf, month, day) => {
    let moved = false;
    for (const y of YEARS) {
      const nominal = fixedFromHebrew({ year: hYearOf(y), month, day });
      expect(weekday(fn(y))).not.toBe(SATURDAY);
      if (weekday(nominal) === SATURDAY) {
        moved = true;
        expect(fn(y)).toBe(nominal + 1);
      } else {
        expect(fn(y)).toBe(nominal);
      }
    }
    expect(moved).toBe(true);
  });

  test('Shushan Purim is the day after Purim, never Saturday', () => {
    for (const y of YEARS) {
      expect(weekday(shushanPurim(y))).not.toBe(SATURDAY);
      expect(shushanPurim(y) - purim(y)).toBeGreaterThanOrEqual(1);
      expect(shushanPurim(y) - purim(y)).toBeLessThanOrEqual(2);
    }
  });

  test('Tzom Tevet occurred twice in 1982 and not at all in 1984 (p. 104)', () => {
    expect(tzomTevet(1982)).toHaveLength(2);
    expect(tzomTevet(1984)).toEqual([]);
    for (const y of YEARS) {
      for (const rd of tzomTevet(y)) {
        expect(weekday(rd)).not.toBe(SATURDAY);
        expect(hebrewFromFixed(rd)).toMatchObject({ month: TEVET, day: 10 });
      }
    }
  });
});

describe('Israeli memorial days', () => {
  test('Yom ha-Shoah is Nisan 27, or the following Monday when that is Sunday', () => {
    for (const y of YEARS) {
      const nisan27 = fixedFromHebrew({ year: hebrewYearInSpring(y), month: NISAN, day: 27 });
      expect(weekday(nisan27)).not.toBe(SATURDAY);
      expect(yomHaShoah(y)).toBe(weekday(nisan27) === SUNDAY ? nisan27 + 1 : nisan27);
    }
  });

  test('Iyyar 4 never falls on Monday, Wednesday, or Saturday (p. 104)', () => {
    for (const y of YEARS) {
      const iyyar4 = fixedFromHebrew({ year: hebrewYearInSpring(y), month: IYYAR, day: 4 });
      expect([MONDAY, WEDNESDAY, SATURDAY]).not.toContain(weekday(iyyar4));
    }
  });

  test('Yom ha-Zikkaron (7.35) falls on Monday, Tuesday, or Wednesday', () => {
    for (const y of YEARS) {
      const iyyar4 = fixedFromHebrew({ year: hebrewYearInSpring(y), month: IYYAR, day: 4 });
      const day = yomHaZikkaron(y);
      expect([MONDAY, TUESDAY, WEDNESDAY]).toContain(weekday(day));
      if (weekday(iyyar4) === TUESDAY) expect(day).toBe(iyyar4);
      if (weekday(iyyar4) === SUNDAY) expect(day).toBe(iyyar4 + 1);
      if ([THURSDAY, FRIDAY].includes(weekday(iyyar4))) expect(day).toBeLessThan(iyyar4);
    }
  });
});

describe('omer (7.31)', () => {
  test('counts 1 … 49 days from the day after Passover', () => {
    const p = passover(2026);
    expect(omer(p)).toBeNull();
    expect(omer(p + 1)).toEqual([0, 1]);
    expect(omer(p + 7)).toEqual([1, 0]);
    expect(omer(p + 49)).toEqual([7, 0]);
    expect(omer(p + 50)).toBeNull();
    expect(p + 50).toBe(shavuot(2026));
  });
});

describe('Coptic-based days (7.36)–(7.37)', () => {
  test('sh’ela is December 5 or 6 throughout the 20th and 21st centuries (p. 105)', () => {
    for (let y = 1901; y <= 2099; y += 1) {
      const dates = shEla(y);
      expect(dates).toHaveLength(1);
      const d = gregorianFromFixed(dates[0]);
      expect(d.month).toBe(12);
      expect([5, 6]).toContain(d.day);
    }
  });

  test('birkath ha-ḥama recurs every 28 years: 1925 (A.M. 5685, p. 105), 1953, 1981, 2009, 2037', () => {
    const years = [];
    for (let y = 1900; y <= 2050; y += 1) if (birkathHaHama(y).length) years.push(y);
    expect(years).toEqual([1925, 1953, 1981, 2009, 2037]);
    expect(birkathHaHama(2009)).toEqual([g(2009, 4, 8)]);
    expect(weekday(birkathHaHama(2009)[0])).toBe(WEDNESDAY);
  });
});

describe('§7.4 personal days', () => {
  test('born in Adar of a common year → the last month (Adar II) in a leap year', () => {
    expect(isHebrewLeapYear(5783)).toBe(false);
    expect(hebrewBirthday({ year: 5783, month: ADAR, day: 10 }, 5784))
      .toBe(fixedFromHebrew({ year: 5784, month: ADARII, day: 10 }));
  });

  test('born Adar I 30 → Nisan 1 in a common year', () => {
    expect(isHebrewLeapYear(5784)).toBe(true);
    expect(hebrewBirthday({ year: 5784, month: ADAR, day: 30 }, 5785))
      .toBe(fixedFromHebrew({ year: 5785, month: NISAN, day: 1 }));
  });

  test('born Marḥeshvan 30 → Kislev 1 in a year with a short Marḥeshvan', () => {
    const longYear = [5780, 5781, 5782, 5783, 5784, 5785].find(isLongMarheshvan);
    const shortYear = [5786, 5787, 5788, 5789, 5790].find((y) => !isLongMarheshvan(y));
    expect(hebrewBirthday({ year: longYear, month: MARHESHVAN, day: 30 }, shortYear))
      .toBe(fixedFromHebrew({ year: shortYear, month: KISLEV, day: 1 }));
  });

  test('birthdays in a Gregorian year (7.39): a mid-year date occurs exactly once', () => {
    for (const y of YEARS) {
      const dates = hebrewBirthdayInGregorian({ year: 5700, month: NISAN, day: 3 }, y);
      expect(dates).toHaveLength(1);
      expect(gregorianFromFixed(dates[0]).year).toBe(y);
    }
  });

  test('a date near January 1 can occur 0, 1, or 2 times in a Gregorian year', () => {
    const counts = new Set(YEARS.map((y) => hebrewBirthdayInGregorian({ year: 5700, month: TEVET, day: 5 }, y).length));
    expect([...counts].sort()).toEqual([0, 1, 2]);
  });

  test('yahrzeit (7.40): Marḥeshvan 30, when the first anniversary has none, is the day before Kislev 1', () => {
    const deathYear = [5700, 5701, 5702, 5703, 5704, 5705, 5706].find((y) => isLongMarheshvan(y) && !isLongMarheshvan(y + 1));
    const later = [5790, 5791, 5792, 5793].find(isLongMarheshvan);
    expect(yahrzeit({ year: deathYear, month: MARHESHVAN, day: 30 }, later))
      .toBe(fixedFromHebrew({ year: later, month: KISLEV, day: 1 }) - 1);
  });

  test('yahrzeit: Kislev 30, when the first anniversary year has a short Kislev, is the day before Tevet 1', () => {
    const deathYear = [5700, 5701, 5702, 5703, 5704, 5705, 5706, 5707].find((y) => !isShortKislev(y) && isShortKislev(y + 1));
    expect(yahrzeit({ year: deathYear, month: KISLEV, day: 30 }, 5790))
      .toBe(fixedFromHebrew({ year: 5790, month: TEVET, day: 1 }) - 1);
  });

  test('yahrzeit: Adar II → the last month; Adar I 30 in a common year → Shevat 30', () => {
    expect(yahrzeit({ year: 5784, month: ADARII, day: 7 }, 5785)).toBe(fixedFromHebrew({ year: 5785, month: ADAR, day: 7 }));
    expect(yahrzeit({ year: 5784, month: ADAR, day: 30 }, 5785)).toBe(fixedFromHebrew({ year: 5785, month: SHEVAT, day: 30 }));
    expect(yahrzeit({ year: 5784, month: ADAR, day: 30 }, 5787)).toBe(fixedFromHebrew({ year: 5787, month: ADAR, day: 30 }));
  });

  test('yahrzeit in a Gregorian year (7.41)', () => {
    for (const rd of yahrzeitInGregorian({ year: 5750, month: NISAN, day: 3 }, 2026)) {
      expect(hebrewFromFixed(rd)).toMatchObject({ month: NISAN, day: 3 });
    }
  });
});

describe('§7.5 possible days of the week', () => {
  test('shift-days (7.43)', () => {
    expect(shiftDays([SUNDAY, TUESDAY], 2)).toEqual([TUESDAY, THURSDAY]);
    expect(shiftDays([], 3)).toEqual([]);
  });

  test('Tu B’Shevat can fall only on Thursday, Saturday, Monday, Tuesday, or Wednesday (p. 110)', () => {
    expect(possibleHebrewDays(SHEVAT, 15)).toEqual([THURSDAY, SATURDAY, MONDAY, TUESDAY, WEDNESDAY]);
  });

  test('Rosh ha-Shanah: Monday, Tuesday, Thursday, or Saturday', () => {
    expect([...new Set(possibleHebrewDays(TISHRI, 1))].sort()).toEqual([MONDAY, TUESDAY, THURSDAY, SATURDAY]);
  });

  test('agrees with the weekdays actually observed for every month/day over 4,000 years', () => {
    // Walk every day of years 3000–7000, recording the weekdays each month/day falls on.
    const seen = new Map();
    for (let y = 3000; y <= 7000; y += 1) {
      let rd = hebrewNewYear(y);
      for (const m of hebrew.structure(y)) {
        for (let d = 1; d <= m.days; d += 1, rd += 1) {
          const key = `${m.month}/${d}`;
          if (!seen.has(key)) seen.set(key, new Set());
          seen.get(key).add(dayOfWeekFromFixed(rd));
        }
      }
    }
    const mismatches = [];
    for (const [key, days] of seen) {
      const [month, day] = key.split('/').map(Number);
      const possible = [...new Set(possibleHebrewDays(month, day))].sort();
      const observed = [...days].sort();
      if (possible.join() !== observed.join()) mismatches.push({ key, possible, observed });
    }
    expect(mismatches).toEqual([]);
  });

  test('the printed (7.44) over-counts Kislev 1–29 and Adar I 30; the corrected lists do not', () => {
    expect(new Set(possibleHebrewDays(KISLEV, 1)).size).toBe(6);
    expect(possibleHebrewDays(ADAR, 30)).not.toContain(SATURDAY);
  });

  test('Marḥeshvan 30 can never fall on Friday (p. 109)', () => {
    expect(possibleHebrewDays(MARHESHVAN, 30)).not.toContain(FRIDAY);
  });
});
