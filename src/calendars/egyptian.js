// The ancient Egyptian calendar and the calendars that share its rule:
// 365-day years, twelve 30-day months and five epagomenal days treated as a
// short thirteenth month, no leap years (Calendrical Calculations §1.9,
// pp. 24–26). Only the epoch and the names differ between them.

import { quotient, mod } from '../core/math.js';
import { fixedFromJd } from '../core/time.js';
import { greekNumeral, armenianNumeral, persianNumeral } from '../core/numerals.js';
import { defineCalendar } from './define.js';
import { julianFromFixed } from './julian.js';

/** Use a native numeral when the system can express n; otherwise Western digits. */
const orDigits = (fn, max = 9999) => (n) => (Number.isInteger(n) && n >= 1 && n <= max ? fn(n) : String(n));

/** egyptian-epoch (1.38): JD 1,448,638 = R.D. −272,787 = Feb 26, 747 B.C.E. (Julian). */
export const EGYPTIAN_EPOCH = fixedFromJd(1448638);

/** armenian-epoch (1.41): R.D. 201,443 = July 11, 552 C.E. (Julian). */
export const ARMENIAN_EPOCH = 201443;

/** Zoroastrian epoch from Table 1.2: R.D. 230,638 = June 16, 632 C.E. (Julian). */
export const ZOROASTRIAN_EPOCH = 230638;

/** fixed-from-egyptian (1.39), generalized over the epoch. */
export function fixedFromEgyptianRule({ year, month, day }, epoch = EGYPTIAN_EPOCH) {
  return epoch + 365 * (year - 1) + 30 * (month - 1) + day - 1;
}

/** egyptian-from-fixed (1.40), generalized over the epoch. */
export function egyptianRuleFromFixed(date, epoch = EGYPTIAN_EPOCH) {
  const days = date - epoch;
  const year = quotient(days, 365) + 1;
  const month = quotient(mod(days, 365), 30) + 1;
  const day = days - 365 * (year - 1) - 30 * (month - 1) + 1;
  return { year, month, day };
}

const EPAGOMENAL_MONTH = 13;

function monthStructure(monthNames, epagomenalName) {
  return () =>
    Array.from({ length: 13 }, (_, i) => ({
      month: i + 1,
      name: i < 12 ? (monthNames?.[i] ?? `Month ${i + 1}`) : epagomenalName,
      days: i < 12 ? 30 : 5,
      epagomenal: i === 12,
    }));
}

function makeEgyptianFamily({ id, name, epoch, monthNames, epagomenalName, dayNames, epagomenalDayNames, native, source, notes, weekdayNames, extra = {} }) {
  const months = monthStructure(monthNames, epagomenalName);
  const monthName = (month) => months()[month - 1]?.name ?? null;
  const dayName = dayNames || epagomenalDayNames
    ? ({ month, day }) => (month === EPAGOMENAL_MONTH ? epagomenalDayNames?.[day - 1] : dayNames?.[day - 1]) ?? null
    : undefined;
  // Calendars that name every day of the month show the name in the grid.
  const dayLabel = dayName ? (date) => ({ main: String(date.day), sub: dayName(date), event: null }) : undefined;

  return defineCalendar({
    id,
    name,
    epoch,
    fields: ['year', 'month', 'day'],
    family: 'egyptian',
    kind: 'solar-fixed',
    dayStart: 'dawn',
    source,
    notes,
    // Pure integer arithmetic: exact for any safe-integer R.D. Historical use
    // is a separate question (Egyptian: until the 3rd century C.E.).
    supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
    toFixed: (date) => fixedFromEgyptianRule(date, epoch),
    fromFixed: (date) => egyptianRuleFromFixed(date, epoch),
    structure: months,
    daysInYear: () => 365,
    monthName,
    native,
    ...(weekdayNames ? { weekdayNames } : {}),
    ...extra,
    ...(dayName ? { dayName, dayLabel } : {}),
    format: (date) => {
      const label = dayName?.(date);
      const year = id === 'egyptian' && date.year < 1 ? bceSpan(date.year) : date.year;
      return `${date.day} ${monthName(date.month)} ${year}${label ? ` (${label})` : ''}`;
    },
  });
}

const SOURCE = { book: 'Calendrical Calculations, 3rd ed.', section: '1.9', pages: '24–26' };

