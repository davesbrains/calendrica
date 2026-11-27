// Position, time, and the day (Calendrical Calculations §13.1–13.3, pp. 171–185).
//
// Moments are R.D. days and fractions. Universal Time (U.T.) is the default;
// astronomical series use Dynamical Time via the ephemeris correction.
// Angles are degrees throughout. The chapter's pages were transcribed as an
// OCR draft; every legible constant here agrees with it, and the rest follows
// the book's published algorithms (Appendix B is authoritative, p. 40).

import { mod, signum } from '../core/math.js';
import { degreesFromAngle } from '../core/time.js';
import {
  JANUARY, JULY, fixedFromGregorian, gregorianYearFromFixed, gregorianDateDifference, gregorianNewYear,
} from '../calendars/gregorian.js';

// ---------------------------------------------------------------------------
// Degree trigonometry and helpers

const RAD = Math.PI / 180;
export const sinDeg = (x) => Math.sin(x * RAD);
export const cosDeg = (x) => Math.cos(x * RAD);
export const tanDeg = (x) => Math.tan(x * RAD);
export const arcsinDeg = (x) => Math.asin(x) / RAD;
export const arccosDeg = (x) => Math.acos(x) / RAD;

/**
 * Two-argument arctangent in degrees, in [0°, 360°) (p. 173): signum(y)·90°
 * when x = 0; otherwise arctan(y/x), plus 180° when x < 0.
 */
export function arctanDeg(y, x) {
  if (x === 0) return mod(signum(y) * 90, 360);
  const alpha = Math.atan(y / x) / RAD;
  return mod(x >= 0 ? alpha : alpha + 180, 360);
}

/** Evaluate a polynomial with coefficients in ascending order (Horner). */
export const poly = (x, coefficients) => coefficients.reduceRight((acc, c) => acc * x + c, 0);

/** d°m′s″ as degrees. */
export const angle = (d, m = 0, s = 0) => degreesFromAngle({ degrees: d, minutes: m, seconds: s });

/** Hours as a fraction of a day. */
export const hr = (h) => h / 24;

// ---------------------------------------------------------------------------
// §13.1 Position. A location is { latitude, longitude, elevation (m), zone (fraction of a day) }.

export const location = (latitude, longitude, elevation, zone) => Object.freeze({ latitude, longitude, elevation, zone });

/** urbana (13.1): Urbana, Illinois. */
export const URBANA = location(40.1, -88.2, 225, hr(-6));
/** greenwich (13.2): the Royal Observatory. */
export const GREENWICH = location(51.4777815, 0, 46.9, hr(0));
/** mecca (13.3) */
export const MECCA = location(angle(21, 25, 24), angle(39, 49, 24), 298, hr(3));
/** jerusalem (13.4) */
export const JERUSALEM = location(31.8, 35.2, 800, hr(2));

/** direction (13.5): bearing (degrees east of north) of focus from locale along a great circle. */
export function direction(locale, focus) {
  const phi = locale.latitude;
  const phiPrime = focus.latitude;
  const psi = locale.longitude;
  const psiPrime = focus.longitude;
  const y = sinDeg(psiPrime - psi);
  const x = cosDeg(phi) * tanDeg(phiPrime) - sinDeg(phi) * cosDeg(psi - psiPrime);
  if ((x === 0 && y === 0) || phiPrime === 90) return 0;
  if (phiPrime === -90) return 180;
  return arctanDeg(y, x);
}

// ---------------------------------------------------------------------------
// §13.2 Time

/** zone-from-longitude (13.7): local mean time offset as a fraction of a day. */
export const zoneFromLongitude = (phi) => phi / 360;

/** universal-from-local (13.8) */
export const universalFromLocal = (tl, locale) => tl - zoneFromLongitude(locale.longitude);
/** local-from-universal (13.9) */
export const localFromUniversal = (tu, locale) => tu + zoneFromLongitude(locale.longitude);
/** standard-from-universal (13.10) */
export const standardFromUniversal = (tu, locale) => tu + locale.zone;
/** universal-from-standard (13.11) */
export const universalFromStandard = (ts, locale) => ts - locale.zone;
/** standard-from-local (13.12) */
export const standardFromLocal = (tl, locale) => standardFromUniversal(universalFromLocal(tl, locale), locale);
/** local-from-standard (13.13) */
export const localFromStandard = (ts, locale) => localFromUniversal(universalFromStandard(ts, locale), locale);

/**
 * ephemeris-correction (13.14): Dynamical Time minus Universal Time, as a
 * fraction of a day, by piecewise fits to historical observations.
 */
