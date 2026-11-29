// The Tibetan (Phugpa) calendar (Calendrical Calculations ch. 19, pp.
// 315–322): the Kālacakra lunisolar calendar, with leap months (preceding
// their ordinary counterparts) and leap and expunged lunar days. Dates are
// { year, month, leapMonth, day, leapDay }. Arithmetic in exact rationals, as
// in the book (19.2–19.5). Year names after §19.1, holidays after §19.2.

import { amod, mod } from '../core/math.js';
import { searchMax } from '../core/search.js';
import * as Q from '../core/rational.js';
import { defineCalendar } from './define.js';
import { fixedFromGregorian, gregorianYearRange } from './gregorian.js';

/** (19.1) The traditional ascension of Nyatri Tsenpo, the first Yarlung king. */
export const TIBETAN_EPOCH = fixedFromGregorian({ year: -127, month: 12, day: 7 });

const r = (n, d = 1) => Q.rational(n, d);
const SUN_TABLE = [0, 6, 10, 11].map((k) => r(k, 60));
const MOON_TABLE = [0, 5, 10, 15, 19, 22, 24, 25].map((k) => r(k, 60));

/** Interpolated, symmetric table lookup: the shape shared by (19.2) and (19.3). */
function equation(table, half, alpha) {
  const quarter = half / 2;
  if (Q.compare(alpha, half) > 0) return Q.mul(-1, equation(table, half, Q.sub(alpha, half)));
  if (Q.compare(alpha, quarter) > 0) return equation(table, half, Q.sub(half, alpha));
  const lo = Q.floor(alpha);
  const f = Q.sub(alpha, lo);
  if (f.n === 0n) return table[Number(lo)];
  const hi = lo + 1n;
  return Q.add(Q.mul(f, table[Number(hi)]), Q.mul(Q.sub(1, f), table[Number(lo)]));
}
/** (19.2) */
export const tibetanSunEquation = (alpha) => equation(SUN_TABLE, 6, alpha);
/** (19.3) */
export const tibetanMoonEquation = (alpha) => equation(MOON_TABLE, 14, alpha);

/** (19.4) */
export function fixedFromTibetan({ year, month, leapMonth, day, leapDay }) {
  const months = Q.floor(Q.add(Q.add(Q.mul(r(804, 65), year - 1), Q.mul(r(67, 65), month)), Q.add(leapMonth ? -1 : 0, r(64, 65))));
  const days = Q.add(Q.mul(30, months), day);
  const mean = Q.add(Q.add(Q.mul(days, r(11135, 11312)), -30 + (leapDay ? 0 : -1)), r(1071, 1616));
  const solarAnomaly = Q.mod(Q.add(Q.mul(days, r(13, 4824)), r(2117, 4824)), 1);
  const lunarAnomaly = Q.mod(Q.add(Q.mul(days, r(3781, 105840)), r(2837, 15120)), 1);
  const sun = Q.mul(-1, tibetanSunEquation(Q.mul(12, solarAnomaly)));
  const moon = tibetanMoonEquation(Q.mul(28, lunarAnomaly));
  return Number(Q.floor(Q.add(Q.add(TIBETAN_EPOCH, mean), Q.add(sun, moon))));
}

const MEAN_YEAR = 365 + 4975 / 18382;

/** (19.5) */
export function tibetanFromFixed(date) {
  const years = Math.ceil((date - TIBETAN_EPOCH) / MEAN_YEAR);
  const year0 = searchMax(years, (y) => date >= fixedFromTibetan({ year: y, month: 1, leapMonth: false, day: 1, leapDay: false }));
  const month0 = searchMax(1, (m) => date >= fixedFromTibetan({ year: year0, month: m, leapMonth: false, day: 1, leapDay: false }));
  const est = date - fixedFromTibetan({ year: year0, month: month0, leapMonth: false, day: 1, leapDay: false });
  const day0 = searchMax(est - 2, (d) => date >= fixedFromTibetan({ year: year0, month: month0, leapMonth: false, day: d, leapDay: false }));
  const leapMonth = day0 > 30;
  const day = amod(day0, 30);
  const month = amod(day > day0 ? month0 - 1 : leapMonth ? month0 + 1 : month0, 12);
  const year = day > day0 && month0 === 1 ? year0 - 1 : leapMonth && month0 === 12 ? year0 + 1 : year0;
  const leapDay = date === fixedFromTibetan({ year, month, leapMonth, day, leapDay: true });
  return { year, month, leapMonth, day, leapDay };
}

