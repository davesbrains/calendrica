// Planet positions and Maya planetary cycles. NOT in Calendrical Calculations:
// chapter 13 covers only the sun and moon. Positions use the Keplerian
// elements of E. M. Standish, “Keplerian Elements for Approximate Positions of
// the Major Planets” (JPL), Table 1, intended for 1800–2050 C.E., where they
// agree with the full ephemeris to within a few arcminutes; outside that range
// accuracy degrades gradually. Tested against astronomy-engine.

import { mod } from '../core/math.js';
import { sinDeg, cosDeg, julianCenturies } from './basics.js';
import { fixedFromGregorian } from '../calendars/gregorian.js';

// [a (AU), e, I (°), L (°), ϖ (°), Ω (°)] and their rates per Julian century.
const ELEMENTS = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
    [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
    [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503],
    [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};

/** Heliocentric ecliptic position (J2000 ecliptic and equinox, AU) of a planet at moment t (U.T.). */
export function heliocentricPosition(planet, t) {
  const capT = julianCenturies(t);
  const [base, rate] = ELEMENTS[planet];
  const [a, e, capI, capL, varpi, capOmega] = base.map((v, i) => v + rate[i] * capT);
  const omega = varpi - capOmega;
  const capM = mod(capL - varpi + 180, 360) - 180;
  // Kepler's equation E − e·sin E = M, in degrees.
  const eDeg = (e * 180) / Math.PI;
  let capE = capM + eDeg * sinDeg(capM);
  for (let i = 0; i < 30; i += 1) {
    const delta = (capM - (capE - eDeg * sinDeg(capE))) / (1 - e * cosDeg(capE));
    capE += delta;
    if (Math.abs(delta) < 1e-8) break;
  }
  const xp = a * (cosDeg(capE) - e);
  const yp = a * Math.sqrt(1 - e * e) * sinDeg(capE);
  const [co, so, cO, sO, cI, sI] = [cosDeg(omega), sinDeg(omega), cosDeg(capOmega), sinDeg(capOmega), cosDeg(capI), sinDeg(capI)];
  return {
    x: (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
    y: (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
    z: so * sI * xp + co * sI * yp,
  };
}

const lonOf = ({ x, y }) => mod((Math.atan2(y, x) * 180) / Math.PI, 360);
/** General precession in longitude since J2000 (≈ 5029.0966″ per century), to refer J2000 longitudes to the equinox of date. */
const precessionSinceJ2000 = (t) => (5029.0966 / 3600) * julianCenturies(t);

export const PLANETS = Object.freeze(['mercury', 'venus', 'mars', 'jupiter', 'saturn']);

/** Semi-major axes (AU) at J2000, for drawing orbits. */
export const ORBIT_RADII = Object.freeze(Object.fromEntries(Object.entries(ELEMENTS).map(([k, [base]]) => [k, base[0]])));

/** Heliocentric ecliptic longitude (equinox of date, degrees) and distance (AU) of a planet or 'earth'. */
export function heliocentricView(planet, t) {
  const p = heliocentricPosition(planet, t);
  return {
    longitude: mod(lonOf(p) + precessionSinceJ2000(t), 360),
    distance: Math.hypot(p.x, p.y, p.z),
  };
}
const INFERIOR = new Set(['mercury', 'venus']);

/**
 * Maya synodic periods (days) as used by the reference viewer
 * (git.batts.cloud/vbatts/mayan-cal): attested in the codices for Venus,
 * Mars, and the moon; proposed (debated) for the others. Mean synodic periods
 * for comparison.
 */
export const MAYA_CYCLES = Object.freeze({
  moon: { maya: 11960 / 405, mean: 29.530589, status: 'attested', note: 'Dresden Codex lunar series: 405 lunations in 11,960 days' },
  mercury: { maya: 116, mean: 115.8775, status: 'debated' },
  venus: { maya: 584, mean: 583.92, status: 'attested', note: 'Dresden Codex Venus table' },
  mars: { maya: 780, mean: 779.94, status: 'attested', note: 'Dresden Codex Mars table' },
  jupiter: { maya: 399, mean: 398.88, status: 'debated' },
  saturn: { maya: 378, mean: 378.09, status: 'debated' },
});

/** The interval the JPL approximate elements (Standish, Table 1) were fitted to, in Gregorian years. */
export const PLANET_MODEL_RANGE = Object.freeze({ from: 1800, to: 2050, source: 'JPL approximate elements (Standish, Table 1)' });
const MODEL_START = fixedFromGregorian({ year: 1800, month: 1, day: 1 });
const MODEL_END = fixedFromGregorian({ year: 2051, month: 1, day: 1 });
/** True when moment t lies outside the fitted interval, so planet positions there are extrapolated. */
export const isExtrapolated = (t) => t < MODEL_START || t >= MODEL_END;

/**
 * Synodic phase (0–1) of a planet against Earth from heliocentric longitudes:
 * 0 at conjunction with the sun (inferior conjunction for Mercury and Venus),
 * 0.5 at opposition (superior conjunction for Mercury and Venus).
 */
export function synodicPhase(planet, t) {
  const p = lonOf(heliocentricPosition(planet, t));
  const e = lonOf(heliocentricPosition('earth', t));
  return INFERIOR.has(planet) ? mod(p - e, 360) / 360 : mod(e - p - 180, 360) / 360;
}

/**
 * The next moment after t when the planet reaches synodic phase `target`
 * (0 conjunction, 0.5 opposition or superior conjunction), found on the real
 * orbits, not by the mean cycle: the two differ by weeks for eccentric Mars.
 */
export function nextSynodicEvent(planet, t, target) {
  const period = MAYA_CYCLES[planet].mean;
  const gap = (x) => mod(target - synodicPhase(planet, x), 1); // falls to 0 at the event
  const step = period / 90;
  let a = t;
  let ga = gap(a);
  for (let i = 0; i < 200; i += 1) {
    const b = a + step;
    const gb = gap(b);
    if (gb > ga + 0.5) { // wrapped: the event lies between a and b
      let [lo, hi] = [a, b];
      for (let k = 0; k < 50; k += 1) {
        const mid = (lo + hi) / 2;
        if (gap(mid) > 0.5) hi = mid; else lo = mid;
      }
      return hi;
    }
    [a, ga] = [b, gb];
  }
  return null;
}

/** The moment of closest approach to Earth within `window` days of moment t (by golden-section search). */
export function closestApproach(planet, t, window = 30) {
  const dist = (x) => {
    const p = heliocentricPosition(planet, x);
    const e = heliocentricPosition('earth', x);
    return Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z);
  };
  let [lo, hi] = [t - window, t + window];
  for (let k = 0; k < 60; k += 1) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    if (dist(m1) < dist(m2)) hi = m2; else lo = m1;
  }
  const at = (lo + hi) / 2;
  return { moment: at, distance: dist(at) };
}

/**
 * Geocentric view of a planet at moment t: ecliptic longitude of date and
 * latitude (degrees), distance (AU), elongation from the sun, morning or
 * evening sky, retrograde motion, and synodic phase (0 at conjunction:
 * inferior conjunction for Mercury and Venus).
 */
export function planetView(planet, t) {
  const p = heliocentricPosition(planet, t);
  const earth = heliocentricPosition('earth', t);
  const g = { x: p.x - earth.x, y: p.y - earth.y, z: p.z - earth.z };
  const distance = Math.hypot(g.x, g.y, g.z);
  const precess = precessionSinceJ2000(t);
  const longitude = mod(lonOf(g) + precess, 360);
  const latitude = (Math.asin(g.z / distance) * 180) / Math.PI;
  const sunLongitude = mod(lonOf({ x: -earth.x, y: -earth.y }) + precess, 360);
  const sun = { x: -earth.x, y: -earth.y, z: -earth.z };
  const elongation = (Math.acos((g.x * sun.x + g.y * sun.y + g.z * sun.z) / (distance * Math.hypot(sun.x, sun.y, sun.z))) * 180) / Math.PI;
  const east = mod(longitude - sunLongitude, 360) < 180; // east of the sun: seen after sunset
  const tooClose = elongation < (INFERIOR.has(planet) ? 10 : 15);
  // Retrograde: geocentric longitude decreasing over a day.
  const p2 = heliocentricPosition(planet, t + 1);
  const e2 = heliocentricPosition('earth', t + 1);
  const motion = mod(lonOf({ x: p2.x - e2.x, y: p2.y - e2.y }) - lonOf(g) + 180, 360) - 180;
  const helioPlanet = lonOf(p);
  const helioEarth = lonOf(earth);
  const phase = INFERIOR.has(planet)
    ? mod(helioPlanet - helioEarth, 360) / 360
    : mod(helioEarth - helioPlanet - 180, 360) / 360;
  const cycle = MAYA_CYCLES[planet];
  return {
    planet,
    longitude,
    latitude,
    distance,
    heliocentricDistance: Math.hypot(p.x, p.y, p.z),
    elongation,
    sky: tooClose ? 'too close to the sun' : east ? 'evening sky' : 'morning sky',
    retrograde: motion < 0,
    synodicPhase: phase,
    mayaCycleDay: Math.round(phase * cycle.maya * 10) / 10,
    mayaPeriod: cycle.maya,
    meanSynodicPeriod: cycle.mean,
    mayaStatus: cycle.status,
  };
}