export const EGYPTIAN_MONTH_NAMES = Object.freeze([
  'Thoth', 'Phaophi', 'Athyr', 'Choiak', 'Tybi', 'Mechir',
  'Phamenoth', 'Pharmuthi', 'Pachon', 'Payni', 'Epiphi', 'Mesori',
]);

export const ARMENIAN_MONTH_NAMES = Object.freeze([
  'Nawasardi', 'Hoṙi', 'Sahmi', 'Trē', 'K‘aloch', 'Arach',
  'Mehekani', 'Areg', 'Ahekani', 'Mareri', 'Margach', 'Hrotich',
]);

export const ZOROASTRIAN_DAY_NAMES = Object.freeze([
  'Hormuz', 'Bahman', 'Ordībehesht', 'Shahrīvar', 'Esfandārmud', 'Xordād',
  'Mordād', 'Diy be Āzar', 'Āzar', 'Ābān', 'Xor', 'Māh',
  'Tīr', 'Goosh', 'Diy be Mehr', 'Mehr', 'Sorūsh', 'Rashn',
  'Farvardīn', 'Bahrām', 'Rām', 'Bād', 'Diy be Dīn', 'Dīn',
  'Ard', 'Ashtād', 'Asmān', 'Zāmyād', 'Māresfand', 'Anīrān',
]);

export const ZOROASTRIAN_EPAGOMENAL_DAY_NAMES = Object.freeze([
  'Ahnad', 'Ashnad', 'Esfandārmud', 'Axshatar', 'Behesht',
]);

// Persian script for the day names, as printed on p. 26.
export const ZOROASTRIAN_DAY_NAMES_NATIVE = Object.freeze([
  'هرمز', 'بهمن', 'اردیبهشت', 'شهریور', 'اسفندارمذ', 'خرداذ',
  'مرداذ', 'دی باذر', 'آذر', 'آبان', 'خور', 'ماه',
  'تیر', 'گوش', 'دی بمهر', 'مهر', 'سروش', 'رشن',
  'فروردین', 'بهرام', 'رام', 'باد', 'دی بدین', 'دین',
  'ارد', 'اشتاذ', 'اسمان', 'زامیاد', 'مارسفند', 'انیران',
]);

export const ZOROASTRIAN_EPAGOMENAL_DAY_NAMES_NATIVE = Object.freeze([
  'اهند', 'اشند', 'اسفندارمذ', 'اخشتر', 'بهشت',
]);

// Not in the transcribed pages: the twelve months share names with days of
// the month above (Farvardīn day 19, Ordībehesht 3, Xordād 6, Tīr 13, Mordād 7,
// Shahrīvar 4, Mehr 16, Ābān 10, Āzar 9, Diy as in days 8/15/23, Bahman 2,
// Esfandārmud 5), spelled as on p. 26. The epagomenae are the Andargāh.
export const ZOROASTRIAN_MONTH_NAMES = Object.freeze([
  'Farvardīn', 'Ordībehesht', 'Xordād', 'Tīr', 'Mordād', 'Shahrīvar',
  'Mehr', 'Ābān', 'Āzar', 'Diy', 'Bahman', 'Esfandārmud',
]);
export const ZOROASTRIAN_MONTH_NAMES_NATIVE = Object.freeze([
  'فروردین', 'اردیبهشت', 'خرداذ', 'تیر', 'مرداذ', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفندارمذ',
]);

// Not in the transcribed pages: Ptolemy, who used this calendar, wrote the
// month names in Greek. Standard Greek spellings.
export const EGYPTIAN_MONTH_NAMES_NATIVE = Object.freeze([
  'Θώθ', 'Φαωφί', 'Ἀθύρ', 'Χοιάκ', 'Τυβί', 'Μεχείρ',
  'Φαμενώθ', 'Φαρμουθί', 'Παχών', 'Παϋνί', 'Ἐπιφί', 'Μεσορή', 'Ἐπαγόμεναι',
]);

// Not in the transcribed pages: classical Armenian spellings of the month
// names transliterated on p. 26, and of the epagomenae (aweleach).
export const ARMENIAN_MONTH_NAMES_NATIVE = Object.freeze([
  'Նաւասարդ', 'Հոռի', 'Սահմի', 'Տրէ', 'Քաղոց', 'Արաց',
  'Մեհեկան', 'Արեգ', 'Ահեկան', 'Մարերի', 'Մարգաց', 'Հրոտից', 'Աւելեաց',
]);

