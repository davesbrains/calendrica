// Planetary geometry for the planetary calendars (markdowns/Planetary_Calendars_Transcription.md).
// Not from either book. Orbits come from the JPL approximate elements of
// src/astronomy/planets.js. Poles and rotation come from the IAU Working Group
// on Cartographic Coordinates and Rotational Elements (2009/2015), checked
// against astronomy-engine. From these we get each planet's seasons
// (planetocentric solar longitude Ls, from its northern spring equinox) and
// its local solar time at a reference meridian.

import { mod } from '../core/math.js';
import { ephemerisCorrection } from '../astronomy/basics.js';
import { heliocentricPosition } from '../astronomy/planets.js';

const D = Math.PI / 180;
export const RD_J2000 = 730120.5; // 1 Jan 2000, 12:00 (TT)
/** Days of Terrestrial Time since J2000.0 at moment t (U.T., R.D.). */
export const daysTT = (t) => t + ephemerisCorrection(t) - RD_J2000;

const vec = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const n = Math.hypot(...a); return [a[0] / n, a[1] / n, a[2] / n]; },
};
export { vec };

const OBLIQUITY_J2000 = 23.4392911;
/** J2000 ecliptic vector → ICRF (J2000 equatorial). */
const eclToEq = ([x, y, z]) => {
  const c = Math.cos(OBLIQUITY_J2000 * D);
  const s = Math.sin(OBLIQUITY_J2000 * D);
  return [x, c * y - s * z, s * y + c * z];
};
const radec = (ra, dec) => [Math.cos(dec * D) * Math.cos(ra * D), Math.cos(dec * D) * Math.sin(ra * D), Math.sin(dec * D)];

/**
 * IAU rotational elements: north pole (α₀, δ₀ in degrees, equatorial J2000)
 * and prime meridian W (degrees), at d days and T centuries (TT) from J2000.
 */
export const ROTATION = Object.freeze({
  mercury: (d, T) => ({ ra: 281.0103 - 0.0328 * T, dec: 61.4155 - 0.0049 * T, w: 329.5988 + 6.1385108 * d }),
  venus: () => ({ ra: 272.76, dec: 67.16 }),
  earth: (d, T) => ({ ra: -0.641 * T, dec: 90 - 0.557 * T, w: 190.147 + 360.9856235 * d }),
  mars: (d, T) => ({ ra: 317.68143 - 0.1061 * T, dec: 52.8865 - 0.0609 * T, w: 176.630 + 350.89198226 * d }),
  jupiter: (d, T) => ({ ra: 268.056595 - 0.006499 * T, dec: 64.495303 + 0.002413 * T, w: 284.95 + 870.536 * d }),
  saturn: (d, T) => ({ ra: 40.589 - 0.036 * T, dec: 83.537 - 0.004 * T, w: 38.90 + 810.7939024 * d }),
  uranus: (d) => ({ ra: 257.311, dec: -15.175, w: 203.81 - 501.1600928 * d }),
  neptune: (d, T) => {
    const n = (357.85 + 52.316 * T) * D;
    return { ra: 299.36 + 0.70 * Math.sin(n), dec: 43.46 - 0.51 * Math.cos(n), w: 249.978 + 541.1397757 * d - 0.48 * Math.sin(n) };
  },
});
// Venus's prime meridian is defined with the pole above; kept separate for clarity.
const VENUS_W = (d) => 160.20 - 1.4813688 * d;

/** Sidereal rotation period (days; negative for retrograde) and orbital period (days). */
export const PERIODS = Object.freeze({
  mercury: { rotation: 58.6462, orbit: 87.9691 },
  venus: { rotation: -243.0185, orbit: 224.701 },
  earth: { rotation: 0.99726968, orbit: 365.256363 },
  mars: { rotation: 1.02595676, orbit: 686.98 },
  jupiter: { rotation: 0.41354, orbit: 4332.589 },
  saturn: { rotation: 0.44401, orbit: 10759.22 },
  uranus: { rotation: -0.71833, orbit: 30685.4 },
  neptune: { rotation: 0.67125, orbit: 60189 },
});

/** Mean solar day (days): 1 / (1/P_rot − 1/P_orb), with signs for retrograde rotation. */
export function solarDayLength(planet) {
  const { rotation, orbit } = PERIODS[planet];
  return Math.abs(1 / (1 / rotation - 1 / orbit));
}

