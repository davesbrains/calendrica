// The Chinese calendar (Calendrical Calculations ch. 17, pp. 247–272): the
// 1645 (Qing) astronomical rules. Months begin on the day of the new moon in
// Beijing; a year (sui) runs from winter solstice to winter solstice, and in
// a sui with 13 new moons the first month without a major solar term is
// leap. Dates are { cycle, year, month, leap, day }, year 1–60 of the
// sexagenary cycle.
//
// Also: the sexagenary names of years, months and days (stems and branches),
// the 24 solar terms, festivals, and the Japanese, Korean and Vietnamese
// variants, which differ only in the location (time zone) used.

import { mod, amod, round } from '../core/math.js';
import { searchMin } from '../core/search.js';
import { defineCalendar } from './define.js';
import { fixedFromGregorian, gregorianYearFromFixed } from './gregorian.js';
import { angle, hr, location, universalFromStandard, standardFromUniversal } from '../astronomy/basics.js';
import { solarLongitude, solarLongitudeAfter, estimatePriorSolarLongitude, WINTER, MEAN_TROPICAL_YEAR } from '../astronomy/sun.js';
import { newMoonAtOrAfter, newMoonBefore, MEAN_SYNODIC_MONTH } from '../astronomy/moon.js';

// ---------------------------------------------------------------------------
// Locations (17.2 and §17.9)

/** Beijing: local mean time of 116°25′ before 1929, then U.T. + 8 (17.2). */
export function chineseLocation(t) {
  const year = gregorianYearFromFixed(Math.floor(t));
  return location(angle(39, 55, 0), angle(116, 25, 0), 43.5, year < 1929 ? hr(1397 / 180) : hr(8));
}

/** Tokyo: local mean time of 139°46′ before 1888, then U.T. + 9. */
export function japaneseLocation(t) {
  const year = gregorianYearFromFixed(Math.floor(t));
  return location(35.7, angle(139, 46, 0), 24, year < 1888 ? hr(9 + 143 / 450) : hr(9));
}

/** Seoul, with the zone changes of 1908–1961. */
export function koreanLocation(t) {
  const z = t < fixedFromGregorian({ year: 1908, month: 4, day: 1 }) ? 3809 / 450
    : t < fixedFromGregorian({ year: 1912, month: 1, day: 1 }) ? 8.5
      : t < fixedFromGregorian({ year: 1954, month: 3, day: 21 }) ? 9
        : t < fixedFromGregorian({ year: 1961, month: 8, day: 10 }) ? 8.5 : 9;
  return location(angle(37, 34, 0), angle(126, 58, 0), 0, hr(z));
}

/** Hanoi: U.T. + 8 before 1968, then + 7. */
export function vietnameseLocation(t) {
  const year = gregorianYearFromFixed(Math.floor(t));
  return location(angle(21, 2, 0), angle(105, 51, 0), 12, year < 1968 ? hr(8) : hr(7));
}

// ---------------------------------------------------------------------------
// Solar terms and new moons, parameterized by location so the Japanese,
// Korean and Vietnamese calendars can reuse them.