const greek = orDigits(greekNumeral);
const armenianDigits = orDigits(armenianNumeral);

/**
 * A calendar's original-script rendering. `source` says where the names
 * come from when it is not the book.
 */
function nativeScript({ script, lang, dir = 'ltr', monthNames, format, numeral, source }) {
  return Object.freeze({
    script,
    lang,
    dir,
    source,
    numeral,
    monthName: (month) => monthNames[month - 1] ?? null,
    format,
  });
}

/**
 * Armenian weekday names (Sunday first), as used by the Armenian Church.
 * Not in the book. The Egyptian and Zoroastrian calendars had no seven-day
 * week: Egypt counted decades of ten days, and the Zoroastrian calendar
 * names every day of the month instead.
 */
export const ARMENIAN_WEEKDAYS = Object.freeze([
  { name: 'Kiraki', meaning: 'the Lord’s day', native: 'Կիրակի' },
  { name: 'Yerkushabti', meaning: 'second day after the sabbath', native: 'Երկուշաբթի' },
  { name: 'Yerekshabti', meaning: 'third day', native: 'Երեքշաբթի' },
  { name: 'Chorekshabti', meaning: 'fourth day', native: 'Չորեքշաբթի' },
  { name: 'Hingshabti', meaning: 'fifth day', native: 'Հինգշաբթի' },
  { name: 'Urbat', meaning: 'preparation (Friday)', native: 'Ուրբաթ' },
  { name: 'Shabat', meaning: 'the sabbath', native: 'Շաբաթ' },
].map(Object.freeze));

// ---------------------------------------------------------------------------
// The Egyptian civil year as the Egyptians wrote it (not in the book; after
// standard Egyptological usage). Twelve months in three seasons of four,
// numbered within the season (“IV Peret 13”), each month in three decades
// of ten days, then the five epagomenal days, Ḥryw Rnpt “those upon the
// year”, the birthdays of Osiris, Horus, Set, Isis and Nephthys.
//
// Hieroglyphs are Unicode signs named by their Gardiner codes. Each sign
// group has an `id` so a viewer can substitute images.

const sign = (id, gardiner, text, gloss) => Object.freeze({ id, gardiner: Object.freeze(gardiner), text, gloss });

export const EGYPTIAN_SEASONS = Object.freeze([
  Object.freeze({ name: 'Akhet', translit: 'Ꜣḫt', english: 'inundation', glyph: sign('season-akhet', ['M8', 'Aa1', 'X1', 'N5'], '𓆷𓐍𓏏𓇳', 'Akhet') }),
  Object.freeze({ name: 'Peret', translit: 'Prt', english: 'emergence (growing)', glyph: sign('season-peret', ['O1', 'D21', 'X1', 'N5'], '𓉐𓂋𓏏𓇳', 'Peret') }),
  Object.freeze({ name: 'Shemu', translit: 'Šmw', english: 'harvest (low water)', glyph: sign('season-shemu', ['N37', 'N35A', 'N5'], '𓈙𓈗𓇳', 'Shemu') }),
]);

/** The epagomenal days, in order: birthdays of the five children of Geb and Nut. */
export const EGYPTIAN_EPAGOMENAL_GODS = Object.freeze(['Osiris', 'Horus', 'Set', 'Isis', 'Nephthys']);

export const EGYPTIAN_DECADES = Object.freeze(['first', 'middle', 'last']);

/** Signs used in dates: ꜣbd “month” (crescent and star) and sw “day” (sun). */
export const EGYPTIAN_DATE_SIGNS = Object.freeze({
  month: sign('month', ['N11', 'N14'], '𓇹𓇼', 'ꜣbd, month'),
  day: sign('day', ['N5'], '𓇳', 'sw, day'),
});

const UNIT_STROKES = ['', '𓏺', '𓏻', '𓏼', '𓏽', '𓏾', '𓏿', '𓐀', '𓐁', '𓐂']; // Z15, Z15A–Z15H
const UNIT_CODES = ['', 'Z15', 'Z15A', 'Z15B', 'Z15C', 'Z15D', 'Z15E', 'Z15F', 'Z15G', 'Z15H'];

