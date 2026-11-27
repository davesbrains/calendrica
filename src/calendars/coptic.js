// The Coptic and Ethiopic calendars (Calendrical Calculations ch. 4, pp. 73–77).
//
// Twelve 30-day months and a 13th "small month" of 5 days, 6 in leap years.
// A year is leap when year mod 4 = 3 (c = 4, l = 1, Δ = 1). The Ethiopic
// calendar is identical except for epoch and names. Days begin at sunset;
// as everywhere in the package, a fixed date is the civil day containing
// that calendar day's noon (Figure 1.1).

import { mod, quotient } from '../core/math.js';
import { listRange } from '../core/search.js';
import { copticNumeral, geezNumeral } from '../core/numerals.js';
import { defineCalendar } from './define.js';
import { AUGUST, gregorianNewYear, gregorianYearRange } from './gregorian.js';
import { fixedFromJulian } from './julian.js';

/** coptic-epoch (4.1): August 29, 284 C.E. (Julian) = R.D. 103,605. */
export const COPTIC_EPOCH = fixedFromJulian({ year: 284, month: AUGUST, day: 29 });

/** ethiopic-epoch (4.5): August 29, 8 C.E. (Julian) = R.D. 2,796. */
export const ETHIOPIC_EPOCH = fixedFromJulian({ year: 8, month: AUGUST, day: 29 });

/** coptic-leap-year? (4.2). Also the Ethiopic rule. */
export const isCopticLeapYear = (cYear) => mod(cYear, 4) === 3;

/** fixed-from-coptic (4.3) */
export function fixedFromCoptic({ year, month, day }) {
  return COPTIC_EPOCH - 1 + 365 * (year - 1) + quotient(year, 4) + 30 * (month - 1) + day;
}

/** coptic-from-fixed (4.4) */
export function copticFromFixed(date) {
  const year = quotient(4 * (date - COPTIC_EPOCH) + 1463, 1461);
  const month = 1 + quotient(date - fixedFromCoptic({ year, month: 1, day: 1 }), 30);
  const day = date + 1 - fixedFromCoptic({ year, month, day: 1 });
  return { year, month, day };
}

/** fixed-from-ethiopic (4.6) */
export const fixedFromEthiopic = (date) => ETHIOPIC_EPOCH + fixedFromCoptic(date) - COPTIC_EPOCH;

/** ethiopic-from-fixed (4.7) */
export const ethiopicFromFixed = (date) => copticFromFixed(date + COPTIC_EPOCH - ETHIOPIC_EPOCH);

// ---------------------------------------------------------------------------
// Names (pp. 73–75)

export const COPTIC_MONTHS = Object.freeze([
  { name: 'Thoout', native: 'Ⲑⲟⲟⲩⲧ' },
  { name: 'Paope', native: 'Ⲡⲁⲟⲡⲉ' },
  { name: 'Athōr', native: 'Ϩⲁⲑⲱⲣ' },
  { name: 'Koiak', native: 'Ⲕⲟⲓⲁⲕ' },
  { name: 'Ṭōbe', native: 'Ⲧⲱⲃⲉ' },
  { name: 'Meshir', native: 'Ⲙϣⲓⲣ' },
  { name: 'Paremotep', native: 'Ⲡⲁⲣⲉⲙϩⲟⲧⲡ' },
  { name: 'Parmoute', native: 'Ⲡⲁⲣⲙⲟⲩⲧⲉ' },
  { name: 'Pashons', native: 'Ⲡⲁϣⲟⲛⲥ' },
  { name: 'Paōne', native: 'Ⲡⲁⲱⲛⲉ' },
  { name: 'Epēp', native: 'Ⲉⲡⲉⲡ' },
  { name: 'Mesorē', native: 'Ⲙⲉⲥⲟⲣⲏ' },
  { name: 'Epagomenē', native: 'Ⲉⲡⲁⲅⲟⲙⲉⲛⲏ' },
].map(Object.freeze));

