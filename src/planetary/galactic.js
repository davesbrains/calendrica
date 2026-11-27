// A Galactic Standard overlay for the planetary calendars, borrowed from
// Star Wars lore: the Galactic Standard Calendar of 368 standard days — ten
// months of seven five-day weeks, three festival weeks and three holidays —
// with the month names and festivals of the Tapani Sector's domestic
// calendar (after kotor.griffcrier.com/workbench/the-star-wars-calendar/,
// which reprints Wookieepedia). Fiction, not astronomy: each planet's own
// year is divided in the same proportions, and its local days (sols, station
// days) take the five weekday names in turn from the start of its year.
//
// The weekday names (Primeday … Benduday) are Wookieepedia's for the Galactic
// Standard week (confirmed by the project owner).

import { mod } from '../core/math.js';

export const GALACTIC_WEEKDAYS = Object.freeze(['Primeday', 'Centaxday', 'Taungsday', 'Zhellday', 'Benduday']);

/** The standard year in order: months of 35 days, festival weeks of 5, holidays of 1. */
export const GALACTIC_YEAR = Object.freeze([
  ['month', 'Elona', 35], ['month', 'Kelona', 35], ['holiday', 'Tapani Day', 1], ['month', 'Selona', 35],
  ['festival', 'Expansion Week', 5], ['month', 'Telona', 35], ['month', 'Nelona', 35], ['holiday', 'Productivity Day', 1],
  ['month', 'Helona', 35], ['festival', 'Shelova Week', 5], ['month', 'Melona', 35], ['month', 'Yelona', 35],
  ['holiday', 'Harvest Day', 1], ['month', 'Relona', 35], ['month', 'Welona', 35], ['festival', 'Winter Fete', 5],
].map(([kind, name, days]) => Object.freeze({ kind, name, days })));

export const GALACTIC_YEAR_DAYS = GALACTIC_YEAR.reduce((s, p) => s + p.days, 0); // 368

/** Segments with their start and end as fractions of the year. */
export const GALACTIC_SEGMENTS = (() => {
  let day = 0;
  return Object.freeze(GALACTIC_YEAR.map((p) => {
    const seg = { ...p, startDay: day, from: day / GALACTIC_YEAR_DAYS, to: (day + p.days) / GALACTIC_YEAR_DAYS };
    day += p.days;
    return Object.freeze(seg);
  }));
})();

/** Festivals and holidays, plus Independence Week (Relona 10–15, kept in the Tapani Freeworlds). */
export const GALACTIC_FESTIVALS = Object.freeze([
  ...GALACTIC_SEGMENTS.filter((s) => s.kind !== 'month'),
  (() => {
    const relona = GALACTIC_SEGMENTS.find((s) => s.name === 'Relona');
    const from = (relona.startDay + 9) / GALACTIC_YEAR_DAYS;
    return Object.freeze({ kind: 'festival', name: 'Independence Week', days: 6, from, to: from + 6 / GALACTIC_YEAR_DAYS, note: 'Relona 10–15, kept in the Freeworlds Region' });
  })(),
]);

/**
 * The overlay for a planetary date: `fraction` of the planet's year elapsed,
 * `dayOfYear` (1-based count of the planet's local days), `yearDays` (local days
 * in the year). Returns the galactic month or festival in effect, the day
 * within it, the weekday, and the next festival.
 */
export function galacticDate(fraction, dayOfYear, yearDays) {
  const f = mod(fraction, 1);
  const seg = GALACTIC_SEGMENTS.find((s) => f >= s.from && f < s.to) ?? GALACTIC_SEGMENTS[GALACTIC_SEGMENTS.length - 1];
  const dayIn = Math.floor((f - seg.from) * yearDays) + 1;
  const special = GALACTIC_FESTIVALS.filter((s) => s.kind !== 'month' && f >= s.from && f < s.to);
  const upcoming = GALACTIC_FESTIVALS.map((s) => ({ ...s, ahead: mod(s.from - f, 1) })).filter((s) => s.ahead > 0).sort((a, b) => a.ahead - b.ahead)[0];
  return {
    weekday: GALACTIC_WEEKDAYS[mod(dayOfYear - 1, 5)],
    segment: seg,
    dayIn,
    festivals: special,
    next: upcoming ? { name: upcoming.name, inDays: Math.round(upcoming.ahead * yearDays) } : null,
  };
}
