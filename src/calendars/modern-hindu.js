// The modern Hindu calendars (Calendrical Calculations ch. 18, pp. 275–312),
// after the Sūrya-Siddhānta: true (epicyclic) positions of sun and moon,
// days beginning at sunrise at Ujjain. Solar dates { year, month, day } in
// the Śaka era; lunisolar dates { year, month, leapMonth, day, leapDay } in
// the Vikrama era, months amānta (new moon to new moon). Also the
// “astronomical” variants of §18.5, the pūrṇimānta reckoning, holidays, and
// the five limbs of the pañcāṅga (tithi, vāra, nakṣatra, yoga, karaṇa).
//
// The Sūrya-Siddhānta constants are exact rationals in the book; here they
// are double-precision numbers, accurate to far below a second.

import { mod, amod, round, signum } from '../core/math.js';
import { searchMin, invertAngular } from '../core/search.js';
import { defineCalendar } from './define.js';
import { gregorianNewYear, gregorianYearRange } from './gregorian.js';
import { kdayOnOrAfter } from '../core/cycles.js';
import { HINDU_EPOCH, HINDU_SOLAR_MONTHS, HINDU_LUNAR_MONTHS, HINDU_WEEKDAYS, vedicOfSolarMonth, vedicOfLunarMonth } from './old-hindu.js';
import { devanagariNumeral } from '../core/numerals.js';
import { angle, hr, location, universalFromLocal } from '../astronomy/basics.js';
import { siderealSolarLongitude, MEAN_SIDEREAL_YEAR, precession } from '../astronomy/sun.js';
import { lunarLongitude, lunarPhase, newMoonBefore, newMoonAtOrAfter } from '../astronomy/moon.js';
import { dawn, dusk, standardFromSundial } from '../astronomy/sunrise.js';

// ---------------------------------------------------------------------------
// Constants (18.1–18.6)

export const HINDU_SIDEREAL_YEAR = 365 + 279457 / 1080000;
export const HINDU_CREATION = HINDU_EPOCH - 1955880000 * HINDU_SIDEREAL_YEAR;
export const HINDU_SIDEREAL_MONTH = 27 + 4644439 / 14438334;
export const HINDU_SYNODIC_MONTH = 29 + 7087771 / 13358334;
export const HINDU_ANOMALISTIC_YEAR = 1577917828000 / (4320000000 - 387);
export const HINDU_ANOMALISTIC_MONTH = 1577917828 / (57753336 - 488199);

/** Ujjain, the Hindu prime meridian (18.25): 23°9′ N, 75°46′6″ E, zone 5 461/9000 h (its local mean time). */
export const UJJAIN = location(angle(23, 9, 0), angle(75, 46, 6), 0, hr(5 + 461 / 9000));
export const HINDU_LOCALE = UJJAIN; // (18.26)

export const HINDU_SOLAR_ERA = 3179; // (18.19) Śaka
export const HINDU_LUNAR_ERA = 3044; // (18.21) Vikrama

// ---------------------------------------------------------------------------
// Trigonometry with the Sūrya-Siddhānta sine table (18.7–18.9)

/** (18.7) Entry k of the sine table (radius 3438), in units of the radius. */
export function hinduSineTable(entry) {
  const exact = 3438 * Math.sin((entry * (225 / 60) * Math.PI) / 180);
  const error = 0.215 * signum(exact) * signum(Math.abs(exact) - 1716);
  return round(exact + error) / 3438;
}

/** (18.8) Linear interpolation in the table. */
export function hinduSine(theta) {
  const entry = theta / (225 / 60);
  const fraction = mod(entry, 1);
  return fraction * hinduSineTable(Math.ceil(entry)) + (1 - fraction) * hinduSineTable(Math.floor(entry));
}

/** (18.9) Inverse of hindu-sine. */
export function hinduArcsin(amp) {
  if (amp < 0) return -hinduArcsin(-amp);
  const pos = searchMin(0, (k) => amp <= hinduSineTable(k));
  const below = hinduSineTable(pos - 1);
  return (225 / 60) * (pos - 1 + (amp - below) / (hinduSineTable(pos) - below));
}

// ---------------------------------------------------------------------------
// Mean and true positions (18.10–18.17)

/** (18.10) */
export const hinduMeanPosition = (t, period) => 360 * mod((t - HINDU_CREATION) / period, 1);

/** (18.11) True position by the epicycle with a contracting radius. */
export function hinduTruePosition(t, period, size, anomalistic, change) {
  const lambda = hinduMeanPosition(t, period);
  const offset = hinduSine(hinduMeanPosition(t, anomalistic));
  const contraction = Math.abs(offset) * change * size;
  const equation = hinduArcsin(offset * (size - contraction));
  return mod(lambda - equation, 360);
}