export function ephemerisCorrection(t) {
  const year = gregorianYearFromFixed(Math.floor(t));
  const c = gregorianDateDifference({ year: 1900, month: JANUARY, day: 1 }, { year, month: JULY, day: 1 }) / 36525;
  const x = hr(12) + gregorianDateDifference({ year: 1810, month: JANUARY, day: 1 }, { year, month: JANUARY, day: 1 });
  if (year >= 1988 && year <= 2019) return (year - 1933) / 86400;
  if (year >= 1900 && year <= 1987) {
    return poly(c, [-0.00002, 0.000297, 0.025184, -0.181133, 0.553040, -0.861938, 0.677066, -0.212591]);
  }
  if (year >= 1800 && year <= 1899) {
    return poly(c, [-0.000009, 0.003844, 0.083563, 0.865736, 4.867575, 15.845535, 31.332267, 38.291999,
      28.316289, 11.636204, 2.043794]);
  }
  if (year >= 1700 && year <= 1799) {
    return poly(year - 1700, [8.118780842, -0.005092142, 0.003336121, -0.0000266484]) / 86400;
  }
  if (year >= 1620 && year <= 1699) return poly(year - 1600, [196.58333, -4.0675, 0.0219167]) / 86400;
  return ((x * x) / 41048480 - 15) / 86400;
}

/** dynamical-from-universal (13.15) */
export const dynamicalFromUniversal = (t) => t + ephemerisCorrection(t);
/** universal-from-dynamical (13.16) */
export const universalFromDynamical = (t) => t - ephemerisCorrection(t);

/** j2000 (13.18): noon, January 1, 2000 (Gregorian), R.D. 730,120.5. */
export const J2000 = hr(12) + gregorianNewYear(2000);

/** julian-centuries (13.17): Dynamical Time since J2000, in centuries of 36,525 days. */
export const julianCenturies = (t) => (dynamicalFromUniversal(t) - J2000) / 36525;

// ---------------------------------------------------------------------------
// §13.3 The day

/** obliquity (13.25): inclination of the equator to the ecliptic. */
export function obliquity(t) {
  const c = julianCenturies(t);
  return angle(23, 26, 21.448) + poly(c, [0, angle(0, 0, -46.8150), angle(0, 0, -0.00059), angle(0, 0, 0.001813)]);
}

/** equation-of-time (13.19): apparent minus mean solar time, capped at ±12 hours. */
export function equationOfTime(t) {
  const c = julianCenturies(t);
  const lambda = poly(c, [280.46645, 36000.76983, 0.0003032]);
  const anomaly = poly(c, [357.52910, 35999.05030, -0.0001559, -0.00000048]);
  const eccentricity = poly(c, [0.016708617, -0.000042037, -0.0000001236]);
  const epsilon = obliquity(t);
  const y = tanDeg(epsilon / 2) ** 2;
  const equation = (1 / (2 * Math.PI)) * (
    y * sinDeg(2 * lambda)
    - 2 * eccentricity * sinDeg(anomaly)
    + 4 * eccentricity * y * sinDeg(anomaly) * cosDeg(2 * lambda)
    - 0.5 * y * y * sinDeg(4 * lambda)
    - 1.25 * eccentricity * eccentricity * sinDeg(2 * anomaly)
  );
  return signum(equation) * Math.min(Math.abs(equation), hr(12));
}

/** apparent-from-local (13.20): sundial time from local mean time. */
export const apparentFromLocal = (t, locale) => t + equationOfTime(universalFromLocal(t, locale));
/** local-from-apparent (13.21) */
export const localFromApparent = (t, locale) => t - equationOfTime(universalFromLocal(t, locale));

/** midnight (13.22): standard time of true (apparent) midnight beginning date. */
export const midnight = (date, locale) => standardFromLocal(localFromApparent(date, locale), locale);
/** midday (13.23): standard time of true noon. */
export const midday = (date, locale) => standardFromLocal(localFromApparent(date + hr(12), locale), locale);

/** sidereal-from-moment (13.24): mean sidereal time at Greenwich, in degrees. */
export function siderealFromMoment(t) {
  const c = (t - J2000) / 36525;
  return mod(poly(c, [280.46061837, 36525 * 360.98564736629, 0.000387933, -1 / 38710000]), 360);
}

/** declination (13.26): celestial latitude β and longitude λ to declination. */
export function declination(t, beta, lambda) {
  const epsilon = obliquity(t);
  return arcsinDeg(sinDeg(beta) * cosDeg(epsilon) + cosDeg(beta) * sinDeg(epsilon) * sinDeg(lambda));
}

/** right-ascension (13.27) */
export function rightAscension(t, beta, lambda) {
  const epsilon = obliquity(t);
  return arctanDeg(sinDeg(lambda) * cosDeg(epsilon) - tanDeg(beta) * sinDeg(epsilon), cosDeg(lambda));
}

/** R.D. moment (U.T.) to a JavaScript Date, and back; for display and tests. */
const RD_OF_UNIX_EPOCH = 719163;
export const dateFromMoment = (t) => new Date((t - RD_OF_UNIX_EPOCH) * 86400000);
export const momentFromDate = (d) => d.getTime() / 86400000 + RD_OF_UNIX_EPOCH;

export { fixedFromGregorian };