function makeAstronomy(locate) {
  const midnight = (date) => universalFromStandard(date, locate(date));

  /** (17.3) */
  const solarLongitudeOnOrAfter = (lambda, t) => {
    const sun = solarLongitudeAfter(lambda, universalFromStandard(t, locate(t)));
    return standardFromUniversal(sun, locate(sun));
  };

  /** Major solar term (zhongqi) in effect on fixed date: 1–12 (17.4). */
  const currentMajorSolarTerm = (date) => {
    const s = solarLongitude(midnight(date));
    return amod(2 + Math.floor(s / 30), 12);
  };

  /** (17.6) */
  const majorSolarTermOnOrAfter = (date) => {
    const s = solarLongitude(midnight(date));
    const l = mod(30 * Math.ceil(s / 30), 360);
    return solarLongitudeOnOrAfter(l, date);
  };

  /** Minor solar term (jieqi) in effect: 1–12 (17.7). */
  const currentMinorSolarTerm = (date) => {
    const s = solarLongitude(midnight(date));
    return amod(3 + Math.floor((s - 15) / 30), 12);
  };

  /** (17.8) */
  const minorSolarTermOnOrAfter = (date) => {
    const s = solarLongitude(midnight(date));
    const l = mod(30 * Math.ceil((s - 15) / 30) + 15, 360);
    return solarLongitudeOnOrAfter(l, date);
  };

  /** (17.10) */
  const winterSolsticeOnOrBefore = (date) => {
    const approx = estimatePriorSolarLongitude(WINTER, midnight(date + 1));
    return searchMin(Math.floor(approx) - 1, (day) => WINTER < solarLongitude(midnight(day + 1)));
  };

  /** (17.11) */
  const newMoonOnOrAfter = (date) => {
    const t = newMoonAtOrAfter(midnight(date));
    return Math.floor(standardFromUniversal(t, locate(t)));
  };

  /** (17.12) */
  const newMoonBeforeDate = (date) => {
    const t = newMoonBefore(midnight(date));
    return Math.floor(standardFromUniversal(t, locate(t)));
  };

  /** (17.13) */
  const noMajorSolarTerm = (date) => currentMajorSolarTerm(date) === currentMajorSolarTerm(newMoonOnOrAfter(date + 1));

  /** (17.15) */
  const priorLeapMonth = (mPrime, m) => {
    let month = m;
    while (month >= mPrime) {
      if (noMajorSolarTerm(month)) return true;
      month = newMoonBeforeDate(month);
    }
    return false;
  };

  /** (17.16) */
  const newYearInSui = (date) => {
    const s1 = winterSolsticeOnOrBefore(date);
    const s2 = winterSolsticeOnOrBefore(s1 + 370);
    const m12 = newMoonOnOrAfter(s1 + 1);
    const m13 = newMoonOnOrAfter(m12 + 1);
    const nextM11 = newMoonBeforeDate(s2 + 1);
    if (round((nextM11 - m12) / MEAN_SYNODIC_MONTH) === 12 && (noMajorSolarTerm(m12) || noMajorSolarTerm(m13))) {
      return newMoonOnOrAfter(m13 + 1);
    }
    return m13;
  };

  /** (17.17) */
  const newYearOnOrBefore = (date) => {
    const newYear = newYearInSui(date);
    return date >= newYear ? newYear : newYearInSui(date - 180);
  };

  /** (17.18) */
  const fromFixed = (date) => {
    const s1 = winterSolsticeOnOrBefore(date);
    const s2 = winterSolsticeOnOrBefore(s1 + 370);
    const m12 = newMoonOnOrAfter(s1 + 1);
    const nextM11 = newMoonBeforeDate(s2 + 1);
    const m = newMoonBeforeDate(date + 1);
    const leapYear = round((nextM11 - m12) / MEAN_SYNODIC_MONTH) === 12;
    const month = amod(round((m - m12) / MEAN_SYNODIC_MONTH) - (leapYear && priorLeapMonth(m12, m) ? 1 : 0), 12);
    const leap = leapYear && noMajorSolarTerm(m) && !priorLeapMonth(m12, newMoonBeforeDate(m));
    const elapsedYears = Math.floor(1.5 - month / 12 + (date - CHINESE_EPOCH) / MEAN_TROPICAL_YEAR);
    const cycle = Math.floor((elapsedYears - 1) / 60) + 1;
    const year = amod(elapsedYears, 60);
    return { cycle, year, month, leap, day: date - m + 1 };
  };

  /** (17.19) */
  const toFixed = ({ cycle, year, month, leap, day }) => {
    const midYear = Math.floor(CHINESE_EPOCH + ((cycle - 1) * 60 + year - 1 + 0.5) * MEAN_TROPICAL_YEAR);
    const newYear = newYearOnOrBefore(midYear);
    const p = newMoonOnOrAfter(newYear + (month - 1) * 29);
    const d = fromFixed(p);
    const priorNewMoon = month === d.month && leap === d.leap ? p : newMoonOnOrAfter(p + 1);
    return priorNewMoon + day - 1;
  };

  return {
    midnight, solarLongitudeOnOrAfter, currentMajorSolarTerm, majorSolarTermOnOrAfter, currentMinorSolarTerm,
    minorSolarTermOnOrAfter, winterSolsticeOnOrBefore, newMoonOnOrAfter, newMoonBefore: newMoonBeforeDate,
    noMajorSolarTerm, priorLeapMonth, newYearInSui, newYearOnOrBefore, fromFixed, toFixed,
  };
}