export const COPTIC_WEEKDAYS = Object.freeze([
  { name: 'Tkyriakē', native: 'Ⲧⲕⲩⲣⲓⲁⲕⲏ' },
  { name: 'Pesnau', native: 'Ⲡⲉⲥⲛⲁⲩ' },
  { name: 'Pshoment', native: 'Ⲡϣⲟⲙⲛⲧ' },
  { name: 'Peftoou', native: 'Ⲡⲉϥⲧⲟⲟⲩ' },
  { name: 'Ptiou', native: 'Ⲡⲧⲓⲟⲩ' },
  { name: 'Psoou', native: 'Ⲡⲥⲟⲟⲩ' },
  { name: 'Psabbaton', native: 'Ⲡⲥⲁⲃⲃⲁⲧⲟⲛ' },
].map(Object.freeze));

export const ETHIOPIC_MONTHS = Object.freeze([
  { name: 'Maskaram', native: 'መስከረም' },
  { name: 'Teqemt', native: 'ጥቅምት' },
  { name: 'Ḥedār', native: 'ኅዳር' },
  { name: 'Tākhśāś', native: 'ታኅሣሥ' },
  { name: 'Ṭer', native: 'ጥር' },
  { name: 'Yakātit', native: 'የካቲት' },
  { name: 'Magābit', native: 'መጋቢት' },
  { name: 'Miyāzyā', native: 'ሚያዝያ' },
  { name: 'Genbot', native: 'ግንቦት' },
  { name: 'Sanē', native: 'ሰኔ' },
  { name: 'Ḥamlē', native: 'ሐምሌ' },
  { name: 'Naḥasē', native: 'ነሐሴ' },
  { name: 'Pāguemēn', native: 'ጳጉሜን' },
].map(Object.freeze));

export const ETHIOPIC_WEEKDAYS = Object.freeze([
  { name: 'Iḥud', native: 'እሑድ' },
  { name: 'Sanyo', native: 'ሰኞ' },
  { name: 'Maksanyo', native: 'ማክሰኞ' },
  { name: 'Rob/Rabuʿe', native: 'ረቡ/ረቡዕ' },
  { name: 'Ḥamus', native: 'ኃሙስ' },
  { name: 'Arb', native: 'ዓርብ' },
  { name: 'Kidāmmē', native: 'ቅዳሜ' },
].map(Object.freeze));

// ---------------------------------------------------------------------------
// Adapters

function makeCopticFamily({ id, name, epoch, months, weekdays, toFixed, fromFixed, era, native, source, notes, seasonOfMonth }) {
  const structure = (year) => months.map((m, i) => ({
    month: i + 1,
    name: m.name,
    native: m.native,
    days: i < 12 ? 30 : isCopticLeapYear(year) ? 6 : 5,
    epagomenal: i === 12,
  }));
  return defineCalendar({
    id,
    name,
    epoch,
    fields: ['year', 'month', 'day'],
    family: 'coptic',
    kind: 'solar',
    dayStart: 'sunset',
    yearNumbering: 'astronomical',
    era,
    source,
    notes,
    supportedRange: { minFixed: -1e12, maxFixed: 1e12 },
    toFixed,
    fromFixed,
    isLeapYear: isCopticLeapYear,
    daysInYear: (year) => (isCopticLeapYear(year) ? 366 : 365),
    structure,
    monthName: (month) => months[month - 1]?.name ?? null,
    weekdayNames: weekdays,
    ...(seasonOfMonth ? { seasonOfMonth } : {}),
    native: Object.freeze({ ...native, monthName: (month) => months[month - 1]?.native ?? null }),
    format: ({ year, month, day }) => `${day} ${months[month - 1].name} ${year} ${era}`,
  });
}

const SOURCE = { book: 'Calendrical Calculations, 3rd ed.', chapter: 4, pages: '73–77' };

/**
 * The Coptic months continue the Egyptian civil months, and with them the
 * three seasons of four months: Thout–Koiak the inundation (Akhet),
 * Tobi–Parmouti the growing season (Peret), Pashons–Mesori the harvest
 * (Shemu). Not in the book.
 */
