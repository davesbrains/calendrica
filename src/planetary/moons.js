// Moon calendars: the big moons where life or settlement is most plausible,
// and Earth's Moon. Each moon keeps one face toward its planet, so its day
// (sunrise to sunrise) is one trip around the planet relative to the Sun,
// the planet hangs fixed in its sky and goes through phases, and once a day,
// in the eclipse seasons, the planet hides the Sun.
//
// Orbits from JPL's planetary satellite mean elements (ssd.jpl.nasa.gov/sats/elem,
// epoch 2000 January 1.5 TDB), copied as published. JPL notes these mean
// elements are not intended for precise ephemerides. The table’s period P
// is not the sidereal period for every moon (its periapsis and node drift:
// Io’s P is 1.7627 days, its orbit 1.7691), so each moon is carried round at
// its sidereal period (Psid: Meeus, Astronomical Algorithms, ch. 44, for the
// Galilean moons; JPL physical parameters for the others) from the table’s
// mean longitude at the epoch, with the node drifting once per Pnode years
// (the table’s node precession period); here they place each moon
// to within a few degrees around its orbit over decades, enough for its day
// and seasons. Node and inclination are measured in the table's reference
// plane: the Laplace plane (pole R.A./Dec. from the same table), the planet's
// equator (IAU pole), or the ecliptic.

import { mod } from '../core/math.js';
import { gregorianFromFixed, fixedFromGregorian } from '../calendars/gregorian.js';
import { heliocentricPosition } from '../astronomy/planets.js';
import { daysTT, ROTATION, PERIODS, sunFromPlanet } from './bodies.js';

const D = Math.PI / 180;
const EPOCH = 730120.5; // 2000 January 1.5 (R.D.)
const OBLIQUITY = 23.4392911;

/**
 * The moons, with JPL mean elements (a km, e, ω, M, i, node in degrees, P
 * sidereal days; frame and Laplace pole as given), and physical data (radius
 * km; surface gravity m/s²; typical surface temperature °C, rounded).
 */
