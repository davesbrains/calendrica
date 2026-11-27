// The old (mean, madhyama) Hindu calendars of the Ārya Siddhānta
// (Calendrical Calculations ch. 9, pp. 123–134).
//
// Years are *elapsed* years of the Kali Yuga (K.Y.), starting from 0. Civil
// days begin at mean sunrise, 6 a.m. All the constants are rational, and the
// book computes with exact rationals; so do we (src/core/rational.js), since
// a month boundary can fall within a hair of sunrise.

import * as Q from '../core/rational.js';
import { amod } from '../core/math.js';
import { devanagariNumeral } from '../core/numerals.js';
import { defineCalendar } from './define.js';
import { FEBRUARY } from './gregorian.js';
import { fixedFromJulian } from './julian.js';

/** hindu-epoch (9.1): Friday, February 18, 3102 B.C.E. (Julian) = R.D. −1,132,959. */
export const HINDU_EPOCH = fixedFromJulian({ year: -3102, month: FEBRUARY, day: 18 });

/** hindu-day-count (9.2): the ahargaṇa, days since the onset of the Kali Yuga. */
export const hinduDayCount = (date) => date - HINDU_EPOCH;

/** arya-solar-year (9.3): 1,577,917,500 / 4,320,000 = 365 149/576 days. */
export const ARYA_SOLAR_YEAR = Q.rational(1577917500, 4320000);

/** arya-jovian-period (9.4) */
export const ARYA_JOVIAN_PERIOD = Q.rational(1577917500, 364224);

/** arya-solar-month (9.6): one twelfth of a year, ≈ 30.438 days. */
export const ARYA_SOLAR_MONTH = Q.div(ARYA_SOLAR_YEAR, 12);

/** arya-lunar-month (9.9): 1,577,917,500 / 53,433,336 ≈ 29.53058181 days. */
export const ARYA_LUNAR_MONTH = Q.rational(1577917500, 53433336);

/** arya-lunar-day (9.10): a tithi, one thirtieth of a lunar month. */
export const ARYA_LUNAR_DAY = Q.div(ARYA_LUNAR_MONTH, 30);

const SIX_HOURS = Q.rational(1, 4);
const THIRTY_HOURS = Q.rational(5, 4);
const toInt = (big) => Q.toSafeInteger(big);

/** jovian-year (9.5): 1–60, the samvatsara at the start of the solar year. */
export function jovianYear(date) {
  const jovianYearLength = Q.div(ARYA_JOVIAN_PERIOD, 12);
  return amod(27 + toInt(Q.floor(Q.div(hinduDayCount(date), jovianYearLength))), 60);
}

// ---------------------------------------------------------------------------
// §9.2 The solar calendar

/** fixed-from-old-hindu-solar (9.7) */
export function fixedFromOldHinduSolar({ year, month, day }) {
  const moment = Q.add(
    Q.add(Q.add(HINDU_EPOCH, Q.mul(year, ARYA_SOLAR_YEAR)), Q.mul(month - 1, ARYA_SOLAR_MONTH)),
    Q.sub(day, THIRTY_HOURS),
  );
  return toInt(Q.ceil(moment));
}

/** old-hindu-solar-from-fixed (9.8) */
export function oldHinduSolarFromFixed(date) {
  const sun = Q.add(hinduDayCount(date), SIX_HOURS);
  const year = toInt(Q.floor(Q.div(sun, ARYA_SOLAR_YEAR)));
  const month = Number(Q.bigMod(Q.floor(Q.div(sun, ARYA_SOLAR_MONTH)), 12n)) + 1;
  const day = toInt(Q.floor(Q.mod(sun, ARYA_SOLAR_MONTH))) + 1;
  return { year, month, day };
}

// ---------------------------------------------------------------------------
// §9.3 The lunisolar calendar (amānta: months run new moon to new moon)

/**
 * old-hindu-lunar-leap-year? (9.11): does lunar year l-year contain a leap
 * month? The book notes the conversions don't need it.
 */
