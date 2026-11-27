// The month: new moons, lunar position, phase, altitude, distance
// (Calendrical Calculations §13.6, pp. 193–207).

import { mod } from '../core/math.js';
import { searchMin, searchMax, invertAngular } from '../core/search.js';
import {
  sinDeg, cosDeg, arcsinDeg, poly, julianCenturies, universalFromDynamical, J2000,
  rightAscension, declination, siderealFromMoment,
} from './basics.js';
import { solarLongitude, nutation } from './sun.js';

/** mean-synodic-month (13.43) */
export const MEAN_SYNODIC_MONTH = 29.530588853;

// Table 13.3: periodic terms for nth-new-moon.
const NM_V = [-0.40720, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208, -0.00111, -0.00057, 0.00056,
  -0.00042, 0.00042, 0.00038, -0.00024, -0.00007, 0.00004, 0.00004, 0.00003, 0.00003, -0.00003, 0.00003,
  -0.00002, -0.00002, 0.00002];
const NM_W = [0, 1, 0, 0, 1, 1, 2, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const NM_X = [0, 1, 0, 0, -1, 1, 2, 0, 0, 1, 0, 1, 1, -1, 2, 0, 3, 1, 0, 1, -1, -1, 1, 0];
const NM_Y = [1, 0, 2, 0, 1, 1, 0, 1, 1, 2, 3, 0, 0, 2, 1, 2, 0, 1, 2, 1, 1, 1, 3, 4];
const NM_Z = [0, 0, 0, 2, 0, 0, 0, -2, 2, 0, 0, 2, -2, 0, 0, -2, 0, -2, 2, 2, 2, -2, 0, 0];
// Table 13.4: additional planetary corrections.
const NM_I = [251.88, 251.83, 349.42, 84.66, 141.74, 207.14, 154.84, 34.52, 207.19, 291.34, 161.72, 239.56, 331.55];
const NM_J = [0.016321, 26.651886, 36.412478, 18.206239, 53.303771, 2.453732, 7.306860, 27.261239, 0.121824,
  1.844379, 24.198154, 25.513099, 3.592518];
const NM_L = [0.000165, 0.000164, 0.000126, 0.000110, 0.000062, 0.000060, 0.000056, 0.000047, 0.000042,
  0.000040, 0.000037, 0.000035, 0.000023];

/**
 * nth-new-moon (13.44): the moment (U.T.) of the nth new moon after the first
 * new moon after R.D. 0 (before it for negative n). Constants as printed on
 * p. 196 (the first-edition Meeus values).
 */
export function nthNewMoon(n) {
  const n0 = 24724;
  const k = n - n0;
  const c = k / 1236.85;
  const approx = J2000 + poly(c, [5.09765, MEAN_SYNODIC_MONTH * 1236.85, 0.0001337, -0.000000150, 0.00000000073]);
  const capE = poly(c, [1, -0.002516, -0.0000074]);
  const solarAnomaly = poly(c, [2.5534, 1236.85 * 29.10535669, -0.0000218, -0.00000011]);
  const lunarAnomaly = poly(c, [201.5643, 385.81693528 * 1236.85, 0.0107438, 0.00001239, -0.000000058]);
  const moonArgument = poly(c, [160.7108, 390.67050274 * 1236.85, -0.0016341, -0.00000227, 0.000000011]);
  const capOmega = poly(c, [124.7746, -1.56375580 * 1236.85, 0.0020691, 0.00000215]);
  let correction = -0.00017 * sinDeg(capOmega);
  for (let i = 0; i < NM_V.length; i += 1) {
    correction += NM_V[i] * capE ** NM_W[i]
      * sinDeg(NM_X[i] * solarAnomaly + NM_Y[i] * lunarAnomaly + NM_Z[i] * moonArgument);
  }
  const extra = 0.000325 * sinDeg(poly(c, [299.77, 132.8475848, -0.009173]));
  let additional = 0;
  for (let i = 0; i < NM_I.length; i += 1) additional += NM_L[i] * sinDeg(NM_I[i] + NM_J[i] * k);
  return universalFromDynamical(approx + correction + extra + additional);
}

// Mean lunar arguments (13.48)–(13.52).
export const meanLunarLongitude = (c) => mod(poly(c, [218.3164477, 481267.88123421, -0.0015786, 1 / 538841, -1 / 65194000]), 360);
export const lunarElongation = (c) => mod(poly(c, [297.8501921, 445267.1114034, -0.0018819, 1 / 545868, -1 / 113065000]), 360);
export const solarAnomaly = (c) => mod(poly(c, [357.5291092, 35999.0502909, -0.0001536, 1 / 24490000]), 360);
export const lunarAnomaly = (c) => mod(poly(c, [134.9633964, 477198.8675055, 0.0087414, 1 / 69699, -1 / 14712000]), 360);
export const moonNode = (c) => mod(poly(c, [93.2720950, 483202.0175233, -0.0036539, -1 / 3526000, 1 / 863310000]), 360);

// Table 13.5 (and 13.7 for distance): arguments D, M, M', F with sine
// coefficients for longitude and cosine coefficients for distance.
const LON_D = [0, 2, 2, 0, 0, 0, 2, 2, 2, 2, 0, 1, 0, 2, 0, 0, 4, 0, 4, 2, 2, 1, 1, 2, 2, 4, 2, 0, 2, 2, 1, 2, 0,
  0, 2, 2, 2, 4, 0, 3, 2, 4, 0, 2, 2, 2, 4, 0, 4, 1, 2, 0, 1, 3, 4, 2, 0, 1, 2, 2];
const LON_M = [0, 0, 0, 0, 1, 0, 0, -1, 0, -1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, -1, 0, 0, 0, 1, 0, -1, 0, -2,
  1, 2, -2, 0, 0, -1, 0, 0, 1, -1, 2, 2, 1, -1, 0, 0, -1, 0, 1, 0, 1, 0, 0, -1, 2, 1, 0, 0];
const LON_MP = [1, -1, 0, 2, 0, 0, -2, -1, 1, 0, -1, 0, 1, 0, 1, 1, -1, 3, -2, -1, 0, -1, 0, 1, 2, 0, -3, -2, -1,
  -2, 1, 0, 2, 0, -1, 1, 0, -1, 2, -1, 1, -2, -1, -1, -2, 0, 1, 4, 0, -2, 0, 2, 1, -2, -3, 2, 1, -1, 3, -1];
const LON_F = [0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, -2, 2, -2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0,
  0, 0, -2, 2, 0, 2, 0, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0, -2, -2, 0, 0, 0, 0, 0, 0, 0, -2];
const LON_V = [6288774, 1274027, 658314, 213618, -185116, -114332, 58793, 57066, 53322, 45758, -40923, -34720,
  -30383, 15327, -12528, 10980, 10675, 10034, 8548, -7888, -6766, -5163, 4987, 4036, 3994, 3861, 3665, -2689,
  -2602, 2390, -2348, 2236, -2120, -2069, 2048, -1773, -1595, 1215, -1110, -892, -810, 759, -713, -700, 691,
  596, 549, 537, 520, -487, -399, -381, 351, -340, 330, 327, -323, 299, 294, 0];
const DIST_V = [-20905355, -3699111, -2955968, -569925, 48888, -3149, 246158, -152138, -170733, -204586, -129620,
  108743, 104755, 10321, 0, 79661, -34782, -23210, -21636, 24208, 30824, -8379, -16675, -12831, -10445, -11650,
  14403, -7003, 0, 10056, 6322, -9884, 5751, 0, -4950, 4130, 0, -3958, 0, 3258, 2616, -1897, -2117, 2354, 0, 0,
  -1423, -1117, -1571, -1739, 0, -4421, 0, 0, 0, 0, 1165, 0, 0, 8752];

function lunarArguments(t) {
  const c = julianCenturies(t);
  return {
    c,
    capLPrime: meanLunarLongitude(c),
    capD: lunarElongation(c),
    capM: solarAnomaly(c),
    capMPrime: lunarAnomaly(c),
    capF: moonNode(c),
    capE: poly(c, [1, -0.002516, -0.0000074]),
  };
}

/** lunar-longitude (13.47): the moon's apparent geocentric longitude. */
export function lunarLongitude(t) {
  const { c, capLPrime, capD, capM, capMPrime, capF, capE } = lunarArguments(t);
  let sum = 0;
  for (let i = 0; i < LON_V.length; i += 1) {
    sum += LON_V[i] * capE ** Math.abs(LON_M[i]) * sinDeg(LON_D[i] * capD + LON_M[i] * capM + LON_MP[i] * capMPrime + LON_F[i] * capF);
  }
  const correction = sum / 1000000;
  const venus = (3958 / 1000000) * sinDeg(119.75 + c * 131.849);
  const jupiter = (318 / 1000000) * sinDeg(53.09 + c * 479264.29);
  const flatEarth = (1962 / 1000000) * sinDeg(capLPrime - capF);
  return mod(capLPrime + correction + venus + jupiter + flatEarth + nutation(t), 360);
}

// Table 13.6: arguments for lunar-latitude.
const LAT_D = [0, 0, 0, 2, 2, 2, 2, 0, 2, 0, 2, 2, 2, 2, 2, 2, 2, 0, 4, 0, 0, 0, 1, 0, 0, 0, 1, 0, 4, 4, 0, 4, 2, 2,
  2, 2, 0, 2, 2, 2, 2, 4, 2, 2, 0, 2, 1, 1, 0, 2, 1, 2, 0, 4, 4, 1, 4, 1, 4, 2];
const LAT_M = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 1, -1, -1, -1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0,
  0, 0, -1, 0, 0, 0, 0, 1, 1, 0, -1, -2, 0, 1, 1, 1, 1, 1, 0, -1, 1, 0, -1, 0, 0, 0, -1, -2];