export const MOONS = Object.freeze([
  { id: 'moon', name: 'The Moon', planet: 'earth', planetName: 'Earth', planetRadius: 6378, frame: 'ecliptic', a: 384400, e: 0.0554, w: 318.15, M: 135.27, i: 5.16, node: 125.08, P: 27.322, Psid: 27.321661, Pnode: 18.600, radius: 1737.4, gravity: 1.62, temp: 'about −20 °C on average; 120 °C at noon, −170 °C at night' },
  { id: 'io', name: 'Io', planet: 'jupiter', planetName: 'Jupiter', planetRadius: 71492, frame: 'laplace', poleRA: 268.1, poleDec: 64.5, a: 421800, e: 0.004, w: 49.1, M: 330.9, i: 0.0, node: 0.0, P: 1.762732, Psid: 1.769137786, Pnode: 0, radius: 1821.6, gravity: 1.80, temp: 'about −140 °C, but lava lakes reach over 1,200 °C' },
  { id: 'europa', name: 'Europa', planet: 'jupiter', planetName: 'Jupiter', planetRadius: 71492, frame: 'laplace', poleRA: 268.1, poleDec: 64.5, a: 671100, e: 0.009, w: 45.0, M: 345.4, i: 0.5, node: 184.0, P: 3.525463, Psid: 3.551181041, Pnode: 30.202, radius: 1560.8, gravity: 1.31, temp: 'about −160 °C at the equator, colder at the poles' },
  { id: 'ganymede', name: 'Ganymede', planet: 'jupiter', planetName: 'Jupiter', planetRadius: 71492, frame: 'laplace', poleRA: 268.2, poleDec: 64.6, a: 1070400, e: 0.001, w: 198.3, M: 324.8, i: 0.2, node: 58.5, P: 7.155588, Psid: 7.15455296, Pnode: 137.812, radius: 2634.1, gravity: 1.43, temp: 'about −160 °C' },
  { id: 'callisto', name: 'Callisto', planet: 'jupiter', planetName: 'Jupiter', planetRadius: 71492, frame: 'laplace', poleRA: 268.7, poleDec: 64.8, a: 1882700, e: 0.007, w: 43.8, M: 87.4, i: 0.3, node: 309.1, P: 16.690440, Psid: 16.6890184, Pnode: 577.264, radius: 2410.3, gravity: 1.24, temp: 'about −140 °C' },
  { id: 'enceladus', name: 'Enceladus', planet: 'saturn', planetName: 'Saturn', planetRadius: 60268, frame: 'laplace', poleRA: 40.6, poleDec: 83.5, a: 238400, e: 0.005, w: 119.5, M: 57.0, i: 0.0, node: 0.0, P: 1.370218, Psid: 1.370218, Pnode: 0, radius: 252.1, gravity: 0.11, temp: 'about −200 °C; warmer at the south-pole “tiger stripes”' },
  { id: 'titan', name: 'Titan', planet: 'saturn', planetName: 'Saturn', planetRadius: 60268, frame: 'laplace', poleRA: 36.4, poleDec: 84.0, a: 1221900, e: 0.029, w: 78.3, M: 11.7, i: 0.3, node: 78.6, P: 15.945448, Psid: 15.945421, Pnode: 687.370, radius: 2574.7, gravity: 1.35, temp: 'about −179 °C, under air 1.5 times as thick as Earth’s' },
  { id: 'titania', name: 'Titania', planet: 'uranus', planetName: 'Uranus', planetRadius: 25559, frame: 'equatorial', a: 436298, e: 0.002, w: 184.0, M: 68.1, i: 0.1, node: 29.5, P: 8.705869, Psid: 8.7058717, Pnode: 1644.649, radius: 788.4, gravity: 0.37, temp: 'about −200 °C' },
  { id: 'triton', name: 'Triton', planet: 'neptune', planetName: 'Neptune', planetRadius: 24764, frame: 'equatorial', a: 354800, e: 0.000, w: 0.0, M: 63.0, i: 157.3, node: 177.7, P: 5.8792, Psid: 5.876854, Pnode: 299.4, radius: 1353.4, gravity: 0.78, temp: 'about −235 °C, the coldest surface measured in the solar system' },
].map(Object.freeze));

export const moonById = (id) => MOONS.find((m) => m.id === id);

const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const radec = (ra, dec) => [Math.cos(dec * D) * Math.cos(ra * D), Math.cos(dec * D) * Math.sin(ra * D), Math.sin(dec * D)];
const eclToEq = ([x, y, z]) => [x, y * Math.cos(OBLIQUITY * D) - z * Math.sin(OBLIQUITY * D), y * Math.sin(OBLIQUITY * D) + z * Math.cos(OBLIQUITY * D)];

/** The pole of a moon's reference plane (ICRF unit vector). */
function framePole(m, t) {
  if (m.frame === 'laplace') return { ra: m.poleRA, dec: m.poleDec };
  if (m.frame === 'ecliptic') return { ra: 270, dec: 90 - OBLIQUITY };
  const d = daysTT(t);
  const r = ROTATION[m.planet](d, d / 36525);
  return { ra: r.ra, dec: r.dec };
}