export function isOldHinduLunarLeapYear(lYear) {
  const x = Q.mod(Q.sub(Q.mul(lYear, ARYA_SOLAR_YEAR), ARYA_SOLAR_MONTH), ARYA_LUNAR_MONTH);
  return Q.compare(x, Q.rational(23902504679, 1282400064)) >= 0;
}

/** old-hindu-lunar-from-fixed (9.13): { year, month 1–12, leap, day 1–30 }. */
export function oldHinduLunarFromFixed(date) {
  const sun = Q.add(hinduDayCount(date), SIX_HOURS);
  const newMoon = Q.sub(sun, Q.mod(sun, ARYA_LUNAR_MONTH));
  const sinceSolarMonth = Q.mod(newMoon, ARYA_SOLAR_MONTH);
  const leap = Q.compare(Q.sub(ARYA_SOLAR_MONTH, ARYA_LUNAR_MONTH), sinceSolarMonth) >= 0
    && Q.compare(sinceSolarMonth, 0) > 0;
  const month = Number(Q.bigMod(Q.ceil(Q.div(newMoon, ARYA_SOLAR_MONTH)), 12n)) + 1;
  const day = Number(Q.bigMod(Q.floor(Q.div(sun, ARYA_LUNAR_DAY)), 30n)) + 1;
  const year = toInt(Q.ceil(Q.div(Q.add(newMoon, ARYA_SOLAR_MONTH), ARYA_SOLAR_YEAR))) - 1;
  return { year, month, leap, day };
}

/** fixed-from-old-hindu-lunar (9.14) */
export function fixedFromOldHinduLunar({ year, month, leap, day }) {
  const mina = Q.mul(12 * year - 1, ARYA_SOLAR_MONTH);
  const lunarNewYear = Q.mul(ARYA_LUNAR_MONTH, Q.add(Q.floor(Q.div(mina, ARYA_LUNAR_MONTH)), 1n));
  const firstLeapCandidate = Q.ceil(Q.div(Q.sub(lunarNewYear, mina), Q.sub(ARYA_SOLAR_MONTH, ARYA_LUNAR_MONTH)));
  const monthsElapsed = !leap && firstLeapCandidate <= BigInt(month) ? month : month - 1;
  const moment = Q.add(
    Q.add(Q.add(HINDU_EPOCH, lunarNewYear), Q.mul(ARYA_LUNAR_MONTH, monthsElapsed)),
    Q.sub(Q.mul(day - 1, ARYA_LUNAR_DAY), SIX_HOURS),
  );
  return toInt(Q.ceil(moment));
}

// ---------------------------------------------------------------------------
// The anatomy of a lunar month, for display. Not in the book; derived from the
// definitions of §9.3: the month runs from one mean new moon to the next, each
// civil day takes the tithi current at its mean sunrise (6 a.m.), and the month
// is leap when no solar month begins within it.

/** First civil date whose mean sunrise is at or after `moment` (days since the epoch, rational). */
const firstSunriseOnOrAfter = (moment) => HINDU_EPOCH + toInt(Q.ceil(Q.sub(moment, SIX_HOURS)));

/**
 * The lunar month containing `date`, laid out on a dial:
 * - `days`: each civil day, its tithi, and where its sunrise falls in the
 *   month (`fraction`, 0 at the new moon, 1 at the next);
 * - `tithis`: the 30 lunar days, with `lost` set on those no sunrise falls in;
 * - `sankranti`: where a solar month begins in this lunar month and which one,
 *   or null when none does (then the month is leap, adhika).
 */