/** Hieroglyphic numeral signs for 1–99: hobbles (V20) for tens, then strokes. */
export function hieroglyphicNumeral(n) {
  const tens = Math.floor(n / 10);
  const units = n % 10;
  const out = [];
  for (let i = 0; i < tens; i += 1) out.push(sign('num-10', ['V20'], '𓎆', '10'));
  if (units) out.push(sign(`num-${units}`, [UNIT_CODES[units]], UNIT_STROKES[units], String(units)));
  return out;
}

const ROMAN = ['I', 'II', 'III', 'IV'];

/** Season, month within season (1–4), and decade of an Egyptian-rule date; null season for the epagomenal days. */
export function egyptianSeasonOf({ month, day }) {
  if (month === EPAGOMENAL_MONTH) return { season: null, monthInSeason: null, decade: null, god: EGYPTIAN_EPAGOMENAL_GODS[day - 1] ?? null };
  return {
    season: EGYPTIAN_SEASONS[Math.floor((month - 1) / 4)],
    monthInSeason: ((month - 1) % 4) + 1,
    decade: EGYPTIAN_DECADES[Math.min(2, Math.floor((day - 1) / 10))],
    god: null,
  };
}

/** The scribe's form of the date: “IV Peret 13”, or “epagomenal day 1 (birth of Osiris)”. */
export function egyptianScribalDate(date) {
  const s = egyptianSeasonOf(date);
  if (!s.season) return `Epagomenal day ${date.day}${s.god ? ` (birth of ${s.god})` : ''}`;
  return `${ROMAN[s.monthInSeason - 1]} ${s.season.name} ${date.day}`;
}

/**
 * The date in hieroglyphs as sign groups, in reading order: ꜣbd + month
 * numeral + season, then sw + day numeral. Null for the epagomenal days,
 * which were not written in this form.
 */
export function egyptianHieroglyphicDate(date) {
  const s = egyptianSeasonOf(date);
  if (!s.season) return null;
  return [
    EGYPTIAN_DATE_SIGNS.month, ...hieroglyphicNumeral(s.monthInSeason), s.season.glyph,
    EGYPTIAN_DATE_SIGNS.day, ...hieroglyphicNumeral(date.day),
  ];
}

// Quadrats: signs grouped into blocks as scribes wrote them, flat signs
// stacked, numerals in compact clusters. A block is a tree of { h: [...] }
// (side by side) and { v: [...] } (top to bottom) over single signs, given
// as a character or { c, k } where k scales the sign relative to the font's
// drawing (the font draws most signs a full em wide; scribes drew small
// signs small). A renderer scales each block to fit a square. The groupings follow common
// writings of these words; scribes varied them.

const STROKE = { c: '𓏺', k: 0.5 }; // Z15
const HOBBLE = { c: '𓎆', k: 0.6 }; // V20
const small = (c, k = 0.45) => ({ c, k });

/** Strokes in rows, as units were grouped: 4 = 2 over 2, 7 = 4 over 3, 9 = 3 rows of 3. */
const UNIT_ROWS = [[], [1], [2], [3], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [3, 3, 3]];
const row = (n, sign) => (n === 1 ? sign : { h: Array(n).fill(sign) });

/** A numeral 1–99 as one block: hobbles for the tens beside stacked rows of strokes. */
export function numeralQuadrat(n) {
  const tens = Math.floor(n / 10);
  const units = n % 10;
  const unitBlock = units ? (UNIT_ROWS[units].length === 1 ? row(units, STROKE) : { v: UNIT_ROWS[units].map((k) => row(k, STROKE)) }) : null;
  const tenBlock = tens ? (tens <= 4 ? row(tens, HOBBLE) : { v: [row(Math.ceil(tens / 2), HOBBLE), row(Math.floor(tens / 2), HOBBLE)] }) : null;
  if (tenBlock && unitBlock) return { h: [tenBlock, unitBlock] };
  return tenBlock ?? unitBlock;
}

const SEASON_QUADRATS = {
  Akhet: { v: ['𓆷', { h: [small('𓐍'), small('𓏏', 0.6), small('𓇳')] }] }, // M8 over Aa1 X1 N5
  Peret: { h: [{ v: ['𓉐', small('𓂋', 0.8), small('𓏏', 0.6)] }, small('𓇳')] }, // O1 over D21 over X1, then N5
  Shemu: { h: [{ v: ['𓈙', small('𓈗', 0.7)] }, small('𓇳')] }, // N37 over N35A, then N5
};

