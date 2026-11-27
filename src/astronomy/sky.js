// Reading the sky from a place: horizontal coordinates, the Moon's nodes,
// the north celestial pole's precession circle, and the data of Mapping Time
// ch. 2 (“The astronomical background”, pp. 17–41): its tables of the zodiac,
// the houses of the sun, and historical determinations of the year and month.

import { mod } from '../core/math.js';
import { sinDeg, cosDeg, arcsinDeg, siderealFromMoment, obliquity, julianCenturies } from './basics.js';

/** Altitude and azimuth (degrees; azimuth from north through east) of right ascension / declination at moment t (U.T.). */
export function altAz(t, locale, ra, dec) {
  const H = siderealFromMoment(t) + locale.longitude - ra;
  const phi = locale.latitude;
  const alt = arcsinDeg(sinDeg(phi) * sinDeg(dec) + cosDeg(phi) * cosDeg(dec) * cosDeg(H));
  const az = mod((Math.atan2(-cosDeg(dec) * sinDeg(H), sinDeg(dec) * cosDeg(phi) - cosDeg(dec) * cosDeg(H) * sinDeg(phi)) * 180) / Math.PI, 360);
  return { alt, az, hourAngle: mod(H, 360) };
}

/** Is a star of declination dec circumpolar (never sets) at latitude φ? Never visible? (Mapping Time p. 24.) */
export const circumpolar = (dec, phi) => (phi >= 0 ? dec > 90 - phi : dec < -90 - phi);
export const neverVisible = (dec, phi) => (phi >= 0 ? dec < phi - 90 : dec > phi + 90);

/** Mean longitude of the Moon's ascending node (degrees), regressing once in 18.61 years (Meeus 47.7). */
export function lunarNodeLongitude(t) {
  const c = julianCenturies(t);
  return mod(125.0445479 - 1934.1362891 * c + 0.0020754 * c * c, 360);
}

/**
 * The north celestial pole at moment t, in J2000 ecliptic coordinates: it
 * circles the ecliptic pole at the obliquity once in about 25,800 years
 * (Mapping Time p. 29). Returns its right ascension and declination referred
 * to J2000, to place it among the stars.
 */
export function celestialPoleJ2000(t) {
  const years = (t - 730120.5) / 365.25;
  const eps = obliquity(t);
  // The pole lies 90° behind the equinox in ecliptic longitude; the equinox regresses 50.29″ a year.
  const lon = 90 - (50.29 / 3600) * years;
  const lat = 90 - eps;
  const e0 = 23.4392911;
  const dec = arcsinDeg(sinDeg(lat) * cosDeg(e0) + cosDeg(lat) * sinDeg(e0) * sinDeg(lon));
  const ra = mod((Math.atan2(sinDeg(lon) * cosDeg(e0) - Math.tan((lat * Math.PI) / 180) * sinDeg(e0), cosDeg(lon)) * 180) / Math.PI, 360);
  return { ra, dec };
}

/** Pole stars of the precession circle (J2000), as Mapping Time names them (p. 29). */
export const POLE_STARS = Object.freeze([
  { name: 'Polaris', ra: 37.95, dec: 89.26, note: 'nearest the pole about AD 2100' },
  { name: 'Thuban', ra: 211.10, dec: 64.38, note: 'the pole star when the pyramids were built, about 2800 BC' },
  { name: 'Vega', ra: 279.23, dec: 38.78, note: 'pole star again in about AD 14,000' },
  { name: 'Kochab', ra: 222.68, dec: 74.16, note: 'with Pherkad, the “guardians of the pole” around 1000 BC' },
  { name: 'Alderamin', ra: 319.64, dec: 62.59, note: 'near the pole about AD 7500' },
  { name: 'Deneb', ra: 310.36, dec: 45.28, note: 'within 7° of the pole about AD 9800' },
].map(Object.freeze));

