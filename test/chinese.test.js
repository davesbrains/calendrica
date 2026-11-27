import { describe, test, expect } from '@jest/globals';
import {
  CALENDARS, fixedFromGregorian, gregorianFromFixed, chineseFromFixed, fixedFromChinese, chineseNewYear, chineseDayName,
  chineseYearName, chineseMonthName, chineseNameDifference, chineseSexagesimalName, chineseView, dragonFestival, qingMing,
  solarTermsBetween, astronomy as A,
} from '../src/index.js';
import { sweep } from './helpers.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const icuFormat = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
function icu(rd) {
  const parts = icuFormat.formatToParts(new Date((rd - 719163) * 86400000 + 43200000));
  const month = parts.find((p) => p.type === 'month').value;
  return { month: parseInt(month, 10), leap: month.endsWith('bis'), day: Number(parts.find((p) => p.type === 'day').value) };
}

/** Is a new moon or a major solar term within 20 minutes of midnight in Beijing near rd? */
function nearMidnightEvent(rd) {
  const near = (t) => { const f = (t + 8 / 24) % 1; return f < 20 / 1440 || f > 1 - 20 / 1440; };
  for (let t = A.newMoonAtOrAfter(rd - 70); t < rd + 40; t = A.newMoonAtOrAfter(t + 1)) if (near(t)) return true;
  return solarTermsBetween(rd - 70, rd + 40).some((s) => s.major && near(A.universalFromStandard(s.moment, { zone: 8 / 24 })));
}

describe('Chinese calendar (CC ch. 17)', () => {
  test('agrees with ICU from 1929 to 2100 except beside near-midnight new moons and terms', () => {
    const failures = sweep(g(1929, 1, 1), g(2100, 12, 31), 5, (rd) => {
      const c = chineseFromFixed(rd);
      const o = icu(rd);
      const same = c.month === o.month && c.leap === o.leap && c.day === o.day;
      return [same || nearMidnightEvent(rd), true];
    });
    expect(failures).toEqual([]);
  });
  test('Chinese New Year 2000–2030', () => {
    const known = ['2-5', '1-24', '2-12', '2-1', '1-22', '2-9', '1-29', '2-18', '2-7', '1-26', '2-14', '2-3', '1-23', '2-10', '1-31',
      '2-19', '2-8', '1-28', '2-16', '2-5', '1-25', '2-12', '2-1', '1-22', '2-10', '1-29', '2-17', '2-6', '1-26', '2-13', '2-3'];
    known.forEach((md, i) => {
      const d = gregorianFromFixed(chineseNewYear(2000 + i));
      expect(`${d.month}-${d.day}`).toBe(md);
    });
  });
  test('round trip, 1900–2100', () => {
    expect(sweep(g(1900, 1, 1), g(2100, 1, 1), 11, (rd) => [fixedFromChinese(chineseFromFixed(rd)), rd])).toEqual([]);
  });
  test('sexagenary names: 2000-01-01 was a wùwǔ day; 2025 a yǐsì year; 2025’s tenth month dīnghài', () => {
    expect(chineseDayName(g(2000, 1, 1))).toEqual([5, 7]);
    expect(chineseYearName(chineseFromFixed(g(2025, 6, 1)).year)).toEqual([2, 6]);
    expect(chineseMonthName(10, 42)).toEqual([4, 12]);
    expect(chineseNameDifference(chineseSexagesimalName(1), chineseSexagesimalName(60))).toBe(59);
    expect(chineseNameDifference(chineseSexagesimalName(7), chineseSexagesimalName(7))).toBe(60);
  });
  test('festivals', () => {
    expect(gregorianFromFixed(dragonFestival(2025))).toEqual({ year: 2025, month: 5, day: 31 });
    expect(gregorianFromFixed(qingMing(2025))).toEqual({ year: 2025, month: 4, day: 4 });
  });
  test('the view adapter: 2025 has a leap sixth month and 13 months', () => {
    const months = chineseView.structure(2025);
    expect(months).toHaveLength(13);
    expect(months[6]).toMatchObject({ name: 'Leap Sixth', leap: true });
    expect(sweep(g(2020, 1, 1), g(2030, 1, 1), 3, (rd) => [chineseView.toFixed(chineseView.fromFixed(rd)), rd])).toEqual([]);
    expect(CALENDARS.chinese.fields).toEqual(['cycle', 'year', 'month', 'leap', 'day']);
  });
});
