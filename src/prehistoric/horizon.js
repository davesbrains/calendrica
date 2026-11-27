// Horizon astronomy for prehistoric alignments (Richards, Mapping Time,
// ch. 9, pp. 134–144). Richards describes the alignments qualitatively; the
// rising and setting directions here are standard spherical astronomy, using
// the obliquity of Calendrical Calculations (13.25) for the chosen era.

import { mod } from '../core/math.js';
import { sinDeg, cosDeg, arcsinDeg, arccosDeg, location, hr, obliquity, declination, universalFromStandard } from '../astronomy/basics.js';
import { solarLongitude } from '../astronomy/sun.js';
import { lunarLongitude, lunarLatitude } from '../astronomy/moon.js';
import { sunrise, sunset } from '../astronomy/sunrise.js';
import { fixedFromGregorian } from '../calendars/gregorian.js';

// Sites discussed in the chapter (approximate coordinates).
export const STONEHENGE = location(51.1789, -1.8262, 100, hr(0));
export const NEW_GRANGE = location(53.6947, -6.4755, 60, hr(0));
export const BALLOCHROY = location(55.7090, -5.6260, 10, hr(0));
export const HOPI_WALPI = location(35.8340, -110.3870, 1950, hr(-7));

export const SITES = Object.freeze([
  { id: 'stonehenge', name: 'Stonehenge, Wiltshire', location: STONEHENGE, note: 'Midsummer sunrise along the avenue (p. 138)' },
  { id: 'newgrange', name: 'New Grange, Ireland', location: NEW_GRANGE, note: 'Midwinter sunrise through the roof box (p. 140)' },
  { id: 'ballochroy', name: 'Ballochroy, Kintyre', location: BALLOCHROY, note: 'Midsummer sunset behind Corra Beinn (p. 140)' },
  { id: 'hopi', name: 'Walpi (Hopi), Arizona', location: HOPI_WALPI, note: 'Sunset on the horizon sets festival days (Fig. 9.9)' },
]);

/** Altitude of the sun's center at sunrise/sunset: 16′ semidiameter + 34′ refraction below the horizon. */
export const SUN_HORIZON_ALTITUDE = -50 / 60;

/** Altitude of the moon's center at moonrise: mean horizontal parallax (57′) less refraction (34′) and semidiameter (15.5′). */
export const MOON_HORIZON_ALTITUDE = 0.125;

/**
 * Azimuth (degrees east of north) where a body of declination δ rises at
 * latitude φ, when its center is at altitude h0; null if it never crosses
 * that altitude (circumpolar or never rising). It sets at 360° − azimuth.
 */
export function risingAzimuth(delta, phi, h0 = 0) {
  const cosA = (sinDeg(delta) - sinDeg(phi) * sinDeg(h0)) / (cosDeg(phi) * cosDeg(h0));
  if (Math.abs(cosA) > 1) return null;
  return arccosDeg(cosA);
}

export const settingAzimuth = (delta, phi, h0 = 0) => {
  const a = risingAzimuth(delta, phi, h0);
  return a === null ? null : mod(360 - a, 360);
};

/** The sun's declination at moment t (U.T.). */
export const solarDeclination = (t) => declination(t, 0, solarLongitude(t));

/** Moment (U.T.) at noon of a Gregorian year's July 1, used to fix an era's obliquity. */
export const eraMoment = (gYear) => fixedFromGregorian({ year: gYear, month: 7, day: 1 }) + 0.5;

/** Mean inclination of the moon's orbit to the ecliptic (not from either book; standard value). */
export const LUNAR_INCLINATION = 5.145;

/**
 * Declinations of the sun's key positions and the moon's standstills for an
 * era (Gregorian year, astronomical numbering). Cross-quarter days are when
 * the sun's longitude is 45°, 135°, 225°, 315°, about midway between a
 * solstice and an equinox (the station-stone diagonals, p. 139).
 */
export function eraDeclinations(gYear) {
  const eps = obliquity(eraMoment(gYear));
  const crossQuarter = arcsinDeg(sinDeg(eps) * sinDeg(45));
  return {
    obliquity: eps,
    summerSolstice: eps,
    winterSolstice: -eps,
    equinox: 0,
    crossQuarterNorth: crossQuarter,
    crossQuarterSouth: -crossQuarter,
    majorStandstill: eps + LUNAR_INCLINATION,
    minorStandstill: eps - LUNAR_INCLINATION,
  };
}

/**
 * The alignment directions of Fig. 9.6 for a site and era: sunrise/sunset at
 * solstices, equinoxes, and cross-quarter days, and moonrise/moonset at the
 * major and minor standstills (northern and southern).
 */
