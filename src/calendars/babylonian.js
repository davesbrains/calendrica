// The Babylonian calendar (Late Babylonian period): a lunisolar calendar
// whose months began on the evening the new crescent moon was first seen
// at Babylon, with a second Addaru (or, once in nineteen years, a second
// Ululu) added in seven years of every nineteen.
//
// The rules follow Reingold and Dershowitz, Calendrical Calculations (4th
// ed., 2018), as implemented in the open-source R package calcal (Apache 2.0):
//   - Babylon at 32.4794° N, 44.4328° E, 26 m, standard time zone +3.5 h;
//   - epoch: Nisannu 1 of Seleucid Era year 1 = R.D. −113502 (3 April 311
//     B.C.E., Julian);
//   - a month begins on the day whose preceding evening shows the crescent:
//     at sunset the moon is waxing (phase between new and first quarter), the
//     conjunction was at least 24 hours earlier, and the moon sets more than
//     48 minutes after the sun (the "moonlag" criterion);
//   - years run on the 19-year cycle of 235 months: before year y,
//     ⌊(235(y − 1) + 13) / 19⌋ months have passed; in years with
//     y mod 19 = 18 the extra month is Ululu II, otherwise Addaru II.
// The cycle was regular only from about 499 B.C.E. (without exception by
// about 380 B.C.E.); before then intercalation was decided case by case, so
// computed leap months earlier than that are a model, not the record.
// Compare Parker and Dubberstein, Babylonian Chronology 626 B.C.–A.D. 45.
//
// Moonset is not in the 3rd edition's astronomy chapter: it is found here as
// the moment the moon's observed altitude (topocentric, plus refraction and
// the moon's 16′ semi-diameter) falls through the horizon after sunset.

import { defineCalendar } from './define.js';
import { location, hr, universalFromStandard, arccosDeg, angle } from '../astronomy/basics.js';
import { sunset } from '../astronomy/sunrise.js';
import { lunarPhase, newMoonBefore, lunarPhaseAtOrBefore, MEAN_SYNODIC_MONTH, topocentricLunarAltitude, NEW, FIRST_QUARTER } from '../astronomy/moon.js';

/** babylon: the city, as in Calendrical Calculations (4th ed.). */
export const BABYLON = location(32.4794, 44.4328, 26, hr(3.5));

/** Nisannu 1, Seleucid Era 1 (3 April 311 B.C.E., Julian). */
export const BABYLONIAN_EPOCH = -113502;

/** Refraction at the horizon plus dip, for observed altitudes (as for sunrise and sunset). */
function horizonRefraction(locale) {
  const h = Math.max(0, locale.elevation);
  const capR = 6.372e6;
  return angle(0, 34, 0) + arccosDeg(capR / (capR + h)) + angle(0, 0, 19) * Math.sqrt(h);
}

/** The moon's observed altitude: topocentric, raised by refraction and its 16′ semi-diameter (upper limb). */
export const observedLunarAltitude = (t, locale) => topocentricLunarAltitude(t, locale) + horizonRefraction(locale) + angle(0, 16, 0);

/**
 * Moonset on the evening of `date` at `locale`, as a standard-time moment: the
 * first moment after sunset when the moon's upper limb drops below the
 * horizon. Returns the sunset moment itself if the moon is already down, and
 * null if it does not set within a day.
 */
export function moonsetAfterSunset(date, locale) {
  const start = sunset(date, locale);
  if (start === null) return null;
  const alt = (ts) => observedLunarAltitude(universalFromStandard(ts, locale), locale);
  if (alt(start) <= 0) return start;
  const step = hr(1) / 6;
  let lo = start;
  for (let k = 1; k <= 144; k += 1) {
    const hi = start + k * step;
    if (alt(hi) <= 0) {
      let a = lo;
      let b = hi;
      for (let i = 0; i < 24; i += 1) { const m = (a + b) / 2; if (alt(m) > 0) a = m; else b = m; }
      return (a + b) / 2;
    }
    lo = hi;
  }
  return null;
}

/** moonlag: how long after sunset the moon sets on the evening of `date` (days); a day if it does not set. */
export function moonlag(date, locale) {
  const sun = sunset(date, locale);
  const moon = moonsetAfterSunset(date, locale);
  if (sun === null) return null;
  return moon === null ? 1 : moon - sun;
}

/**
 * babylonian-criterion: is the new crescent visible at Babylon on the evening
 * before `date` (so that `date` is the first day of a month)?
 */
