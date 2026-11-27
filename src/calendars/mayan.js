// The Mayan and Aztec calendars (Calendrical Calculations ch. 10, pp. 137–150).
//
// - The long count is a day count from the epoch, 13.0.0.0.0 in Mayan
//   reckoning, written baktun.katun.tun.uinal.kin. It converts both ways.
// - The haab (365 days) and tzolkin (260 days) are cycles with no year count,
//   so they convert only from fixed dates; "on or before" finds occurrences.
// - The Aztec xihuitl and tonalpohualli are the same cycles with Nahuatl names
//   and their own correlation.
// Names are the Yucatec forms used by the book; `modern` gives the current
// orthography of the glyph sets, which the viewer uses for images and alt text.

import { mod, amod, quotient } from '../core/math.js';
import { fixedFromJd } from '../core/time.js';
import { mayaNumeral } from '../core/numerals.js';
import { defineCalendar } from './define.js';
import { AUGUST } from './gregorian.js';
import { fixedFromJulian } from './julian.js';

/**
 * mayan-epoch (10.1): JD 584,283, the Goodman-Martinez-Thompson correlation:
 * August 11, −3113 (Gregorian) = September 6, 3114 B.C.E. (Julian) = R.D. −1,137,142.
 */
export const MAYAN_EPOCH = fixedFromJd(584283);

/** Correlation constants (pp. 138–139 n. 4), as julian day numbers of 0.0.0.0.0. */
export const MAYAN_CORRELATIONS = Object.freeze({
  gmt: 584283, // Goodman-Martinez-Thompson, used throughout
  gmt2: 584285, // the other main contender
  spinden: 489384, // Spinden, no longer used
});

const BAKTUN = 144000;
const KATUN = 7200;
const TUN = 360;
const UINAL = 20;

export const LONG_COUNT_UNITS = Object.freeze([
  { field: 'baktun', name: 'baktun', days: BAKTUN },
  { field: 'katun', name: 'katun', days: KATUN },
  { field: 'tun', name: 'tun', days: TUN },
  { field: 'uinal', name: 'uinal', days: UINAL },
  { field: 'kin', name: 'kin', days: 1 },
].map(Object.freeze));

/** Larger units, “not relevant here” (p. 138). */
export const LONG_COUNT_HIGHER_UNITS = Object.freeze([
  { name: 'pictun', days: 2880000 },
  { name: 'calabtun', days: 57600000 },
  { name: 'kinchiltun', days: 1152000000 },
  { name: 'alautun', days: 23040000000 },
].map(Object.freeze));

/** fixed-from-mayan-long-count (10.2) */
export function fixedFromMayanLongCount({ baktun, katun, tun, uinal, kin }) {
  return MAYAN_EPOCH + baktun * BAKTUN + katun * KATUN + tun * TUN + uinal * UINAL + kin;
}

/** mayan-long-count-from-fixed (10.3) */
export function mayanLongCountFromFixed(date) {
  const longCount = date - MAYAN_EPOCH;
  const baktun = quotient(longCount, BAKTUN);
  const dayOfBaktun = mod(longCount, BAKTUN);
  const katun = quotient(dayOfBaktun, KATUN);
  const dayOfKatun = mod(dayOfBaktun, KATUN);
  const tun = quotient(dayOfKatun, TUN);
  const dayOfTun = mod(dayOfKatun, TUN);
  const uinal = quotient(dayOfTun, UINAL);
  const kin = mod(dayOfTun, UINAL);
  return { baktun, katun, tun, uinal, kin };
}

// ---------------------------------------------------------------------------
// §10.2 Haab and tzolkin

