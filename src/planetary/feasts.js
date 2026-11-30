// Movable feasts computed from the planetary calendars, shared by the viewer's
// calendar card and holiday table.

import { planetaryCalendar } from './calendars.js';
import { marsStationOf, marsYearWeek, momentFromMarsSolDate } from './mars.js';
import { deimosAspect } from './extras.js';

const cache = new Map();

/**
 * The Gatekeepers' Settling Feast in civil Mars year `year` (a fictional
 * rule on modelled astronomy): the first Watchsol (the fifth sol of a civil
 * Deimos week) inside the Settling station (Lₛ 330°–360°) on which Deimos is
 * high (30° or more above the horizon) at local midnight over Jezero Crater,
 * from Deimos's mean orbit. Returns { year, msd, start, end } (the sol, and
 * the moments it begins and ends, Airy mean time), or null when no Watchsol
 * of that Settling qualifies.
 */
export function settlingFeast(year) {
  if (cache.has(year)) return cache.get(year);
  const cal = planetaryCalendar('planet-mars');
  const yearStart = cal.months(year)[0].startSol;
  const yearSols = cal.months(year + 1)[0].startSol - yearStart;
  let found = null;
  for (let y = Math.max(1, yearSols - 70); y <= yearSols && !found; y += 1) {
    const msd = yearStart + y - 1;
    if (marsStationOf(momentFromMarsSolDate(msd) + 0.5).station.name !== 'Settling') continue;
    if (marsYearWeek(y, yearSols).day === 5 && deimosAspect(msd).aspect === 'high') {
      found = { year, msd, start: momentFromMarsSolDate(msd), end: momentFromMarsSolDate(msd + 1) };
    }
  }
  cache.set(year, found);
  return found;
}

/**
 * The next Settling Feast for moment t: the first feast whose sol has not
 * ended by t. On the feast sol itself that is today's feast; after it, the
 * next year's (or later, skipping years with none). Null if none within
 * three years.
 */
export function nextSettlingFeast(t) {
  const year = planetaryCalendar('planet-mars').dateAt(t).year;
  for (let k = 0; k <= 3; k += 1) {
    const f = settlingFeast(year + k);
    if (f && f.end > t) return f;
  }
  return null;
}