export function oldHinduLunarMonthModel(date) {
  const label = oldHinduLunarFromFixed(date);
  const sun = Q.add(hinduDayCount(date), SIX_HOURS);
  const newMoon = Q.sub(sun, Q.mod(sun, ARYA_LUNAR_MONTH));
  const nextNewMoon = Q.add(newMoon, ARYA_LUNAR_MONTH);
  const fractionOf = (moment) => Q.toNumber(Q.div(Q.sub(moment, newMoon), ARYA_LUNAR_MONTH));

  const days = [];
  for (let rd = firstSunriseOnOrAfter(newMoon); ; rd += 1) {
    const sunrise = Q.add(hinduDayCount(rd), SIX_HOURS);
    if (Q.compare(sunrise, nextNewMoon) >= 0) break;
    days.push({ rd, tithi: oldHinduLunarFromFixed(rd).day, fraction: fractionOf(sunrise) });
  }
  const named = new Set(days.map((d) => d.tithi));
  const tithis = Array.from({ length: 30 }, (_, i) => {
    const { number: inFortnight, ...fortnight } = hinduLunarDayLabel(i + 1);
    return { number: i + 1, inFortnight, ...fortnight, lost: !named.has(i + 1) };
  });

  const k = Q.ceil(Q.div(newMoon, ARYA_SOLAR_MONTH));
  const boundary = Q.mul(k, ARYA_SOLAR_MONTH);
  const sankranti = Q.compare(boundary, nextNewMoon) < 0
    ? { fraction: fractionOf(boundary), solarMonth: Number(Q.bigMod(k, 12n)) + 1 }
    : null;

  return {
    year: label.year,
    month: label.month,
    leap: label.leap,
    newMoon: HINDU_EPOCH + Q.toNumber(newMoon), // R.D. moment
    days,
    tithis,
    sankranti,
    selectedFraction: fractionOf(sun),
  };
}

/**
 * The 12 or 13 months of lunar year `year`, in order, each with its first
 * civil day and length in civil days. A leap (adhika) month precedes the
 * regular (nija) month of the same name.
 */
export function oldHinduLunarYearMonths(year) {
  const mina = Q.mul(12 * year - 1, ARYA_SOLAR_MONTH);
  const firstNewMoon = Q.mul(ARYA_LUNAR_MONTH, Q.add(Q.floor(Q.div(mina, ARYA_LUNAR_MONTH)), 1n));
  const months = [];
  for (let i = 0; i < 14; i += 1) {
    const start = firstSunriseOnOrAfter(Q.add(firstNewMoon, Q.mul(i, ARYA_LUNAR_MONTH)));
    const label = oldHinduLunarFromFixed(start);
    if (label.year !== year) break;
    const end = firstSunriseOnOrAfter(Q.add(firstNewMoon, Q.mul(i + 1, ARYA_LUNAR_MONTH)));
    months.push({ month: label.month, leap: label.leap, startRd: start, days: end - start });
  }
  return months;
}

// ---------------------------------------------------------------------------
// Names (pp. 124–128)

export const HINDU_WEEKDAYS = Object.freeze([
  { name: 'Ravivāra', alt: 'Ādityavāra', native: 'रविवार' },
  { name: 'Somavāra', alt: 'Candravāra', native: 'सोमवार' },
  { name: 'Maṅgalavāra', alt: 'Bhaumavāra', native: 'मङ्गलवार' },
  { name: 'Budhavāra', alt: 'Saumyavāra', native: 'बुधवार' },
  { name: 'Bṛhaspatvāra', alt: 'Guruvāra', native: 'बृहस्पतिवार' },
  { name: 'Śukravāra', native: 'शुक्रवार' },
  { name: 'Śanivāra', native: 'शनिवार' },
].map(Object.freeze));