export const HAAB_MONTHS = Object.freeze([
  { name: 'Pop', modern: 'Pop', meaning: 'Mat' },
  { name: 'Uo', modern: 'Wo', meaning: 'Frog' },
  { name: 'Zip', modern: 'Sip', meaning: 'Stag' },
  { name: 'Zotz', modern: 'Sotzʼ', meaning: 'Bat' },
  { name: 'Tzec', modern: 'Sek', meaning: 'Skull' },
  { name: 'Xul', modern: 'Xul', meaning: 'End' },
  { name: 'Yaxkin', modern: 'Yaxkʼin', meaning: 'Green time' },
  { name: 'Mol', modern: 'Mol', meaning: 'Gather' },
  { name: 'Chen', modern: 'Chʼen', meaning: 'Well' },
  { name: 'Yax', modern: 'Yax', meaning: 'Green' },
  { name: 'Zac', modern: 'Sak', meaning: 'White' },
  { name: 'Ceh', modern: 'Keh', meaning: 'Deer' },
  { name: 'Mac', modern: 'Mak', meaning: 'Cover' },
  { name: 'Kankin', modern: 'Kʼankʼin', meaning: 'Yellow time' },
  { name: 'Muan', modern: 'Muwan', meaning: 'Owl' },
  { name: 'Pax', modern: 'Pax', meaning: 'Drum' },
  { name: 'Kayab', modern: 'Kʼayab', meaning: 'Turtle' },
  { name: 'Cumku', modern: 'Kumkʼu', meaning: 'Dark god' },
  { name: 'Uayeb', modern: 'Wayebʼ', meaning: 'Five unlucky days' },
].map(Object.freeze));

export const TZOLKIN_NAMES = Object.freeze([
  { name: 'Imix', modern: 'Imix', meaning: 'Alligator' },
  { name: 'Ik', modern: 'Ikʼ', meaning: 'Wind' },
  { name: 'Akbal', modern: 'Akʼbʼal', meaning: 'Night' },
  { name: 'Kan', modern: 'Kʼan', meaning: 'Iguana' },
  { name: 'Chicchan', modern: 'Chikchan', meaning: 'Serpent' },
  { name: 'Cimi', modern: 'Kimi', meaning: 'Death' },
  { name: 'Manik', modern: 'Manikʼ', meaning: 'Deer' },
  { name: 'Lamat', modern: 'Lamat', meaning: 'Rabbit' },
  { name: 'Muluc', modern: 'Muluk', meaning: 'Rain' },
  { name: 'Oc', modern: 'Ok', meaning: 'Foot' },
  { name: 'Chuen', modern: 'Chuwen', meaning: 'Monkey' },
  { name: 'Eb', modern: 'Ebʼ', meaning: 'Tooth' },
  { name: 'Ben', modern: 'Bʼen', meaning: 'Cane' },
  { name: 'Ix', modern: 'Ix', meaning: 'Jaguar' },
  { name: 'Men', modern: 'Men', meaning: 'Eagle' },
  { name: 'Cib', modern: 'Kʼibʼ', meaning: 'Owl' },
  { name: 'Caban', modern: 'Kabʼan', meaning: 'Quake' },
  { name: 'Etznab', modern: 'Etzʼnabʼ', meaning: 'Flint' },
  { name: 'Cauac', modern: 'Kawak', meaning: 'Storm' },
  { name: 'Ahau', modern: 'Ajaw', meaning: 'Lord' },
].map(Object.freeze));

/** mayan-haab-ordinal (10.4): days into the haab cycle; days count from 0. */
export const mayanHaabOrdinal = ({ month, day }) => (month - 1) * 20 + day;

/** mayan-haab-epoch (10.5): 0.0.0.0.0 fell on 8 Cumku. */
export const MAYAN_HAAB_EPOCH = MAYAN_EPOCH - mayanHaabOrdinal({ month: 18, day: 8 });

/** mayan-haab-from-fixed (10.6): { month 1–19, day 0–19 }; month 19 is the 5-day Uayeb. */
export function mayanHaabFromFixed(date) {
  const count = mod(date - MAYAN_HAAB_EPOCH, 365);
  return { month: quotient(count, 20) + 1, day: mod(count, 20) };
}

/** mayan-haab-on-or-before (10.7) */
export const mayanHaabOnOrBefore = (haab, date) =>
  date - mod(date - MAYAN_HAAB_EPOCH - mayanHaabOrdinal(haab), 365);

/** mayan-tzolkin-ordinal (10.10): position in the 260-day cycle starting at 1 Imix. */
export const mayanTzolkinOrdinal = ({ number, name }) => mod(number - 1 + 39 * (number - name), 260);

/** mayan-tzolkin-epoch (10.8): 0.0.0.0.0 fell on 4 Ahau. */
export const MAYAN_TZOLKIN_EPOCH = MAYAN_EPOCH - mayanTzolkinOrdinal({ number: 4, name: 20 });

/** mayan-tzolkin-from-fixed (10.9): { number 1–13, name 1–20 }. */
export function mayanTzolkinFromFixed(date) {
  const count = date - MAYAN_TZOLKIN_EPOCH + 1;
  return { number: amod(count, 13), name: amod(count, 20) };
}

