// Julian-calendar holidays (Calendrical Calculations §3.4, pp. 70–71).

import { listRange } from '../core/search.js';
import { DECEMBER, gregorianNewYear, gregorianYearRange } from '../calendars/gregorian.js';
import { fixedFromJulian, julianFromFixed } from '../calendars/julian.js';

/**
 * julian-in-gregorian (3.15): fixed dates in Gregorian year g-year that fall
 * on Julian month/day. Usually one date; none in some years (e.g. December 25
 * in 1100) and two in others far in the future (February 28 in 41104).
 */
export function julianInGregorian(jMonth, jDay, gYear) {
  const jan1 = gregorianNewYear(gYear);
  const y = julianFromFixed(jan1).year;
  const yNext = y === -1 ? 1 : y + 1;
  const date1 = fixedFromJulian({ year: y, month: jMonth, day: jDay });
  const date2 = fixedFromJulian({ year: yNext, month: jMonth, day: jDay });
  const [a, b] = gregorianYearRange(gYear);
  return listRange([date1, date2], a, b);
}

/** eastern-orthodox-christmas (3.16): December 25 (Julian) within a Gregorian year. */
export const easternOrthodoxChristmas = (gYear) => julianInGregorian(DECEMBER, 25, gYear);