export const SAMVATSARAS = Object.freeze([
  ['Prabhava', 'प्रभव'], ['Vibhava', 'विभव'], ['Śukla', 'शुक्ल'], ['Pramoda', 'प्रमोद'], ['Prajāpati', 'प्रजापति'],
  ['Aṅgiras', 'अङ्गिरस्'], ['Śrīmukha', 'श्रीमुख'], ['Bhāva', 'भाव'], ['Yuvan', 'युवन्'], ['Dhātṛ', 'धातृ'],
  ['Īśvara', 'ईश्वर'], ['Bahudhānya', 'बहुधान्य'], ['Pramāthin', 'प्रमाथिन्'], ['Vikrama', 'विक्रम'], ['Vṛṣa', 'वृष'],
  ['Citrabhānu', 'चित्रभानु'], ['Subhānu', 'सुभानु'], ['Tāraṇa', 'तारण'], ['Pārthiva', 'पार्थिव'], ['Vyaya', 'व्यय'],
  ['Sarvajit', 'सर्वजित्'], ['Sarvadhārin', 'सर्वधारिन्'], ['Rākṣasa', 'राक्षस'], ['Vikṛta', 'विकृत'], ['Khara', 'खर'],
  ['Nandana', 'नन्दन'], ['Vijaya', 'विजय'], ['Jaya', 'जय'], ['Manmatha', 'मन्मथ'], ['Durmukha', 'दुर्मुख'],
  ['Hemalamba', 'हेमलम्ब'], ['Vilamba', 'विलम्ब'], ['Vikārin', 'विकारिन्'], ['Śarvarī', 'शर्वरी'], ['Plava', 'प्लव'],
  ['Śubhakṛt', 'शुभकृत्'], ['Śobhana', 'शोभन'], ['Krodhin', 'क्रोधिन्'], ['Viśvāvasu', 'विश्वावसु'], ['Parābhava', 'पराभव'],
  ['Plavaṅga', 'प्लवङ्ग'], ['Kīlaka', 'कीलक'], ['Saumya', 'सौम्य'], ['Sādhāraṇa', 'साधारण'], ['Virodhakṛt', 'विरोधकृत्'],
  ['Paridhāvin', 'परिधाविन्'], ['Pramāthin', 'प्रमाथिन्'], ['Ānanda', 'आनन्द'], ['Rākṣasa', 'राक्षस'], ['Anala', 'अनल'],
  ['Piṅgala', 'पिङ्गल'], ['Kālayukta', 'कालयुक्त'], ['Siddhārthin', 'सिद्धार्थिन्'], ['Rāudra', 'रौद्र'], ['Durmati', 'दुर्मति'],
  ['Dundubhi', 'दुन्दुभि'], ['Rudhirodgārin', 'रुधिरोद्गारिन्'], ['Raktākṣa', 'रक्ताक्ष'], ['Krodhana', 'क्रोधन'], ['Kṣaya', 'क्षय'],
].map(([name, native]) => Object.freeze({ name, native })));

/** Table 9.2: solar (saura) months named after the zodiac signs. */
/** The six seasons, from spring. Not in the book. */
export const VEDIC_SEASONS = Object.freeze([
  ['Vasanta', 'वसन्त', 'spring'], ['Grīṣma', 'ग्रीष्म', 'summer'], ['Varṣā', 'वर्षा', 'rains'],
  ['Śarad', 'शरद्', 'autumn'], ['Hemanta', 'हेमन्त', 'early winter'], ['Śiśira', 'शिशिर', 'late winter'],
].map(([name, native, english]) => Object.freeze({ name, native, english })));

export const HINDU_SOLAR_MONTHS = Object.freeze([
  { name: 'Meṣa', native: 'मेष', vedic: 'Madhu', sign: 'Aries', lunar: 'Vaiśākha' },
  { name: 'Vṛṣabha', native: 'वृषभ', vedic: 'Mādhava', sign: 'Taurus', lunar: 'Jyeṣṭha' },
  { name: 'Mithuna', native: 'मिथुन', vedic: 'Śukra', sign: 'Gemini', lunar: 'Āṣāḍha' },
  { name: 'Karka', native: 'कर्क', vedic: 'Śuchi', sign: 'Cancer', lunar: 'Śrāvaṇa' },
  { name: 'Siṃha', native: 'सिंह', vedic: 'Nabhas', sign: 'Leo', lunar: 'Bhādrapada' },
  { name: 'Kanyā', native: 'कन्या', vedic: 'Nabhasya', sign: 'Virgo', lunar: 'Āśvina' },
  { name: 'Tulā', native: 'तुला', vedic: 'Iṣa', sign: 'Libra', lunar: 'Kārtika' },
  { name: 'Vṛścika', native: 'वृश्चिक', vedic: 'Ūrja', sign: 'Scorpio', lunar: 'Mārgaśīrṣa' },
  { name: 'Dhanus', native: 'धनुस्', vedic: 'Sahas', sign: 'Sagittarius', lunar: 'Pauṣa' },
  { name: 'Makara', native: 'मकर', vedic: 'Sahasya', sign: 'Capricorn', lunar: 'Māgha' },
  { name: 'Kumbha', native: 'कुम्भ', vedic: 'Tapas', sign: 'Aquarius', lunar: 'Phālguna' },
  { name: 'Mīna', native: 'मीन', vedic: 'Tapasya', sign: 'Pisces', lunar: 'Caitra' },
].map(Object.freeze));

