// Richer astronomy for the Mars, Jupiter and Saturn faces.
//
// Mars: the climate year by solar longitude, Earth–Mars geometry (distance,
// signal delay, oppositions, solar conjunctions, launch windows), and the sky
// over a station with Phobos and Deimos.
// Jupiter: the Laplace resonance of Io, Europa and Ganymede, and the moons'
// paths for a strip chart.
// Saturn: the rings' shadow on the globe, the spoke season, and Titan's seasons.
//
// Sources: Mars climate after the Mars Climate Database seasons (dust storm
// season Lₛ 180°–330°, aphelion cloud belt Lₛ ≈ 40°–140°); Phobos and Deimos from
// JPL's mean orbital elements (epoch J2000, Laplace plane taken as Mars's
// equator, so positions are approximate — periods and sky motion are exact);
// Saturn's ring radii from the Cassini mission (in Saturn equatorial radii).

import { mod } from '../core/math.js';
import { heliocentricPosition, nextSynodicEvent, closestApproach } from '../astronomy/planets.js';
import { daysTT, ROTATION, sunFromPlanet, angleCrossing, localSolarTime, solarDayLength } from './bodies.js';
import { galileanMoons } from './jupiter-moons.js';
import { marsSolDate, momentFromMarsSolDate } from './mars.js';

const D = Math.PI / 180;

// ---------------------------------------------------------------------------
// Mars

/** The climate year: phenomena by solar longitude (northern-hemisphere names). */
export const MARS_CLIMATE = Object.freeze([
  { id: 'clouds', name: 'Aphelion cloud belt', from: 40, to: 140, note: 'water-ice clouds over the tropics, near aphelion (Lₛ 71°)' },
  { id: 'dust', name: 'Dust storm season', from: 180, to: 330, note: 'regional and global dust storms, around perihelion (Lₛ 251°)' },
  { id: 'north-cap', name: 'North cap retreats', from: 0, to: 90, note: 'the seasonal CO₂ frost sublimes in northern spring' },
  { id: 'south-cap', name: 'South cap retreats', from: 180, to: 270, note: 'the seasonal CO₂ frost sublimes in southern spring' },
].map(Object.freeze));
export const MARS_PERIHELION_LS = 251;
export const MARS_APHELION_LS = 71;

/** Phenomena active at solar longitude ls. */
export const marsClimateAt = (ls) => MARS_CLIMATE.filter((c) => ls >= c.from && ls < c.to);

/**
 * Mars's surface air pressure through the year, 0 (thinnest) to 1 (fullest),
 * by solar longitude: a schematic of the shape the Viking landers recorded —
 * thinnest near Lₛ 150° (the south cap largest), fullest near Lₛ 250°, with a
 * lesser dip near Lₛ 345° — smoothly joined. A shape, not data: the real
 * swing is about 25–30% and varies with the site.
 */
export function marsPressureSchematic(ls) {
  const pts = [[0, 0.55], [60, 0.65], [150, 0], [250, 1], [345, 0.45], [360, 0.55]];
  const x = mod(ls, 360);
  for (let i = 1; i < pts.length; i += 1) {
    if (x <= pts[i][0]) {
      const [[a, pa], [b, pb]] = [pts[i - 1], pts[i]];
      const f = (x - a) / (b - a);
      return pa + (pb - pa) * (0.5 - 0.5 * Math.cos(Math.PI * f));
    }
  }
  return pts[0][1];
}

const vlen = (v) => Math.hypot(v.x, v.y, v.z);
const lonOf = (p) => mod(Math.atan2(p.y, p.x) / D, 360);

/**
 * Earth–Mars geometry at moment t: distance (AU), one-way light time
 * (minutes), the Mars–Earth heliocentric angle, the next opposition and the
 * closest approach that follows within days of it, the next solar
 * conjunction, and an idealized transfer marker: the moment Mars leads Earth
 * by about 44°, the phase angle of a Hohmann transfer on circular orbits (a
 * rule of thumb; real launch periods are planned from full trajectories).
 * Opposition and conjunction come from the shared synodic-event search, so
 * every view that reports them agrees.
 */
