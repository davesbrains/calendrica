// Gregorian holidays (Calendrical Calculations §2.5, pp. 57–60).
// Each function takes a Gregorian year and returns a fixed date.

import { SUNDAY, MONDAY, TUESDAY, FRIDAY, kdayNearest, kdayOnOrAfter } from '../core/cycles.js';
import {
  JANUARY, MARCH, MAY, JULY, SEPTEMBER, NOVEMBER, DECEMBER, fixedFromGregorian, gregorianFromFixed,
  nthKday, firstKday, lastKday,
} from '../calendars/gregorian.js';

// nth-kday (2.32)–(2.34) live in calendars/gregorian.js; re-exported here
// because they are introduced with the holidays.
export { nthKday, firstKday, lastKday };

/** independence-day (2.31): July 4. */
export const independenceDay = (gYear) => fixedFromGregorian({ year: gYear, month: JULY, day: 4 });

/** labor-day (2.35): first Monday in September. */
export const laborDay = (gYear) => firstKday(MONDAY, { year: gYear, month: SEPTEMBER, day: 1 });

/** memorial-day (2.36): last Monday in May. */
export const memorialDay = (gYear) => lastKday(MONDAY, { year: gYear, month: MAY, day: 31 });

/** election-day (2.37): first Tuesday on or after November 2. */
export const electionDay = (gYear) => firstKday(TUESDAY, { year: gYear, month: NOVEMBER, day: 2 });

/** daylight-saving-start (2.38): U.S. rule as of 2007, second Sunday in March. */
export const daylightSavingStart = (gYear) => nthKday(2, SUNDAY, { year: gYear, month: MARCH, day: 1 });

/** daylight-saving-end (2.39): U.S. rule as of 2007, first Sunday in November. */
export const daylightSavingEnd = (gYear) => firstKday(SUNDAY, { year: gYear, month: NOVEMBER, day: 1 });

/** christmas (2.40): December 25. */
export const christmas = (gYear) => fixedFromGregorian({ year: gYear, month: DECEMBER, day: 25 });

/** advent (2.41): the Sunday nearest November 30. */
export const advent = (gYear) => kdayNearest(SUNDAY, fixedFromGregorian({ year: gYear, month: NOVEMBER, day: 30 }));

/** epiphany (2.42): U.S. observance, first Sunday after January 1. Elsewhere it is January 6. */
export const epiphany = (gYear) => firstKday(SUNDAY, { year: gYear, month: JANUARY, day: 2 });

/** unlucky-fridays-in-range (2.43): every Friday the 13th in [a, b]. Iterative, not recursive. */
export function unluckyFridaysInRange([a, b]) {
  const result = [];
  for (let fri = kdayOnOrAfter(FRIDAY, a); fri <= b; fri += 7) {
    if (gregorianFromFixed(fri).day === 13) result.push(fri);
  }
  return result;
}