/**
 * The date as quadrats in reading order: ꜣbd (crescent over star) with the
 * month numeral, the season, then sw (sun) with the day numeral. Each is
 * { id, gloss, gardiner, tree }. Empty for the epagomenal days.
 */
export function egyptianQuadrats(date) {
  const s = egyptianSeasonOf(date);
  if (!s.season) return [];
  return [
    { id: 'month', gloss: 'ꜣbd, month', gardiner: ['N11', 'N14'], tree: { v: ['𓇹', small('𓇼', 0.5)] } },
    { id: 'month-number', gloss: `${s.monthInSeason}`, gardiner: ['Z15'], tree: numeralQuadrat(s.monthInSeason) },
    { id: `season-${s.season.name.toLowerCase()}`, gloss: `${s.season.name} (${s.season.translit}), ${s.season.english}`, gardiner: s.season.glyph.gardiner, tree: SEASON_QUADRATS[s.season.name] },
    { id: 'day', gloss: 'sw, day', gardiner: ['N5'], tree: '𓇳' },
    { id: 'day-number', gloss: `${date.day}`, gardiner: date.day >= 10 ? ['V20', 'Z15'] : ['Z15'], tree: numeralQuadrat(date.day) },
  ];
}

/** Season of a month for the wheel; month 13 is the epagomenal days. */
export const egyptianSeasonOfMonth = (month) => (month === EPAGOMENAL_MONTH
  ? { name: 'Ḥryw Rnpt', english: 'epagomenal days' }
  : (({ name, english, translit }) => ({ name, english, translit }))(EGYPTIAN_SEASONS[Math.floor((month - 1) / 4)]));

export const egyptian = makeEgyptianFamily({
  id: 'egyptian',
  name: 'Egyptian (Nabonassar era)',
  epoch: EGYPTIAN_EPOCH,
  monthNames: EGYPTIAN_MONTH_NAMES,
  epagomenalName: 'Epagomenae',
  native: nativeScript({
    script: 'Greek',
    lang: 'grc',
    numeral: greek,
    monthNames: EGYPTIAN_MONTH_NAMES_NATIVE,
    format: ({ year, month, day }) => `${greek(day)} ${EGYPTIAN_MONTH_NAMES_NATIVE[month - 1]} ${greek(year)}`,
    source: 'Greek month names and alphabetic numerals as used by Ptolemy; not in the book',
  }),
  source: SOURCE,
  notes: 'Ptolemy’s Nabonassar era. Thirteenth month is the five epagomenal days, the birthdays of Osiris, Horus, Set, Isis and Nephthys. Egyptians themselves numbered the months within three seasons (Akhet, Peret, Shemu) and wrote dates by regnal year, not by this era.',
  epagomenalDayNames: EGYPTIAN_EPAGOMENAL_GODS.map((god) => `Birth of ${god}`),
  extra: {
    seasonOfMonth: egyptianSeasonOfMonth,
    scribalDate: egyptianScribalDate,
    hieroglyphicDate: egyptianHieroglyphicDate,
    hieroglyphicQuadrats: egyptianQuadrats,
    // Year labels: the reigning pharaoh's year where known, else the Nabonassar year (B.C.E. before it began).
    eraLabel: (year) => { const d = egyptianDating(year); return d && !d.dynasty ? `${d.approx ? 'c. ' : ''}${d.regnalYear} ${d.ruler}` : year >= 1 ? `${year} Nabonassar` : bceSpan(year); },
    monthTitle: (name, year) => { const d = egyptianDating(year); return d && !d.dynasty ? `${name}, ${d.approx ? 'about ' : ''}year ${d.regnalYear} of ${d.ruler}` : d ? `${name}, under ${d.ruler}` : `${name}, ${year >= 1 ? `Nabonassar ${year}` : bceSpan(year)}`; },
    displayYear: (year) => { const d = egyptianDating(year); return d && !d.dynasty ? d.regnalYear : year >= 1 ? year : egyptianYearBCE(year); },
    decadeOf: (date) => egyptianSeasonOf(date).decade,
  },
});