/** (17.14) chinese-epoch: 15 February 2637 B.C.E. (Gregorian), the legendary start of the first cycle. */
export const CHINESE_EPOCH = fixedFromGregorian({ year: -2636, month: 2, day: 15 });

const CN = makeAstronomy(chineseLocation);
export const {
  currentMajorSolarTerm, majorSolarTermOnOrAfter, currentMinorSolarTerm, minorSolarTermOnOrAfter,
  winterSolsticeOnOrBefore: chineseWinterSolsticeOnOrBefore, newMoonOnOrAfter: chineseNewMoonOnOrAfter,
  newMoonBefore: chineseNewMoonBefore, noMajorSolarTerm, priorLeapMonth: chinesePriorLeapMonth,
  newYearInSui: chineseNewYearInSui, newYearOnOrBefore: chineseNewYearOnOrBefore,
  fromFixed: chineseFromFixed, toFixed: fixedFromChinese,
} = CN;
export const midnightInChina = CN.midnight;
export const chineseSolarLongitudeOnOrAfter = CN.solarLongitudeOnOrAfter;

// ---------------------------------------------------------------------------
// Names: stems, branches, the sexagenary cycle (§17.4)

export const CELESTIAL_STEMS = Object.freeze([
  ['Jiǎ', '甲', 'wood'], ['Yǐ', '乙', 'wood'], ['Bǐng', '丙', 'fire'], ['Dīng', '丁', 'fire'], ['Wù', '戊', 'earth'],
  ['Jǐ', '己', 'earth'], ['Gēng', '庚', 'metal'], ['Xīn', '辛', 'metal'], ['Rén', '壬', 'water'], ['Guǐ', '癸', 'water'],
].map(([name, native, element]) => Object.freeze({ name, native, element })));

export const TERRESTRIAL_BRANCHES = Object.freeze([
  ['Zǐ', '子', 'Rat'], ['Chǒu', '丑', 'Ox'], ['Yín', '寅', 'Tiger'], ['Mǎo', '卯', 'Hare'], ['Chén', '辰', 'Dragon'], ['Sì', '巳', 'Snake'],
  ['Wǔ', '午', 'Horse'], ['Wèi', '未', 'Sheep'], ['Shēn', '申', 'Monkey'], ['Yǒu', '酉', 'Rooster'], ['Xū', '戌', 'Dog'], ['Hài', '亥', 'Pig'],
].map(([name, native, animal]) => Object.freeze({ name, native, animal })));

/** (17.20) The nth name of the sexagenary cycle as [stem, branch], 1-based. */
export const chineseSexagesimalName = (n) => [amod(n, 10), amod(n, 12)];

/** (17.21) Number of names from name c1 to name c2, 1–60. */
export function chineseNameDifference([s1, b1], [s2, b2]) {
  const stemDifference = s2 - s1;
  const branchDifference = b2 - b1;
  return 1 + mod(stemDifference - 1 + 25 * (branchDifference - stemDifference), 60);
}

export const chineseYearName = (year) => chineseSexagesimalName(year); // (17.22)

/** (17.23–17.24) The sexagenary name of a month: month-name-epoch 57. */
export const chineseMonthName = (month, year) => chineseSexagesimalName(12 * (year - 1) + month - 1 - 57);

/** (17.25–17.26) The sexagenary name of a day: day-name-epoch 45. */
export const chineseDayName = (date) => chineseSexagesimalName(date - 45);

/** (17.27) Latest date on or before `date` with sexagenary name `name`. */
export const chineseDayNameOnOrBefore = (name, date) => date - mod(date + chineseNameDifference(name, chineseDayName(0)), 60);

/** A sexagenary name as text, e.g. “Yǐsì 乙巳 (Wood Snake)”. */
export function formatSexagesimal([stem, branch], { animal = false } = {}) {
  const s = CELESTIAL_STEMS[stem - 1];
  const b = TERRESTRIAL_BRANCHES[branch - 1];
  const pinyin = `${s.name}${b.name.toLowerCase()}`;
  return animal ? `${pinyin} ${s.native}${b.native} (${s.element[0].toUpperCase()}${s.element.slice(1)} ${b.animal})` : `${pinyin} ${s.native}${b.native}`;
}