export function babylonianCriterion(date) {
  const set = sunset(date - 1, BABYLON);
  if (set === null) return false;
  const tee = universalFromStandard(set, BABYLON);
  const phase = lunarPhase(tee);
  if (!(phase > NEW && phase < FIRST_QUARTER)) return false;
  if (!(newMoonBefore(tee) <= tee - 1)) return false;
  return moonlag(date - 1, BABYLON) > hr(1) * (48 / 60);
}

const monthStartCache = new Map();
/** babylonian-new-month-on-or-before: the first day of the month containing `date`. */
export function babylonianNewMonthOnOrBefore(date) {
  if (monthStartCache.has(date)) return monthStartCache.get(date);
  const moon = Math.floor(lunarPhaseAtOrBefore(NEW, date));
  const age = date - moon;
  const tau = age <= 3 && !babylonianCriterion(date) ? moon - 30 : moon;
  let x = tau;
  while (!babylonianCriterion(x)) x += 1;
  monthStartCache.set(date, x);
  return x;
}

/** Months elapsed before Seleucid Era year `year` on the 19-year cycle. */
const monthsBefore = (year) => Math.floor((235 * (year - 1) + 13) / 19);
const mod = (a, b) => ((a % b) + b) % b;

/** Does year `year` have thirteen months? (seven years in every nineteen) */
export const isBabylonianLeapYear = (year) => monthsBefore(year + 1) - monthsBefore(year) === 13;
/** In years with year mod 19 = 18 the added month is Ululu II (after Ululu); otherwise Addaru II. */
export const babylonianLeapIsUlulu = (year) => mod(year, 19) === 18;

/**
 * fixed-from-babylonian. `leap` marks the added month (Addaru II, or Ululu II
 * in an Ululu year).
 */
export function fixedFromBabylonianLeap({ year, month, leap, day }) {
  const x = leap || (babylonianLeapIsUlulu(year) && month > 6);
  const elapsed = month - (x ? 0 : 1);
  const months = monthsBefore(year) + elapsed;
  const midmonth = BABYLONIAN_EPOCH + Math.round(MEAN_SYNODIC_MONTH * months) + 15;
  return babylonianNewMonthOnOrBefore(midmonth) + day - 1;
}

/** babylonian-from-fixed: { year, month, leap, day }. */
export function babylonianLeapFromFixed(date) {
  const crescent = babylonianNewMonthOnOrBefore(date);
  const months = Math.round((crescent - BABYLONIAN_EPOCH) / MEAN_SYNODIC_MONTH);
  const year = 1 + Math.floor((19 * months + 5) / 235);
  const approx = BABYLONIAN_EPOCH + Math.round(monthsBefore(year) * MEAN_SYNODIC_MONTH);
  const newYear = babylonianNewMonthOnOrBefore(approx + 15);
  const ordinal = 1 + Math.round((crescent - newYear) / 29.5);
  const special = babylonianLeapIsUlulu(year);
  const leap = special ? ordinal === 7 : ordinal === 13;
  const month = leap || (special && ordinal > 6) ? ordinal - 1 : ordinal;
  return { year, month, leap, day: date - crescent + 1 };
}

// The viewer's form: months 1–12, and 13 for the added month (Ululu II or Addaru II), so
// a date is { year, month, day } like the Hebrew calendar's Adar II.
const toLeapForm = ({ year, month, day }) => (month === 13
  ? { year, month: babylonianLeapIsUlulu(year) ? 6 : 12, leap: true, day }
  : { year, month, leap: false, day });
export const fixedFromBabylonian = (date) => fixedFromBabylonianLeap(toLeapForm(date));
export function babylonianFromFixed(rd) {
  const { year, month, leap, day } = babylonianLeapFromFixed(rd);
  return { year, month: leap ? 13 : month, day };
}

