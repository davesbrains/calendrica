// The pagan Wheel of the Year: eight sabbats, the year beginning at Samhain,
// as kept in Wicca and much modern pagan practice. Lettered in Norse runes
// after the medieval runic calendars (rímstafr, primstav): each sabbat's name
// in Younger Futhark, a cycle of seven runic day letters ᚠᚢᚦᚬᚱᚴᚼ from 1
// January, and the year's Golden Number (its place in the 19-year lunar
// cycle) as a rune — the 16 Younger Futhark runes, then ᛮ ᛯ ᛰ for 17–19 — set
// beside the new moons, as runic calendars did.
// Not in Calendrical Calculations or Mapping Time. The wheel took its modern
// form in British and American Wicca in the 1950s–70s; the four “greater
// sabbats” are the Gaelic fire festivals (Samhain, Imbolc, Beltane,
// Lughnasadh, cf. Thom's months in Mapping Time Table 9.1), and the names
// Ostara, Litha and Mabon for the solstices and equinoxes were coined in 1974.
//
// Following the Wiccan calendar notes (markdowns/Wiccan_Calendar_Transcription.md):
// the lesser sabbats fall on the astronomical solstices and equinoxes (CC
// ch. 13), dated in the observer's time zone; the greater sabbats are on
// their customary civil dates, or optionally at the astronomical midpoints
// (solar longitude 45°, 135°, 225°, 315°, labelled as such). In the southern
// hemisphere the wheel turns half a year: Samhain falls at the northern
// Beltane, Yule at the June solstice, and so on. The astronomical moment of
// each event is kept separately from the civil date of observance.
// Each period of the wheel takes the name of the sabbat that opens it.

import { mod } from '../core/math.js';
import { defineCalendar } from './define.js';
import { fixedFromGregorian, gregorianYearFromFixed, gregorianFromFixed } from './gregorian.js';
import { solarLongitudeAfter, SPRING, SUMMER, AUTUMN, WINTER } from '../astronomy/sun.js';
import { lunarPhaseAtOrAfter, NEW, FIRST_QUARTER, FULL, LAST_QUARTER } from '../astronomy/moon.js';

/** The eight sabbats in the order of the Wiccan year, from Samhain. */
export const SABBATS = Object.freeze([
  { name: 'Samhain', runic: 'samhain', kind: 'greater', also: 'Hallowe’en, All Hallows', gaelic: 'Samhain', meaning: 'summer’s end; the Wiccan new year', fixed: [10, 31], longitude: 225 },
  { name: 'Yule', runic: 'jól', kind: 'lesser', also: 'Midwinter, the winter solstice', season: WINTER },
  { name: 'Imbolc', runic: 'imbolk', kind: 'greater', also: 'Candlemas, Oimelc', gaelic: 'Imbolg', meaning: 'first stirrings of spring', fixed: [2, 1], longitude: 315 },
  { name: 'Ostara', runic: 'ostara', kind: 'lesser', also: 'the spring equinox', season: SPRING },
  { name: 'Beltane', runic: 'beltane', kind: 'greater', also: 'May Day, May Eve', gaelic: 'Bealtaine', meaning: 'the start of summer', fixed: [5, 1], longitude: 45 },
  { name: 'Litha', runic: 'liþa', kind: 'lesser', also: 'Midsummer, the summer solstice', season: SUMMER },
  { name: 'Lughnasadh', runic: 'lunasa', kind: 'greater', also: 'Lammas', gaelic: 'Lúnasa', meaning: 'the first harvest', fixed: [8, 1], longitude: 135 },
  { name: 'Mabon', runic: 'mabon', kind: 'lesser', also: 'the autumn equinox, harvest home', season: AUTUMN },
].map(Object.freeze));

/**
 * The observer: time zone (fraction of a day east of Greenwich) for dating
 * astronomical moments, and hemisphere. The viewer sets these from its
 * chosen place; the defaults are Greenwich and the north.
 */
const settings = { zone: 0, hemisphere: 'north' };
export function setWiccanObserver({ zone = settings.zone, hemisphere = settings.hemisphere } = {}) {
  settings.zone = zone;
  settings.hemisphere = hemisphere;
}
export const wiccanObserver = () => ({ ...settings });

/**
 * Sabbat k (1–8) of the northern wheel beginning at Samhain of Gregorian
 * year `year`: { moment (U.T., null for a customary date), date, method }.
 */
function northernSabbat(k, year, crossQuarters, zone) {
  const s = SABBATS[k - 1];
  const gYear = k === 1 || k === 2 ? year : year + 1;
  const jan1 = fixedFromGregorian({ year: gYear, month: 1, day: 1 });
  if (s.season !== undefined || crossQuarters === 'astronomical') {
    const moment = solarLongitudeAfter(s.season ?? s.longitude, jan1);
    return { moment, date: Math.floor(moment + zone), method: s.season !== undefined ? 'astronomical' : 'astronomical midpoint' };
  }
  return { moment: null, date: fixedFromGregorian({ year: gYear, month: s.fixed[0], day: s.fixed[1] }), method: 'customary date' };
}