// ---------------------------------------------------------------------------
// Solar terms (Table 17.1): 12 major (zhongqi) and 12 minor (jieqi).

export const MAJOR_SOLAR_TERMS = Object.freeze([
  ['Yǔshuǐ', '雨水', 'rain water', 330], ['Chūnfēn', '春分', 'spring equinox', 0], ['Gǔyǔ', '穀雨', 'grain rain', 30],
  ['Xiǎomǎn', '小滿', 'grain fills', 60], ['Xiàzhì', '夏至', 'summer solstice', 90], ['Dàshǔ', '大暑', 'great heat', 120],
  ['Chǔshǔ', '處暑', 'limit of heat', 150], ['Qiūfēn', '秋分', 'autumnal equinox', 180], ['Shuāngjiàng', '霜降', 'descent of frost', 210],
  ['Xiǎoxuě', '小雪', 'slight snow', 240], ['Dōngzhì', '冬至', 'winter solstice', 270], ['Dàhán', '大寒', 'great cold', 300],
].map(([name, native, english, longitude]) => Object.freeze({ name, native, english, longitude })));

export const MINOR_SOLAR_TERMS = Object.freeze([
  ['Lìchūn', '立春', 'beginning of spring', 315], ['Jīngzhé', '驚蟄', 'waking of insects', 345], ['Qīngmíng', '清明', 'pure brightness', 15],
  ['Lìxià', '立夏', 'beginning of summer', 45], ['Mángzhòng', '芒種', 'grain in ear', 75], ['Xiǎoshǔ', '小暑', 'slight heat', 105],
  ['Lìqiū', '立秋', 'beginning of autumn', 135], ['Báilù', '白露', 'white dew', 165], ['Hánlù', '寒露', 'cold dew', 195],
  ['Lìdōng', '立冬', 'beginning of winter', 225], ['Dàxuě', '大雪', 'great snow', 255], ['Xiǎohán', '小寒', 'slight cold', 285],
].map(([name, native, english, longitude]) => Object.freeze({ name, native, english, longitude })));

/** All 24 solar terms falling in [start, end]: { rd, moment, term, major }. */
export function solarTermsBetween(start, end) {
  const out = [];
  for (const [list, major] of [[MAJOR_SOLAR_TERMS, true], [MINOR_SOLAR_TERMS, false]]) {
    for (const term of list) {
      let t = chineseSolarLongitudeOnOrAfter(term.longitude, start);
      while (t <= end + 1) {
        if (Math.floor(t) >= start && Math.floor(t) <= end) out.push({ rd: Math.floor(t), moment: t, term, major });
        t = chineseSolarLongitudeOnOrAfter(term.longitude, t + 300);
      }
    }
  }
  return out.sort((a, b) => a.moment - b.moment);
}

// ---------------------------------------------------------------------------
// Month and day names in Chinese

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const MONTH_NATIVE = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '臘月'];
export const chineseMonthNative = (month, leap) => `${leap ? '閏' : ''}${MONTH_NATIVE[month - 1]}`;
export function chineseDayNative(day) {
  if (day <= 10) return `初${DIGITS[day]}`;
  if (day < 20) return `十${DIGITS[day - 10]}`;
  if (day === 20) return '二十';
  if (day < 30) return `廿${DIGITS[day - 20]}`;
  return '三十';
}
const ORDINAL = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
export const chineseMonthLabel = (month, leap) => `${leap ? 'Leap ' : ''}${ORDINAL[month - 1]} Month`;

// ---------------------------------------------------------------------------
// Festivals (§17.6) and age (§17.7)

const chineseYearOf = (gYear) => {
  const elapsed = gYear - gregorianYearFromFixed(CHINESE_EPOCH) + 1;
  return { cycle: Math.floor((elapsed - 1) / 60) + 1, year: amod(elapsed, 60) };
};

/** Chinese New Year in Gregorian year (17.28). */
export const chineseNewYear = (gYear) => chineseNewYearOnOrBefore(fixedFromGregorian({ year: gYear, month: 7, day: 1 }));