/** Month names (Akkadian, as commonly transliterated), with the Sumerian logograms of the month. */
export const BABYLONIAN_MONTHS = Object.freeze([
  { name: 'Nisannu', logogram: 'BARA₂.ZAG.GAR', sign: '\u{12048}' },
  { name: 'Ayyaru', logogram: 'GU₄.SI.SA₂', sign: '\u{1211E}' },
  { name: 'Simanu', logogram: 'SIG₄.GA', sign: '\u{122DE}' },
  { name: 'Duʾuzu', logogram: 'ŠU.NUMUN.NA', sign: '\u{122D7}' },
  { name: 'Abu', logogram: 'NE.IZI.GAR', sign: '\u{12248}' },
  { name: 'Ululu', logogram: 'KIN.dINANNA', sign: '\u{121A5}' },
  { name: 'Tašritu', logogram: 'DU₆.KU₃', sign: '\u{121EF}' },
  { name: 'Araḫsamnu', logogram: 'APIN.DU₈.A', sign: '\u{12033}' },
  { name: 'Kislimu', logogram: 'GAN.GAN.E₃', sign: '\u{120F6}' },
  { name: 'Ṭebetu', logogram: 'AB.E₃', sign: '\u{1200A}' },
  { name: 'Šabaṭu', logogram: 'ZIZ₂.A', sign: '\u{12369}' },
  { name: 'Addaru', logogram: 'ŠE.KIN.KU₅', sign: '\u{122BA}' },
].map(Object.freeze));
const ITI = '\u{1231A}'; // the month sign (UD×EŠ, read ITI)
// Numerals (UnicodeData): units DISH (1), MIN (2), NUMERIC SIGN THREE … NINE DISH (3–9); tens U (10), U U (20), U U U (30).
const UNITS = ['', '\u{12079}', '\u{1222B}', '\u{12408}', '\u{12409}', '\u{1240A}', '\u{1240B}', '\u{1240C}', '\u{1240D}', '\u{1240E}'];
const TENS = ['', '\u{1230B}', '\u{12399}', '\u{1230D}'];
/** A day number (1–39) in cuneiform: tens wedges, then units. */
export function babylonianNumeral(n) {
  if (!(n >= 1 && n <= 39)) return String(n);
  return `${TENS[Math.floor(n / 10)]}${UNITS[n % 10]}`;
}
const MIN = '\u{1222B}'; // "two"

export function babylonianMonthName(month, year) {
  if (month !== 13) return BABYLONIAN_MONTHS[month - 1].name;
  return babylonianLeapIsUlulu(year) ? 'Ululu II' : 'Addaru II';
}
/** The month in cuneiform: ITI and the first sign of the month's name (the added month with MIN, "two"). */
export function babylonianMonthCuneiform(month, year) {
  if (month !== 13) return `${ITI}${BABYLONIAN_MONTHS[month - 1].sign}`;
  return `${ITI}${babylonianLeapIsUlulu(year) ? BABYLONIAN_MONTHS[5].sign : BABYLONIAN_MONTHS[11].sign}${MIN}`;
}

/** The months of a year in order: the added month after Ululu or Addaru. */
export function babylonianMonthsInOrder(year) {
  const base = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  if (!isBabylonianLeapYear(year)) return base;
  return babylonianLeapIsUlulu(year) ? [1, 2, 3, 4, 5, 6, 13, 7, 8, 9, 10, 11, 12] : [...base, 13];
}

const structureCache = new Map();
/** The months of a year with their lengths (29 or 30 days, from the crescent). */
export function babylonianStructure(year) {
  if (structureCache.has(year)) return structureCache.get(year);
  const order = babylonianMonthsInOrder(year);
  const starts = order.map((m) => fixedFromBabylonian({ year, month: m, day: 1 }));
  starts.push(fixedFromBabylonian({ year: year + 1, month: 1, day: 1 }));
  const out = order.map((m, i) => ({ month: m, name: babylonianMonthName(m, year), native: babylonianMonthCuneiform(m, year), days: starts[i + 1] - starts[i] }));
  structureCache.set(year, out);
  return out;
}

/** The Julian years a Seleucid Era year spans, e.g. 'S.E. 1 (311/310 B.C.E.)'. */
export function seleucidYearLabel(year) {
  const y0 = year - 311; // the Julian (astronomical) year in which this year's Nisannu falls: S.E. 1 in −310 (311 B.C.E.)
  const fmt = (y) => (y <= 0 ? `${1 - y}` : `${y}`);
  const era = (y) => (y <= 0 ? 'B.C.E.' : 'C.E.');
  return y0 + 1 <= 0 ? `${fmt(y0)}/${fmt(y0 + 1)} ${era(y0)}` : y0 <= 0 ? `${fmt(y0)} B.C.E./${y0 + 1} C.E.` : `${y0}/${y0 + 1} C.E.`;
}