/** (19.6) */
export const tibetanLeapMonth = (tMonth, tYear) =>
  tMonth === tibetanFromFixed(fixedFromTibetan({ year: tYear, month: tMonth, leapMonth: true, day: 2, leapDay: false })).month;

/** (19.7) Losar: the first day of the year, even when the first month is leap. */
export const losar = (tYear) => fixedFromTibetan({ year: tYear, month: 1, leapMonth: tibetanLeapMonth(1, tYear), day: 1, leapDay: false });

const inRange = (dates, gYear) => {
  const [a, b] = gregorianYearRange(gYear);
  return dates.filter((d) => d >= a && d <= b);
};

/** (19.8) */
export function tibetanNewYear(gYear) {
  const tYear = tibetanFromFixed(gregorianYearRange(gYear)[1]).year;
  return inRange([losar(tYear - 1), losar(tYear)], gYear);
}

/**
 * A holiday on day `day` of month `month` (never in a leap month); if that
 * lunar day is expunged, it is kept on the prior day (p. 320).
 */
export function tibetanHoliday(month, day, gYear) {
  const tYear = tibetanFromFixed(gregorianYearRange(gYear)[1]).year;
  const dates = [tYear - 1, tYear].map((y) => {
    const d = fixedFromTibetan({ year: y, month, leapMonth: false, day, leapDay: false });
    return tibetanFromFixed(d).day === day ? d : d - 1;
  });
  return inRange(dates, gYear);
}

// ---------------------------------------------------------------------------
// Names (pp. 315–316), Wylie transliteration and Tibetan script

export const TIBETAN_MONTHS = Object.freeze([
  ['dbo', 'དབོ'], ['nag pa', 'ནག་པ'], ['sa ga', 'ས་ག'], ['snron', 'སྣྲོན'], ['chu stod', 'ཆུ་སྟོད'], ['gro bzhin', 'གྲོ་བཞིན'],
  ['khrums', 'ཁྲུམས'], ['tha skar', 'ཐ་སྐར'], ['smin drug', 'སྨིན་དྲུག'], ['mgo', 'མགོ'], ['rgyal', 'རྒྱལ'], ['mchu', 'མཆུ'],
].map(([name, native]) => Object.freeze({ name, native })));

export const TIBETAN_WEEKDAYS = Object.freeze([
  ['gza’ nyi ma', 'གཟའ་ཉི་མ', 'the Sun'], ['gza’ zla ba', 'གཟའ་ཟླ་བ', 'the Moon'], ['gza’ mig dmar', 'གཟའ་མིག་དམར', 'Mars, “red eye”'],
  ['gza’ lhag pa', 'གཟའ་ལྷག་པ', 'Mercury'], ['gza’ phur bu', 'གཟའ་ཕུར་བུ', 'Jupiter'], ['gza’ pa sangs', 'གཟའ་པ་སངས', 'Venus'], ['gza’ spen pa', 'གཟའ་སྤེན་པ', 'Saturn'],
].map(([name, native, meaning]) => Object.freeze({ name, native, meaning })));

export const TIBETAN_ELEMENTS = Object.freeze([
  ['Wood', 'shing', 'ཤིང', 'green'], ['Fire', 'me', 'མེ', 'red'], ['Earth', 'sa', 'ས', 'yellow'], ['Iron', 'lcags', 'ལྕགས', 'white'], ['Water', 'chu', 'ཆུ', 'blue'],
].map(([english, name, native, color]) => Object.freeze({ english, name, native, color })));