/** (18.12) */
export const hinduSolarLongitude = (t) => hinduTruePosition(t, HINDU_SIDEREAL_YEAR, 14 / 360, HINDU_ANOMALISTIC_YEAR, 1 / 42);
/** (18.13) Sign of the zodiac 1–12 (1 = Meṣa). */
export const hinduZodiac = (t) => Math.floor(hinduSolarLongitude(t) / 30) + 1;
/** (18.14) */
export const hinduLunarLongitude = (t) => hinduTruePosition(t, HINDU_SIDEREAL_MONTH, 32 / 360, HINDU_ANOMALISTIC_MONTH, 1 / 96);
/** (18.15) */
export const hinduLunarPhase = (t) => mod(hinduLunarLongitude(t) - hinduSolarLongitude(t), 360);
/** (18.16) Lunar day (tithi) 1–30 at moment t. */
export const hinduLunarDayFromMoment = (t) => Math.floor(hinduLunarPhase(t) / 12) + 1;

/** (18.17) The last new moon before t, by bisection. */
export function hinduNewMoonBefore(t) {
  const tau = t - (1 / 360) * hinduLunarPhase(t) * HINDU_SYNODIC_MONTH;
  let lo = tau - 1;
  let hi = Math.min(t, tau + 1);
  for (let i = 0; i < 200; i += 1) {
    if (hinduZodiac(lo) === hinduZodiac(hi) || hi - lo < 1e-12) break;
    const x = (lo + hi) / 2;
    if (hinduLunarPhase(x) < 180) hi = x;
    else lo = x;
  }
  return (lo + hi) / 2;
}

/** (18.18) */
export const hinduCalendarYear = (t) => round((t - HINDU_EPOCH) / HINDU_SIDEREAL_YEAR - hinduSolarLongitude(t) / 360);

// ---------------------------------------------------------------------------
// Sunrise (18.28–18.39)

/** (18.28) Tropical longitude of the sun, with the Sūrya-Siddhānta trepidation of ±27°. */
export function hinduTropicalLongitude(date) {
  const days = Math.floor(date - HINDU_EPOCH);
  const precessionAngle = 27 - Math.abs(54 - mod(27 + 108 * (600 / 1577917828) * days, 108));
  return mod(hinduSolarLongitude(date) - precessionAngle, 360);
}

/** (18.27) Ascensional difference: half the excess of day over 12 hours, as an angle. */
export function hinduAscensionalDifference(date, locale) {
  const sinDelta = (1397 / 3438) * hinduSine(hinduTropicalLongitude(date));
  const phi = locale.latitude;
  const diurnalRadius = hinduSine(90 + hinduArcsin(sinDelta));
  const tanPhi = hinduSine(phi) / hinduSine(90 + phi);
  const earthSine = sinDelta * tanPhi;
  return hinduArcsin(-earthSine / diurnalRadius);
}

/** (18.30) The sun's daily motion in longitude. */
export function hinduDailyMotion(date) {
  const meanMotion = 360 / HINDU_SIDEREAL_YEAR;
  const anomaly = hinduMeanPosition(date, HINDU_ANOMALISTIC_YEAR);
  const epicycle = 14 / 360 - Math.abs(hinduSine(anomaly)) / 1080;
  const entry = Math.floor(anomaly / (225 / 60));
  const sineTableStep = hinduSineTable(entry + 1) - hinduSineTable(entry);
  const factor = (-3438 / 225) * sineTableStep * epicycle;
  return meanMotion * (factor + 1);
}

/** (18.31) Time for the rising of each sign, relative to the mean. */
export function hinduRisingSign(date) {
  const i = Math.floor(hinduTropicalLongitude(date) / 30);
  return [1670 / 1800, 1795 / 1800, 1935 / 1800, 1935 / 1800, 1795 / 1800, 1670 / 1800][mod(i, 6)];
}

/** (18.29) */
export const hinduSolarSiderealDifference = (date) => hinduDailyMotion(date) * hinduRisingSign(date);

/** (18.32) Equation of time, as a fraction of a day. */
export function hinduEquationOfTime(date) {
  const offset = hinduSine(hinduMeanPosition(date, HINDU_ANOMALISTIC_YEAR));
  const equationSun = offset * angle(57, 18, 0) * (14 / 360 - Math.abs(offset) / 1080);
  return (hinduDailyMotion(date) / 360) * (equationSun / 360) * HINDU_SIDEREAL_YEAR;
}

