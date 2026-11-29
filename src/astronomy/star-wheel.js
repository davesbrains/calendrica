// The Star Wheel's astronomy: an all-sky chart of the local horizon, drawn for
// an observing instant (U.T.), a longitude and an effective latitude. Not in
// Calendrical Calculations; built on its sidereal time (13.24), coordinate
// conversions (13.26–13.27) and lunar theory, and on the planet elements in
// planets.js.
//
// Frames. The star catalog is J2000 (mean equator and equinox of J2000). Stars
// are precessed to the mean equator and equinox of date with the IAU 1976
// angles ζ, z, θ (Meeus, Astronomical Algorithms, 21.2–21.4), so they share a
// frame with the mean sidereal time used for the hour angle. Nutation (≤ 0.005°
// in these angles), aberration (≤ 0.006°) and proper motion are not applied.
// Altitudes are geometric: refraction, which lifts objects near the horizon by
// about 0.5°, is not applied, except that the Sun's state uses the customary
// −0.833° for sunrise and sunset. The Moon is corrected for parallax.
//
// Horizontal coordinates: altitude above the horizon; azimuth from north
// through east (north 0°, east 90°). Projection: azimuthal equidistant about
// the zenith, so the zenith is the centre, the horizon the rim, and radius
// grows linearly with zenith distance. Orientation: the chart is read held
// overhead, so with north at the top, east is on the LEFT and west on the
// right (as on any sky map looked up at, not down on).
//
// The poles: at latitude ±90° every horizon direction is south (or north), so
// compass bearings are degenerate. The chart keeps the formula's limit from
// nearby latitudes on the selected longitude: “N” on the rim points along the
// selected meridian, continuously as the latitude approaches the pole.

import { mod } from '../core/math.js';
import { sinDeg, cosDeg, J2000, rightAscension, declination, siderealFromMoment } from './basics.js';
import { altAz } from './sky.js';
import { solarLongitude } from './sun.js';
import { lunarLongitude, lunarLatitude, lunarDistance, lunarPhase } from './moon.js';
import { planetView, isExtrapolated, PLANET_MODEL_RANGE } from './planets.js';

const DEG = Math.PI / 180;

/** IAU 1976 precession from J2000 to the mean equator and equinox of moment t: a function (ra, dec) → { ra, dec } (degrees). */
export function precessFromJ2000(t) {
  const T = (t - J2000) / 36525;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) / 3600;
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) / 3600;
  const theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) / 3600;
  const [cZ, sZ, cz, sz, cT, sT] = [cosDeg(zeta), sinDeg(zeta), cosDeg(z), sinDeg(z), cosDeg(theta), sinDeg(theta)];
  // Rotation matrix P = R3(−z) · R2(θ) · R3(−ζ).
  const m = [
    [cZ * cT * cz - sZ * sz, -sZ * cT * cz - cZ * sz, -sT * cz],
    [cZ * cT * sz + sZ * cz, -sZ * cT * sz + cZ * cz, -sT * sz],
    [cZ * sT, -sZ * sT, cT],
  ];
  return (ra, dec) => {
    const v = [cosDeg(dec) * cosDeg(ra), cosDeg(dec) * sinDeg(ra), sinDeg(dec)];
    const x = m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2];
    const y = m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2];
    const zz = m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2];
    return { ra: mod(Math.atan2(y, x) / DEG, 360), dec: Math.asin(Math.max(-1, Math.min(1, zz))) / DEG };
  };
}

/**
 * A horizon frame for observing instant t (U.T.) at longitude lon and
 * effective latitude lat: J2000 catalog positions → altitude and azimuth.
 */
export function horizonFrame(t, lat, lon) {
  const precess = precessFromJ2000(t);
  const locale = { latitude: Math.max(-90, Math.min(90, lat)), longitude: lon };
  return {
    t,
    locale,
    /** J2000 ra/dec (degrees) → { alt, az } */
    fromJ2000: (ra, dec) => { const p = precess(ra, dec); return altAz(t, locale, p.ra, p.dec); },
    /** ra/dec of date → { alt, az } */
    fromDate: (ra, dec) => altAz(t, locale, ra, dec),
  };
}

/**
 * Chart position (x right, y down) for altitude/azimuth, rim radius R: the
 * zenith at the centre, the horizon at radius R, north up and east LEFT (held
 * overhead).
 */
export function project(alt, az, R) {
  const r = (R * (90 - alt)) / 90;
  return [-r * sinDeg(az), -r * cosDeg(az)];
}

/** Dot radius for an apparent magnitude: brighter stars larger, smoothly, down to the 5.0 limit. */
export const starRadius = (mag) => Math.max(0.55, 3.9 * 0.82 ** (mag + 1.5));

