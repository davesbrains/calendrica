// The heliacal rising of Sirius: the first morning the star is seen again low
// in the east just before sunrise, after about seventy days hidden in the
// Sun's glare. The Egyptians called the star Sopdet (Greek Sothis) and its
// return marked the ideal start of the year and the coming of the Nile flood.
// Not from either book.
//
// Model:
// - Sirius's J2000 position and proper motion (Hipparcos, van Leeuwen 2007),
//   moved linearly in time (it shifts about 1.4° in declination over 4,000
//   years), then precessed to date with the package's starOfDate.
// - Seen from Memphis (29.85° N, 31.25° E), the usual reference for Egyptian
//   chronology.
// - Visibility: the star is first seen on the morning when, with the Sun
//   SUN_DEPRESSION degrees below the horizon, the star has reached
//   STAR_ALTITUDE above it. These two constants stand in for a full
//   extinction-and-sky-brightness model. They are set so the rising at
//   Alexandria falls on 20 July 139 C.E. (Julian), the day Censorinus gives
//   for the rising that coincided with 1 Thoth (De die natali 21.10); Memphis
//   then sees it on 19 July and Elephantine, far to the south, on 13 July.
//   Real sightings varied with weather, haze and eyesight by a day or more.

import { sinDeg, cosDeg, arcsinDeg, location, hr, siderealFromMoment, universalFromLocal } from './basics.js';
import { momentOfDepression, MORNING } from './sunrise.js';
import { starOfDate } from './stars.js';
import { fixedFromGregorian } from '../calendars/gregorian.js';

/** Memphis, on local mean time. */
export const MEMPHIS = location(29.85, 31.25, 30, hr(31.25 / 15));

/** Sirius at J2000.0: right ascension and declination (degrees), proper motion (milliarcseconds per year; RA as μα·cos δ). */
export const SIRIUS = Object.freeze({ ra: 101.28715533, dec: -16.71611586, pmRA: -546.01, pmDec: -1223.07 });

const J2000 = 730120.5; // R.D. moment of J2000.0
export const SUN_DEPRESSION = 7.5;
export const STAR_ALTITUDE = 2.0;

/** Other places the rising is computed for. */
export const ALEXANDRIA = location(31.2, 29.9, 0, hr(29.9 / 15));
export const ELEPHANTINE = location(24.09, 32.89, 100, hr(32.89 / 15));
/** Yazd, a centre of Zoroastrian tradition in Iran. */
export const YAZD = location(31.9, 54.37, 1200, hr(54.37 / 15));

/** Sirius's J2000-frame position at moment t, moved by its proper motion. */
function siriusAt(t) {
  const years = (t - J2000) / 365.25;
  const dec = SIRIUS.dec + (SIRIUS.pmDec / 3.6e6) * years;
  const ra = SIRIUS.ra + (SIRIUS.pmRA / 3.6e6 / cosDeg(SIRIUS.dec)) * years;
  return { ra, dec };
}

/** Altitude of Sirius (degrees, geometric) at universal moment t from locale. */
export function siriusAltitude(t, locale = MEMPHIS) {
  const { ra, dec } = starOfDate(siriusAt(t), t);
  const hourAngle = siderealFromMoment(t) + locale.longitude - ra;
  return arcsinDeg(sinDeg(locale.latitude) * sinDeg(dec) + cosDeg(locale.latitude) * cosDeg(dec) * cosDeg(hourAngle));
}

/** Sirius's altitude on the morning of fixed date `date` at the moment the Sun is SUN_DEPRESSION below the horizon. */
export function siriusAltitudeAtDawn(date, locale = MEMPHIS) {
  const local = momentOfDepression(date + hr(6), locale, SUN_DEPRESSION, MORNING);
  if (local === null) return null;
  return siriusAltitude(universalFromLocal(local, locale), locale);
}

const risingCache = new Map();
/**
 * Fixed date of the heliacal rising of Sirius in (proleptic Gregorian) year
 * `year`, at locale (Memphis by default), or null if not found. Searches May
 * to September: the star's dawn altitude climbs about a degree a day.
 */
export function siriusRising(year, locale = MEMPHIS) {
  const key = `${year}|${locale.latitude}|${locale.longitude}`;
  if (!risingCache.has(key)) risingCache.set(key, computeRising(year, locale));
  return risingCache.get(key);
}

function computeRising(year, locale) {
  const start = fixedFromGregorian({ year, month: 5, day: 15 });
  const end = fixedFromGregorian({ year, month: 9, day: 15 });
  // Bisect on the first day whose dawn altitude reaches STAR_ALTITUDE (the altitude rises steadily over the window).
  let lo = start;
  let hi = end;
  if (siriusAltitudeAtDawn(lo, locale) >= STAR_ALTITUDE || siriusAltitudeAtDawn(hi, locale) < STAR_ALTITUDE) return null;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (siriusAltitudeAtDawn(mid, locale) >= STAR_ALTITUDE) hi = mid;
    else lo = mid;
  }
  return hi;
}