export function alignments(locale, gYear) {
  const d = eraDeclinations(gYear);
  const phi = locale.latitude;
  const sun = (name, delta, kind) => [
    { name: `${name} sunrise`, body: 'sun', kind, rising: true, declination: delta, azimuth: risingAzimuth(delta, phi, SUN_HORIZON_ALTITUDE) },
    { name: `${name} sunset`, body: 'sun', kind, rising: false, declination: delta, azimuth: settingAzimuth(delta, phi, SUN_HORIZON_ALTITUDE) },
  ];
  const moon = (name, delta) => [
    { name: `${name} moonrise`, body: 'moon', kind: 'standstill', rising: true, declination: delta, azimuth: risingAzimuth(delta, phi, MOON_HORIZON_ALTITUDE) },
    { name: `${name} moonset`, body: 'moon', kind: 'standstill', rising: false, declination: delta, azimuth: settingAzimuth(delta, phi, MOON_HORIZON_ALTITUDE) },
  ];
  return [
    ...sun('Summer solstice', d.summerSolstice, 'solstice'),
    ...sun('Winter solstice', d.winterSolstice, 'solstice'),
    ...sun('Equinox', d.equinox, 'equinox'),
    ...sun('Cross-quarter (May/Aug)', d.crossQuarterNorth, 'cross-quarter'),
    ...sun('Cross-quarter (Nov/Feb)', d.crossQuarterSouth, 'cross-quarter'),
    ...moon('Major standstill northern', d.majorStandstill),
    ...moon('Major standstill southern', -d.majorStandstill),
    ...moon('Minor standstill northern', d.minorStandstill),
    ...moon('Minor standstill southern', -d.minorStandstill),
  ].filter((a) => a.azimuth !== null);
}

/**
 * Sunrise and sunset on fixed date at locale: standard times and the sun's
 * azimuths at those moments.
 */
export function sunOnHorizon(date, locale) {
  const rise = sunrise(date, locale);
  const set = sunset(date, locale);
  const azimuthAt = (standard, rising) => {
    if (standard === null) return null;
    const delta = solarDeclination(universalFromStandard(standard, locale));
    return rising ? risingAzimuth(delta, locale.latitude, SUN_HORIZON_ALTITUDE) : settingAzimuth(delta, locale.latitude, SUN_HORIZON_ALTITUDE);
  };
  return { sunrise: rise, sunset: set, sunriseAzimuth: azimuthAt(rise, true), sunsetAzimuth: azimuthAt(set, false) };
}

/**
 * New Grange: the passage faces the midwinter sunrise, and sunlight reaches
 * the chamber for a few days around the winter solstice (p. 140; 17 minutes
 * on 21 December 1969). Modelled as the sun's declination at sunrise lying
 * within 0.05° of its winter extreme (about three days each side).
 */
export function newGrangeLit(date) {
  const { sunrise: rise } = sunOnHorizon(date, NEW_GRANGE);
  if (rise === null) return { lit: false };
  const t = universalFromStandard(rise, NEW_GRANGE);
  const delta = solarDeclination(t);
  const eps = obliquity(t);
  const margin = delta + eps; // 0 at the solstice
  return { lit: margin < 0.05, margin, declination: delta };
}

/**
 * Approximate moonrise and moonset directions on fixed date at locale, from
 * the moon's declination at local noon (the moon moves about 13° a day, so
 * this is good to a degree or two).
 */
export function moonOnHorizon(date, locale) {
  const t = universalFromStandard(date + 0.5, locale);
  const delta = declination(t, lunarLatitude(t), lunarLongitude(t));
  return {
    declination: delta,
    moonriseAzimuth: risingAzimuth(delta, locale.latitude, MOON_HORIZON_ALTITUDE),
    moonsetAzimuth: settingAzimuth(delta, locale.latitude, MOON_HORIZON_ALTITUDE),
  };
}

/**
 * Geometry of Stonehenge after Fig. 9.6 (pp. 138–139), in metres from the
 * centre, as [azimuth°, distance]. The axis runs to the midsummer sunrise;
 * the station stones form a rectangle about 33 × 80 m whose short sides lie
 * along the axis. Approximate, for drawing; not a survey.
 */
export const STONEHENGE_AXIS = 49.9;
export const STONEHENGE_PLAN = Object.freeze({
  aubreyRadius: 43.5,
  ditchRadius: 52,
  sarsenRadius: 16.5,
  heelStone: [51.3, 77],
  slaughterStone: [47.5, 31],
  stationStones: Object.freeze(Object.fromEntries([[91, 1, 1], [92, -1, 1], [93, -1, -1], [94, 1, -1]].map(([n, u, v]) => {
    const along = 16.5 * u;
    const across = 40 * v;
    const az = mod(STONEHENGE_AXIS + Math.atan2(across, along) * 180 / Math.PI, 360);
    return [n, Object.freeze([az, Math.hypot(along, across)])];
  }))),
});