export const armenian = makeEgyptianFamily({
  id: 'armenian',
  name: 'Armenian',
  epoch: ARMENIAN_EPOCH,
  monthNames: ARMENIAN_MONTH_NAMES,
  epagomenalName: 'Aweleach',
  weekdayNames: ARMENIAN_WEEKDAYS,
  native: nativeScript({
    script: 'Armenian',
    lang: 'hy',
    numeral: armenianDigits,
    monthNames: ARMENIAN_MONTH_NAMES_NATIVE,
    format: ({ year, month, day }) => `${armenianDigits(day)} ${ARMENIAN_MONTH_NAMES_NATIVE[month - 1]} ${armenianDigits(year)}`,
    source: 'classical Armenian month names and alphabetic numerals; not in the book',
  }),
  source: SOURCE,
  notes: 'Identical rules to the Egyptian calendar with a different epoch (1.41–1.43).',
});

export const zoroastrian = makeEgyptianFamily({
  id: 'zoroastrian',
  name: 'Zoroastrian',
  epoch: ZOROASTRIAN_EPOCH,
  monthNames: ZOROASTRIAN_MONTH_NAMES, // not in the transcribed pages; see above
  epagomenalName: 'Andargāh',
  dayNames: ZOROASTRIAN_DAY_NAMES,
  epagomenalDayNames: ZOROASTRIAN_EPAGOMENAL_DAY_NAMES,
  native: nativeScript({
    script: 'Persian',
    lang: 'fa',
    numeral: persianNumeral,
    dir: 'rtl',
    monthNames: [...ZOROASTRIAN_MONTH_NAMES_NATIVE, 'اندرگاه'],
    format: ({ year, month, day }) => {
      const dayName = month === 13
        ? ZOROASTRIAN_EPAGOMENAL_DAY_NAMES_NATIVE[day - 1]
        : ZOROASTRIAN_DAY_NAMES_NATIVE[day - 1];
      const monthName = month === 13 ? 'اندرگاه' : `ماه ${ZOROASTRIAN_MONTH_NAMES_NATIVE[month - 1]}`;
      return `روز ${dayName}، ${monthName} ${persianNumeral(year)}`;
    },
    source: 'day names from p. 26; month names (the matching day names) and Persian digits not in the book',
  }),
  source: { ...SOURCE, epoch: 'Table 1.2, p. 15' },
  notes: 'Egyptian structure with the Table 1.2 epoch. Each day of the month had its own Persian name; the months bear twelve of those names.',
});

/** armenian-from-fixed via the book's epoch-shift formulation (1.42–1.43). */
export const fixedFromArmenian = (date) =>
  ARMENIAN_EPOCH + fixedFromEgyptianRule(date) - EGYPTIAN_EPOCH;
export const armenianFromFixed = (date) =>
  egyptianRuleFromFixed(date + EGYPTIAN_EPOCH - ARMENIAN_EPOCH);

// ---------------------------------------------------------------------------
// Pharaohs and rulers of Egypt, for dating by regnal year as the Egyptians
// did. Years are Egyptian civil years of the Nabonassar era (the calendar's
// own year numbers): year n began on 1 Thoth in about (748 − n) B.C.E.
//
// - From 538 B.C.E. (the Persian kings) to 160 C.E., Ptolemy's Canon of Kings
//   (as listed on Wikipedia's “Canon of Kings”), which counts these same
//   Egyptian years: each ruler's first year is the Egyptian year after the one
//   in which the predecessor died (reigns under a year are left out).
// - 664–526 B.C.E., the Saite (26th) Dynasty, and the independent 28th–30th
//   Dynasties (404–343 B.C.E.; the Nectanebos by name), from Wikipedia's
//   dynasty articles and infoboxes; years here are counted by civil year from
//   each reign's start, so a monument's own count may differ by one.
// - Earlier, well-known pharaohs back to Djoser (c. 2686 B.C.E.) at
//   approximate dates (Wikipedia; the New Kingdom after Dodson and Hilton);
//   Egyptian chronology before 664 B.C.E. is uncertain by years to decades,
//   and before about 2000 B.C.E. by up to a century.
// The Nabonassar-era year whose 1 Thoth falls in that B.C.E. year (the wandering year drifts a day every four years against the Julian).
function ne(bce) {
  let y = 748 - bce;
  const thothBCE = (n) => -julianFromFixed(fixedFromEgyptianRule({ year: n, month: 1, day: 1 })).year;
  while (thothBCE(y) > bce) y += 1;
  while (thothBCE(y) < bce) y -= 1;
  return y;
}
const neAD = (ce) => 747 + ce;