/** (18.33) Sunrise at the Hindu locale, Ujjain, as a moment of local time there. */
export function hinduSunrise(date) {
  return date + hr(6)
    + (UJJAIN.longitude - HINDU_LOCALE.longitude) / 360
    - hinduEquationOfTime(date)
    + ((1577917828 / 1582237828) / 360) * (hinduAscensionalDifference(date, HINDU_LOCALE) + 0.25 * hinduSolarSiderealDifference(date));
}

/** (18.34) */
export function hinduSunset(date) {
  return date + hr(18)
    + (UJJAIN.longitude - HINDU_LOCALE.longitude) / 360
    - hinduEquationOfTime(date)
    + ((1577917828 / 1582237828) / 360) * (-hinduAscensionalDifference(date, HINDU_LOCALE) + 0.75 * hinduSolarSiderealDifference(date));
}

/** (18.39) Sunrise at Ujjain by modern astronomy (upper limb, 47′ depression), to the minute. */
export function altHinduSunrise(date) {
  const rise = dawn(date, HINDU_LOCALE, angle(0, 47, 0));
  return Math.round(rise * 24 * 60) / (24 * 60);
}

// ---------------------------------------------------------------------------
// The solar calendar (18.20–18.22)

export function hinduSolarFromFixed(date) {
  const critical = hinduSunrise(date + 1);
  const month = hinduZodiac(critical);
  const year = hinduCalendarYear(critical) - HINDU_SOLAR_ERA;
  const approx = date - 3 - mod(Math.floor(hinduSolarLongitude(critical)), 30);
  const start = searchMin(approx, (i) => hinduZodiac(hinduSunrise(i + 1)) === month);
  return { year, month, day: date - start + 1 };
}

export function fixedFromHinduSolar({ year, month, day }) {
  const start = Math.floor((year + HINDU_SOLAR_ERA + (month - 1) / 12) * HINDU_SIDEREAL_YEAR) + HINDU_EPOCH;
  const d = searchMin(start - 3, (i) => hinduZodiac(hinduSunrise(i + 1)) === month);
  return d + day - 1;
}

// ---------------------------------------------------------------------------
// The lunisolar calendar (18.23–18.26), amānta

export function hinduLunarFromFixed(date) {
  const critical = hinduSunrise(date);
  const day = hinduLunarDayFromMoment(critical);
  const leapDay = day === hinduLunarDayFromMoment(hinduSunrise(date - 1));
  const lastNewMoon = hinduNewMoonBefore(critical);
  const nextNewMoon = hinduNewMoonBefore(Math.floor(lastNewMoon) + 35);
  const solarMonth = hinduZodiac(lastNewMoon);
  const leapMonth = solarMonth === hinduZodiac(nextNewMoon);
  const month = amod(solarMonth + 1, 12);
  const year = hinduCalendarYear(month <= 2 ? date + 180 : date) - HINDU_LUNAR_ERA;
  return { year, month, leapMonth, day, leapDay };
}

export function fixedFromHinduLunar({ year, month, leapMonth, day, leapDay }) {
  const approx = HINDU_EPOCH + HINDU_SIDEREAL_YEAR * (year + HINDU_LUNAR_ERA + (month - 1) / 12);
  const s = Math.floor(approx - (1 / 360) * HINDU_SIDEREAL_YEAR * (mod(hinduSolarLongitude(approx) - (month - 1) * 30 + 180, 360) - 180));
  const k = hinduLunarDayFromMoment(s + hr(6));
  let est;
  if (k > 3 && k < 27) est = s + day - k;
  else {
    const mid = hinduLunarFromFixed(s - 15);
    est = s + day - (mid.month !== month || (mid.leapMonth && !leapMonth) ? mod(k + 15, 30) - 15 : mod(k - 15, 30) + 15);
  }
  const tau = est - (mod(hinduLunarDayFromMoment(est + hr(6)) - day + 15, 30) - 15);
  const date = searchMin(tau - 1, (d) => [day, amod(day + 1, 30)].includes(hinduLunarDayFromMoment(hinduSunrise(d))));
  return leapDay ? date + 1 : date;
}

// Pūrṇimānta reckoning (18.27–18.30): months run full moon to full moon, so
// the dark fortnight is counted in the following month (the year number is
// unchanged).
export function hinduFullmoonFromFixed(date) {
  const l = hinduLunarFromFixed(date);
  const month = l.day >= 16 ? hinduLunarFromFixed(date + 20).month : l.month;
  return { ...l, month };
}