export const babylonian = defineCalendar({
  id: 'babylonian',
  name: 'Babylonian',
  epoch: BABYLONIAN_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'babylonian',
  kind: 'lunisolar',
  dayStart: 'sunset',
  monthTitle: (name, year) => { const y = babylonianYearName(year); return /B\.C\.E\.$/.test(y) ? `${name}, ${seleucidYearLabel(year)}` : `${name}, ${y}`; },
  monthLayout: 'sevens', // no named week: days in sevens from day 1 (the 7th, 14th, 21st and 28th kept with offerings)
  yearNumbering: 'astronomical',
  era: 'S.E.',
  source: { book: 'Calendrical Calculations, 4th ed. (via the calcal implementation); Parker and Dubberstein, Babylonian Chronology (1942)' },
  notes: 'The parent of the Hebrew calendar: the Jewish month names (Nisan, Iyyar, … Adar) and the 19-year leap cycle came from Babylon. Lunisolar, as kept in Babylon in the Late Babylonian period. Each month began at sunset on the evening the new crescent was first seen, computed here with the moonlag rule of Calendrical Calculations (the moon setting more than 48 minutes after the sun, a day or more after conjunction). Years are numbered in the Seleucid Era (S.E. 1 began 3 April 311 B.C.E.); seven years in nineteen add a second Addaru, or a second Ululu in cycle year 18 of this count. The regular 19-year cycle began about 499 B.C.E.; earlier leap months here are modelled, not attested.',
  // Months are computed back to about 3000 B.C.E. (before Babylon's First Dynasty, c. 1894 B.C.E., a projection); before 626 B.C.E. no month table survives, and before about 499 B.C.E. leap months were proclaimed, not cycled, so those are modelled.
  supportedRange: { minFixed: -1100000, maxFixed: 30000 }, // to about 3000 B.C.E.
  toFixed: fixedFromBabylonian,
  fromFixed: babylonianFromFixed,
  isLeapYear: isBabylonianLeapYear,
  daysInYear: (year) => fixedFromBabylonian({ year: year + 1, month: 1, day: 1 }) - fixedFromBabylonian({ year, month: 1, day: 1 }),
  structure: babylonianStructure,
  monthName: babylonianMonthName,
  native: Object.freeze({
    script: 'Xsux',
    lang: 'akk-Xsux',
    dir: 'ltr',
    monthName: babylonianMonthCuneiform,
    numeral: babylonianNumeral,
    format: ({ year, month, day }) => `${babylonianNumeral(day)} ${babylonianMonthCuneiform(month, year)}`,
    source: 'month logograms: ITI and the first sign of each Sumerian month name (Unicode cuneiform); the added month written with MIN, “two”, a simplification of the forms on tablets. Day numbers in cuneiform numerals: tens wedges (U) then units (DIŠ)',
  }),
  format: ({ year, month, day }) => { const name = babylonianYearName(year); return `${day} ${babylonianMonthName(month, year)}, ${/B\.C\.E\.$/.test(name) ? seleucidYearLabel(year) : `${name} (${seleucidYearLabel(year)})`}`; },
  // The viewer's year label: the king's regnal year before the Seleucid Era, then S.E.
  eraLabel: (year) => { const b = babylonianDating(year); return (b.era === 'regnal' || b.era === 'canon' || b.era === 'approximate') && b.king ? `${b.regnalYear} ${b.king}` : b.era === 'seleucid' ? `${b.se} S.E.` : `${312 - year} B.C.E.`; },
  displayYear: (year) => { const b = babylonianDating(year); return (b.era === 'regnal' || b.era === 'canon' || b.era === 'approximate') && b.king ? b.regnalYear : year >= 1 ? year : 312 - year; },
});

/** A year as Babylon wrote it: 'year 5 of Darius III', 'accession year of Nabopolassar', or 'S.E. 13'. */
export function babylonianYearName(year) {
  const b = babylonianDating(year);
  if (b.era === 'regnal') return b.regnalYear === 0 ? `accession year of ${b.king}` : `year ${b.regnalYear} of ${b.king}`;
  if (b.era === 'canon') return b.king ? `year ${b.regnalYear} of ${b.king}` : 'no king';
  if (b.era === 'approximate') return `about year ${b.regnalYear} of ${b.king}`;
  if (b.era === 'none' && year < 1) return `${312 - year} B.C.E.`;
  return `S.E. ${year}`;
}

/**
 * Kings of Babylon by regnal year, from the year headings of Parker and
 * Dubberstein's tables (1942): each king's year 1 is the Babylonian year
 * (Nisannu to Addaru) given there, as a Seleucid Era year (S.E. = 312 − the
 * B.C.E. year of its Nisannu). Babylon counted the rest of the year a king came
 * to the throne as his accession year (year 0), and year 1 from the next
 * Nisannu. Alexander III's years run on from his Macedonian accession (year 7
 * in 330/329 B.C.E.). From S.E. 1 (311/310 B.C.E.) years are counted in the
 * Seleucid Era; short and rival reigns are left out.
 */