/** mayan-tzolkin-on-or-before (10.11) */
export const mayanTzolkinOnOrBefore = (tzolkin, date) =>
  date - mod(date - MAYAN_TZOLKIN_EPOCH - mayanTzolkinOrdinal(tzolkin), 260);

/**
 * mayan-year-bearer-from-fixed (10.12): the tzolkin name (1–20) of 0 Pop of
 * the haab year containing date, or null (the book's bogus) during Uayeb.
 * Only Ik, Manik, Eb, and Caban occur.
 *
 * Corrected: as printed, x = mayan-haab-on-or-before(0 Pop, date + 364), the
 * first 0 Pop on or *after* date. That is the next year's bearer on every day
 * but 0 Pop itself, contradicting the definition (“the tzolkin day name of
 * 0 Pop, the first day of that haab year”). The +364 pattern is right in the
 * Aztec (10.23), which seeks the year's *last* day. Here we take the 0 Pop on
 * or before date.
 */
export function mayanYearBearerFromFixed(date) {
  if (mayanHaabFromFixed(date).month === 19) return null;
  const x = mayanHaabOnOrBefore({ month: 1, day: 0 }, date);
  return mayanTzolkinFromFixed(x).name;
}

/** (10.12) exactly as printed, for comparison: gives the following year's bearer except on 0 Pop. */
export function mayanYearBearerFromFixedAsPrinted(date) {
  if (mayanHaabFromFixed(date).month === 19) return null;
  return mayanTzolkinFromFixed(mayanHaabOnOrBefore({ month: 1, day: 0 }, date + 364)).name;
}

/**
 * mayan-calendar-round-on-or-before (10.13): the latest date on or before
 * `date` with the given haab and tzolkin dates, or null when the pair never
 * occurs (only 18,980 of the 94,900 combinations do).
 */
export function mayanCalendarRoundOnOrBefore(haab, tzolkin, date) {
  const haabCount = mayanHaabOrdinal(haab) + MAYAN_HAAB_EPOCH;
  const tzolkinCount = mayanTzolkinOrdinal(tzolkin) + MAYAN_TZOLKIN_EPOCH;
  const diff = tzolkinCount - haabCount;
  return mod(diff, 5) === 0 ? date - mod(date - haabCount - 365 * diff, 18980) : null;
}

/**
 * Day number 1–18,980 in the calendar round, counted from 4 Ahau 8 Cumku
 * (0.0.0.0.0). Not in the book, which leaves round arithmetic to the reader.
 */
export const mayanCalendarRoundDay = (date) => mod(date - MAYAN_EPOCH, 18980) + 1;

export const formatHaab = ({ month, day }) => `${day} ${HAAB_MONTHS[month - 1].name}`;
export const formatTzolkin = ({ number, name }) => `${number} ${TZOLKIN_NAMES[name - 1].name}`;
export const formatLongCount = (lc) => LONG_COUNT_UNITS.map((u) => lc[u.field]).join('.');

/** Mayan numerals in Unicode (U+1D2E0–U+1D2F3), 0–19. */
export const mayanNumeralChar = (n) => String.fromCodePoint(0x1d2e0 + n);

export const mayan = defineCalendar({
  id: 'mayan',
  name: 'Mayan long count',
  epoch: MAYAN_EPOCH,
  fields: ['baktun', 'katun', 'tun', 'uinal', 'kin'],
  family: 'mesoamerican',
  kind: 'long-count',
  dayStart: 'uncertain', // tzolkin perhaps at sunset, haab at sunrise (p. 138)
  yearNumbering: 'none',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 10, pages: '137–150' },
  notes: 'A count of days in units of 20 (with 18 uinal to the tun). Goodman-Martinez-Thompson correlation: 0.0.0.0.0 = August 11, −3113 (Gregorian). Shown with the tzolkin and haab dates that make up the 52-year calendar round.',
  supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
  toFixed: fixedFromMayanLongCount,
  fromFixed: mayanLongCountFromFixed,
  /** Tzolkin and haab together, e.g. “4 Ahau 3 Kankin”. */
  dayName: (lc) => {
    const rd = fixedFromMayanLongCount(lc);
    return `${formatTzolkin(mayanTzolkinFromFixed(rd))} ${formatHaab(mayanHaabFromFixed(rd))}`;
  },
  native: Object.freeze({
    script: 'Mayan numerals',
    lang: 'myn',
    dir: 'ltr',
    numeral: (n) => (Number.isInteger(n) && n >= 0 && n <= 19 ? mayanNumeralChar(n) : String(n)),
    // Each place in Unicode Mayan numerals; places beyond 19 (baktun ≥ 20) fall back to digits.
    format: (lc) => LONG_COUNT_UNITS
      .map((u) => (lc[u.field] >= 0 && lc[u.field] <= 19 ? mayanNumeralChar(lc[u.field]) : String(lc[u.field])))
      .join(' '),
    source: 'Unicode Mayan numerals; the glyph images in the viewer are from Wikimedia Commons',
  }),
  format: formatLongCount,
});