export const EGYPTIAN_RULERS = Object.freeze([
  // Old and Middle Kingdoms (approximate; each pharaoh's Wikipedia infobox, first range given)
  { name: 'Djoser', first: ne(2686), last: ne(2648), approx: true },
  { name: 'Khafre', first: ne(2558), last: ne(2533), approx: true },
  { name: 'Menkaure', first: ne(2532), last: ne(2503), approx: true },
  { name: 'Pepi II', first: ne(2284), last: ne(2247), approx: true },
  { name: 'Mentuhotep II', first: ne(2060), last: ne(2009), approx: true },
  { name: 'Senusret I', first: ne(1962), last: ne(1926), approx: true },
  { name: 'Senusret III', first: ne(1878), last: ne(1839), approx: true },
  // New Kingdom (approximate)
  { name: 'Ahmose I', first: ne(1550), last: ne(1525), approx: true },
  { name: 'Hatshepsut (with Thutmose III)', first: ne(1479), last: ne(1458), approx: true, from: ne(1479) },
  { name: 'Thutmose III', first: ne(1479), last: ne(1425), approx: true, from: ne(1457) },
  { name: 'Amenhotep III', first: ne(1391), last: ne(1353), approx: true },
  { name: 'Akhenaten', first: ne(1353), last: ne(1336), approx: true },
  { name: 'Tutankhamun', first: ne(1332), last: ne(1323), approx: true },
  { name: 'Seti I', first: ne(1290), last: ne(1279), approx: true },
  { name: 'Ramesses II', first: ne(1279), last: ne(1213), approx: true },
  { name: 'Merneptah', first: ne(1213), last: ne(1203), approx: true },
  { name: 'Ramesses III', first: ne(1185), last: ne(1154), approx: true },
  { name: 'Shoshenq I', first: ne(943), last: ne(922), approx: true },
  { name: 'Taharqa', first: ne(690), last: ne(665), approx: true },
  // Saite (26th) Dynasty
  { name: 'Psamtik I', first: ne(664), last: ne(611) },
  { name: 'Necho II', first: ne(610), last: ne(596) },
  { name: 'Psamtik II', first: ne(595), last: ne(590) },
  { name: 'Apries', first: ne(589), last: ne(571) },
  { name: 'Amasis II', first: ne(570), last: ne(527) },
  { name: 'Psamtik III', first: ne(526), last: ne(526) },
  // Persian (27th) Dynasty, Ptolemy's Canon (Cambyses' years counted from his Persian accession, 529)
  { name: 'Cambyses', first: ne(529), last: ne(522), from: ne(525) },
  { name: 'Darius I', first: ne(521), last: ne(486) },
  { name: 'Xerxes I', first: ne(485), last: ne(465) },
  { name: 'Artaxerxes I', first: ne(464), last: ne(424) },
  { name: 'Darius II', first: ne(423), last: ne(405) },
  // Independent again (by dynasty)
  { name: 'the 28th Dynasty (Amyrtaeus)', first: ne(404), last: ne(399), dynasty: true },
  { name: 'the 29th Dynasty', first: ne(398), last: ne(381), dynasty: true },
  { name: 'the 30th Dynasty', first: ne(380), last: ne(344), dynasty: true },
  { name: 'Nectanebo I', first: ne(379), last: ne(361) },
  { name: 'Nectanebo II', first: ne(358), last: ne(344) },
  // Persian again (31st Dynasty), Canon years
  { name: 'Artaxerxes III', first: ne(358), last: ne(338), from: ne(343) },
  { name: 'Arses', first: ne(337), last: ne(336) },
  { name: 'Darius III', first: ne(335), last: ne(332) },
  // Macedonian kings and the Ptolemies (Canon)
  { name: 'Alexander the Great', first: ne(331), last: ne(324) },
  { name: 'Philip III Arrhidaeus', first: ne(323), last: ne(317) },
  { name: 'Alexander IV', first: ne(316), last: ne(305) },
  { name: 'Ptolemy I Soter', first: ne(304), last: ne(285) },
  { name: 'Ptolemy II Philadelphus', first: ne(284), last: ne(247) },
  { name: 'Ptolemy III Euergetes', first: ne(246), last: ne(222) },
  { name: 'Ptolemy IV Philopator', first: ne(221), last: ne(205) },
  { name: 'Ptolemy V Epiphanes', first: ne(204), last: ne(181) },
  { name: 'Ptolemy VI Philometor', first: ne(180), last: ne(146) },
  { name: 'Ptolemy VIII Euergetes II', first: ne(145), last: ne(117) },
  { name: 'Ptolemy IX Soter II', first: ne(116), last: ne(81) },
  { name: 'Ptolemy XII Neos Dionysos', first: ne(80), last: ne(52) },
  { name: 'Cleopatra VII', first: ne(51), last: ne(30) },
  // Roman emperors (Canon)
  { name: 'Augustus', first: ne(29), last: neAD(14) },
  { name: 'Tiberius', first: neAD(15), last: neAD(36) },
  { name: 'Gaius (Caligula)', first: neAD(37), last: neAD(40) },
  { name: 'Claudius', first: neAD(41), last: neAD(54) },
  { name: 'Nero', first: neAD(55), last: neAD(68) },
  { name: 'Vespasian', first: neAD(69), last: neAD(78) },
  { name: 'Titus', first: neAD(79), last: neAD(81) },
  { name: 'Domitian', first: neAD(82), last: neAD(96) },
  { name: 'Nerva', first: neAD(97), last: neAD(97) },
  { name: 'Trajan', first: neAD(98), last: neAD(116) },
  { name: 'Hadrian', first: neAD(117), last: neAD(137) },
  { name: 'Antoninus Pius', first: neAD(138), last: neAD(160) },
].map(Object.freeze));