/** The moon's position relative to its planet (ICRF, km) at moment t, from its mean elements (circular approximation). */
export function moonPosition(id, t) {
  const m = moonById(id);
  const { ra, dec } = framePole(m, t);
  const Z = radec(ra, dec);
  const X = [Math.cos((ra + 90) * D), Math.sin((ra + 90) * D), 0];
  const Y = cross(Z, X);
  // The node drifts once per Pnode years: backwards for a forward orbit, forwards for a backward one (Triton).
  const nodeNow = m.node - (Math.sign(Math.cos(m.i * D)) || 1) * (m.Pnode ? 360 / (m.Pnode * 365.25) : 0) * (t - EPOCH);
  // Mean longitude from the table at the epoch, carried at the sidereal rate; measured from the node it is the argument of latitude.
  const u = (m.node + m.w + m.M + (360 / m.Psid) * (t - EPOCH) - nodeNow) * D;
  const O = nodeNow * D;
  const ci = Math.cos(m.i * D);
  const p = [Math.cos(O) * Math.cos(u) - Math.sin(O) * Math.sin(u) * ci, Math.sin(O) * Math.cos(u) + Math.cos(O) * Math.sin(u) * ci, Math.sin(u) * Math.sin(m.i * D)];
  return [0, 1, 2].map((k) => m.a * (p[0] * X[k] + p[1] * Y[k] + p[2] * Z[k]));
}

/** Direction of the Sun from the moon's planet (ICRF unit vector). */
function sunDirection(planet, t) {
  const h = heliocentricPosition(planet, t);
  return unit(eclToEq([-h.x, -h.y, -h.z]));
}

/** Length of the moon's day, sunrise to sunrise, in Earth days. */
export function moonDayLength(id) {
  const m = moonById(id);
  const Y = PERIODS[m.planet].orbit;
  return m.i > 90 ? 1 / (1 / m.Psid + 1 / Y) : 1 / (1 / m.Psid - 1 / Y);
}

/**
 * The sky of a moon at moment t, as seen from the point that faces its planet
 * (where the planet stands overhead):
 * - localTime: hours 0–24 (noon 12) there; at noon the moon is behind the
 *   planet from the Sun, so noon is when eclipses happen, and the planet shows
 *   its night side (new);
 * - planetLit: the fraction of the planet's disc lit, 1 at local midnight;
 * - waxing: whether that fraction is growing;
 * - eclipsed: the moon is in the planet's shadow;
 * - planetSize: the planet's apparent diameter (degrees);
 * - sunLatitude: where the Sun stands north or south of the planet's equator
 *   (the season, shared by moons orbiting in that plane);
 * - sunDistance: the planet's distance from the Sun (AU).
 */
export function moonSky(id, t) {
  const m = moonById(id);
  const r = moonPosition(id, t);
  const r2 = moonPosition(id, t + 0.01);
  const mh = unit(r);
  const h = unit(cross(r, r2)); // the orbit's pole, in the sense of motion
  const s = sunDirection(m.planet, t);
  // The Sun's direction projected into the orbit plane; local noon when the moon is opposite it.
  const sp = unit(s.map((x, k) => x - dot(s, h) * h[k]));
  const anti = sp.map((x) => -x);
  const angle = Math.atan2(dot(cross(anti, mh), h), dot(anti, mh)) / D; // degrees travelled since noon
  const localTime = mod(12 + angle / 15, 24);
  const cosPhase = dot(mh, s);
  const planetLit = (1 + cosPhase) / 2;
  const off = Math.hypot(...r.map((x, k) => x - dot(r, s) * s[k]));
  const eclipsed = dot(r, s) < 0 && off < m.planetRadius;
  const { declination, distance } = sunFromPlanet(m.planet, t);
  return {
    localTime,
    planetLit,
    waxing: localTime >= 12, // after noon the lit part of the planet grows toward full at midnight
    eclipsed,
    planetSize: (2 * Math.asin(m.planetRadius / m.a)) / D,
    sunLatitude: declination,
    sunDistance: distance,
  };
}

/** Whether eclipses can happen at moment t: the Sun close enough to the moon's orbit plane for the planet's shadow (out to its faint outer edge) to reach it. */
export function eclipseSeason(id, t) {
  const m = moonById(id);
  const r = moonPosition(id, t);
  const h = unit(cross(r, moonPosition(id, t + 0.01)));
  const s = sunDirection(m.planet, t);
  // The shadow's outer (penumbral) edge at the moon's distance, widened by the moon's own radius.
  const sunRadius = (0.2666 * D) / sunFromPlanet(m.planet, t).distance;
  const reach = m.planetRadius + m.a * Math.tan(sunRadius) + m.radius;
  return Math.abs(Math.asin(dot(s, h))) < Math.asin(Math.min(1, reach / m.a));
}

