// Bright stars for the astrolabe's rete: J2000 right ascension and
// declination (Hipparcos, rounded to 0.01°), with the Arabic names most of
// them carry. Precessed to a given moment by rotating their ecliptic
// longitude by the general precession of CC (13.39). Not from either book.

import { mod } from '../core/math.js';
import { sinDeg, cosDeg, tanDeg, arcsinDeg, arctanDeg, declination, rightAscension } from './basics.js';
import { precession } from './sun.js';

const OBLIQUITY_J2000 = 23.4392911;
const hms = (h, m, s) => (h + m / 60 + s / 3600) * 15;

export const BRIGHT_STARS = Object.freeze([
  ['Sirius', hms(6, 45, 9), -16.72, 'الشعرى اليمانية', 'al-shiʿrā al-yamāniyya, “the southern shining one”'],
  ['Arcturus', hms(14, 15, 40), 19.18, 'السماك الرامح', 'al-simāk al-rāmiḥ, “the lance-bearer”'],
  ['Vega', hms(18, 36, 56), 38.78, 'النسر الواقع', 'al-nasr al-wāqiʿ, “the swooping eagle”'],
  ['Capella', hms(5, 16, 41), 46.0, 'العيوق', 'al-ʿayyūq'],
  ['Rigel', hms(5, 14, 32), -8.2, 'رجل الجوزاء', 'rijl al-jawzāʾ, “foot of the central one”'],
  ['Procyon', hms(7, 39, 18), 5.22, 'الشعرى الشامية', 'al-shiʿrā al-shāmiyya, “the northern shining one”'],
  ['Betelgeuse', hms(5, 55, 10), 7.41, 'يد الجوزاء', 'yad al-jawzāʾ, “hand of the central one”'],
  ['Altair', hms(19, 50, 47), 8.87, 'النسر الطائر', 'al-nasr al-ṭāʾir, “the flying eagle”'],
  ['Aldebaran', hms(4, 35, 55), 16.51, 'الدبران', 'al-dabarān, “the follower”'],
  ['Spica', hms(13, 25, 12), -11.16, 'السماك الأعزل', 'al-simāk al-aʿzal, “the unarmed one”'],
  ['Antares', hms(16, 29, 24), -26.43, 'قلب العقرب', 'qalb al-ʿaqrab, “heart of the scorpion”'],
  ['Pollux', hms(7, 45, 19), 28.03, 'رأس التوأم المؤخر', 'raʾs al-tawʾam al-muʾakhkhar'],
  ['Castor', hms(7, 34, 36), 31.89, 'رأس التوأم المقدم', 'raʾs al-tawʾam al-muqaddam'],
  ['Deneb', hms(20, 41, 26), 45.28, 'ذنب الدجاجة', 'dhanab al-dajāja, “tail of the hen”'],
  ['Regulus', hms(10, 8, 22), 11.97, 'قلب الأسد', 'qalb al-asad, “heart of the lion”'],
  ['Fomalhaut', hms(22, 57, 39), -29.62, 'فم الحوت', 'fam al-ḥūt, “mouth of the fish”'],
  ['Algol', hms(3, 8, 10), 40.96, 'رأس الغول', 'raʾs al-ghūl, “the demon’s head”'],
  ['Dubhe', hms(11, 3, 44), 61.75, 'الدب', 'al-dubb, “the bear”'],
  ['Alkaid', hms(13, 47, 32), 49.31, 'القائد', 'al-qāʾid, “the leader”'],
  ['Polaris', hms(2, 31, 49), 89.26, 'الجدي', 'al-jadī, “the kid”'],
  ['Markab', hms(23, 4, 46), 15.21, 'مركب', 'markab, “saddle”'],
  ['Alphard', hms(9, 27, 35), -8.66, 'الفرد', 'al-fard, “the solitary one”'],
].map(([name, ra, dec, arabic, gloss]) => Object.freeze({ name, ra, dec, arabic, gloss })));

/** A star's apparent right ascension and declination of date (precession only). */
export function starOfDate(star, t) {
  const e = OBLIQUITY_J2000;
  // J2000 equatorial → J2000 ecliptic.
  const beta = arcsinDeg(sinDeg(star.dec) * cosDeg(e) - cosDeg(star.dec) * sinDeg(e) * sinDeg(star.ra));
  const lambda = arctanDeg(sinDeg(star.ra) * cosDeg(e) + tanDeg(star.dec) * sinDeg(e), cosDeg(star.ra));
  const lambdaOfDate = mod(lambda + precession(t), 360);
  return { ra: rightAscension(t, beta, lambdaOfDate), dec: declination(t, beta, lambdaOfDate), lambda: lambdaOfDate, beta };
}