/** A Chinese month/day in a Gregorian year (Chinese year beginning in it). */
export const chineseInGregorian = (month, day, gYear) => fixedFromChinese({ ...chineseYearOf(gYear), month, leap: false, day });

export const dragonFestival = (gYear) => chineseInGregorian(5, 5, gYear); // (17.29)
export const qingMing = (gYear) => Math.floor(minorSolarTermOnOrAfter(fixedFromGregorian({ year: gYear, month: 3, day: 30 }))); // (17.30)

/** (17.31) Chinese age: 1 at birth, +1 at each New Year; null before birth. */
export function chineseAge(birthdate, date) {
  const today = chineseFromFixed(date);
  if (date < fixedFromChinese(birthdate)) return null;
  return 60 * (today.cycle - birthdate.cycle) + (today.year - birthdate.year) + 1;
}

// ---------------------------------------------------------------------------
// The adapter

const formatChinese = ({ year, month, leap, day }) => {
  const [stem, branch] = chineseYearName(year);
  const s = CELESTIAL_STEMS[stem - 1];
  const b = TERRESTRIAL_BRANCHES[branch - 1];
  return `Day ${day} of the ${chineseMonthLabel(month, leap)}, ${s.element[0].toUpperCase()}${s.element.slice(1)} ${b.animal} year`;
};

export const chinese = defineCalendar({
  id: 'chinese',
  name: 'Chinese',
  epoch: CHINESE_EPOCH,
  fields: ['cycle', 'year', 'month', 'leap', 'day'],
  booleanFields: ['leap'],
  family: 'chinese',
  kind: 'lunisolar',
  dayStart: 'midnight',
  yearNumbering: 'sexagenary',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 17, pages: '247–272' },
  notes: 'The astronomical calendar of 1645 (Qing dynasty): months begin on the day of the new moon at Beijing, and in a year with 13 months the first month without a major solar term is leap. Years are counted in 60-year cycles of stems and branches from the legendary epoch of 2637 B.C.E.',
  supportedRange: { minFixed: fixedFromGregorian({ year: 1000, month: 1, day: 1 }), maxFixed: fixedFromGregorian({ year: 3000, month: 1, day: 1 }) },
  toFixed: fixedFromChinese,
  fromFixed: chineseFromFixed,
  format: formatChinese,
  native: Object.freeze({
    script: 'Han',
    lang: 'zh-Hant',
    dir: 'ltr',
    monthName: (month, leap) => chineseMonthNative(month, leap),
    format: ({ year, month, leap, day }) => {
      const [s, b] = chineseYearName(year);
      return `${CELESTIAL_STEMS[s - 1].native}${TERRESTRIAL_BRANCHES[b - 1].native}年 ${chineseMonthNative(month, leap)}${chineseDayNative(day)}`;
    },
    source: 'traditional characters; month and day numerals in customary form',
  }),
});

// The Japanese, Korean and Vietnamese calendars: same rules, other places.
export const japaneseCalendarRules = makeAstronomy(japaneseLocation);
export const koreanCalendarRules = makeAstronomy(koreanLocation);
export const vietnameseCalendarRules = makeAstronomy(vietnameseLocation);

// ---------------------------------------------------------------------------
// A view of the Chinese calendar as { year, month, day } for year wheels and
// month grids: `year` is the Gregorian year in which the Chinese year
// begins, `month` the position 1–13 of the month within the year (so a leap
// month has its own number), `day` the day of the month. Labels come from
// the true Chinese date.

const yearMonthsCache = new Map();

/** The months of the Chinese year beginning in Gregorian year gYear: { month, leap, startRd, days }. */
export function chineseYearMonths(gYear) {
  if (yearMonthsCache.has(gYear)) return yearMonthsCache.get(gYear);
  const start = chineseNewYear(gYear);
  const end = chineseNewYear(gYear + 1);
  const months = [];
  for (let m = start; m < end;) {
    const next = chineseNewMoonOnOrAfter(m + 1);
    const label = chineseFromFixed(m);
    months.push({ month: label.month, leap: label.leap, startRd: m, days: Math.min(next, end) - m });
    m = next;
  }
  yearMonthsCache.set(gYear, months);
  return months;
}

