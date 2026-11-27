// The year: solar longitude, equinoxes and solstices, precession
// (Calendrical Calculations §13.4–13.5, pp. 185–193).

import { mod } from '../core/math.js';
import { invertAngular } from '../core/search.js';
import { gregorianNewYear } from '../calendars/gregorian.js';
import { sinDeg, cosDeg, arctanDeg, poly, angle, julianCenturies } from './basics.js';

/** mean-tropical-year (13.28) */
export const MEAN_TROPICAL_YEAR = 365.242189;
/** mean-sidereal-year (13.29) */
export const MEAN_SIDEREAL_YEAR = 365.25636;

// Table 13.1: periodic terms for solar-longitude (x: amplitude, y: phase, z: rate).
const SOLAR_X = [403406, 195207, 119433, 112392, 3891, 2819, 1721, 660, 350, 334, 314, 268, 242, 234, 158, 132,
  129, 114, 99, 93, 86, 78, 72, 68, 64, 46, 38, 37, 32, 29, 28, 27, 27, 25, 24, 21, 21, 20, 18, 17, 14, 13, 13,
  13, 12, 10, 10, 10, 10];
const SOLAR_Y = [270.54861, 340.19128, 63.91854, 331.26220, 317.843, 86.631, 240.052, 310.26, 247.23, 260.87,
  297.82, 343.14, 166.79, 81.53, 3.50, 132.75, 182.95, 162.03, 29.8, 266.4, 249.2, 157.6, 257.8, 185.1, 69.9,
  8.0, 197.1, 250.4, 65.3, 162.7, 341.5, 291.6, 98.5, 146.7, 110.0, 5.2, 342.6, 230.9, 256.1, 45.3, 242.9, 115.2,
  151.8, 285.3, 53.3, 126.6, 205.7, 85.9, 146.1];
const SOLAR_Z = [0.9287892, 35999.1376958, 35999.4089666, 35998.7287385, 71998.20261, 71998.4403, 36000.35726,
  71997.4812, 32964.4678, -19.4410, 445267.1117, 45036.8840, 3.1008, 22518.4434, -19.9739, 65928.9345, 9038.0293,
  3034.7684, 33718.148, 3034.448, -2280.773, 29929.992, 31556.493, 149.588, 9037.750, 107997.405, -4444.176,
  151.771, 67555.316, 31556.080, -4561.540, 107996.706, 1221.655, 62894.167, 31437.369, 14578.298, -31931.757,
  34777.243, 1221.999, 62894.511, -4442.039, 107997.909, 119.066, 16859.071, -4.578, 26895.292, -39.127,
  12297.536, 90073.778];

/** nutation (13.31): the wobble of the Earth's axis, in longitude. */
export function nutation(t) {
  const c = julianCenturies(t);
  const capA = poly(c, [124.90, -1934.134, 0.002063]);
  const capB = poly(c, [201.11, 72001.5377, 0.00057]);
  return -0.004778 * sinDeg(capA) - 0.0003667 * sinDeg(capB);
}

/** aberration (13.32): the sun's motion while its light travels to Earth. */
export function aberration(t) {
  const c = julianCenturies(t);
  return 0.0000974 * cosDeg(177.63 + 35999.01848 * c) - 0.005575;
}

/** solar-longitude (13.30): the sun's apparent longitude at moment t (U.T.). */
export function solarLongitude(t) {
  const c = julianCenturies(t);
  let sum = 0;
  for (let i = 0; i < SOLAR_X.length; i += 1) sum += SOLAR_X[i] * sinDeg(SOLAR_Y[i] + SOLAR_Z[i] * c);
  const lambda = 282.7771834 + 36000.76953744 * c + 0.000005729577951308232 * sum;
  return mod(lambda + aberration(t) + nutation(t), 360);
}

// (13.34)–(13.37) and Table 13.2
export const SPRING = 0;
export const SUMMER = 90;
export const AUTUMN = 180;
export const WINTER = 270;

/** solar-longitude-after (13.33): the first moment at or after t when the sun reaches longitude λ. */
export function solarLongitudeAfter(lambda, t) {
  const rate = MEAN_TROPICAL_YEAR / 360;
  const tau = t + rate * mod(lambda - solarLongitude(t), 360);
  const a = Math.max(t, tau - 5);
  const b = tau + 5;
  return invertAngular(solarLongitude, lambda, a, b);
}

/** The moment (U.T.) of an equinox or solstice in Gregorian year g-year. */
export const seasonInGregorian = (season, gYear) => solarLongitudeAfter(season, gregorianNewYear(gYear));

/** estimate-prior-solar-longitude (13.41): a moment within a day before the sun last reached λ. */
export function estimatePriorSolarLongitude(lambda, t) {
  const rate = MEAN_TROPICAL_YEAR / 360;
  const tau = t - rate * mod(solarLongitude(t) - lambda, 360);
  const delta = mod(solarLongitude(tau) - lambda + 180, 360) - 180;
  return Math.min(t, tau - rate * delta);
}

/** precession (13.39): accumulated precession of the equinoxes since J2000. */
export function precession(t) {
  const c = julianCenturies(t);
  const eta = mod(poly(c, [0, angle(0, 0, 47.0029), angle(0, 0, -0.03302), angle(0, 0, 0.000060)]), 360);
  const capP = mod(poly(c, [174.876384, angle(0, 0, -869.8089), angle(0, 0, 0.03536)]), 360);
  const p = mod(poly(c, [0, angle(0, 0, 5029.0966), angle(0, 0, 1.11113), angle(0, 0, 0.000006)]), 360);
  const capA = cosDeg(eta) * sinDeg(capP);
  const capB = cosDeg(capP);
  const arg = arctanDeg(capA, capB);
  return mod(p + capP - arg, 360);
}

/** sidereal-solar-longitude (13.40), relative to a chosen sidereal-start. */
export const siderealSolarLongitude = (t, siderealStart) => mod(solarLongitude(t) - precession(t) + siderealStart, 360);
