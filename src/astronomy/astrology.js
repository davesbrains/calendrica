// Traditional (Hellenistic and medieval) astrology, as an astrolabe user
// would have read it: the tropical signs of the Sun and Moon, the ascendant
// and midheaven, and the planetary rulers of days and hours. Computed with the
// book's ch. 13 astronomy; presented as history of practice, not prediction.

import { mod } from '../core/math.js';
import { sinDeg, cosDeg, arcsinDeg, siderealFromMoment, obliquity, declination, rightAscension, universalFromStandard } from './basics.js';
import { solarLongitude } from './sun.js';
import { lunarLongitude } from './moon.js';
import { sunrise, sunset } from './sunrise.js';
import { dayOfWeekFromFixed } from '../core/cycles.js';

export const ZODIAC = Object.freeze([
  ['Aries', '♈', 'Mars'], ['Taurus', '♉', 'Venus'], ['Gemini', '♊', 'Mercury'], ['Cancer', '♋', 'Moon'],
  ['Leo', '♌', 'Sun'], ['Virgo', '♍', 'Mercury'], ['Libra', '♎', 'Venus'], ['Scorpio', '♏', 'Mars'],
  ['Sagittarius', '♐', 'Jupiter'], ['Capricorn', '♑', 'Saturn'], ['Aquarius', '♒', 'Saturn'], ['Pisces', '♓', 'Jupiter'],
].map(([name, symbol, ruler], i) => Object.freeze({ name, symbol: `${symbol}︎`, ruler, element: ['fire', 'earth', 'air', 'water'][i % 4] })));

export const signOf = (lambda) => ZODIAC[Math.floor(mod(lambda, 360) / 30)];
export const degreeInSign = (lambda) => mod(lambda, 30);

/** Altitude (degrees) of the ecliptic point at longitude λ, at moment t (U.T.), for a locale. */
function eclipticAltitude(lambda, t, locale) {
  const ra = rightAscension(t, 0, lambda);
  const dec = declination(t, 0, lambda);
  const hourAngle = siderealFromMoment(t) + locale.longitude - ra;
  return arcsinDeg(sinDeg(locale.latitude) * sinDeg(dec) + cosDeg(locale.latitude) * cosDeg(dec) * cosDeg(hourAngle));
}

/**
 * The ascendant (the ecliptic degree rising on the eastern horizon) and the
 * midheaven (the ecliptic degree on the upper meridian), found as an astrolabe
 * user would: by where the ecliptic meets the horizon and the meridian.
 */
export function angles(t, locale) {
  const lst = mod(siderealFromMoment(t) + locale.longitude, 360);
  // Midheaven: the ecliptic point whose right ascension equals local sidereal time.
  const eps = obliquity(t);
  let mc = mod(Math.atan2(sinDeg(lst), cosDeg(lst) * cosDeg(eps)) * 180 / Math.PI, 360);
  if (eclipticAltitude(mc, t, locale) < 0) mc = mod(mc + 180, 360);
  // Ascendant: of the two ecliptic points on the horizon, the one in the east (hour angle negative).
  const crossings = [];
  for (let l = 0; l < 360; l += 2) {
    const a = eclipticAltitude(l, t, locale);
    const b = eclipticAltitude(l + 2, t, locale);
    if ((a < 0) !== (b < 0)) {
      let lo = l;
      let hi = l + 2;
      for (let k = 0; k < 30; k += 1) {
        const mid = (lo + hi) / 2;
        if ((eclipticAltitude(mid, t, locale) < 0) === (a < 0)) lo = mid; else hi = mid;
      }
      crossings.push(mod((lo + hi) / 2, 360));
    }
  }
  const east = crossings.find((l) => mod(siderealFromMoment(t) + locale.longitude - rightAscension(t, 0, l), 360) > 180) ?? crossings[0];
  return { ascendant: east, midheaven: mc, localSiderealTime: lst };
}

/** The Chaldean order of the planets, slowest to fastest. */
export const CHALDEAN = Object.freeze(['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon']);
/** Day rulers, Sunday first: the origin of the weekday names. */
export const DAY_RULERS = Object.freeze(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
export const PLANET_SYMBOLS = Object.freeze({ Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄' });

/**
 * The planetary hour at moment t (standard time of the locale): twelve
 * unequal hours from sunrise to sunset and twelve from sunset to sunrise; the
 * first hour of the day belongs to the day's ruler, then down the Chaldean
 * order. Returns { ruler, hour (1–12), daytime, dayRuler, start, end }.
 */
export function planetaryHour(t, locale) {
  const date = Math.floor(t);
  const rise = sunrise(date, locale);
  const set = sunset(date, locale);
  if (rise === null || set === null) return null;
  let dayDate = date;
  let start;
  let end;
  let daytime = true;
  if (t < rise) { // before sunrise: the night of the previous day
    dayDate = date - 1;
    start = sunset(date - 1, locale);
    end = rise;
    daytime = false;
  } else if (t < set) {
    start = rise;
    end = set;
  } else {
    start = set;
    end = sunrise(date + 1, locale);
    daytime = false;
  }
  const length = (end - start) / 12;
  const hour = Math.min(12, Math.floor((t - start) / length) + 1);
  const dayRuler = DAY_RULERS[dayOfWeekFromFixed(dayDate)];
  const index = (CHALDEAN.indexOf(dayRuler) + (daytime ? 0 : 12) + hour - 1) % 7;
  return { ruler: CHALDEAN[index], hour, daytime, dayRuler, start: start + (hour - 1) * length, end: start + hour * length };
}

/** The astrological picture at moment t (standard time) for a locale. */
export function astrologyAt(t, locale) {
  const ut = universalFromStandard(t, locale);
  const sun = solarLongitude(ut);
  const moon = lunarLongitude(ut);
  const a = angles(ut, locale);
  return {
    sun: { longitude: sun, sign: signOf(sun), degree: degreeInSign(sun) },
    moon: { longitude: moon, sign: signOf(moon), degree: degreeInSign(moon) },
    ascendant: { longitude: a.ascendant, sign: signOf(a.ascendant), degree: degreeInSign(a.ascendant) },
    midheaven: { longitude: a.midheaven, sign: signOf(a.midheaven), degree: degreeInSign(a.midheaven) },
    localSiderealTime: a.localSiderealTime,
    hour: planetaryHour(t, locale),
  };
}
