// The Balinese Pawukon calendar (Calendrical Calculations ch. 11, pp.
// 153–161): ten concurrent cycles of 1 to 10 days, repeating every 210 days,
// unnumbered — “they don’t tell you what time it is; they tell you what kind
// of time it is” (Geertz). Formulas (11.1)–(11.18).

import { mod, amod } from '../core/math.js';
import { fixedFromJd } from '../core/time.js';
import { gregorianYearRange } from './gregorian.js';

/** (11.2) */
export const BALI_EPOCH = fixedFromJd(146);

/** (11.3) Position 0–209 in the 210-day cycle. */
export const baliDayFromFixed = (date) => mod(date - BALI_EPOCH, 210);
/** (11.4)–(11.6) */
export const baliTriwaraFromFixed = (date) => mod(baliDayFromFixed(date), 3) + 1;
export const baliSadwaraFromFixed = (date) => mod(baliDayFromFixed(date), 6) + 1;
export const baliSaptawaraFromFixed = (date) => mod(baliDayFromFixed(date), 7) + 1;
/** (11.7) The cycle begins on day 2 of the 5-day week. */
export const baliPancawaraFromFixed = (date) => amod(baliDayFromFixed(date) + 2, 5);
/** (11.8) */
export const baliWeekFromFixed = (date) => Math.floor(baliDayFromFixed(date) / 7) + 1;
/** (11.9) The 10-day cycle from the urips of the 5- and 7-day cycles. */
export function baliDasawaraFromFixed(date) {
  const i = baliPancawaraFromFixed(date) - 1;
  const j = baliSaptawaraFromFixed(date) - 1;
  return mod(1 + [5, 9, 7, 4, 8][i] + [5, 4, 3, 7, 8, 6, 9][j], 10);
}
/** (11.10) */
export const baliDwiwaraFromFixed = (date) => amod(baliDasawaraFromFixed(date), 2);
/** (11.11) Luang: the even days of the 10-day cycle. */
export const baliLuangFromFixed = (date) => mod(baliDasawaraFromFixed(date), 2) === 0;
/** (11.12) The 9-day cycle begins with four 1s. */
export const baliSangawaraFromFixed = (date) => mod(Math.max(0, baliDayFromFixed(date) - 3), 9) + 1;
/** (11.13) The 8-day cycle repeats 7 on days 70–72. */
export function baliAsatawaraFromFixed(date) {
  const day = baliDayFromFixed(date);
  return mod(Math.max(6, 4 + mod(day - 70, 210)), 8) + 1;
}
/** (11.14) */
export const baliCaturwaraFromFixed = (date) => amod(baliAsatawaraFromFixed(date), 4);

/** (11.1) The day's position on each of the 10 cycles. */
export function baliPawukonFromFixed(date) {
  return {
    luang: baliLuangFromFixed(date),
    dwiwara: baliDwiwaraFromFixed(date),
    triwara: baliTriwaraFromFixed(date),
    caturwara: baliCaturwaraFromFixed(date),
    pancawara: baliPancawaraFromFixed(date),
    sadwara: baliSadwaraFromFixed(date),
    saptawara: baliSaptawaraFromFixed(date),
    asatawara: baliAsatawaraFromFixed(date),
    sangawara: baliSangawaraFromFixed(date),
    dasawara: baliDasawaraFromFixed(date),
  };
}

/** (11.15) The last date on or before `date` with the Pawukon day `bDate` (fixed by its 5-, 6- and 7-day positions). */
export function baliOnOrBefore(bDate, date) {
  const a5 = bDate.pancawara - 1;
  const a6 = bDate.sadwara - 1;
  const b7 = bDate.saptawara - 1;
  const b35 = mod(a5 + 14 + 15 * (b7 - a5), 35);
  const days = a6 + 36 * (b35 - a6);
  const delta = baliDayFromFixed(0);
  return date - mod(date + delta - days, 210);
}

/** (11.16) Every date in [a, b] at position n of a c-day cycle offset by Δ. */
export function positionsInRange(n, c, delta, [a, b]) {
  const out = [];
  for (let pos = a + mod(n - a - delta - 1, c); pos <= b; pos += c) out.push(pos);
  return out;
}