/** Unit vector of J2000 ra/dec, and back: for interpolating along a constellation line. */
const vec = (ra, dec) => [cosDeg(dec) * cosDeg(ra), cosDeg(dec) * sinDeg(ra), sinDeg(dec)];
const radec = ([x, y, z]) => {
  const n = Math.hypot(x, y, z);
  return [mod(Math.atan2(y, x) / DEG, 360), Math.asin(z / n) / DEG];
};

/**
 * Clip one constellation segment (J2000 endpoints) at the horizon: returns
 * null when both ends are below, or [[alt, az], [alt, az]] of the visible part,
 * with a below-horizon end replaced by the point where the great-circle arc
 * crosses the horizon (found by bisection).
 */
export function clipSegment(frame, a, b) {
  const ha = frame.fromJ2000(a[0], a[1]);
  const hb = frame.fromJ2000(b[0], b[1]);
  if (ha.alt < 0 && hb.alt < 0) return null;
  if (ha.alt >= 0 && hb.alt >= 0) return [[ha.alt, ha.az], [hb.alt, hb.az]];
  const [va, vb] = [vec(...a), vec(...b)];
  const at = (f) => { const [ra, dec] = radec(va.map((v, i) => v + (vb[i] - v) * f)); return frame.fromJ2000(ra, dec); };
  let lo = 0;
  let hi = 1; // f where the end above the horizon sits at lo
  const aboveAtZero = ha.alt >= 0;
  for (let k = 0; k < 30; k += 1) {
    const mid = (lo + hi) / 2;
    if ((at(mid).alt >= 0) === aboveAtZero) lo = mid; else hi = mid;
  }
  const edge = at(aboveAtZero ? lo : hi);
  const crossing = [0, edge.az];
  return aboveAtZero ? [[ha.alt, ha.az], crossing] : [crossing, [hb.alt, hb.az]];
}

/** Sun's altitude at t and the sky state it implies. */
export function skyState(frame) {
  const t = frame.t;
  const lambda = solarLongitude(t);
  const ra = rightAscension(t, 0, lambda);
  const dec = declination(t, 0, lambda);
  const sun = frame.fromDate(ra, dec);
  const a = sun.alt;
  const state = a > -0.833 ? 'day' : a > -6 ? 'civil' : a > -12 ? 'nautical' : a > -18 ? 'astronomical' : 'night';
  const text = {
    day: 'Daylight: the Sun is up. Positions are geometric; stars are not visible.',
    civil: 'Civil twilight: only the brightest planets and stars show.',
    nautical: 'Nautical twilight: bright stars show; the faint ones do not yet.',
    astronomical: 'Astronomical twilight: nearly dark; the faintest stars may still be lost.',
    night: 'Dark sky: the Sun is more than 18° below the horizon.',
  }[state];
  return { sun: { name: 'Sun', alt: a, az: sun.az, kind: 'sun', ra: mod(ra, 360), dec }, state, text };
}

