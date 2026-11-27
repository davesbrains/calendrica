// Traditional names of the full moons, as popularized by The Old Farmer's
// Almanac, which attributes most of them to Algonquian-speaking peoples of
// north-eastern North America, with some colonial-era additions. They are
// not from either book, and they are a modern compilation, not one nation's
// calendar: names differ widely between peoples (the Winnebago/Ho-Chunk
// stick of Fig. 9.3 used its own).
//
// Each full moon takes the name of its Gregorian month (moment in U.T.).
// Two named by event replace the month names: the Harvest Moon is the full
// moon nearest the September equinox, and the Hunter's Moon the one after.
// A second full moon in one month is a “blue moon”.

import { lunarPhaseAtOrAfter, lunarPhaseAtOrBefore, FULL } from '../astronomy/moon.js';
import { seasonInGregorian, AUTUMN } from '../astronomy/sun.js';
import { gregorianFromFixed } from '../calendars/gregorian.js';

export const FULL_MOON_NAMES = Object.freeze([
  'Wolf Moon', 'Snow Moon', 'Worm Moon', 'Pink Moon', 'Flower Moon', 'Strawberry Moon',
  'Buck Moon', 'Sturgeon Moon', 'Corn Moon', 'Hunter’s Moon', 'Beaver Moon', 'Cold Moon',
]);

/** Moment of the Harvest Moon in Gregorian year: the full moon nearest the September equinox. */
export function harvestMoon(gYear) {
  const equinox = seasonInGregorian(AUTUMN, gYear);
  const before = lunarPhaseAtOrBefore(FULL, equinox);
  const after = lunarPhaseAtOrAfter(FULL, equinox);
  return equinox - before <= after - equinox ? before : after;
}

/**
 * Name of the full moon at moment `full` (U.T.): { name, blue, reason }.
 */
export function fullMoonName(full) {
  const { year, month } = gregorianFromFixed(Math.floor(full));
  const harvest = harvestMoon(year);
  const hunter = lunarPhaseAtOrAfter(FULL, harvest + 1);
  const previous = lunarPhaseAtOrBefore(FULL, full - 1);
  const prev = gregorianFromFixed(Math.floor(previous));
  const blue = prev.year === year && prev.month === month;
  let name = FULL_MOON_NAMES[month - 1];
  let reason = 'named for its month';
  if (Math.abs(full - harvest) < 1) { name = 'Harvest Moon'; reason = 'the full moon nearest the September equinox'; }
  else if (Math.abs(full - hunter) < 1) { name = 'Hunter’s Moon'; reason = 'the full moon after the Harvest Moon'; }
  else if (month === 9 || month === 10) {
    // The month name would duplicate an event name; Corn Moon in September,
    // and October's alternative when the Hunter's Moon falls in November.
    name = month === 9 ? 'Corn Moon' : 'Falling Leaves Moon';
  }
  return { name, blue, reason };
}