export const BABYLONIAN_KINGS = Object.freeze([
  { name: 'Nabopolassar', first: -313 },
  { name: 'Nebuchadnezzar II', first: -292 },
  { name: 'Amel-Marduk', first: -249 },
  { name: 'Neriglissar', first: -247 },
  { name: 'Nabonidus', first: -243 },
  { name: 'Cyrus', first: -226 },
  { name: 'Cambyses', first: -217 },
  { name: 'Darius I', first: -209 },
  { name: 'Xerxes I', first: -173 },
  { name: 'Artaxerxes I', first: -152 },
  { name: 'Darius II', first: -111 },
  { name: 'Artaxerxes II', first: -92 },
  { name: 'Artaxerxes III', first: -46 },
  { name: 'Arses', first: -25 },
  { name: 'Darius III', first: -23 },
  { name: 'Alexander III', first: -24, from: -18 },
  { name: 'Philip Arrhidaeus', first: -11, from: -10 },
  { name: 'Alexander IV', first: -4, from: -3 },
].map(Object.freeze));

/**
 * The dating of Seleucid Era year `year` in Babylon: the king and regnal year
 * (for years before S.E. 1, back to Nabopolassar's accession year, S.E. −314),
 * or the Seleucid Era (and, from S.E. 65, the Arsacid Era, A.E. = S.E. − 64).
 * Returns { era: 'regnal', king, regnalYear } or { era: 'seleucid', se, ae }.
 */
export function babylonianDating(year) {
  if (year >= 1) return { era: 'seleucid', se: year, ae: year >= 65 ? year - 64 : null };
  if (year === -314) return { era: 'regnal', king: 'Nabopolassar', regnalYear: 0 };
  let king = null;
  for (const k of BABYLONIAN_KINGS) if (year >= (k.from ?? k.first)) king = k;
  if (king) return { era: 'regnal', king: king.name, regnalYear: year - king.first + 1 };
  // 747–626 B.C.E.: Ptolemy's Canon of Kings.
  let canon = null;
  for (const k of CANON_KINGS) if (year >= k.first) canon = k;
  if (canon) {
    if (canon.none) return { era: 'canon', king: null, note: 'no king (a gap in the Canon)' };
    return { era: 'canon', king: canon.name, regnalYear: year - canon.first + 1, nabonassar: year + 436 };
  }
  // Earlier: the best-known kings, at approximate dates (chronology disputed).
  const bce = 312 - year;
  const early = EARLY_KINGS.find((k) => bce <= k.from && bce >= k.to);
  if (early) return { era: 'approximate', king: early.name, regnalYear: early.from - bce + 1, span: `c. ${early.from}–${early.to} B.C.E.`, chronology: early.chronology };
  return { era: 'none' };
}

/**
 * Ptolemy's Canon of Kings, Babylonian section, 747–626 B.C.E. (as listed on
 * Wikipedia's “Canon of Kings”). The Canon counts whole Egyptian years from
 * the Era of Nabonassar (26 February 747 B.C.E.); here each Canon year is
 * matched to the Babylonian year whose Nisannu falls in the same Julian year,
 * so a regnal year may differ by one from a tablet's own count. The Canon
 * leaves out reigns of under a year, and has two gaps with no king.
 * `first`: the S.E. year of the king's year 1 (S.E. = 312 − the B.C.E. year).
 */
export const CANON_KINGS = Object.freeze([
  { name: 'Nabonassar', first: 312 - 747 },
  { name: 'Nabu-nadin-zeri', first: 312 - 733 },
  { name: 'Nabu-mukin-zeri and Tiglath-Pileser III (Pulu)', first: 312 - 731 },
  { name: 'Shalmaneser V (Ululayu)', first: 312 - 726 },
  { name: 'Marduk-apla-iddina II', first: 312 - 721 },
  { name: 'Sargon II', first: 312 - 709 },
  { name: null, none: true, first: 312 - 704 },
  { name: 'Bel-ibni', first: 312 - 702 },
  { name: 'Ashur-nadin-shumi', first: 312 - 699 },
  { name: 'Nergal-ushezib', first: 312 - 693 },
  { name: 'Mushezib-Marduk', first: 312 - 692 },
  { name: null, none: true, first: 312 - 688 },
  { name: 'Esarhaddon', first: 312 - 680 },
  { name: 'Shamash-shum-ukin', first: 312 - 667 },
  { name: 'Kandalanu', first: 312 - 647 },
].map(Object.freeze));