const LAT_MP = [0, 1, 1, 0, -1, -1, 0, 2, 1, 2, 0, -2, 1, 0, -1, 0, -1, -1, -1, 0, 0, -1, 0, 1, 1, 0, 0, 3, 0, -1, 1,
  -2, 0, 2, 1, -2, 3, 2, -3, -1, 0, 0, 1, 0, 1, 1, 0, 0, -2, -1, 1, -2, 2, -2, -1, 1, 1, -1, 0, 0];
const LAT_F = [1, 1, -1, -1, 1, -1, 1, 1, -1, -1, -1, -1, 1, -1, 1, 1, -1, -1, -1, 1, 3, 1, 1, 1, -1, -1, -1, 1, -1,
  1, -3, 1, -3, -1, -1, 1, -1, 1, -1, 1, 1, 1, 1, -1, 3, -1, -1, 1, -1, -1, 1, -1, 1, -1, -1, -1, -1, -1, -1, 1];
const LAT_V = [5128122, 280602, 277693, 173237, 55413, 46271, 32573, 17198, 9266, 8822, 8216, 4324, 4200, -3359,
  2463, 2211, 2065, -1870, 1828, -1794, -1749, -1565, -1491, -1475, -1410, -1344, -1335, 1107, 1021, 833, 777,
  671, 607, 596, 491, -451, 439, 422, 421, -366, -351, 331, 315, 302, -283, -229, 223, 223, -220, -220, -185,
  181, -177, 176, 166, -164, 132, -119, 115, 107];