export { mayaNumeral };

// ---------------------------------------------------------------------------
// §10.3 Aztec calendars

/** aztec-correlation (10.14): the fall of Tenochtitlan, August 13, 1521 (Julian) = R.D. 555,403. */
export const AZTEC_CORRELATION = fixedFromJulian({ year: 1521, month: AUGUST, day: 13 });

export const XIHUITL_MONTHS = Object.freeze([
  { name: 'Quecholli', meaning: 'Macaw' },
  { name: 'Panquetzaliztli', meaning: 'Flag raising' },
  { name: 'Atemoztli', meaning: 'Falling water' },
  { name: 'Tititl', meaning: 'Storm' },
  { name: 'Izcalli', meaning: 'Sprout' },
  { name: 'Cuahuitleua', meaning: 'Tree rises' },
  { name: 'Tlacaxipehualiztli', meaning: 'Man flaying' },
  { name: 'Tozozontli', meaning: '1-vigil' },
  { name: 'Huei Tozoztli', meaning: '2-vigil' },
  { name: 'Toxcatl', meaning: 'Drought' },
  { name: 'Etzalcualiztli', meaning: 'Eating bean soup' },
  { name: 'Tecuilhuitontli', meaning: '1-lords feast' },
  { name: 'Huei Tecuilhuitl', meaning: '2-lords feast' },
  { name: 'Miccailhuitontli', meaning: '1-dead feast' },
  { name: 'Huei Miccailhuitl', meaning: '2-dead feast' }, // printed “Heui” on p. 146
  { name: 'Ochpaniztli', meaning: 'Road sweeping' },
  { name: 'Pachtontli', meaning: '1-moss' },
  { name: 'Huei Pachtli', meaning: '2-moss' },
  { name: 'Nemontemi', meaning: 'Full in vain' },
].map(Object.freeze));

export const TONALPOHUALLI_NAMES = Object.freeze([
  { name: 'Cipactli', meaning: 'Alligator' },
  { name: 'Ehecatl', meaning: 'Wind' },
  { name: 'Calli', meaning: 'House' },
  { name: 'Cuetzpallin', meaning: 'Iguana' },
  { name: 'Coatl', meaning: 'Serpent' },
  { name: 'Miquiztli', meaning: 'Death' },
  { name: 'Mazatl', meaning: 'Deer' },
  { name: 'Tochtli', meaning: 'Rabbit' },
  { name: 'Atl', meaning: 'Water' },
  { name: 'Itzcuintli', meaning: 'Dog' },
  { name: 'Ozomatli', meaning: 'Monkey' },
  { name: 'Malinalli', meaning: 'Grass' },
  { name: 'Acatl', meaning: 'Cane' },
  { name: 'Ocelotl', meaning: 'Jaguar' },
  { name: 'Quauhtli', meaning: 'Eagle' },
  { name: 'Cozcaquauhtli', meaning: 'Buzzard' },
  { name: 'Ollin', meaning: 'Quake' },
  { name: 'Tecpatl', meaning: 'Flint' },
  { name: 'Quiahuitl', meaning: 'Rain' },
  { name: 'Xochitl', meaning: 'Flower' },
].map(Object.freeze));

/** aztec-xihuitl-ordinal (10.15): days count 1–20, unlike the haab. */
export const aztecXihuitlOrdinal = ({ month, day }) => (month - 1) * 20 + day - 1;

/**
 * aztec-xihuitl-correlation (10.16) = R.D. 555,202. The book names the
 * correlation date “2 Xocotlhuetzi” but computes it as month 11, day 2.
 */