const termsCache = new Map();
/** Solar terms of the Chinese year beginning in gYear, by fixed date. */
function termsOfYear(gYear) {
  if (!termsCache.has(gYear)) {
    const months = chineseYearMonths(gYear);
    const first = months[0].startRd;
    const last = months[months.length - 1].startRd + months[months.length - 1].days - 1;
    termsCache.set(gYear, new Map(solarTermsBetween(first, last).map((t) => [t.rd, t])));
  }
  return termsCache.get(gYear);
}

/** The four seasons: months 1–3 spring, 4–6 summer, 7–9 autumn, 10–12 winter (a leap month joins its base month). */
export const CHINESE_SEASONS = Object.freeze([
  { name: 'Chūn', native: '春', english: 'spring' }, { name: 'Xià', native: '夏', english: 'summer' },
  { name: 'Qiū', native: '秋', english: 'autumn' }, { name: 'Dōng', native: '冬', english: 'winter' },
].map(Object.freeze));

const viewFromFixed = (rd) => {
  const ny = chineseNewYearOnOrBefore(rd);
  const year = gregorianYearFromFixed(ny);
  const months = chineseYearMonths(year);
  let i = months.length - 1;
  while (months[i].startRd > rd) i -= 1;
  return { year, month: i + 1, day: rd - months[i].startRd + 1 };
};
const viewToFixed = ({ year, month, day }) => chineseYearMonths(year)[month - 1].startRd + day - 1;

/** Modern weekday names (Sunday first). */
export const CHINESE_WEEKDAYS = Object.freeze([
  ['xīngqīrì', '星期日'], ['xīngqīyī', '星期一'], ['xīngqī’èr', '星期二'], ['xīngqīsān', '星期三'],
  ['xīngqīsì', '星期四'], ['xīngqīwǔ', '星期五'], ['xīngqīliù', '星期六'],
].map(([name, native], i) => Object.freeze({ name, native, meaning: i === 0 ? 'week-day of the sun' : `week-day ${i}` })));

export const chineseView = defineCalendar({
  id: 'chinese',
  name: chinese.name,
  epoch: chinese.epoch,
  fields: ['year', 'month', 'day'],
  family: 'chinese',
  kind: 'lunisolar',
  dayStart: 'midnight',
  yearNumbering: 'astronomical',
  source: chinese.source,
  notes: `${chinese.notes} The wheel shows the year from New Year to New Year, labelled by the Gregorian year in which it begins; solar terms mark their days.`,
  supportedRange: chinese.supportedRange,
  toFixed: viewToFixed,
  fromFixed: viewFromFixed,
  daysInYear: (year) => chineseNewYear(year + 1) - chineseNewYear(year),
  structure: (year) => chineseYearMonths(year).map((m, i) => ({
    month: i + 1,
    name: chineseMonthLabel(m.month, m.leap).replace(' Month', ''),
    days: m.days,
    leap: m.leap,
  })),
  monthName: (month, year) => {
    const m = chineseYearMonths(year)[month - 1];
    return m ? chineseMonthLabel(m.month, m.leap) : null;
  },
  seasonOfMonth: (month, year) => {
    const m = year === undefined ? { month } : chineseYearMonths(year)[month - 1];
    return CHINESE_SEASONS[Math.floor((m.month - 1) / 3)];
  },
  weekdayNames: CHINESE_WEEKDAYS,
  dayLabel: (date) => {
    const rd = viewToFixed(date);
    const term = termsOfYear(date.year).get(rd);
    return { main: String(date.day), sub: term ? term.term.native : chineseDayNative(date.day), event: term ? `${term.term.name} ${term.term.native}` : null, mark: term ? term.term.native[0] : undefined };
  },
  format: (d) => chinese.format(chineseFromFixed(viewToFixed(d))),
  native: Object.freeze({
    ...chinese.native,
    monthName: (month, year) => {
      const m = chineseYearMonths(year)[month - 1];
      return m ? chineseMonthNative(m.month, m.leap) : null;
    },
    format: (d) => chinese.native.format(chineseFromFixed(viewToFixed(d))),
  }),
});