/**
 * Sabbat k of the wheel beginning at Samhain of `year`, for the observer:
 * { moment, date, method }. Options override the observer settings.
 */
export function sabbat(k, year, { crossQuarters = 'traditional', zone = settings.zone, hemisphere = settings.hemisphere } = {}) {
  if (hemisphere !== 'south') return northernSabbat(k, year, crossQuarters, zone);
  // South: the year begins at Samhain ≈ 1 May; each sabbat takes the date of the opposite northern one.
  return k <= 4 ? northernSabbat(k + 4, year - 1, crossQuarters, zone) : northernSabbat(k - 4, year, crossQuarters, zone);
}

/** Fixed date of sabbat k (1–8) of the wheel that begins at Samhain of `year`. */
export const sabbatDate = (k, year, options) => sabbat(k, year, options).date;

export const fixedFromWiccan = ({ year, month, day }) => sabbatDate(month, year) + day - 1;

export function wiccanFromFixed(date) {
  let year = gregorianYearFromFixed(date);
  if (date < sabbatDate(1, year)) year -= 1;
  let month = 8;
  while (month > 1 && sabbatDate(month, year) > date) month -= 1;
  return { year, month, day: date - sabbatDate(month, year) + 1 };
}

const periodEnd = (month, year) => (month === 8 ? sabbatDate(1, year + 1) : sabbatDate(month + 1, year));

/** The dark half (Samhain to Beltane) and the light half of the year. */
export const wiccanSeasonOfMonth = (month) => (month <= 4
  ? { name: 'Dark half', english: 'Samhain to Beltane' }
  : { name: 'Light half', english: 'Beltane to Samhain' });

/** The phase of the moon on fixed date, if one of the four principal phases falls on it (observer's zone). */
export function wiccanMoonPhaseOn(date) {
  const { year } = wiccanFromFixed(date);
  return phasesOfYear(year).get(date) ?? null;
}

// The four principal phases of the moon, by local date, for each wheel year.
const PHASES = [[NEW, '● New moon'], [FIRST_QUARTER, '◐ First quarter'], [FULL, '○ Full moon (esbat)'], [LAST_QUARTER, '◑ Last quarter']];
const phaseCache = new Map();
function phasesOfYear(year) {
  const key = `${year}|${settings.zone}|${settings.hemisphere}`;
  if (!phaseCache.has(key)) {
    const start = sabbatDate(1, year);
    const end = sabbatDate(1, year + 1);
    const map = new Map();
    for (const [phi, label] of PHASES) {
      for (let t = lunarPhaseAtOrAfter(phi, start - 1); t < end + 1; t = lunarPhaseAtOrAfter(phi, t + 1)) map.set(Math.floor(t + settings.zone), label);
    }
    phaseCache.set(key, map);
  }
  return phaseCache.get(key);
}

// ---------------------------------------------------------------------------
// Runes

const RUNE = { f: 'ᚠ', u: 'ᚢ', þ: 'ᚦ', o: 'ᚬ', r: 'ᚱ', k: 'ᚴ', h: 'ᚼ', n: 'ᚾ', i: 'ᛁ', a: 'ᛅ', s: 'ᛋ', t: 'ᛏ', b: 'ᛒ', m: 'ᛘ', l: 'ᛚ' };
const LETTER = {
  a: 'a', á: 'a', æ: 'a', b: 'b', p: 'b', c: 'k', k: 'k', q: 'k', g: 'k', d: 't', t: 't', e: 'i', é: 'i', i: 'i', í: 'i', j: 'i', y: 'i',
  f: 'f', h: 'h', l: 'l', m: 'm', n: 'n', o: 'o', ó: 'o', ǫ: 'o', r: 'r', s: 's', z: 's', u: 'u', ú: 'u', v: 'u', w: 'u', þ: 'þ', ð: 'þ',
};

/**
 * Spell a word in Younger Futhark (long-branch), as Viking-age carvers did:
 * 16 runes for all sounds (e, y, j → ᛁ; o is ᚬ; v, w → ᚢ; d → ᛏ; g → ᚴ;
 * p → ᛒ), “th” as ᚦ, “ng” as ᚾᚴ, and no doubled letters. Words are separated
 * by spaces (a viewer draws them as dots).
 */
export function toYoungerFuthark(text) {
  return String(text).toLowerCase().split(/\s+/).filter(Boolean).map((word) => {
    let out = '';
    let last = '';
    const w = word.replace(/th/g, 'þ');
    for (const ch of w) {
      if (ch === 'x') { out += 'ᚴᛋ'; last = 'ᛋ'; continue; }
      const key = LETTER[ch];
      if (!key) continue;
      const rune = RUNE[key];
      if (rune === last) continue; // no doubled runes
      out += rune;
      last = rune;
    }
    return out;
  }).join(' ');
}

/** The seven day letters of runic calendars, from 1 January. */
export const RUNIC_DAY_LETTERS = Object.freeze(['ᚠ', 'ᚢ', 'ᚦ', 'ᚬ', 'ᚱ', 'ᚴ', 'ᚼ']);
export function runicDayLetter(date) {
  const { year } = gregorianFromFixed(date);
  return RUNIC_DAY_LETTERS[mod(date - fixedFromGregorian({ year, month: 1, day: 1 }), 7)];
}