const PLANET_NAMES = { mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn' };

/**
 * The Moon and the naked-eye planets at the frame's instant: name, altitude,
 * azimuth. The Moon from the CC lunar theory, corrected for parallax; planets
 * from the JPL approximate elements (ecliptic of date).
 */
export function solarSystem(frame) {
  const t = frame.t;
  const out = [];
  const lambda = lunarLongitude(t);
  const beta = lunarLatitude(t);
  const mra = mod(rightAscension(t, beta, lambda), 360);
  const mdec = declination(t, beta, lambda);
  const moon = frame.fromDate(mra, mdec);
  const parallax = Math.asin(Math.min(1, (6378140 / lunarDistance(t)) * cosDeg(moon.alt))) / DEG;
  const phase = lunarPhase(t);
  out.push({ name: 'Moon', kind: 'moon', alt: moon.alt - parallax, az: moon.az, ra: mra, dec: mdec, phase, illumination: (1 - cosDeg(phase)) / 2, mag: -10 });
  for (const planet of Object.keys(PLANET_NAMES)) {
    const v = planetView(planet, t);
    const pra = mod(rightAscension(t, v.latitude, v.longitude), 360);
    const pdec = declination(t, v.latitude, v.longitude);
    const h = frame.fromDate(pra, pdec);
    out.push({ name: PLANET_NAMES[planet], kind: 'planet', alt: h.alt, az: h.az, ra: pra, dec: pdec, mag: { mercury: 0, venus: -4, mars: 0.5, jupiter: -2.2, saturn: 0.6 }[planet] });
  }
  return { bodies: out, extrapolated: isExtrapolated(t), range: PLANET_MODEL_RANGE };
}

/**
 * The Sun's glare, for drawing: opacity of a star at angular distance sep
 * (degrees) from the Sun. Stars within about 45° are up mostly by day or in
 * twilight at this season, so they are faded (never hidden): full brightness
 * from 45°, 0.18 within 10°, smooth between. A visual cue, not a photometric
 * model.
 */
export const glareOpacity = (sep) => (sep >= 45 ? 1 : sep <= 10 ? 0.18 : 0.18 + 0.82 * ((sep - 10) / 35) ** 1.3);

/**
 * The Moon's glare, for drawing: opacity of a star of magnitude mag at angular
 * distance sep (degrees) from a Moon whose disc is the fraction illumination
 * lit. Moonlight washes out faint stars over a smaller field than the Sun's
 * glare, growing with the phase: within about 6° + 16°·illumination, faint
 * stars (magnitude ≥ 3) fade most and bright ones (≤ 1) barely. A visual cue,
 * not a photometric model.
 */
export function moonGlareOpacity(sep, illumination, mag) {
  const reach = 6 + 16 * illumination;
  if (sep >= reach || illumination <= 0) return 1;
  const faint = Math.max(0, Math.min(1, (mag - 1) / 2)); // 0 for magnitude ≤ 1, 1 for ≥ 3
  const depth = 0.75 * illumination * (0.25 + 0.75 * faint);
  return 1 - depth * (1 - sep / reach) ** 0.8;
}

/** Glow radius (degrees) around the Moon for drawing, from its illumination. */
export const moonGlowRadius = (illumination) => 6 + 16 * illumination;

/** Eight-point compass name for an azimuth. */
export const compassPoint = (az) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(mod(az, 360) / 45) % 8];


// ---------------------------------------------------------------------------
// The planisphere: a star disc that turns under a holder with a window.
//
// The disc is a polar azimuthal-equidistant map of the celestial sphere about
// the visible pole (north for latitudes ≥ 0, south otherwise): polar distance
// p = 90° − s·δ, with s = ±1 for the hemisphere, out to the southernmost (or
// northernmost) declination that ever clears the horizon, plus a margin. A
// point at hour angle H sits at x = s·k·p·sin H, y = k·p·cos H (y down): the
// upper meridian lies below the pole, toward the bottom of the window, and
// west is to the right in the north (to the left in the south), so the window
// reads like the sky held overhead facing the equator. The disc turns by
// local sidereal time: a star of right ascension α sits at H = LST − α.
//
// The date ring: the mark for civil date D sits at the disc angle of
// δ_D = LST(local standard noon of D) − 180°, so it lines up with hour τ of
// the holder's ring, drawn at H = 15τ, when the clock reads τ in standard
// time. The hour ring uses 15° an hour against the sidereal 15.04°, the usual
// planisphere approximation: the setting is exact at noon and off by at most
// 0.5° (2 minutes) at midnight.

/** Planisphere geometry for latitude lat and star-field radius Rs (drawing units). */
export function planisphereFrame(lat, Rs) {
  const s = lat >= 0 ? 1 : -1;
  const pMax = Math.min(180, 90 + Math.abs(lat) + 3);
  return { s, lat, pMax, k: Rs / pMax, Rs };
}

/** Holder position of declination dec at hour angle H (degrees). */
export function planispherePoint(frame, H, dec) {
  const p = 90 - frame.s * dec;
  return [frame.s * frame.k * p * sinDeg(H), frame.k * p * cosDeg(H)];
}

/** The horizon as hour angle and declination at latitude lat, every `step` degrees of azimuth: the window's outline. */
export function horizonOutline(lat, step = 2) {
  const pts = [];
  for (let A = 0; A < 360; A += step) {
    const dec = Math.asin(Math.max(-1, Math.min(1, cosDeg(lat) * cosDeg(A)))) / DEG;
    const H = mod(Math.atan2(-sinDeg(A), -sinDeg(lat) * cosDeg(A)) / DEG, 360);
    pts.push({ az: A, H, dec });
  }
  return pts;
}

/** Local mean sidereal time (degrees) at moment t and longitude lon. */
export const localSidereal = (t, lon) => mod(siderealFromMoment(t) + lon, 360);

/** The date ring's angle (degrees of "right ascension") for local standard date rd at a place (zone in days, longitude in degrees). */
export const dateRingAngle = (rd, lon, zone) => mod(localSidereal(rd + 0.5 - zone, lon) - 180, 360);

/** The holder's hour-ring angle (hour angle, degrees) for local standard time τ hours. */
export const hourRingAngle = (tau) => mod(15 * tau, 360);