/** Was lunar month l-month of year l-year expunged (kṣaya)? */
export const hinduExpunged = (lYear, lMonth) => lMonth !== hinduLunarFromFixed(fixedFromHinduLunar({ year: lYear, month: lMonth, leapMonth: false, day: 15, leapDay: false })).month;

export function fixedFromHinduFullmoon({ year, month, leapMonth, day, leapDay }) {
  let m = month;
  if (!leapMonth && day > 15) m = hinduExpunged(year, amod(month - 1, 12)) ? amod(month - 2, 12) : amod(month - 1, 12);
  return fixedFromHinduLunar({ year, month: m, leapMonth, day, leapDay });
}

// ---------------------------------------------------------------------------
// Holidays (18.50–18.61)

/** (18.50) Moment the Hindu sun reaches longitude λ at or after t. */
export function hinduSolarLongitudeAtOrAfter(lambda, t) {
  const tau = t + (HINDU_SIDEREAL_YEAR / 360) * mod(lambda - hinduSolarLongitude(t), 360);
  const a = Math.max(t, tau - 5);
  return invertAngular(hinduSolarLongitude, lambda, a, tau + 5);
}

/** (18.51) Meṣa saṃkrānti, the solar new year, in a Gregorian year. */
export const meshaSamkranti = (gYear) => hinduSolarLongitudeAtOrAfter(0, gregorianNewYear(gYear));

/** (18.52) Moment lunar day k begins at or after t. */
export function hinduLunarDayAtOrAfter(k, t) {
  const phase = (k - 1) * 12;
  const tau = t + (1 / 360) * mod(phase - hinduLunarPhase(t), 360) * HINDU_SYNODIC_MONTH;
  return invertAngular(hinduLunarPhase, phase, Math.max(t, tau - 2), tau + 2);
}

/** (18.53) The lunisolar new year (Caitra 1) in a Gregorian year. */
export function hinduLunarNewYear(gYear) {
  const jan1 = gregorianNewYear(gYear);
  const mina = hinduSolarLongitudeAtOrAfter(330, jan1);
  const newMoon = hinduLunarDayAtOrAfter(1, mina);
  const hDay = Math.floor(newMoon);
  const critical = hinduSunrise(hDay);
  return hDay + (newMoon < critical || hinduLunarDayFromMoment(hinduSunrise(hDay + 1)) === 2 ? 0 : 1);
}

/** (18.54) Lexicographic order on lunar dates. */
export function hinduLunarOnOrBefore(d1, d2) {
  if (d1.year !== d2.year) return d1.year < d2.year;
  if (d1.month !== d2.month) return d1.month < d2.month;
  if (d1.leapMonth !== d2.leapMonth) return d1.leapMonth && !d2.leapMonth;
  if (d1.day !== d2.day) return d1.day < d2.day;
  return !d1.leapDay || d2.leapDay;
}

/** (18.55) The day on which lunar month/day of a lunar year is observed. */
export function hinduDateOccur(lMonth, lDay, lYear) {
  const lunar = { year: lYear, month: lMonth, leapMonth: false, day: lDay, leapDay: false };
  const tryDate = fixedFromHinduLunar(lunar);
  const mid = hinduLunarFromFixed(lDay > 15 ? tryDate - 5 : tryDate);
  const expunged = lMonth !== mid.month;
  const lDate = { year: mid.year, month: mid.month, leapMonth: mid.leapMonth, day: lDay, leapDay: false };
  if (expunged) return searchMin(tryDate, (d) => !hinduLunarOnOrBefore(hinduLunarFromFixed(d), lDate)) - 1;
  if (lDay !== hinduLunarFromFixed(tryDate).day) return tryDate - 1;
  return tryDate;
}

const inGregorianYear = (dates, gYear) => {
  const [a, b] = gregorianYearRange(gYear);
  return dates.filter((d) => d >= a && d <= b);
};

/** (18.56) */
export function hinduLunarHoliday(lMonth, lDay, gYear) {
  const lYear = hinduLunarFromFixed(gregorianNewYear(gYear)).year;
  return inGregorianYear([hinduDateOccur(lMonth, lDay, lYear), hinduDateOccur(lMonth, lDay, lYear + 1)], gYear);
}

/** (18.57) Main day of Dīpāvalī: Kārtika 1. */
export const diwali = (gYear) => hinduLunarHoliday(8, 1, gYear);

/** (18.58) */
export function hinduTithiOccur(lMonth, tithi, t, lYear) {
  const approx = hinduDateOccur(lMonth, Math.floor(tithi), lYear);
  const lunar = hinduLunarDayAtOrAfter(tithi, approx - 2);
  const tryDate = Math.floor(lunar);
  const tH = standardFromSundial(tryDate + t, UJJAIN);
  if (lunar <= tH || hinduLunarPhase(standardFromSundial(tryDate + 1 + t, UJJAIN)) > 12 * tithi) return tryDate;
  return tryDate + 1;
}