/** lunar-latitude (13.58): the moon's geocentric latitude. */
export function lunarLatitude(t) {
  const { c, capLPrime, capD, capM, capMPrime, capF, capE } = lunarArguments(t);
  let sum = 0;
  for (let i = 0; i < LAT_V.length; i += 1) {
    sum += LAT_V[i] * capE ** Math.abs(LAT_M[i]) * sinDeg(LAT_D[i] * capD + LAT_M[i] * capM + LAT_MP[i] * capMPrime + LAT_F[i] * capF);
  }
  const beta = sum / 1000000;
  const venus = (175 / 1000000) * (sinDeg(119.75 + c * 131.849 + capF) + sinDeg(119.75 + c * 131.849 - capF));
  const flatEarth = (-2235 / 1000000) * sinDeg(capLPrime) + (127 / 1000000) * sinDeg(capLPrime - capMPrime)
    + (-115 / 1000000) * sinDeg(capLPrime + capMPrime);
  const extra = (382 / 1000000) * sinDeg(313.45 + c * 481266.484);
  return beta + venus + flatEarth + extra;
}

/** lunar-distance (13.62): distance between the centers of the Earth and moon, in meters. */
export function lunarDistance(t) {
  const { capD, capM, capMPrime, capF, capE } = lunarArguments(t);
  let correction = 0;
  for (let i = 0; i < DIST_V.length; i += 1) {
    correction += DIST_V[i] * capE ** Math.abs(LON_M[i]) * cosDeg(LON_D[i] * capD + LON_M[i] * capM + LON_MP[i] * capMPrime + LON_F[i] * capF);
  }
  return 385000560 + correction;
}