/** A moon's calendar date at moment t: the planet's year (Earth's: the Gregorian year), and the moon's day of it. */
function moonDate(m, planetDate) {
  return (t) => {
    let year;
    let yearStart;
    let yearEnd;
    let ls = null;
    let season = null;
    if (m.planet === 'earth') {
      year = gregorianFromFixed(Math.floor(t)).year;
      yearStart = fixedFromGregorian({ year, month: 1, day: 1 });
      yearEnd = fixedFromGregorian({ year: year + 1, month: 1, day: 1 });
    } else {
      const pd = planetDate(t);
      ({ year, yearStart, yearEnd, ls, season } = pd);
    }
    const S = moonDayLength(m.id);
    const sky = moonSky(m.id, t);
    // Days start at local midnight where the planet stands overhead (the planet full).
    const lt0 = moonSky(m.id, yearStart).localTime;
    const firstMidnight = yearStart + (mod(24 - lt0, 24) / 24) * S;
    const day = Math.floor((t - firstMidnight) / S) + 1 + (lt0 === 0 ? 0 : 1);
    const dayStart = t - (sky.localTime / 24) * S;
    return { year, yearStart, yearEnd, ls, season, day, dayStart, dayLength: S, ...sky };
  };
}

/**
 * The moon calendars, in the same shape as PLANETARY_CALENDARS: id, moon,
 * planet, name, dateAt(t), format and short, and design notes. `planetDate`
 * is the planet's own calendar (for the year and seasons), passed in to avoid
 * a circular import.
 */
export function makeMoonCalendars(planetCalendar) {
  return Object.freeze(MOONS.map((m) => {
    const pc = m.planet === 'earth' ? null : planetCalendar(`planet-${m.planet}`);
    const dateAt = moonDate(m, pc ? pc.dateAt : null);
    const S = moonDayLength(m.id);
    const dayText = S < 2 ? `${(S * 24).toFixed(1)} Earth hours` : `${S.toFixed(2)} Earth days`;
    return Object.freeze({
      id: `moon-${m.id}`,
      moon: m.id,
      planet: m.planet,
      name: m.name,
      clocks: `${dayText} day (one trip around ${m.planetName}); ${m.planetName}’s ${m.planet === 'earth' ? 'year' : 'year for the seasons'}`,
      design: `${m.name} keeps one face toward ${m.planetName}, so its day lasts one trip around it: ${dayText}. ${m.planetName} hangs fixed in the sky of the near side, going through phases each day; around noon, in the eclipse seasons, it hides the Sun. Days are counted through ${m.planet === 'earth' ? 'the Earth year' : `${m.planetName}’s year`}, starting at local midnight where ${m.planetName} stands overhead.`,
      dateAt,
      format: (d) => `${m.planet === 'earth' ? '' : `${m.planetName} Year `}${d.year} · Day ${d.day} · ${String(Math.floor(d.localTime)).padStart(2, '0')}:${String(Math.floor((d.localTime % 1) * 60)).padStart(2, '0')}`,
      short: (d) => `${d.year} ${d.day} ${Math.floor(d.localTime)}`,
    });
  }));
}

/** A moon's mean longitude (degrees) at moment t: where it is round its orbit, from the table's epoch at the sidereal rate. */
export function moonMeanLongitude(id, t) {
  const m = moonById(id);
  return mod(m.node + m.w + m.M + (360 / m.Psid) * (t - EPOCH), 360);
}

/** A moon's mean anomaly (degrees) at moment t: 0 when closest to its planet, 180 when farthest (JPL's M at the table's rate P). */
export function moonMeanAnomaly(id, t) {
  const m = moonById(id);
  return mod(m.M + (360 / m.P) * (t - EPOCH), 360);
}