/** (18.59) */
export function hinduLunarEvent(lMonth, tithi, t, gYear) {
  const lYear = hinduLunarFromFixed(gregorianNewYear(gYear)).year;
  return inGregorianYear([hinduTithiOccur(lMonth, tithi, t, lYear), hinduTithiOccur(lMonth, tithi, t, lYear + 1)], gYear);
}

/** (18.60) Mahā Śivarātri, the Great Night of Śiva: Māgha 29, current at midnight. */
export const shiva = (gYear) => hinduLunarEvent(11, 29, hr(24), gYear);
/** (18.61) Rāma Navamī, birthday of Rāma: Caitra 9, current at noon. */
export const rama = (gYear) => hinduLunarEvent(1, 9, hr(12), gYear);

// ---------------------------------------------------------------------------
// Pañcāṅga (18.62–18.66)

/** (18.62) Lunar station (nakṣatra) 1–27 at sunrise. */
export const hinduLunarStation = (date) => Math.floor(hinduLunarLongitude(hinduSunrise(date)) / (800 / 60)) + 1;

/** (18.63) Karaṇa column 0–10 for half-day n (1–60). */
export const karana = (n) => (n === 1 ? 0 : n > 57 ? n - 50 : amod(n - 1, 7));

/** (18.64) Yoga 1–27. */
export const yoga = (date) => 1 + Math.floor(mod((hinduSolarLongitude(date) + hinduLunarLongitude(date)) / (800 / 60), 27));

/** (18.65–18.66) Wednesdays that fall on lunar day 8. */
export function sacredWednesdays(gYear) {
  const [a, b] = gregorianYearRange(gYear);
  const out = [];
  for (let wed = kdayOnOrAfter(3, a); wed <= b; wed += 7) if (hinduLunarFromFixed(wed).day === 8) out.push(wed);
  return out;
}

export const NAKSHATRAS = Object.freeze([
  ['Aśvinī', 'अश्विनी'], ['Bharaṇī', 'भरणी'], ['Kṛttikā', 'कृत्तिका'], ['Rohiṇī', 'रोहिणी'], ['Mṛgaśiras', 'मृगशिरस्'],
  ['Ārdrā', 'आर्द्रा'], ['Punarvasu', 'पुनर्वसु'], ['Puṣya', 'पुष्य'], ['Āśleṣā', 'आश्लेषा'], ['Maghā', 'मघा'],
  ['Pūrva-Phalgunī', 'पूर्वफल्गुनी'], ['Uttara-Phalgunī', 'उत्तरफल्गुनी'], ['Hasta', 'हस्त'], ['Citrā', 'चित्रा'], ['Svātī', 'स्वाती'],
  ['Viśākhā', 'विशाखा'], ['Anurādhā', 'अनुराधा'], ['Jyeṣṭhā', 'ज्येष्ठा'], ['Mūla', 'मूल'], ['Pūrva-Aṣāḍhā', 'पूर्वाषाढा'],
  ['Uttara-Aṣāḍhā', 'उत्तराषाढा'], ['Śravaṇa', 'श्रवण'], ['Dhaniṣṭhā', 'धनिष्ठा'], ['Śatabhiṣaj', 'शतभिषज्'], ['Pūrva-Bhādrapadā', 'पूर्वभाद्रपदा'],
  ['Uttara-Bhādrapadā', 'उत्तरभाद्रपदा'], ['Revatī', 'रेवती'],
].map(([name, native]) => Object.freeze({ name, native })));

export const KARANAS = Object.freeze([
  ['Kiṃstughna', 'किंस्तुघ्न'], ['Bava', 'बव'], ['Vālava', 'बालव'], ['Kaulava', 'कौलव'], ['Taitila', 'तैतिल'], ['Gara', 'गर'],
  ['Vaṇija', 'वणिज्'], ['Viṣṭi', 'विष्टि'], ['Śakuni', 'शकुनि'], ['Catuṣpada', 'चतुष्पद'], ['Nāga', 'नाग'],
].map(([name, native]) => Object.freeze({ name, native })));