export const TIBETAN_ANIMALS = Object.freeze([
  ['Mouse', 'byi ba', 'བྱི་བ'], ['Ox', 'glang', 'གླང'], ['Tiger', 'stag', 'སྟག'], ['Hare', 'yos', 'ཡོས'], ['Dragon', '’brug', 'འབྲུག'], ['Snake', 'sbrul', 'སྦྲུལ'],
  ['Horse', 'rta', 'རྟ'], ['Sheep', 'lug', 'ལུག'], ['Monkey', 'spre’u', 'སྤྲེའུ'], ['Bird', 'bya', 'བྱ'], ['Dog', 'khyi', 'ཁྱི'], ['Pig', 'phag', 'ཕག'],
].map(([english, name, native]) => Object.freeze({ english, name, native })));

/**
 * The element–animal name of Tibetan year tYear (§19.1): the two cycles run
 * together, each element twice (male, then female), aligned with the Chinese
 * cycle; also the year's place in the 60-year rabjung cycles counted from 1027.
 */
export function tibetanYearName(tYear) {
  const gYear = tYear - 127; // the Gregorian year in which most of the Tibetan year falls
  const n = gYear - 3;
  const element = TIBETAN_ELEMENTS[Math.floor((amod(n, 10) - 1) / 2)];
  const animal = TIBETAN_ANIMALS[amod(n, 12) - 1];
  return {
    element,
    animal,
    gender: amod(n, 10) % 2 === 1 ? 'male' : 'female',
    rabjung: Math.floor((gYear - 1027) / 60) + 1,
    yearOfRabjung: mod(gYear - 1027, 60) + 1,
  };
}

const tibetanDigits = (n) => String(n).replace(/\d/g, (d) => String.fromCodePoint(0x0f20 + Number(d)));
export const tibetanNumeral = tibetanDigits;

const formatTibetan = ({ year, month, leapMonth, day, leapDay }) => {
  const n = tibetanYearName(year);
  return `${leapDay ? 'Leap day ' : 'Day '}${day} of ${leapMonth ? 'leap ' : ''}month ${month} (${TIBETAN_MONTHS[month - 1].name}), ${n.element.english}-${n.animal.english} year ${year}`;
};

export const tibetan = defineCalendar({
  id: 'tibetan',
  name: 'Tibetan (Phugpa)',
  epoch: TIBETAN_EPOCH,
  fields: ['year', 'month', 'leapMonth', 'day', 'leapDay'],
  booleanFields: ['leapMonth', 'leapDay'],
  family: 'tibetan',
  kind: 'lunisolar',
  dayStart: 'sunrise',
  yearNumbering: 'astronomical',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 19, pages: '315–322' },
  notes: 'The official Phugpa version of the Kālacakra (“Wheel of Time”) calendar, used by most Tibetans and sanctioned by the Dalai Lama. Lunar months of 29 or 30 civil days; a leap month precedes its ordinary namesake, 24 years in 65 having one; lunar days can repeat (leap days) or be expunged. Years counted from the enthronement of Nyatri Tsenpo: the epoch is astronomical year −127, which is 128 B.C.E. (Gregorian; there is no year 0 in B.C.E. counting). Years are named by element and animal.',
  supportedRange: { minFixed: fixedFromGregorian({ year: 1000, month: 1, day: 1 }), maxFixed: fixedFromGregorian({ year: 3000, month: 1, day: 1 }) },
  toFixed: fixedFromTibetan,
  fromFixed: tibetanFromFixed,
  weekdayNames: TIBETAN_WEEKDAYS,
  format: formatTibetan,
  native: Object.freeze({
    script: 'Tibetan',
    lang: 'bo',
    dir: 'ltr',
    numeral: tibetanDigits,
    monthName: (month) => TIBETAN_MONTHS[month - 1]?.native ?? null,
    format: ({ year, month, day }) => {
      const n = tibetanYearName(year);
      return `${tibetanDigits(day)} ${TIBETAN_MONTHS[month - 1].native} ${n.element.native}་${n.animal.native} ${tibetanDigits(year)}`;
    },
    source: 'names from pp. 315–316 in Tibetan script; Tibetan digits',
  }),
});