/**
 * Old Norse weekday names (Sunday first), with their Younger Futhark
 * spellings: the days of the Sun, the Moon, Týr, Óðinn, Þórr and Frigg, and
 * Saturday the “washing day”.
 */
export const NORSE_WEEKDAYS = Object.freeze([
  ['Sunnudagr', 'day of the Sun'], ['Mánadagr', 'day of the Moon'], ['Týsdagr', 'Týr’s day'], ['Óðinsdagr', 'Óðinn’s day'],
  ['Þórsdagr', 'Þórr’s day'], ['Frjádagr', 'Frigg’s day'], ['Laugardagr', 'washing day'],
].map(([name, meaning]) => Object.freeze({ name, meaning, native: toYoungerFuthark(name) })));

/** Golden Number 1–19 of a Gregorian year, and its rune. */
export const goldenNumber = (gYear) => mod(gYear, 19) + 1;
const YOUNGER_FUTHARK = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚬ', 'ᚱ', 'ᚴ', 'ᚼ', 'ᚾ', 'ᛁ', 'ᛅ', 'ᛋ', 'ᛏ', 'ᛒ', 'ᛘ', 'ᛚ', 'ᛦ'];
export const goldenNumberRune = (n) => (n <= 16 ? YOUNGER_FUTHARK[n - 1] : ['ᛮ', 'ᛯ', 'ᛰ'][n - 17]);

const labelOf = (date) => {
  const s = SABBATS[date.month - 1];
  const rd = fixedFromWiccan(date);
  const phase = phasesOfYear(date.year).get(rd);
  // Runic day letter; on new-moon days, the year's Golden Number rune beside it.
  const runes = [runicDayLetter(rd)];
  if (phase && phase.includes('New moon')) runes.push(goldenNumberRune(goldenNumber(gregorianFromFixed(rd).year)));
  if (date.day === 1) return { main: '1', sub: s.name, event: s.name, mark: s.name[0], runes };
  return { main: String(date.day), sub: phase ?? null, event: null, runes };
};

export const pagan = defineCalendar({
  id: 'pagan',
  name: 'Pagan (Wheel of the Year)',
  status: 'Modern tradition',
  epoch: sabbatDate(1, 1),
  fields: ['year', 'month', 'day'],
  family: 'modern-pagan',
  kind: 'solar',
  dayStart: 'sunset',
  yearNumbering: 'astronomical',
  source: { book: 'markdowns/Wiccan_Calendar_Transcription.md; runic conventions after the medieval Norse runic calendars' },
  notes: 'The pagan Wheel of the Year (as kept in Wicca and much modern paganism): eight sabbats, the year beginning at Samhain. The solstices and equinoxes (Yule, Ostara, Litha, Mabon) are astronomical, dated in the chosen place’s time zone; the Gaelic fire festivals (Samhain, Imbolc, Beltane, Lughnasadh) are on their customary dates. In the southern hemisphere the wheel turns half a year. The month grid marks the four phases of the moon; full moons are esbats. A 20th-century synthesis of older festivals. Lettered in Norse runes after the medieval runic calendars: the sabbat in Younger Futhark, the runic day letter (ᚠᚢᚦᚬᚱᚴᚼ from 1 January) and the year’s Golden Number rune.',
  supportedRange: { minFixed: -1e6, maxFixed: 1e6 },
  toFixed: fixedFromWiccan,
  fromFixed: wiccanFromFixed,
  daysInYear: (year) => sabbatDate(1, year + 1) - sabbatDate(1, year),
  structure: (year) => SABBATS.map((s, i) => ({
    month: i + 1,
    name: s.name,
    days: periodEnd(i + 1, year) - sabbatDate(i + 1, year),
  })),
  monthName: (month) => SABBATS[month - 1]?.name ?? null,
  seasonOfMonth: wiccanSeasonOfMonth,
  weekdayNames: NORSE_WEEKDAYS,
  dayName: ({ month, day }) => (day === 1 ? `${SABBATS[month - 1].name} (${SABBATS[month - 1].kind} sabbat)` : null),
  dayLabel: labelOf,
  native: Object.freeze({
    script: 'Runic',
    lang: 'non',
    dir: 'ltr',
    glyphs: 'runes',
    monthName: (month) => toYoungerFuthark(SABBATS[month - 1]?.runic ?? ''),
    format: (date) => `${runicDayLetter(fixedFromWiccan(date))} ${toYoungerFuthark(SABBATS[date.month - 1].runic)} ${goldenNumberRune(goldenNumber(gregorianFromFixed(fixedFromWiccan(date)).year))}`,
    includesDayName: false,
    source: 'Younger Futhark spellings; day letters and Golden Number runes after the runic calendars',
  }),
  format: ({ year, month, day }) => `Day ${day} of ${SABBATS[month - 1].name}, wheel of ${year}–${String(year + 1).slice(-2)}`,
});

/** Former name, kept for compatibility. */
export const wiccan = pagan;
export const setPaganObserver = setWiccanObserver;