const copticSeasonOfMonth = (month) => (month === 13
  ? { name: 'Pi Kogi Enavot', english: 'the little month' }
  : [{ name: 'Akhet', english: 'inundation' }, { name: 'Peret', english: 'growing' }, { name: 'Shemu', english: 'harvest' }][Math.floor((month - 1) / 4)]);

export const coptic = makeCopticFamily({
  seasonOfMonth: copticSeasonOfMonth,
  id: 'coptic',
  name: 'Coptic',
  epoch: COPTIC_EPOCH,
  months: COPTIC_MONTHS,
  weekdays: COPTIC_WEEKDAYS,
  toFixed: fixedFromCoptic,
  fromFixed: copticFromFixed,
  era: 'A.M.',
  native: {
    script: 'Coptic',
    lang: 'cop',
    numeral: (n) => (n >= 1 && n <= 999 ? copticNumeral(n) : String(n)),
    dir: 'ltr',
    // Coptic alphabetic numerals for the day; years stay in Western digits
    // because the Coptic thousands notation varies.
    format: ({ year, month, day }) => `${copticNumeral(day)} ${COPTIC_MONTHS[month - 1].native} ${year}`,
    source: 'month and weekday names from pp. 73–74; Coptic numerals not in the book',
  },
  source: { ...SOURCE, section: '4.1' },
  notes: 'Era of the Martyrs (Anno Martyrum), from Diocletian’s accession. Egyptian months with a Julian-style leap day added to the epagomenae.',
});

export const ethiopic = makeCopticFamily({
  id: 'ethiopic',
  name: 'Ethiopic',
  epoch: ETHIOPIC_EPOCH,
  months: ETHIOPIC_MONTHS,
  weekdays: ETHIOPIC_WEEKDAYS,
  toFixed: fixedFromEthiopic,
  fromFixed: ethiopicFromFixed,
  era: 'E.E.',
  native: {
    script: 'Ethiopic',
    lang: 'am',
    numeral: (n) => (n >= 1 ? geezNumeral(n) : String(n)),
    dir: 'ltr',
    format: ({ year, month, day }) =>
      `${geezNumeral(day)} ${ETHIOPIC_MONTHS[month - 1].native} ${year >= 1 ? geezNumeral(year) : year} ዓ.ም.`,
    source: 'month and weekday names from p. 75; Ge’ez numerals and the era mark ዓ.ም. not in the book',
  },
  source: { ...SOURCE, section: '4.2' },
  notes: 'Identical to the Coptic calendar except for the epoch (the Ethiopic Era of Mercy) and the Amharic names.',
});

// ---------------------------------------------------------------------------
// §4.3 Holidays

function inGregorian(fromFixed, toFixed, month, day, gYear) {
  const y = fromFixed(gregorianNewYear(gYear)).year;
  const dates = [y, y + 1].map((year) => toFixed({ year, month, day }));
  const [a, b] = gregorianYearRange(gYear);
  return listRange(dates, a, b);
}

/** coptic-in-gregorian (4.8): fixed dates of Coptic month/day within a Gregorian year. */
export const copticInGregorian = (cMonth, cDay, gYear) =>
  inGregorian(copticFromFixed, fixedFromCoptic, cMonth, cDay, gYear);

/** The Ethiopic analogue of (4.8), as described on p. 77. */
export const ethiopicInGregorian = (eMonth, eDay, gYear) =>
  inGregorian(ethiopicFromFixed, fixedFromEthiopic, eMonth, eDay, gYear);

/** coptic-christmas (4.9): Koiak 29. */
export const copticChristmas = (gYear) => copticInGregorian(4, 29, gYear);

/** Other fixed Coptic holidays named on p. 77; Ethiopic holidays fall on the same month/day. */
export const COPTIC_HOLIDAYS = Object.freeze([
  { name: 'Building of the Cross', month: 1, day: 17 },
  { name: 'Christmas', month: 4, day: 29 },
  { name: 'Jesus’s Circumcision', month: 5, day: 6 },
  { name: 'Epiphany', month: 5, day: 11 },
  { name: 'Mary’s Announcement', month: 7, day: 29 },
  { name: 'Jesus’s Transfiguration', month: 12, day: 13 },
].map(Object.freeze));