export function earthMars(t) {
  const e = heliocentricPosition('earth', t);
  const m = heliocentricPosition('mars', t);
  const distance = vlen({ x: m.x - e.x, y: m.y - e.y, z: m.z - e.z });
  const angle = (x) => mod(lonOf(heliocentricPosition('mars', x)) - lonOf(heliocentricPosition('earth', x)), 360);
  const nextOpposition = nextSynodicEvent('mars', t, 0.5);
  const closest = closestApproach('mars', nextOpposition);
  return {
    distance,
    lightMinutes: (distance * 149597870.7) / 299792.458 / 60,
    angle: angle(t),
    nextOpposition,
    nextClosestApproach: closest.moment,
    closestDistance: closest.distance,
    nextConjunction: nextSynodicEvent('mars', t, 0),
    // Mars 44° ahead of Earth: synodic phase (Earth − Mars − 180°) = (−44 − 180) mod 360 = 136°.
    nextTransferMarker: nextSynodicEvent('mars', t, 136 / 360),
  };
}

/** Phobos and Deimos: JPL mean elements (a in km, period in days, mean longitude at J2000). */
export const MARS_MOONS = Object.freeze([
  { id: 'phobos', name: 'Phobos', a: 9376, period: 0.31891023, l0: mod(207.784 + 150.247 + 91.059, 360) },
  { id: 'deimos', name: 'Deimos', a: 23458, period: 1.263, l0: mod(24.525 + 290.496 + 296.23, 360) },
].map(Object.freeze));
export const MARS_RADIUS = 3389.5;
/** Jezero Crater, Perseverance's landing site. */
export const JEZERO = Object.freeze({ name: 'Jezero Crater', latitude: 18.38, longitude: 77.58 });

/**
 * The sky over a Mars site at moment t: altitude (degrees) of the Sun,
 * Phobos and Deimos, and their east longitudes in the body frame.
 */
export function marsSky(t, site = JEZERO) {
  const d = daysTT(t);
  const { w } = ROTATION.mars(d, d / 36525);
  const sun = sunFromPlanet('mars', t);
  // The Sun's east longitude in the body frame: from local solar time at longitude 0.
  const sunLon = mod(-(localSolarTime('mars', t) - 12) * 15, 360);
  const o = { lat: site.latitude * D, lon: site.longitude * D };
  const zenith = [Math.cos(o.lat) * Math.cos(o.lon), Math.cos(o.lat) * Math.sin(o.lon), Math.sin(o.lat)];
  const altitude = (v) => {
    const top = [v[0] - zenith[0] * MARS_RADIUS, v[1] - zenith[1] * MARS_RADIUS, v[2] - zenith[2] * MARS_RADIUS];
    const n = Math.hypot(...top);
    return Math.asin((top[0] * zenith[0] + top[1] * zenith[1] + top[2] * zenith[2]) / n) / D;
  };
  const far = 2.28e8; // km, the Sun's distance from Mars — effectively infinite
  const sunVec = [Math.cos(sun.declination * D) * Math.cos(sunLon * D) * far, Math.cos(sun.declination * D) * Math.sin(sunLon * D) * far, Math.sin(sun.declination * D) * far];
  const moons = MARS_MOONS.map((m) => {
    const u = m.l0 + (360 / m.period) * d;
    const lon = mod(u - w, 360);
    const v = [m.a * Math.cos(lon * D), m.a * Math.sin(lon * D), 0];
    return { ...m, lon, altitude: altitude(v) };
  });
  return { sun: { lon: sunLon, altitude: altitude(sunVec), declination: sun.declination }, moons };
}

/** Angular distance from the sub-Deimos point to the horizon, as seen from the surface: arccos(R / a). */
const DEIMOS_HORIZON = (Math.acos(3389.5 / 23458) * 180) / Math.PI;

/**
 * Deimos over a site at local mean midnight in the night after Mars Sol Date
 * msd (an Airy-0 sol): its altitude, whether it is climbing, and an aspect —
 * 'rising' (up, climbing, below 30°), 'high' (30° or more), 'setting' (up,
 * sinking, below 30°) or 'down'. From the mean elements of MARS_MOONS.
 */