/**
 * The Vedic month names of Table 9.2 (p. 127), in order from Madhu (solar
 * Meṣa, lunar Vaiśākha). The Devanagari forms and the six seasons (ṛtu, two
 * months each) are not in the book. The table's “Issa” is read as Iṣa (इष),
 * the usual transliteration.
 */
export const VEDIC_MONTHS = Object.freeze([
  ['Madhu', 'मधु'], ['Mādhava', 'माधव'], ['Śukra', 'शुक्र'], ['Śuchi', 'शुचि'],
  ['Nabhas', 'नभस्'], ['Nabhasya', 'नभस्य'], ['Iṣa', 'इष'], ['Ūrja', 'ऊर्ज'],
  ['Sahas', 'सहस्'], ['Sahasya', 'सहस्य'], ['Tapas', 'तपस्'], ['Tapasya', 'तपस्य'],
].map(([name, native], i) => Object.freeze({ name, native, ritu: VEDIC_SEASONS[Math.floor(i / 2)] })));

/** Vedic name of solar month m (1 = Meṣa = Madhu). */
export const vedicOfSolarMonth = (month) => VEDIC_MONTHS[month - 1];

/** Vedic name of lunar month m (1 = Caitra = Tapasya, 2 = Vaiśākha = Madhu), by Table 9.2. */
export const vedicOfLunarMonth = (month) => VEDIC_MONTHS[(month + 10) % 12];

/** Lunisolar month names (p. 128). */
export const HINDU_LUNAR_MONTHS = Object.freeze([
  ['Caitra', 'चैत्र'], ['Vaiśākha', 'वैशाख'], ['Jyeṣṭha', 'ज्येष्ठ'], ['Āṣāḍha', 'आषाढ'],
  ['Śrāvaṇa', 'श्रावण'], ['Bhādrapada', 'भाद्रपद'], ['Āśvina', 'आश्विन'], ['Kārtika', 'कार्तिक'],
  ['Mārgaśīrṣa', 'मार्गशीर्ष'], ['Pauṣa', 'पौष'], ['Māgha', 'माघ'], ['Phālguna', 'फाल्गुन'],
].map(([name, native]) => Object.freeze({ name, native })));

/**
 * A lunar day (tithi) by fortnight: days 1–15 are the bright (śukla) half,
 * 16–30 the dark (kṛṣṇa, or bahula) half, numbered 1–15 within each
 * (the last day is traditionally 30, the new moon; p. 129).
 */
export function hinduLunarDayLabel(day) {
  const bright = day <= 15;
  return {
    paksha: bright ? 'śukla' : 'kṛṣṇa',
    pakshaName: bright ? 'bright' : 'dark',
    number: bright ? day : day - 15,
    nativePaksha: bright ? 'शुक्ल' : 'कृष्ण',
  };
}

const deva = (n) => (n >= 0 ? devanagariNumeral(n) : String(n));
const SOURCE = { book: 'Calendrical Calculations, 3rd ed.', chapter: 9, pages: '123–134' };

/** Months of an old Hindu solar year, with lengths found by converting their first days. */
function solarStructure(year) {
  return HINDU_SOLAR_MONTHS.map((m, i) => {
    const start = fixedFromOldHinduSolar({ year, month: i + 1, day: 1 });
    const next = i < 11
      ? fixedFromOldHinduSolar({ year, month: i + 2, day: 1 })
      : fixedFromOldHinduSolar({ year: year + 1, month: 1, day: 1 });
    return { month: i + 1, name: m.name, native: m.native, sign: m.sign, days: next - start };
  });
}

