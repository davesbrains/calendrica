// Fixed days, moments, julian day numbers, clock times and angles
// (Calendrical Calculations §1.2, §1.5, §1.8; pp. 12, 16–18, 23–24).
//
// - A *fixed date* is an integer Rata Die (R.D.) day number; R.D. 1 is
//   Monday, January 1, 1 (Gregorian). Integer R.D. values mark civil midnight.
// - A *moment* is a real R.D. value; its fractional part is time of day
//   measured from midnight.
// - Julian day numbers begin at noon. "jd" stands for julian day; it has
//   nothing to do with the Julian calendar.
// - Cross-calendar correspondence is taken at noon (p. 12).

import { mod, round } from './math.js';

/** R.D. 0, kept explicit so formulas stay independent of the epoch choice (p. 27). */
export const RD_EPOCH = 0;

/** jd-epoch (1.3): midnight at the onset of R.D. d is JD d + 1,721,424.5 (1.2). */
export const JD_EPOCH = -1721424.5;

/** mjd-epoch (1.6): Wednesday, November 17, 1858 (Gregorian). */
export const MJD_EPOCH = 678576;

/** moment-from-jd (1.4) */
export const momentFromJd = (jd) => jd + JD_EPOCH;

/** jd-from-moment (1.5) */
export const jdFromMoment = (t) => t - JD_EPOCH;

/** fixed-from-moment (1.9) */
export const fixedFromMoment = (t) => Math.floor(t);

/** fixed-from-jd (1.10) */
export const fixedFromJd = (jd) => Math.floor(momentFromJd(jd));

/** jd-from-fixed (1.11): the JD of midnight beginning the fixed date. */
export const jdFromFixed = (date) => jdFromMoment(date);

/** fixed-from-mjd (1.7) */
export const fixedFromMjd = (mjd) => mjd + MJD_EPOCH;

/** mjd-from-fixed (1.8) */
export const mjdFromFixed = (date) => date - MJD_EPOCH;

/** time-from-moment (1.16): fraction of the day since midnight. */
export const timeFromMoment = (t) => mod(t, 1);

/** time-from-clock (1.34): hours, minutes, seconds → fraction of a day. */
export function timeFromClock({ hour, minute = 0, second = 0 }) {
  return (hour + (minute + second / 60) / 60) / 24;
}

/**
 * clock-from-moment (1.35): 24-hour clock time of a moment.
 * Pass `{ roundToSecond: true }` to apply the p. 24 rounding first.
 */
export function clockFromMoment(t, { roundToSecond = false } = {}) {
  if (roundToSecond) {
    // Same result as the book's round(t·86400)/86400, but in whole seconds,
    // so 10.2 days yields 4:48:00 rather than 4:47:59.99999.
    const seconds = mod(round(t * 86400), 86400);
    return {
      hour: Math.floor(seconds / 3600),
      minute: Math.floor(mod(seconds, 3600) / 60),
      second: mod(seconds, 60),
    };
  }
  const time = timeFromMoment(t);
  return {
    hour: Math.floor(time * 24),
    minute: Math.floor(mod(time * 24 * 60, 60)),
    second: mod(time * 24 * 60 * 60, 60),
  };
}

/** Duration iᵈjʰkᵐlˢ in days (p. 23). */
export function daysFromDuration({ days = 0, hours = 0, minutes = 0, seconds = 0 }) {
  return days + (hours + (minutes + seconds / 60) / 60) / 24;
}

/** d°m′s″ → decimal degrees (1.36). */
export function degreesFromAngle({ degrees, minutes = 0, seconds = 0 }) {
  return degrees + (minutes + seconds / 60) / 60;
}

/**
 * angle-from-degrees (1.37). Follows the book: degrees are floored, so a
 * negative angle such as −0.5° yields −1° 30′ 0″ (−1 + 30/60 = −0.5).
 */
export function angleFromDegrees(alpha) {
  return {
    degrees: Math.floor(alpha),
    minutes: Math.floor(60 * mod(alpha, 1)),
    seconds: mod(alpha * 3600, 60),
  };
}