export function deimosAspect(msd, site = JEZERO) {
  const midnight = momentFromMarsSolDate(msd + 1 - site.longitude / 360);
  const at = (t) => marsSky(t, site).moons.find((m) => m.id === 'deimos').altitude;
  const altitude = at(midnight);
  const climbing = at(midnight + 1 / 24) > altitude;
  const aspect = altitude < 0 ? 'down' : altitude >= 30 ? 'high' : climbing ? 'rising' : 'setting';
  const sky = marsSky(midnight, site);
  const phobos = sky.moons.find((m) => m.id === 'phobos').altitude;
  // Deimos's own cycle, rise to rise (~5.3 sols), as a phase 0–1 from its rising: it drifts west over the ground,
  // rising when it is about 81.7° east of the site (where its orbit meets the horizon) and setting 81.7° west.
  const deimos = sky.moons.find((m) => m.id === 'deimos');
  const east = mod(deimos.lon - site.longitude + 180, 360) - 180;
  const phase = mod(DEIMOS_HORIZON - east, 360) / 360;
  return { msd, midnight, altitude, climbing, aspect, phobosAltitude: phobos, twinLamps: altitude > 0 && phobos > 0, phase, fifth: Math.floor(phase * 5) };
}

/** Moment of local mean midnight at the site that begins the sol containing t. */
export function marsLocalSolStart(t, site = JEZERO) {
  const shift = site.longitude / 360;
  return momentFromMarsSolDate(Math.floor(marsSolDate(t) + shift) - shift);
}

/**
 * Temporal hours on Mars, as Roman and medieval sundials kept them: daylight,
 * sunrise to sunset, divided into twelve equal hours, and the night into
 * twelve more, so a day hour is longer in summer than in winter. For the
 * local sol containing moment t at the site: sunrise and sunset (moments,
 * the Sun's centre on the horizon), the lengths of a day hour and a night
 * hour (Earth minutes), and the current hour (1–12) and whether it is day.
 */
export function marsTemporalHours(t, site = JEZERO) {
  const sol = 1.0274912517;
  const start = marsLocalSolStart(t, site);
  const alt = (x) => marsSky(x, site).sun.altitude;
  const cross = (a, b, up) => { for (let i = 0; i < 40; i += 1) { const m = (a + b) / 2; if ((alt(m) > 0) === up) b = m; else a = m; } return (a + b) / 2; };
  const noon = start + sol / 2;
  const sunrise = cross(start, noon, true);
  const sunset = cross(noon, start + sol, false);
  const day = sunset - sunrise;
  const dayHour = (day / 12) * 1440;
  const nightHour = ((sol - day) / 12) * 1440;
  let isDay = t >= sunrise && t < sunset;
  let hour;
  if (isDay) hour = Math.floor(((t - sunrise) / day) * 12) + 1;
  else {
    // The night runs from the previous sunset (approximated by this sol's) to the next sunrise.
    const since = t >= sunset ? t - sunset : t - (sunset - sol);
    hour = Math.min(12, Math.floor((since / (sol - day)) * 12) + 1);
  }
  return { sunrise, sunset, daylight: day, dayHour, nightHour, isDay, hour, noonAltitude: alt(noon) };
}