export const YOGAS = Object.freeze([
  ['Viṣkambha', 'विष्कम्भ'], ['Prīti', 'प्रीति'], ['Ayuṣmān', 'आयुष्मान्'], ['Saubhāgya', 'सौभाग्य'], ['Śobhana', 'शोभन'],
  ['Atigaṇḍa', 'अतिगण्ड'], ['Sukarman', 'सुकर्मन्'], ['Dhṛti', 'धृति'], ['Śūla', 'शूल'], ['Gaṇḍa', 'गण्ड'], ['Vṛddhi', 'वृद्धि'],
  ['Dhruva', 'ध्रुव'], ['Vyāghāta', 'व्याघात'], ['Harṣaṇa', 'हर्षण'], ['Vajra', 'वज्र'], ['Siddhi', 'सिद्धि'], ['Vyatipāta', 'व्यतीपात'],
  ['Varīyas', 'वरीयस्'], ['Parigha', 'परिघ'], ['Śiva', 'शिव'], ['Siddha', 'सिद्ध'], ['Sādhya', 'साध्य'], ['Śubha', 'शुभ'],
  ['Śukla', 'शुक्ल'], ['Brahman', 'ब्रह्मन्'], ['Indra', 'इन्द्र'], ['Vaidhṛti', 'वैधृति'],
].map(([name, native]) => Object.freeze({ name, native })));

/** The pañcāṅga for a civil day: tithi, vāra (weekday), nakṣatra, yoga, karaṇa. */
export function panchang(date) {
  const sunrise = hinduSunrise(date);
  const phase = hinduLunarPhase(sunrise);
  const tithi = Math.floor(phase / 12) + 1;
  const half = Math.floor(phase / 6) + 1; // karaṇa number 1–60
  return {
    tithi,
    paksha: tithi <= 15 ? 'śukla' : 'kṛṣṇa',
    vara: HINDU_WEEKDAYS[mod(date, 7)],
    nakshatra: NAKSHATRAS[hinduLunarStation(date) - 1],
    yoga: YOGAS[yoga(sunrise) - 1],
    karana: KARANAS[karana(half)],
  };
}

// ---------------------------------------------------------------------------
// The astronomical Hindu calendars (§18.5, 18.40–18.49): modern astronomy
// for sun and moon, sidereal longitudes with the ayanāṃśa fixed so that
// Meṣa saṃkrānti of 285 C.E. falls at the equinox; solar days from sunset,
// lunar days from sunrise.

let siderealStartCache = null;
/** (18.41) */
export function siderealStart() {
  if (siderealStartCache === null) siderealStartCache = precession(universalFromLocal(meshaSamkranti(285), HINDU_LOCALE));
  return siderealStartCache;
}
export const siderealLunarLongitude = (t) => mod(lunarLongitude(t) - precession(t) + siderealStart(), 360);
const siderealSolar = (t) => siderealSolarLongitude(t, siderealStart());
const siderealZodiac = (t) => Math.floor(siderealSolar(t) / 30) + 1;
/** (18.42) Sunset at Ujjain by modern astronomy. */
export const astroHinduSunset = (date) => dusk(date, HINDU_LOCALE, 0);
/** (18.44) */
export const astroHinduCalendarYear = (t) => round((t - HINDU_EPOCH) / MEAN_SIDEREAL_YEAR - siderealSolar(t) / 360);
const astroLunarDayFromMoment = (t) => Math.floor(lunarPhase(t) / 12) + 1;

export function astroHinduSolarFromFixed(date) {
  const critical = astroHinduSunset(date);
  const month = siderealZodiac(critical);
  const year = astroHinduCalendarYear(critical) - HINDU_SOLAR_ERA;
  const approx = date - 3 - mod(Math.floor(siderealSolar(critical)), 30);
  const begin = searchMin(approx, (i) => siderealZodiac(astroHinduSunset(i)) === month);
  return { year, month, day: date - begin + 1 };
}

export function fixedFromAstroHinduSolar({ year, month, day }) {
  const approx = HINDU_EPOCH - 3 + Math.floor((year + HINDU_SOLAR_ERA + (month - 1) / 12) * MEAN_SIDEREAL_YEAR);
  const begin = searchMin(approx, (i) => siderealZodiac(astroHinduSunset(i)) === month);
  return begin + day - 1;
}

export function astroHinduLunarFromFixed(date) {
  const critical = altHinduSunrise(date);
  const day = astroLunarDayFromMoment(critical);
  const leapDay = day === astroLunarDayFromMoment(altHinduSunrise(date - 1));
  const lastNewMoon = newMoonBefore(critical);
  const nextNewMoon = newMoonAtOrAfter(critical);
  const solarMonth = siderealZodiac(lastNewMoon);
  const leapMonth = solarMonth === siderealZodiac(nextNewMoon);
  const month = amod(solarMonth + 1, 12);
  const year = astroHinduCalendarYear(month <= 2 ? date + 180 : date) - HINDU_LUNAR_ERA;
  return { year, month, leapMonth, day, leapDay };
}