/**
 * lunar-phase (13.53): the moon's phase in degrees (0° new, 90° first
 * quarter, 180° full, 270° last quarter), checked against nth-new-moon.
 */
export function lunarPhase(t) {
  const phi = mod(lunarLongitude(t) - solarLongitude(t), 360);
  const t0 = nthNewMoon(0);
  const n = Math.round((t - t0) / MEAN_SYNODIC_MONTH);
  const phiPrime = 360 * mod((t - nthNewMoon(n)) / MEAN_SYNODIC_MONTH, 1);
  return Math.abs(phi - phiPrime) > 180 ? phiPrime : phi;
}

// (13.56)–(13.59)
export const NEW = 0;
export const FIRST_QUARTER = 90;
export const FULL = 180;
export const LAST_QUARTER = 270;

/** new-moon-before (13.45): the last new moon before moment t. */
export function newMoonBefore(t) {
  const t0 = nthNewMoon(0);
  const phi = lunarPhase(t);
  const n = Math.round((t - t0) / MEAN_SYNODIC_MONTH - phi / 360);
  return nthNewMoon(searchMax(n - 1, (k) => nthNewMoon(k) < t, { limit: 6 }));
}

/** new-moon-at-or-after (13.46): the first new moon at or after moment t. */
export function newMoonAtOrAfter(t) {
  const t0 = nthNewMoon(0);
  const phi = lunarPhase(t);
  const n = Math.round((t - t0) / MEAN_SYNODIC_MONTH - phi / 360);
  return nthNewMoon(searchMin(n, (k) => nthNewMoon(k) >= t, { limit: 6 }));
}

/** lunar-phase-at-or-before (13.54): the last moment at or before t with lunar phase φ. */
export function lunarPhaseAtOrBefore(phi, t) {
  const tau = t - (MEAN_SYNODIC_MONTH / 360) * mod(lunarPhase(t) - phi, 360);
  return invertAngular(lunarPhase, phi, tau - 2, Math.min(t, tau + 2));
}

/** lunar-phase-at-or-after (13.55): the first moment at or after t with lunar phase φ. */
export function lunarPhaseAtOrAfter(phi, t) {
  const tau = t + (MEAN_SYNODIC_MONTH / 360) * mod(phi - lunarPhase(t), 360);
  return invertAngular(lunarPhase, phi, Math.max(t, tau - 2), tau + 2);
}

/** lunar-altitude (13.61): geocentric altitude of the moon above the horizon at locale. */
export function lunarAltitude(t, locale) {
  const phi = locale.latitude;
  const psi = locale.longitude;
  const lambda = lunarLongitude(t);
  const beta = lunarLatitude(t);
  const alpha = rightAscension(t, beta, lambda);
  const delta = declination(t, beta, lambda);
  const theta0 = siderealFromMoment(t);
  const capH = mod(theta0 + psi - alpha, 360);
  const altitude = arcsinDeg(sinDeg(phi) * sinDeg(delta) + cosDeg(phi) * cosDeg(delta) * cosDeg(capH));
  return mod(altitude + 180, 360) - 180;
}

/** lunar-parallax (13.63): the shift in the moon's altitude seen from the surface. */
export function lunarParallax(t, locale) {
  const geo = lunarAltitude(t, locale);
  const capDelta = lunarDistance(t);
  const alt = 6378140 / capDelta;
  return arcsinDeg(alt * cosDeg(geo));
}

/** topocentric-lunar-altitude (13.64) */
export const topocentricLunarAltitude = (t, locale) => lunarAltitude(t, locale) - lunarParallax(t, locale);

/** Fraction of the moon's disc lit, from the phase angle (mean approximation, not in the book). */
export const lunarIllumination = (phase) => (1 - cosDeg(phase)) / 2;