/** Table 2.1: the signs of the zodiac in four traditions. */
export const ZODIAC_NAMES = Object.freeze([
  ['♈', 'Hired hand', 'Aries', 'Mesha', 'The Ram', 'Spring'], ['♉', 'Star', 'Taurus', 'Vrishabha', 'The Bull', ''],
  ['♊', 'Twins', 'Gemini', 'Mithuna', 'The Twins', ''], ['♋', '?', 'Cancer', 'Karka', 'The Crab', 'Summer'],
  ['♌', 'Lion', 'Leo', 'Simha', 'The Lion', ''], ['♍', 'Furrow', 'Virgo', 'Kanya', 'The Virgin', ''],
  ['♎', 'Balance', 'Libra', 'Tula', 'The Scales', 'Autumn'], ['♏', 'Scorpion', 'Scorpio', 'Vrischika', 'The Scorpion', ''],
  ['♐', 'Name of God', 'Sagittarius', 'Dhanus', 'The Archer', ''], ['♑', 'Goat-fish', 'Capricorn', 'Makarus', 'The Goat', 'Winter'],
  ['♒', '?', 'Aquarius', 'Kumbha', 'The Water bearer', ''], ['♓', 'Tails', 'Pisces', 'Mina', 'The Fish', ''],
].map(([symbol, babylonian, latin, sanskrit, english, season]) => Object.freeze({ symbol: `${symbol}︎`, babylonian, latin, sanskrit, english, season })));

/** Table 2.2: the constellations (“houses”) of the sun at the equinoxes and solstices, by era. */
export const HOUSES_OF_THE_SUN = Object.freeze([
  { era: '6650–4400 BC', from: -6649, to: -4399, houses: ['Gemini', 'Virgo', 'Sagittarius', 'Pisces'] },
  { era: '4400–2250 BC', from: -4399, to: -2249, houses: ['Taurus', 'Leo', 'Scorpio', 'Aquarius'] },
  { era: '2250–100 BC', from: -2249, to: -99, houses: ['Aries', 'Cancer', 'Libra', 'Capricorn'] },
  { era: '100 BC–AD 2050', from: -99, to: 2050, houses: ['Pisces', 'Gemini', 'Virgo', 'Sagittarius'] },
].map(Object.freeze));

/** Table 2.3: determinations of the mean tropical year (mean solar days). */
export const TROPICAL_YEAR_DETERMINATIONS = Object.freeze([
  ['Babylon', 'Babylon', -700, 365.24579, 365.24236], ['Hipparchus', 'Egypt', -150, 365.2466, 365.24233],
  ['San Tong', 'China', -8, 365.25016, 365.24231], ['Da Ming', 'China', 462, 365.2496, 365.24229],
  ['Aryabhata', 'India', 476, 365.2589, 365.24229], ['Maya', 'Mexico', 700, 365.2420, 365.24227],
  ['Da Yen', 'China', 724, 365.2441, 365.24227], ['Al-Battani', 'Arabia', 900, 365.24056, 365.24226],
  ['Al-Zarqali', 'Arabia', 1270, 365.24264, 365.24223], ['Guo Shoujing', 'China', 1280, 365.2425, 365.24223],
  ['Ulugh Beg', 'Samarkand', 1400, 365.24253, 365.24223], ['Copernicus', 'Europe', 1500, 365.24256, 365.24222],
  ['Tycho Brahe', 'Europe', 1600, 365.24219, 365.24222], ['Xing Yunlu', 'China', 1620, 365.24219, 365.24222],
].map(([author, place, year, estimate, actual]) => Object.freeze({ author, place, year, estimate, actual, error: estimate - actual })));

/** Table 2.4: determinations of the mean synodic month (mean solar days). */
export const SYNODIC_MONTH_DETERMINATIONS = Object.freeze([
  ['Naburinos', 'Babylon', -500, 29.530614], ['Cidenus', 'Babylon', -383, 29.530594], ['Ching Chhu', 'China', 237, 29.530598],
  ['Yuan Chia', 'China', 443, 29.530585], ['Da Ming', 'China', 463, 29.530591],
].map(([author, place, year, estimate]) => Object.freeze({ author, place, year, estimate, errorSeconds: (estimate - 29.530588) * 86400 })));