/**
 * Some of the best-known earlier kings, with approximate reigns (B.C.E.) as
 * Wikipedia lists them. These dates are disputed: Hammurabi's is the
 * conventional “middle chronology” (1792–1750; other chronologies put him up
 * to about a century earlier or later), and the rest follow Wikipedia's list
 * of kings of Babylon. Regnal years from them are approximate.
 */
export const EARLY_KINGS = Object.freeze([
  { name: 'Sumu-abum', from: 1894, to: 1881, chronology: 'middle chronology (approximate)' },
  { name: 'Hammurabi', from: 1792, to: 1750, chronology: 'middle chronology (approximate)' },
  { name: 'Samsu-iluna', from: 1749, to: 1712, chronology: 'middle chronology (approximate)' },
  { name: 'Samsu-ditana', from: 1625, to: 1595, chronology: 'middle chronology (approximate)' },
  { name: 'Burnaburiash II', from: 1359, to: 1333, chronology: 'approximate (Kassite dynasty)' },
  { name: 'Kurigalzu II', from: 1332, to: 1308, chronology: 'approximate (Kassite dynasty)' },
  { name: 'Kashtiliash IV', from: 1232, to: 1225, chronology: 'approximate (Kassite dynasty)' },
  { name: 'Nebuchadnezzar I', from: 1121, to: 1100, chronology: 'approximate' },
  { name: 'Nabu-apla-iddina', from: 886, to: 853, chronology: 'approximate' },
].map(Object.freeze));

/**
 * A few dated records from Babylonian astronomical diaries and tablets, with
 * the Babylonian date as written (where the source gives it) and the source.
 * `range` gives Julian-calendar bounds as fixed dates when only those are known.
 */
export const BABYLONIAN_RECORDS = Object.freeze([
  {
    date: { year: -19, month: 6, day: 13 },
    title: 'Lunar eclipse before Gaugamela',
    text: 'An astronomical diary for year 5 of Darius III records a lunar eclipse on the night of the 13th of Ululu (the evening of 20 September 331 B.C.E.), with Jupiter and Saturn noted.',
    source: 'Livius, “A contemporary account of the battle of Gaugamela” (British Museum diary)',
    url: 'https://www.livius.org/sources/content/oriental-varia/a-contemporary-account-of-the-battle-of-gaugamela/',
  },
  {
    date: { year: -19, month: 6, day: 24 },
    title: 'The battle of Gaugamela',
    text: 'The same diary, on the 24th of Ululu: the Persian troops deserted their king. Alexander defeated Darius III at Gaugamela on 1 October 331 B.C.E.',
    source: 'Livius, “A contemporary account of the battle of Gaugamela”',
    url: 'https://www.livius.org/sources/content/oriental-varia/a-contemporary-account-of-the-battle-of-gaugamela/',
  },
  {
    date: { year: -11, month: 2, day: 29 },
    title: 'The death of Alexander',
    text: 'An astronomical diary for year 14 of Alexander: “The twenty-ninth: The king died. Clouds.” The 29th of Ayyaru ran from the evening of 10 June to the evening of 11 June 323 B.C.E.',
    source: 'Livius, “A contemporary account of the death of Alexander” (British Museum diary)',
    url: 'https://www.livius.org/sources/content/oriental-varia/a-contemporary-account-of-the-death-of-alexander/',
  },
  {
    range: [-59638, -59632], // 22–28 September 164 B.C.E. (Julian), fixedFromJulian
    title: 'Halley’s comet',
    text: 'Two fragmentary Babylonian tablets, rediscovered in the British Museum in 1984, record Halley’s comet in 164 B.C.E., between about 22 and 28 September.',
    source: 'Wikipedia, “Halley’s Comet”',
    url: 'https://en.wikipedia.org/wiki/Halley%27s_Comet',
  },
].map(Object.freeze));

/** The records falling on fixed dates rd0 to rd1 (inclusive), each with its fixed date (or range). */
export function babylonianRecordsBetween(rd0, rd1) {
  return BABYLONIAN_RECORDS.map((r) => ({ ...r, rd: r.date ? fixedFromBabylonian(r.date) : r.range[0], rdEnd: r.date ? fixedFromBabylonian(r.date) : r.range[1] }))
    .filter((r) => r.rdEnd >= rd0 && r.rd <= rd1);
}