export const oldHinduSolar = defineCalendar({
  id: 'old-hindu-solar',
  name: 'Old Hindu solar',
  epoch: HINDU_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'hindu',
  kind: 'solar',
  dayStart: 'sunrise',
  yearNumbering: 'elapsed',
  era: 'K.Y.',
  source: { ...SOURCE, section: '9.2' },
  notes: 'Mean (madhyama) solar calendar of the Ārya Siddhānta. Years are elapsed years of the Kali Yuga; each month begins at the first mean sunrise after the mean sun enters a zodiac sign, so months have 30 or 31 days.',
  supportedRange: { minFixed: -1e9, maxFixed: 1e9 },
  toFixed: fixedFromOldHinduSolar,
  fromFixed: oldHinduSolarFromFixed,
  structure: solarStructure,
  daysInYear: (year) => fixedFromOldHinduSolar({ year: year + 1, month: 1, day: 1 }) - fixedFromOldHinduSolar({ year, month: 1, day: 1 }),
  monthName: (month) => HINDU_SOLAR_MONTHS[month - 1]?.name ?? null,
  weekdayNames: HINDU_WEEKDAYS,
  // The ṛtu of Table 9.2's Vedic month (not in the book).
  seasonOfMonth: (month) => vedicOfSolarMonth(month).ritu,
  native: Object.freeze({
    script: 'Devanagari',
    lang: 'sa',
    dir: 'ltr',
    numeral: deva,
    monthName: (month) => HINDU_SOLAR_MONTHS[month - 1]?.native ?? null,
    format: ({ year, month, day }) => `${deva(day)} ${HINDU_SOLAR_MONTHS[month - 1].native} ${deva(year)}`,
    source: 'month and weekday names from pp. 124–127; Devanagari digits not in the book',
  }),
  format: ({ year, month, day }) => `${day} ${HINDU_SOLAR_MONTHS[month - 1].name} ${year} K.Y.`,
});

const lunarMonthName = ({ month, leap }) => `${leap ? 'Adhika ' : ''}${HINDU_LUNAR_MONTHS[month - 1].name}`;

export const oldHinduLunar = defineCalendar({
  id: 'old-hindu-lunar',
  name: 'Old Hindu lunisolar',
  epoch: HINDU_EPOCH,
  fields: ['year', 'month', 'leap', 'day'],
  booleanFields: ['leap'],
  family: 'hindu',
  kind: 'lunisolar',
  dayStart: 'sunrise',
  yearNumbering: 'elapsed',
  era: 'K.Y.',
  source: { ...SOURCE, section: '9.3' },
  notes: 'Mean lunisolar calendar (amānta: months run new moon to new moon). A lunar month with no solar month beginning in it is leap (adhika) and shares the next month’s name. Days are numbered by the tithi current at sunrise, so a day number can be skipped.',
  supportedRange: { minFixed: -1e9, maxFixed: 1e9 },
  toFixed: fixedFromOldHinduLunar,
  fromFixed: oldHinduLunarFromFixed,
  isLeapYear: isOldHinduLunarLeapYear,
  monthName: (month) => HINDU_LUNAR_MONTHS[month - 1]?.name ?? null,
  weekdayNames: HINDU_WEEKDAYS,
  seasonOfMonth: (month) => vedicOfLunarMonth(month).ritu,
  /** Day within its fortnight, e.g. “Kṛṣṇa 4” for day 19 (p. 129). */
  dayName: ({ day }) => {
    const t = hinduLunarDayLabel(day);
    return `${t.paksha === 'śukla' ? 'Śukla' : 'Kṛṣṇa'} ${t.number}`;
  },
  native: Object.freeze({
    script: 'Devanagari',
    lang: 'sa',
    dir: 'ltr',
    numeral: deva,
    monthName: (month) => HINDU_LUNAR_MONTHS[month - 1]?.native ?? null,
    format: ({ year, month, leap, day }) => {
      const t = hinduLunarDayLabel(day);
      return `${leap ? 'अधिक ' : ''}${HINDU_LUNAR_MONTHS[month - 1].native} ${t.nativePaksha} ${deva(t.number)}, ${deva(year)}`;
    },
    source: 'month, weekday, and fortnight names from pp. 124–129; Devanagari digits and अधिक (adhika) spelling not in the book',
  }),
  format: (date) => `${date.day} ${lunarMonthName(date)} ${date.year} K.Y.`,
});