/** Altitudes over one sol from moment t0, sampled evenly. */
export function marsSkyTrack(t0, sol, site = JEZERO, samples = 240) {
  const out = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = t0 + (i / samples) * sol;
    out.push({ t, ...marsSky(t, site) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Jupiter

/**
 * The Laplace argument φ = λ_Io − 3 λ_Europa + 2 λ_Ganymede, which stays
 * close to 180°: the three can never line up on the same side of Jupiter.
 */
export function laplaceArgument(t) {
  const [io, europa, ganymede] = galileanMoons(t).moons;
  return mod(io.theta - 3 * europa.theta + 2 * ganymede.theta, 360);
}

/** Each moon's east–west offset from Jupiter (radii, as seen from the Sun) over [t0, t1]. */
export function jovianStrip(t0, t1, samples = 400) {
  const out = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = t0 + ((t1 - t0) * i) / samples;
    out.push({ t, moons: galileanMoons(t).moons.map((m) => ({ id: m.id, x: m.x, behind: m.behind, eclipsed: m.behind && Math.abs(m.x) < 1 })) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Saturn

/** Ring edges in Saturn equatorial radii (Cassini): C ring inner edge to A ring outer edge, with the Cassini Division. */
export const SATURN_RINGS = Object.freeze({ cInner: 1.239, bInner: 1.527, bOuter: 1.951, aInner: 2.027, aOuter: 2.269 });

/**
 * Where the rings' shadow falls at local noon, as a band of planetocentric
 * latitude, for the Sun at declination `dec` over the ring plane. A point at
 * latitude φ on the noon meridian is shadowed if its ray toward the Sun crosses
 * the ring plane within the rings. Returns { from, to } (degrees; on the
 * hemisphere away from the Sun) or null near equinox.
 */
export function ringShadowBand(dec) {
  if (Math.abs(dec) < 0.05) return null;
  const cot = 1 / Math.tan(Math.abs(dec) * D);
  const hits = [];
  // Only where the Sun is up at noon: polar night begins at 90° − |dec|.
  for (let phi = 0; phi < 90 - Math.abs(dec); phi += 0.25) {
    // Latitude on the far hemisphere: the ray rises toward the Sun and meets the ring plane.
    const x = Math.cos(phi * D) + Math.sin(phi * D) * cot;
    const r = SATURN_RINGS;
    if ((x >= r.cInner && x <= r.bOuter) || (x >= r.aInner && x <= r.aOuter)) hits.push(phi);
  }
  if (!hits.length) return null;
  const sign = dec > 0 ? -1 : 1; // the shadow lies on the winter hemisphere
  return { from: sign * hits[0], to: sign * hits[hits.length - 1], hemisphere: dec > 0 ? 'south' : 'north' };
}

/** Spokes in the B ring are seen near equinox, when the Sun is low on the rings (|B′| ≲ 17°). */
export const spokeSeason = (dec) => Math.abs(dec) < 17;

/**
 * Titan shares Saturn's seasons: its subsolar latitude is Saturn's. Its lakes
 * and seas lie near the north pole (Kraken, Ligeia and Punga Maria, 70°–80° N);
 * Ontario Lacus near the south (72° S).
 */
export const TITAN_LAKES = Object.freeze([
  { name: 'Kraken Mare', latitude: 68 }, { name: 'Ligeia Mare', latitude: 79 }, { name: 'Punga Mare', latitude: 85 },
  { name: 'Ontario Lacus', latitude: -72 },
].map(Object.freeze));

// ---------------------------------------------------------------------------
// Mercury

/**
 * The Sun's altitude for an observer on Mercury's equator at east longitude
 * `lon`, from the local solar time (an equatorial observer sees the Sun at
 * altitude 90° − |hour angle|, ignoring Mercury's tiny tilt). Near
 * perihelion Mercury's orbital motion briefly outpaces its spin, so the Sun
 * stops and backs up in the sky; at longitudes 90° from the hot poles this
 * gives a double sunrise (or sunset).
 */
export function mercurySunAltitude(t, lon) {
  const hour = localSolarTime('mercury', t, lon);
  const hourAngle = (hour - 12) * 15;
  return 90 - Math.abs(mod(hourAngle + 180, 360) - 180);
}

/** The Sun's altitude through one solar cycle from t0, at longitude lon. */
export function mercurySunTrack(t0, lon, samples = 400) {
  const cycle = solarDayLength('mercury');
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = t0 + (i / samples) * cycle;
    return { t, altitude: mercurySunAltitude(t, lon) };
  });
}

/**
 * Rough surface temperature (°C) on Mercury's equator for the Sun at
 * altitude alt and distance r (AU): about 430 °C under a perihelion noon Sun,
 * falling as the fourth root of insolation, and about −180 °C at night.
 */
export function mercuryTemperature(alt, r) {
  if (alt <= 0) return -180;
  const kelvin = 700 * Math.sin(alt * D) ** 0.25 * Math.sqrt(0.3075 / r);
  return Math.max(-180, kelvin - 273);
}

/**
 * Night-side surface temperature (°C) the given number of Earth days after
 * sunset. The regolith does not drop to its minimum at once: it falls fast
 * for the first few days and then slowly, to about −173 °C (100 K) by the end
 * of the 88-day night. A smooth cooling curve shaped after published models
 * of Mercury's equatorial night (about 250 K at sunset, near 100 K before
 * dawn), not a fit to data.
 */
export function mercuryNightTemperature(daysSinceSunset) {
  const kelvin = 100 + 150 * (1 + Math.max(0, daysSinceSunset) / 2) ** -0.75;
  return kelvin - 273;
}

/** Surface temperature (°C) at east longitude lon at moment t: the day-side equilibrium, or night-side cooling since sunset. */
export function mercurySurfaceTemperature(t, lon = 0) {
  const alt = mercurySunAltitude(t, lon);
  if (alt > 0) return Math.max(mercuryTemperature(alt, sunFromPlanet('mercury', t).distance), mercuryNightTemperature(0));
  let back = 0;
  while (back < 100 && mercurySunAltitude(t - back - 1, lon) <= 0) back += 1;
  let lo = back;
  let hi = back + 1;
  for (let k = 0; k < 20; k += 1) {
    const mid = (lo + hi) / 2;
    if (mercurySunAltitude(t - mid, lon) <= 0) lo = mid; else hi = mid;
  }
  return mercuryNightTemperature(lo);
}

/**
 * The terminator's ground speed over Mercury's equator at moment t, in km/h,
 * westward positive: the Sun's apparent motion in Mercury's sky (from local
 * solar time, over half a day either side) carried to the surface. It
 * averages about 3.6 km/h but is not steady: near aphelion, where Mercury's
 * orbital motion is slowest, the Sun crosses the sky fastest (about 6 km/h);
 * near perihelion the orbital motion briefly outruns the spin, and the Sun
 * stops and backs up (slightly negative).
 */
export function mercuryTerminatorSpeedAt(t) {
  const half = 0.5;
  const a = localSolarTime('mercury', t - half) * 15;
  const b = localSolarTime('mercury', t + half) * 15;
  const degPerDay = (mod(b - a + 180, 360) - 180) / (2 * half);
  return (degPerDay * (2 * Math.PI * 2439.7)) / 360 / 24;
}

/**
 * Triton's north pole (right ascension and declination, degrees, ICRF) at
 * moment t, from the IAU 2015 rotation model as given in NAIF's pck00011.tpc
 * (BODY801_POLE_RA/DEC with BODY801_NUT_PREC_RA/DEC): a constant pole plus
 * terms in the angle N₇ = 177.85° + 52.316°·T and its multiples (T in Julian
 * centuries from J2000). N₇ turns once in about 688 years: the precession of
 * Triton's tilted, backward orbit about Neptune's pole.
 */
export function tritonPole(t) {
  const T = daysTT(t) / 36525;
  const n7 = (177.85 + 52.316 * T) * D;
  const raTerms = [-32.35, -6.28, -2.08, -0.74, -0.28, -0.11, -0.07, -0.02, -0.01];
  const decTerms = [22.55, 2.10, 0.55, 0.16, 0.05, 0.02, 0.01];
  let ra = 299.36;
  let dec = 41.17;
  raTerms.forEach((c, i) => { ra += c * Math.sin((i + 1) * n7); });
  decTerms.forEach((c, i) => { dec += c * Math.cos((i + 1) * n7); });
  return { ra: mod(ra, 360), dec };
}

/**
 * Latitude of the subsolar point on Triton at moment t (degrees; positive
 * north of Triton's equator, by its IAU north pole). Triton's seasons follow
 * from Neptune's 165-year orbit and the 688-year precession of Triton's orbit
 * together, reaching about 50° either way: Voyager 2 found the Sun about 45°
 * south in 1989, near the deepest southern summer of the century.
 */
export function tritonSubsolarLatitude(t) {
  const { ra, dec } = tritonPole(t);
  const eps = 23.4392911 * D;
  const [x, y, z] = [Math.cos(dec * D) * Math.cos(ra * D), Math.cos(dec * D) * Math.sin(ra * D), Math.sin(dec * D)];
  const pole = [x, y * Math.cos(eps) + z * Math.sin(eps), -y * Math.sin(eps) + z * Math.cos(eps)]; // to the J2000 ecliptic
  const n = heliocentricPosition('neptune', t);
  const r = Math.hypot(n.x, n.y, n.z);
  return Math.asin(-(pole[0] * n.x + pole[1] * n.y + pole[2] * n.z) / r) / D;
}

/**
 * Pluto's heliocentric osculating orbit from JPL's Small-Body Database
 * (134340 Pluto, solution by R. S. Park on DE441; epoch JD 2457588.5 TDB,
 * 19 July 2016; J2000 ecliptic). Pluto is not in the JPL approximate-element
 * tables (it was removed), so this fixed orbit is used instead: against
 * astronomy-engine it stays within about 0.5° of longitude from 1900 to 2100,
 * growing to about 2° by 1800 and 2200, as the giant planets perturb it.
 */
export const PLUTO_ELEMENTS = Object.freeze({
  a: 39.58862938517124, e: 0.2518378778576892, i: 17.14771140999114, node: 110.2923840543057,
  peri: 113.7090015158565, meanAnomaly: 38.68366347318184, epochJD: 2457588.5, motion: 0.003956838955553025,
  source: 'JPL Small-Body Database, osculating elements at 2016 July 19 (DE441)', fitted: { from: 1900, to: 2100 },
});

/** Pluto's heliocentric position at moment t (R.D.), J2000 ecliptic, AU, from PLUTO_ELEMENTS (two-body). */
export function plutoPosition(t) {
  const el = PLUTO_ELEMENTS;
  const jd = t + 1721424.5;
  const M = (el.meanAnomaly + el.motion * (jd - el.epochJD)) * D;
  let E = M;
  for (let k = 0; k < 50; k += 1) E -= (E - el.e * Math.sin(E) - M) / (1 - el.e * Math.cos(E));
  const xp = el.a * (Math.cos(E) - el.e);
  const yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  const [co, so, cO, sO, cI, sI] = [Math.cos(el.peri * D), Math.sin(el.peri * D), Math.cos(el.node * D), Math.sin(el.node * D), Math.cos(el.i * D), Math.sin(el.i * D)];
  return {
    x: (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
    y: (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
    z: so * sI * xp + co * sI * yp,
  };
}

/** Speed (km/h) of the terminator over Mercury's equator: walkable. */
export const MERCURY_TERMINATOR_SPEED = (2 * Math.PI * 2439.7) / (solarDayLength('mercury') * 24);

// ---------------------------------------------------------------------------
// Venus

/**
 * Earth seen from Venus at moment t: distance (AU), illuminated fraction,
 * and the next inferior conjunction (Venus between Sun and Earth; Earth full
 * and closest, every 584 days).
 */
export function earthFromVenus(t) {
  const e = heliocentricPosition('earth', t);
  const v = heliocentricPosition('venus', t);
  const toEarth = { x: e.x - v.x, y: e.y - v.y, z: e.z - v.z };
  const distance = vlen(toEarth);
  // Phase angle at Earth between the Sun and Venus.
  const cosI = (-(e.x * -toEarth.x + e.y * -toEarth.y + e.z * -toEarth.z)) / (vlen(e) * distance);
  const angle = (x) => mod(lonOf(heliocentricPosition('venus', x)) - lonOf(heliocentricPosition('earth', x)), 360);
  return {
    distance,
    illuminated: (1 + cosI) / 2,
    nextConjunction: angleCrossing(angle, 0, t, 583.92),
  };
}

// ---------------------------------------------------------------------------
// Uranus and Neptune

/** Next moment at or after t when a planet's Ls reaches λ. */
export const nextSeason = (planet, lambda, t, period) => angleCrossing((x) => sunFromPlanet(planet, x).ls, lambda, t, period);

/** Milestones of Neptune's discovery and exploration (dates as R.D.-convertible Gregorian). */
export const NEPTUNE_HISTORY = Object.freeze([
  { date: [1846, 9, 23], name: 'Discovered', note: 'found by Galle and d’Arrest from Le Verrier’s prediction' },
  { date: [1989, 8, 25], name: 'Voyager 2', note: 'the only spacecraft visit; geysers seen on Triton' },
  { date: [2011, 7, 12], name: 'One orbit since discovery', note: 'back where it was found, 164.8 years later' },
].map(Object.freeze));

/** Milestones of Uranus. */
export const URANUS_HISTORY = Object.freeze([
  { date: [1781, 3, 13], name: 'Discovered', note: 'by William Herschel' },
  { date: [1986, 1, 24], name: 'Voyager 2', note: 'the south pole faced the Sun' },
  { date: [2007, 12, 7], name: 'Equinox', note: 'the Sun crossed the equator; the north began 42 years of light' },
].map(Object.freeze));