/** (11.17) Kajeng-Keliwon: day 9 of every 15. */
export const kajengKeliwon = (gYear) => positionsInRange(9, 15, baliDayFromFixed(0), gregorianYearRange(gYear));
/** (11.18) Tumpek: day 14 of every 35 (Saturday and Keliwon). */
export const tumpek = (gYear) => positionsInRange(14, 35, baliDayFromFixed(0), gregorianYearRange(gYear));
/** Galungan (day 74 of the 210-day cycle; 0-based day 73) and Kuningan (day 84). */
export const galungan = (gYear) => positionsInRange(74, 210, baliDayFromFixed(0), gregorianYearRange(gYear));
export const kuningan = (gYear) => positionsInRange(84, 210, baliDayFromFixed(0), gregorianYearRange(gYear));

/** The six Tumpeks of the cycle (p. 160), by day of the 210-day cycle (1-based). */
export const TUMPEKS = Object.freeze([[14, 'Landep'], [49, 'Uduh'], [84, 'Kuningan'], [119, 'Krulut'], [154, 'Kandang'], [189, 'Ringgit']]
  .map(([day, name]) => Object.freeze({ day, name: `Tumpek ${name}` })));

/** Table 11.1: day names on each cycle. */
export const PAWUKON_NAMES = Object.freeze({
  ekawara: ['Luang'],
  dwiwara: ['Menga', 'Pepet'],
  triwara: ['Pasah', 'Beteng', 'Kajeng'],
  caturwara: ['Sri', 'Laba', 'Jaya', 'Menala'],
  pancawara: ['Umanis', 'Paing', 'Pon', 'Wage', 'Keliwon'],
  sadwara: ['Tungleh', 'Aryang', 'Urukung', 'Paniron', 'Was', 'Maulu'],
  saptawara: ['Redite', 'Coma', 'Anggara', 'Buda', 'Wraspati', 'Sukra', 'Saniscara'],
  asatawara: ['Sri', 'Indra', 'Guru', 'Yama', 'Ludra', 'Brahma', 'Kala', 'Uma'],
  sangawara: ['Dangu', 'Jangur', 'Gigis', 'Nohan', 'Ogan', 'Erangan', 'Urungan', 'Tulus', 'Dadi'],
  dasawara: ['Pandita', 'Pati', 'Suka', 'Duka', 'Sri', 'Manuh', 'Manusa', 'Raja', 'Dewa', 'Raksasa'],
});

/** Table 11.2: the 30 weeks (wuku). */
export const WUKU = Object.freeze(['Sinta', 'Landep', 'Ukir', 'Kulantir', 'Taulu', 'Gumbreg', 'Wariga', 'Warigadian', 'Jukungwangi', 'Sungsang',
  'Dunggulan', 'Kuningan', 'Langkir', 'Medangsia', 'Pujut', 'Pahang', 'Krulut', 'Merakih', 'Tambir', 'Medangkuningan',
  'Matal', 'Uye', 'Menail', 'Parangbakat', 'Bala', 'Ugu', 'Wayang', 'Kelawu', 'Dukut', 'Watugunung']);

/** A Pawukon date's names: Luang is shown when it applies; the 10-day cycle's position 0 is its tenth name. */
export function pawukonNames(p) {
  const name = (cycle, k) => PAWUKON_NAMES[cycle][cycle === 'dasawara' ? mod(k - 1, 10) : k - 1];
  return {
    ekawara: p.luang ? 'Luang' : null,
    dwiwara: name('dwiwara', p.dwiwara),
    triwara: name('triwara', p.triwara),
    caturwara: name('caturwara', p.caturwara),
    pancawara: name('pancawara', p.pancawara),
    sadwara: name('sadwara', p.sadwara),
    saptawara: name('saptawara', p.saptawara),
    asatawara: name('asatawara', p.asatawara),
    sangawara: name('sangawara', p.sangawara),
    dasawara: PAWUKON_NAMES.dasawara[mod(p.dasawara - 1, 10)],
  };
}

/** The day's conjunctions and festivals within the 210-day cycle. */
export function pawukonEvents(date) {
  const day = baliDayFromFixed(date) + 1; // 1-based
  const events = [];
  if (mod(day, 15) === 9) events.push('Kajeng-Keliwon');
  const t = TUMPEKS.find((x) => x.day === day);
  if (t) events.push(t.name);
  if (day === 74) events.push('Galungan');
  if (day === 84) events.push('Kuningan');
  if (day > 74 && day < 84) events.push('Galungan days');
  const d35 = amod(day, 35);
  if (d35 === 4) events.push('Buda-Keliwon');
  if (d35 === 18) events.push('Buda-Cemeng');
  if (d35 === 24) events.push('Anggara Kasih');
  if (d35 === 29) events.push('Pengembang');
  return events;
}