export const AZTEC_XIHUITL_CORRELATION = AZTEC_CORRELATION - aztecXihuitlOrdinal({ month: 11, day: 2 });

/** aztec-xihuitl-from-fixed (10.17) */
export function aztecXihuitlFromFixed(date) {
  const count = mod(date - AZTEC_XIHUITL_CORRELATION, 365);
  return { month: quotient(count, 20) + 1, day: mod(count, 20) + 1 };
}

/** aztec-xihuitl-on-or-before (10.18) */
export const aztecXihuitlOnOrBefore = (xihuitl, date) =>
  date - mod(date - AZTEC_XIHUITL_CORRELATION - aztecXihuitlOrdinal(xihuitl), 365);

/** aztec-tonalpohualli-ordinal (10.19) */
export const aztecTonalpohualliOrdinal = mayanTzolkinOrdinal;

/** aztec-tonalpohualli-correlation (10.20): 1 Coatl at the correlation = R.D. 555,299. */
export const AZTEC_TONALPOHUALLI_CORRELATION = AZTEC_CORRELATION - aztecTonalpohualliOrdinal({ number: 1, name: 5 });

/** aztec-tonalpohualli-from-fixed (10.21) */
export function aztecTonalpohualliFromFixed(date) {
  const count = date - AZTEC_TONALPOHUALLI_CORRELATION + 1;
  return { number: amod(count, 13), name: amod(count, 20) };
}

/** aztec-tonalpohualli-on-or-before (10.22) */
export const aztecTonalpohualliOnOrBefore = (tonalpohualli, date) =>
  date - mod(date - AZTEC_TONALPOHUALLI_CORRELATION - aztecTonalpohualliOrdinal(tonalpohualli), 260);

/**
 * aztec-xiuhmolpilli-from-fixed (10.23): the year's name, the tonalpohualli
 * date of its last day before the nemontemi; null during the nemontemi.
 */
export function aztecXiuhmolpilliFromFixed(date) {
  if (aztecXihuitlFromFixed(date).month === 19) return null;
  const x = aztecXihuitlOnOrBefore({ month: 18, day: 20 }, date + 364);
  return aztecTonalpohualliFromFixed(x);
}

/** aztec-xihuitl-tonalpohualli-on-or-before (10.24), or null for impossible pairs. */
export function aztecXihuitlTonalpohualliOnOrBefore(xihuitl, tonalpohualli, date) {
  const xihuitlCount = aztecXihuitlOrdinal(xihuitl) + AZTEC_XIHUITL_CORRELATION;
  const tonalpohualliCount = aztecTonalpohualliOrdinal(tonalpohualli) + AZTEC_TONALPOHUALLI_CORRELATION;
  const diff = tonalpohualliCount - xihuitlCount;
  return mod(diff, 5) === 0 ? date - mod(date - xihuitlCount - 365 * diff, 18980) : null;
}

export const formatXihuitl = ({ month, day }) => `${day} ${XIHUITL_MONTHS[month - 1].name}`;
export const formatTonalpohualli = ({ number, name }) => `${number} ${TONALPOHUALLI_NAMES[name - 1].name}`;

// ---------------------------------------------------------------------------
// Cycle calendars: label a fixed date; no inverse without a year count.

const cycle = (spec) => Object.freeze({ kind: 'cycle', ...spec });

export const CYCLES = Object.freeze({
  'mayan-tzolkin': cycle({ id: 'mayan-tzolkin', name: 'Mayan tzolkin', period: 260, fromFixed: mayanTzolkinFromFixed, onOrBefore: mayanTzolkinOnOrBefore, format: formatTzolkin }),
  'mayan-haab': cycle({ id: 'mayan-haab', name: 'Mayan haab', period: 365, fromFixed: mayanHaabFromFixed, onOrBefore: mayanHaabOnOrBefore, format: formatHaab }),
  'aztec-tonalpohualli': cycle({ id: 'aztec-tonalpohualli', name: 'Aztec tonalpohualli', period: 260, fromFixed: aztecTonalpohualliFromFixed, onOrBefore: aztecTonalpohualliOnOrBefore, format: formatTonalpohualli }),
  'aztec-xihuitl': cycle({ id: 'aztec-xihuitl', name: 'Aztec xihuitl', period: 365, fromFixed: aztecXihuitlFromFixed, onOrBefore: aztecXihuitlOnOrBefore, format: formatXihuitl }),
});
