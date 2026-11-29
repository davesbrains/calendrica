// Thom's hypothetical neolithic (megalithic) calendar: the year in 16
// “months” of 22–24 days, beginning at the March equinox (Richards, Mapping
// Time, ch. 9, pp. 141–143, Table 9.1). Months start on the Gregorian dates
// of Table 9.1; the leap day falls in month 16 (25 February – 19 March).
//
// The printed lengths of months 7 (23) and 11 (22) disagree with the printed
// start dates (6 Aug → 28 Aug is 22 days; 2 Nov → 25 Nov is 23). We follow
// the start dates, which carry the named festivals.
//
// Thom's calendar is controversial and its evidence sparse (p. 144).

import { defineCalendar } from '../calendars/define.js';
import { fixedFromGregorian, gregorianYearFromFixed } from '../calendars/gregorian.js';

/** Table 9.1: start of each month as [Gregorian month, day]; months 14–16 fall in the next Gregorian year. */
export const THOM_MONTH_STARTS = Object.freeze([
  [3, 20], [4, 12], [5, 5], [5, 29], [6, 21], [7, 14], [8, 6], [8, 28],
  [9, 19], [10, 11], [11, 2], [11, 25], [12, 18], [1, 10], [2, 2], [2, 25],
].map(Object.freeze));

/** Table 9.1: the events at the start of months 1, 3, 5, … 15. */
export const THOM_EVENTS = Object.freeze({
  1: 'Equinox', 3: 'Beltane', 5: 'Solstice', 7: 'Lughnasa', 9: 'Equinox', 11: 'Samhain', 13: 'Solstice', 15: 'Imbolg',
});

/** Christian feasts believed to descend from the Celtic ones (p. 143). */
export const THOM_LATER_FEASTS = Object.freeze({ 3: 'May Day', 7: 'Lammas', 11: 'Hallowmas', 15: 'Candlemas' });

/** Lengths printed in Table 9.1 (see the note above about months 7 and 11). */
export const THOM_PRINTED_LENGTHS = Object.freeze([23, 23, 24, 23, 23, 23, 23, 22, 22, 22, 22, 23, 23, 23, 23, 23]);

/** Fixed date on which month k (1–16) of the megalithic year beginning in Gregorian year Y starts. */
export function megalithicMonthStart(month, year) {
  const [gMonth, gDay] = THOM_MONTH_STARTS[month - 1];
  return fixedFromGregorian({ year: month >= 14 ? year + 1 : year, month: gMonth, day: gDay });
}

export function fixedFromMegalithic({ year, month, day }) {
  return megalithicMonthStart(month, year) + day - 1;
}

export function megalithicFromFixed(date) {
  let year = gregorianYearFromFixed(date);
  if (date < megalithicMonthStart(1, year)) year -= 1;
  let month = 16;
  while (month > 1 && megalithicMonthStart(month, year) > date) month -= 1;
  return { year, month, day: date - megalithicMonthStart(month, year) + 1 };
}

const monthEnd = (month, year) => (month === 16 ? megalithicMonthStart(1, year + 1) : megalithicMonthStart(month + 1, year));

export const megalithicMonthName = (month) => (THOM_EVENTS[month] ? `${month} · ${THOM_EVENTS[month]}` : `Month ${month}`);

export const megalithic = defineCalendar({
  id: 'megalithic',
  name: 'Megalithic (Thom)',
  status: 'Hypothetical reconstruction',
  epoch: megalithicMonthStart(1, 1),
  fields: ['year', 'month', 'day'],
  family: 'prehistoric',
  kind: 'solar',
  dayStart: 'sunrise',
  yearNumbering: 'astronomical',
  source: { book: 'E. G. Richards, Mapping Time (1998)', chapter: 9, pages: '141–143', table: '9.1' },
  notes: 'Alexander Thom’s hypothetical Bronze Age calendar: 16 “months” marked by sunrise and sunset alignments, beginning at the March equinox. Years here are labeled by the Gregorian year in which they begin. Controversial: Richards warns the evidence is sparse.',
  supportedRange: { minFixed: -1e7, maxFixed: 1e7 },
  toFixed: fixedFromMegalithic,
  fromFixed: megalithicFromFixed,
  daysInYear: (year) => megalithicMonthStart(1, year + 1) - megalithicMonthStart(1, year),
  structure: (year) => THOM_MONTH_STARTS.map((_, i) => ({
    month: i + 1,
    name: megalithicMonthName(i + 1),
    shortName: THOM_EVENTS[i + 1] ?? String(i + 1),
    event: THOM_EVENTS[i + 1] ?? null,
    days: monthEnd(i + 1, year) - megalithicMonthStart(i + 1, year),
  })),
  monthName: megalithicMonthName,
  format: ({ year, month, day }) => `Day ${day} of month ${month}${THOM_EVENTS[month] ? ` (${THOM_EVENTS[month]})` : ''}, year beginning ${year}`,
});