function rotationAt(planet, t) {
  const d = daysTT(t);
  const r = ROTATION[planet](d, d / 36525);
  if (planet === 'venus') r.w = VENUS_W(d);
  return r;
}

/** Heliocentric position (ICRF, AU) and velocity (AU/day) of a planet. */
function stateOf(planet, t) {
  const r = eclToEq(Object.values(heliocentricPosition(planet, t)));
  const r2 = eclToEq(Object.values(heliocentricPosition(planet, t + 0.5)));
  const r1 = eclToEq(Object.values(heliocentricPosition(planet, t - 0.5)));
  return { r, v: vec.sub(r2, r1) };
}

/**
 * The sun as seen from a planet at moment t:
 * - ls: planetocentric solar longitude, 0° at the northern spring equinox;
 * - declination: the sun's declination over the planet's equator (subsolar latitude);
 * - distance: AU.
 */
export function sunFromPlanet(planet, t) {
  const { r, v } = stateOf(planet, t);
  const { ra, dec } = rotationAt(planet, t);
  const pole = radec(ra, dec);
  const h = vec.norm(vec.cross(r, v));
  const s = vec.norm(vec.scale(r, -1));
  const equinox = vec.norm(vec.cross(pole, h));
  const ls = mod(Math.atan2(vec.dot(s, vec.cross(h, equinox)), vec.dot(s, equinox)) / D, 360);
  return { ls, declination: Math.asin(vec.dot(s, pole)) / D, distance: Math.hypot(...r) };
}

/**
 * Local solar time (hours 0–24, noon = 12) at a planet's prime meridian, or
 * at east longitude `lon`, from the IAU prime meridian: the true (apparent)
 * solar time, counted in the sense of the planet's rotation.
 */
export function localSolarTime(planet, t, lon = 0) {
  const { r } = stateOf(planet, t);
  const { ra, dec, w } = rotationAt(planet, t);
  const pole = radec(ra, dec);
  const node = [Math.cos((ra + 90) * D), Math.sin((ra + 90) * D), 0];
  const meridian = vec.add(vec.scale(node, Math.cos(w * D)), vec.scale(vec.cross(pole, node), Math.sin(w * D)));
  const s = vec.norm(vec.scale(r, -1));
  const sunLon = Math.atan2(vec.dot(s, vec.cross(pole, meridian)), vec.dot(s, meridian)) / D;
  const spin = Math.sign(PERIODS[planet].rotation);
  const hourAngle = mod((lon - sunLon) * spin, 360);
  return mod(12 + hourAngle / 15, 24);
}

/** Heliocentric distance and true anomaly-like angle: the planet's heliocentric ecliptic longitude (J2000). */
export function heliocentricLongitude(planet, t) {
  const { x, y } = heliocentricPosition(planet, t);
  return mod(Math.atan2(y, x) / D, 360);
}

/** First moment at or after t when f(t) (an angle increasing through 0–360) reaches target. */
export function angleCrossing(f, target, t, period, { tolerance = 1e-5 } = {}) {
  // Coarse step to bracket, then bisect.
  const step = period / 72;
  let a = t;
  let fa = mod(f(a) - target, 360);
  for (let i = 0; i < 80; i += 1) {
    const b = a + step;
    const fb = mod(f(b) - target, 360);
    if (fb < fa && fa - fb > 180) {
      let lo = a;
      let hi = b;
      while (hi - lo > tolerance) {
        const mid = (lo + hi) / 2;
        if (mod(f(mid) - target, 360) > 180) lo = mid; else hi = mid;
      }
      return hi;
    }
    a = b;
    fa = fb;
  }
  throw new RangeError('angleCrossing: no crossing found');
}

/** Last moment before t when f reaches target. */
export function angleCrossingBefore(f, target, t, period) {
  return angleCrossing(f, target, t - period * 1.05, period) <= t
    ? (() => { let c = angleCrossing(f, target, t - period * 1.05, period); let n; while ((n = angleCrossing(f, target, c + period / 72, period)) <= t) c = n; return c; })()
    : angleCrossing(f, target, t - period * 2.1, period);
}