/**
 * The ruler of Egypt in Egyptian year `year` (Nabonassar era): { ruler,
 * regnalYear, approx, dynasty, source } or null when none is listed here.
 */
export function egyptianDating(year) {
  let hit = null;
  for (const r of EGYPTIAN_RULERS) if (year >= (r.from ?? r.first) && year <= r.last) hit = r;
  if (!hit) return null;
  return {
    ruler: hit.name,
    regnalYear: hit.dynasty ? null : year - hit.first + 1,
    approx: Boolean(hit.approx),
    dynasty: Boolean(hit.dynasty),
    source: hit.approx ? 'approximate dates (Wikipedia)' : year >= ne(538) && !hit.dynasty ? 'Ptolemy’s Canon of Kings' : 'Wikipedia’s dynasty tables',
  };
}

/** The date as an Egyptian scribe wrote it, with the regnal year where known: “Year 5 of Ramesses II, III Peret 10”. */
export function egyptianRegnalDate(date) {
  const d = egyptianDating(date.year);
  const scribal = egyptianScribalDate(date);
  if (!d) return scribal;
  if (d.dynasty) return `${scribal}, under ${d.ruler}`;
  return `${d.approx ? 'About year' : 'Year'} ${d.regnalYear} of ${d.ruler}, ${scribal}`;
}

/** The Julian B.C.E. year in which 1 Thoth of Egyptian (Nabonassar-era) year `year` fell (for years before 748 C.E.). */
export const egyptianYearBCE = (year) => -julianFromFixed(fixedFromEgyptianRule({ year, month: 1, day: 1 })).year;
/** “2602/2601 B.C.E.”: the two Julian years an Egyptian year spans. */
const bceSpan = (year) => { const b = egyptianYearBCE(year); return `${b}/${b - 1} B.C.E.`; };

/** The civil calendar's own history: in use from the Old Kingdom (probably by Shepseskaf, c. 2510 B.C.E.; certainly by Neferirkare, mid-25th century). */
export function egyptianCalendarInUse(year) {
  const bce = egyptianYearBCE(year);
  if (bce > 2510) return 'before the earliest evidence of the 365-day calendar (probably Shepseskaf, c. 2510 B.C.E.); dates here are projected back';
  if (bce > 2450) return 'the 365-day calendar’s earliest period (probable under Shepseskaf, certain by Neferirkare, mid-25th century B.C.E.)';
  return null;
}