export function fixedFromAstroHinduLunar({ year, month, leapMonth, day, leapDay }) {
  const approx = HINDU_EPOCH + MEAN_SIDEREAL_YEAR * (year + HINDU_LUNAR_ERA + (month - 1) / 12);
  const s = Math.floor(approx - (1 / 360) * MEAN_SIDEREAL_YEAR * (mod(siderealSolar(approx) - (month - 1) * 30 + 180, 360) - 180));
  const k = astroLunarDayFromMoment(s + hr(6));
  let est;
  if (k > 3 && k < 27) est = s + day - k;
  else {
    const mid = astroHinduLunarFromFixed(s - 15);
    est = s + day - (mid.month !== month || (mid.leapMonth && !leapMonth) ? mod(k + 15, 30) - 15 : mod(k - 15, 30) + 15);
  }
  const tau = est - (mod(astroLunarDayFromMoment(est + hr(6)) - day + 15, 30) - 15);
  const date = searchMin(tau - 1, (d) => [day, amod(day + 1, 30)].includes(astroLunarDayFromMoment(altHinduSunrise(d))));
  return leapDay ? date + 1 : date;
}

// ---------------------------------------------------------------------------
// Adapters

const deva = devanagariNumeral;
const lunarName = ({ month, leapMonth }) => `${leapMonth ? 'Adhika ' : ''}${HINDU_LUNAR_MONTHS[month - 1].name}`;
const lunarNative = ({ month, leapMonth }) => `${leapMonth ? 'अधिक ' : ''}${HINDU_LUNAR_MONTHS[month - 1].native}`;

export const hinduSolar = defineCalendar({
  id: 'hindu-solar',
  name: 'Hindu solar (Sūrya-Siddhānta)',
  epoch: HINDU_EPOCH,
  fields: ['year', 'month', 'day'],
  family: 'hindu',
  kind: 'solar',
  dayStart: 'sunrise',
  yearNumbering: 'astronomical',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 18, pages: '275–312' },
  notes: 'The modern Hindu solar calendar of the Sūrya-Siddhānta, used in Tamil Nadu, Kerala, Bengal and elsewhere: a month begins with the first sunrise after the true sun enters a sign of the sidereal zodiac, so months run 29 to 32 days. Years of the Śaka era; days from sunrise at Ujjain.',
  supportedRange: { minFixed: -1e6, maxFixed: 2e6 },
  toFixed: fixedFromHinduSolar,
  fromFixed: hinduSolarFromFixed,
  structure: (year) => HINDU_SOLAR_MONTHS.map((m, i) => {
    const start = fixedFromHinduSolar({ year, month: i + 1, day: 1 });
    const next = i < 11 ? fixedFromHinduSolar({ year, month: i + 2, day: 1 }) : fixedFromHinduSolar({ year: year + 1, month: 1, day: 1 });
    return { month: i + 1, name: m.name, days: next - start };
  }),
  daysInYear: (year) => fixedFromHinduSolar({ year: year + 1, month: 1, day: 1 }) - fixedFromHinduSolar({ year, month: 1, day: 1 }),
  monthName: (month) => HINDU_SOLAR_MONTHS[month - 1]?.name ?? null,
  seasonOfMonth: (month) => vedicOfSolarMonth(month).ritu,
  weekdayNames: HINDU_WEEKDAYS,
  native: Object.freeze({
    script: 'Devanagari',
    lang: 'sa',
    dir: 'ltr',
    numeral: deva,
    monthName: (month) => HINDU_SOLAR_MONTHS[month - 1]?.native ?? null,
    format: ({ year, month, day }) => `${deva(day)} ${HINDU_SOLAR_MONTHS[month - 1].native} ${deva(year)}`,
    source: 'month names from Table 9.2',
  }),
  format: ({ year, month, day }) => `${day} ${HINDU_SOLAR_MONTHS[month - 1].name} ${year} Śaka`,
});

