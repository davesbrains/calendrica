// Times of day: dawn, dusk, sunrise, sunset, temporal hours
// (Calendrical Calculations §13.7, pp. 207–213; transcribed cleanly).
// Functions return null where the book returns bogus (polar day or night).

import { mod } from '../core/math.js';
import {
  sinDeg, cosDeg, tanDeg, arcsinDeg, arccosDeg, arctanDeg, angle, hr, universalFromLocal, localFromApparent,
  standardFromLocal, universalFromStandard, declination, midday, location,
} from './basics.js';
import { solarLongitude } from './sun.js';

/** sine-offset (13.66): sine of the angle between where the sun is at t and depression α. */
export function sineOffset(t, locale, alpha) {
  const phi = locale.latitude;
  const tPrime = universalFromLocal(t, locale);
  const delta = declination(tPrime, 0, solarLongitude(tPrime));
  return tanDeg(phi) * tanDeg(delta) + sinDeg(alpha) / (cosDeg(delta) * cosDeg(phi));
}

/**
 * approx-moment-of-depression (13.65): local mean time near t when the sun's
 * center is α degrees below the horizon, in the east (early) or west.
 */
export function approxMomentOfDepression(t, locale, alpha, early) {
  const tryValue = sineOffset(t, locale, alpha);
  const date = Math.floor(t);
  const alt = alpha >= 0 ? (early ? date : date + 1) : date + hr(12);
  const value = Math.abs(tryValue) > 1 ? sineOffset(alt, locale, alpha) : tryValue;
  if (Math.abs(value) > 1) return null;
  const s = early ? -1 : 1;
  const d = mod(hr(12) + arcsinDeg(value) / 360, 1) - hr(6);
  return localFromApparent(date + hr(12) + s * d, locale);
}

/** moment-of-depression (13.67): refine the approximation to within 30 seconds. */
export function momentOfDepression(approx, locale, alpha, early) {
  let current = approx;
  for (let i = 0; i < 20; i += 1) {
    const t = approxMomentOfDepression(current, locale, alpha, early);
    if (t === null) return null;
    if (Math.abs(current - t) < 30 / 86400) return t;
    current = t;
  }
  return current;
}

export const MORNING = true; // (13.68)
export const EVENING = false; // (13.70)

/** dawn (13.69): standard time in the morning of date when the sun is α below the horizon. */
export function dawn(date, locale, alpha) {
  const result = momentOfDepression(date + hr(6), locale, alpha, MORNING);
  return result === null ? null : standardFromLocal(result, locale);
}

/** dusk (13.71) */
export function dusk(date, locale, alpha) {
  const result = momentOfDepression(date + hr(18), locale, alpha, EVENING);
  return result === null ? null : standardFromLocal(result, locale);
}

/** Depression of the sun's center at sunrise/sunset: 50′ (16′ half-diameter + 34′ refraction) plus dip. */
function refractionAngle(locale) {
  const h = Math.max(0, locale.elevation);
  const capR = 6.372e6;
  const dip = arccosDeg(capR / (capR + h));
  return angle(0, 50, 0) + dip + angle(0, 0, 19) * Math.sqrt(h);
}

/** sunrise (13.72): standard time of sunrise on date at locale, or null. */
export const sunrise = (date, locale) => dawn(date, locale, refractionAngle(locale));

/** sunset (13.73) */
export const sunset = (date, locale) => dusk(date, locale, refractionAngle(locale));

/** cfs-alert (13.75): Canadian Forces Station Alert, the northernmost settled point in the West. */
export const CFS_ALERT = location(angle(82, 30, 0), angle(-62, -19, 0), 0, hr(-5));

/** jewish-sabbath-ends (13.76) */
export const jewishSabbathEnds = (date, locale) => dusk(date, locale, angle(7, 5, 0));
/** jewish-dusk (13.77) */
export const jewishDusk = (date, locale) => dusk(date, locale, angle(4, 40, 0));

/** Table 13.8: solar depression angles and their significance. */
export const DEPRESSION_ANGLES = Object.freeze([
  { time: 'morning', angle: 20, significance: 'Alternative Jewish dawn (Rabbenu Tam)' },
  { time: 'morning', angle: 18, significance: 'Astronomical and Islamic dawn' },
  { time: 'morning', angle: 16, significance: 'Jewish dawn (Maimonides)' },
  { time: 'morning', angle: 15, significance: 'Alternative Islamic dawn' },
  { time: 'morning', angle: 12, significance: 'Nautical twilight begins' },
  { time: 'morning', angle: 6, significance: 'Civil twilight begins' },
  { time: 'morning', angle: angle(0, 50), significance: 'Sunrise' },
  { time: 'evening', angle: angle(0, 50), significance: 'Sunset' },
  { time: 'evening', angle: angle(4, 40), significance: 'Jewish dusk (Vilna Gaon)' },
  { time: 'evening', angle: 6, significance: 'Civil twilight ends' },
  { time: 'evening', angle: angle(7, 5), significance: 'Jewish sabbath ends (Cohn)' },
  { time: 'evening', angle: angle(8, 30), significance: 'Alternative Jewish sabbath ends (Tykocinski)' },
  { time: 'evening', angle: 12, significance: 'Nautical twilight ends' },
  { time: 'evening', angle: 15, significance: 'Alternative Islamic dusk' },
  { time: 'evening', angle: 18, significance: 'Astronomical and Islamic dusk' },
  { time: 'evening', angle: 20, significance: 'Alternative Jewish dusk (Rabbenu Tam)' },
].map(Object.freeze));

/** daytime-temporal-hour (13.78): a twelfth of the time from sunrise to sunset. */
export function daytimeTemporalHour(date, locale) {
  const rise = sunrise(date, locale);
  const set = sunset(date, locale);
  return rise === null || set === null ? null : (set - rise) / 12;
}

/** nighttime-temporal-hour (13.79): a twelfth of the time from sunset to the next sunrise. */
export function nighttimeTemporalHour(date, locale) {
  const set = sunset(date, locale);
  const rise = sunrise(date + 1, locale);
  return rise === null || set === null ? null : (rise - set) / 12;
}

/** standard-from-sundial (13.80): convert temporal (“sundial”) time to standard time. */
export function standardFromSundial(t, locale) {
  const date = Math.floor(t);
  const hour = 24 * mod(t, 1);
  let h;
  if (hour >= 6 && hour <= 18) h = daytimeTemporalHour(date, locale);
  else if (hour < 6) h = nighttimeTemporalHour(date - 1, locale);
  else h = nighttimeTemporalHour(date, locale);
  if (h === null) return null;
  if (hour >= 6 && hour <= 18) return sunrise(date, locale) + (hour - 6) * h;
  if (hour < 6) return sunset(date - 1, locale) + (hour + 6) * h;
  return sunset(date, locale) + (hour - 18) * h;
}

/** jewish-morning-end (13.81): the end of the fourth temporal hour. */
export const jewishMorningEnd = (date, locale) => standardFromSundial(date + hr(10), locale);

/** asr (13.82): the afternoon prayer, when a gnomon's shadow has grown by twice its length. */
export function asr(date, locale) {
  const noon = universalFromStandard(midday(date, locale), locale);
  const phi = locale.latitude;
  const delta = declination(noon, 0, solarLongitude(noon));
  const altitude = delta - phi - 90;
  const h = arctanDeg(tanDeg(altitude), 2 * tanDeg(altitude) + 1);
  return dusk(date, locale, -h);
}