// ---------------------------------------------------------------------------
// A { year, month, day } view for year wheels and month grids, like the
// Chinese calendar's: months numbered by position (a leap month has its own
// slot), days by civil day within the month; labels from the true date.

const monthsCache = new Map();
/** The months of Tibetan year tYear in order: { month, leap, startRd, days }. */
export function tibetanYearMonths(tYear) {
  if (monthsCache.has(tYear)) return monthsCache.get(tYear);
  const starts = [];
  for (let m = 1; m <= 12; m += 1) {
    if (tibetanLeapMonth(m, tYear)) starts.push({ month: m, leap: true, startRd: fixedFromTibetan({ year: tYear, month: m, leapMonth: true, day: 1, leapDay: false }) });
    starts.push({ month: m, leap: false, startRd: fixedFromTibetan({ year: tYear, month: m, leapMonth: false, day: 1, leapDay: false }) });
  }
  const end = losar(tYear + 1);
  const months = starts.map((s, i) => ({ ...s, days: (starts[i + 1]?.startRd ?? end) - s.startRd }));
  monthsCache.set(tYear, months);
  return months;
}

const viewFromFixed = (rd) => {
  let year = tibetanFromFixed(rd).year;
  if (rd < tibetanYearMonths(year)[0].startRd) year -= 1;
  const months = tibetanYearMonths(year);
  let i = months.length - 1;
  while (months[i].startRd > rd) i -= 1;
  return { year, month: i + 1, day: rd - months[i].startRd + 1 };
};
const viewToFixed = ({ year, month, day }) => tibetanYearMonths(year)[month - 1].startRd + day - 1;
const monthLabelOf = (m) => `${m.leap ? 'Leap ' : ''}${m.month} · ${TIBETAN_MONTHS[m.month - 1].name}`;

export const tibetanView = defineCalendar({
  id: 'tibetan',
  name: tibetan.name,
  epoch: tibetan.epoch,
  fields: ['year', 'month', 'day'],
  family: 'tibetan',
  kind: 'lunisolar',
  dayStart: 'sunrise',
  yearNumbering: 'astronomical',
  source: tibetan.source,
  notes: `${tibetan.notes} The wheel runs from Losar to Losar; leap months have their own slot, and the grid shows each civil day’s lunar day (a repeated day is a leap day; a skipped number is an expunged day).`,
  supportedRange: tibetan.supportedRange,
  toFixed: viewToFixed,
  fromFixed: viewFromFixed,
  daysInYear: (year) => losar(year + 1) - losar(year),
  structure: (year) => tibetanYearMonths(year).map((m, i) => ({ month: i + 1, name: monthLabelOf(m), shortName: `${m.leap ? 'L' : ''}${m.month}`, days: m.days, leap: m.leap })),
  monthName: (month, year) => { const m = tibetanYearMonths(year)[month - 1]; return m ? monthLabelOf(m) : null; },
  weekdayNames: TIBETAN_WEEKDAYS,
  dayLabel: (date) => {
    const t = tibetanFromFixed(viewToFixed(date));
    const prev = tibetanFromFixed(viewToFixed(date) - 1);
    const skipped = prev.month === t.month && prev.leapMonth === t.leapMonth && t.day - prev.day === 2 ? t.day - 1 : null;
    return { main: String(t.day), sub: t.leapDay ? 'leap day' : skipped ? `${skipped} skipped` : null, event: null };
  },
  format: (d) => tibetan.format(tibetanFromFixed(viewToFixed(d))),
  native: Object.freeze({
    ...tibetan.native,
    monthName: (month, year) => { const m = tibetanYearMonths(year)[month - 1]; return m ? TIBETAN_MONTHS[m.month - 1].native : null; },
    format: (d) => tibetan.native.format(tibetanFromFixed(viewToFixed(d))),
  }),
});