export const hinduLunar = defineCalendar({
  id: 'hindu-lunar',
  name: 'Hindu lunisolar (Sūrya-Siddhānta)',
  epoch: HINDU_EPOCH,
  fields: ['year', 'month', 'leapMonth', 'day', 'leapDay'],
  booleanFields: ['leapMonth', 'leapDay'],
  family: 'hindu',
  kind: 'lunisolar',
  dayStart: 'sunrise',
  yearNumbering: 'astronomical',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 18, pages: '275–312' },
  notes: 'The modern Hindu lunisolar calendar (amānta: months new moon to new moon), after the Sūrya-Siddhānta. Each civil day takes the lunar day (tithi) current at sunrise, so a tithi can be skipped or repeated; a month containing no entry of the sun into a new sign is leap (adhika). Years of the Vikrama era.',
  supportedRange: { minFixed: -1e6, maxFixed: 2e6 },
  toFixed: fixedFromHinduLunar,
  fromFixed: hinduLunarFromFixed,
  monthName: (month) => HINDU_LUNAR_MONTHS[month - 1]?.name ?? null,
  seasonOfMonth: (month) => vedicOfLunarMonth(month).ritu,
  weekdayNames: HINDU_WEEKDAYS,
  native: Object.freeze({
    script: 'Devanagari',
    lang: 'sa',
    dir: 'ltr',
    numeral: deva,
    monthName: (month) => HINDU_LUNAR_MONTHS[month - 1]?.native ?? null,
    format: (d) => `${lunarNative(d)} ${d.day <= 15 ? 'शुक्ल' : 'कृष्ण'} ${deva(d.day <= 15 ? d.day : d.day - 15)}${d.leapDay ? ' (अधिक)' : ''} ${deva(d.year)}`,
    source: 'month names from p. 128',
  }),
  format: (d) => `${lunarName(d)} ${d.day <= 15 ? 'Śukla' : 'Kṛṣṇa'} ${d.day <= 15 ? d.day : d.day - 15}${d.leapDay ? ' (repeated)' : ''}, ${d.year} V.E.`,
});

// ---------------------------------------------------------------------------
// Models for the viewer's tithi dial (the same shape as the old Hindu
// calendar's): the civil days of a lunar month with the lunar day current at
// each sunrise, the lost (kṣaya) lunar days, and the saṃkrānti.

const sameMonth = (a, b) => a.month === b.month && a.leapMonth === b.leapMonth && a.year === b.year;

/** First and last civil days of the lunar month containing date. */
function monthBounds(date, from = hinduLunarFromFixed) {
  const here = from(date);
  let first = date - here.day + 1;
  while (sameMonth(from(first - 1), here)) first -= 1;
  while (!sameMonth(from(first), here)) first += 1;
  let last = first + 27;
  while (sameMonth(from(last + 1), here)) last += 1;
  return { here, first, last };
}

export function hinduLunarMonthModel(date) {
  const { here, first, last } = monthBounds(date);
  const newMoon = hinduNewMoonBefore(hinduSunrise(first));
  const nextNewMoon = hinduNewMoonBefore(hinduSunrise(last + 1));
  const fractionOf = (moment) => hinduLunarPhase(moment) / 360;
  const days = [];
  for (let rd = first; rd <= last; rd += 1) days.push({ rd, tithi: hinduLunarFromFixed(rd).day, fraction: fractionOf(hinduSunrise(rd)) });
  const named = new Set(days.map((d) => d.tithi));
  const tithis = Array.from({ length: 30 }, (_, i) => {
    const n = i + 1;
    const bright = n <= 15;
    return {
      number: n, inFortnight: bright ? n : n - 15, paksha: bright ? 'śukla' : 'kṛṣṇa', pakshaName: bright ? 'bright' : 'dark',
      nativePaksha: bright ? 'शुक्ल' : 'कृष्ण', lost: !named.has(n),
    };
  });
  // The saṃkrānti: the sun entering a new sign during the month, if it does.
  const nextSign = 30 * (Math.floor(hinduSolarLongitude(newMoon) / 30) + 1);
  const entry = hinduSolarLongitudeAtOrAfter(mod(nextSign, 360), newMoon);
  const sankranti = entry < nextNewMoon ? { fraction: fractionOf(entry), solarMonth: mod(nextSign / 30, 12) + 1 } : null;
  return {
    year: here.year, month: here.month, leap: here.leapMonth, newMoon, days, tithis, sankranti,
    selectedFraction: fractionOf(hinduSunrise(date)),
  };
}

/** The 12 or 13 months of lunar year `year` (Vikrama), with first civil day and length. */
export function hinduLunarYearMonths(year) {
  const caitra = fixedFromHinduLunar({ year, month: 1, leapMonth: false, day: 1, leapDay: false });
  const months = [];
  let d = caitra - 35;
  while (months.length < 14) {
    const { here, first, last } = monthBounds(d);
    if (here.year > year) break;
    if (here.year === year) months.push({ month: here.month, leap: here.leapMonth, startRd: first, days: last - first + 1 });
    d = last + 1;
  }
  return months;
}
