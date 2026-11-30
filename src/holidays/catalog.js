// A catalogue of holidays and festivals by tradition, with the fixed dates
// on which they fall in any range: holidaysBetween(start, end, options).
//
// Sources:
// - Hebrew: CC ch. 7 (the fall and spring holidays of (7.29)–(7.30), Purim and
//   Tishah be-Av with their postponements).
// - Islamic: the principal holidays of CC p. 87, on the arithmetic calendar.
//   Observance follows sighting of the new crescent, so it can differ by a
//   day or two.
// - Coptic and Ethiopic: CC p. 77 (same month and day on both calendars), plus
//   each new year.
// - Christian (Western and Orthodox): CC ch. 8.
// - Hindu: the Sūrya-Siddhānta rules of CC ch. 18 (§18.6), shown on the old
//   and modern Hindu calendars alike.
// - Chinese: CC §17.6 (New Year, Dragon Festival, Qingming) and traditional
//   dates of the other festivals.
// - Roman, Egyptian, Armenian, Zoroastrian: traditional dates on those
//   calendars, not from the book.
//
// Every holiday has an English `name`, and `native` in the tradition's own
// script where it has one, with `lang` for fonts and direction.

import { fixedFromGregorian, gregorianYearFromFixed } from '../calendars/gregorian.js';
import { julianInGregorian } from './julian.js';
import { hebrewFromFixed } from '../calendars/hebrew.js';
import { islamicFromFixed, ISLAMIC_HOLIDAYS } from '../calendars/islamic.js';
import { copticFromFixed, ethiopicFromFixed, COPTIC_HOLIDAYS } from '../calendars/coptic.js';
import { egyptianRuleFromFixed, ARMENIAN_EPOCH, ZOROASTRIAN_EPOCH } from '../calendars/egyptian.js';
import { julian } from '../calendars/julian.js';
import { purim, tishahBeAv } from './hebrew.js';
import { easter, orthodoxEaster } from './christian.js';
import { siriusRising, YAZD } from '../astronomy/sirius.js';
import { advent } from './gregorian.js';
import { gregorianNewYear } from '../calendars/gregorian.js';
import {
  hinduSolarLongitudeAtOrAfter, shiva, rama, diwali, hinduLunarHoliday, hinduLunarNewYear, meshaSamkranti,
} from '../calendars/modern-hindu.js';
import { chineseNewYear, chineseInGregorian, qingMing, dragonFestival, chineseSolarLongitudeOnOrAfter } from '../calendars/chinese.js';
import { nawRuz, persianInGregorian } from '../calendars/persian.js';
import { tibetanNewYear, tibetanHoliday } from '../calendars/tibetan.js';
import { galungan, kuningan, positionsInRange, baliDayFromFixed } from '../calendars/balinese.js';
import { kdayBefore } from '../core/cycles.js';
import { SABBATS, sabbatDate } from '../calendars/wiccan.js';
import { lunarPhaseAtOrAfter, FULL } from '../astronomy/moon.js';
import { fullMoonName } from '../prehistoric/moon-names.js';

export const TRADITIONS = Object.freeze({
  jewish: { name: 'Jewish', dayStart: 'sunset' },
  islamic: { name: 'Islamic', dayStart: 'sunset' },
  christian: { name: 'Christian (Western)' },
  orthodox: { name: 'Orthodox Christian' },
  coptic: { name: 'Coptic', dayStart: 'sunset' },
  ethiopian: { name: 'Ethiopian', dayStart: 'sunset' },
  hindu: { name: 'Hindu', dayStart: 'sunrise' },
  chinese: { name: 'Chinese' },
  roman: { name: 'Roman' },
  egyptian: { name: 'Ancient Egyptian' },
  armenian: { name: 'Armenian' },
  zoroastrian: { name: 'Zoroastrian' },
  pagan: { name: 'Pagan', dayStart: 'sunset' },
  persian: { name: 'Persian' },
  tibetan: { name: 'Tibetan Buddhist' },
  balinese: { name: 'Balinese' },
});

/** The traditions each calendar's view shows; 'major' means the major holidays of every tradition. */
export const CALENDAR_TRADITIONS = Object.freeze({
  gregorian: 'major',
  iso: 'major',
  julian: ['roman', 'orthodox'],
  hebrew: ['jewish'],
  islamic: ['islamic'],
  coptic: ['coptic'],
  ethiopic: ['ethiopian'],
  chinese: ['chinese'],
  'hindu-solar': ['hindu'],
  'hindu-lunar': ['hindu'],
  'old-hindu-solar': ['hindu'],
  'old-hindu-lunar': ['hindu'],
  egyptian: ['egyptian'],
  armenian: ['armenian'],
  zoroastrian: ['zoroastrian'],
  pagan: ['pagan'],
  persian: ['persian'],
  tibetan: ['tibetan'],
  balinese: ['balinese'],
});

// ---------------------------------------------------------------------------
// Matchers on a calendar's date (fixed month and day) and per-year rules.

const egyptianFromFixed = (rd) => egyptianRuleFromFixed(rd);
const armenianFromFixed = (rd) => egyptianRuleFromFixed(rd, ARMENIAN_EPOCH);
const zoroastrianFromFixed = (rd) => egyptianRuleFromFixed(rd, ZOROASTRIAN_EPOCH);

const on = (fromFixed, month, day) => ({ fromFixed, test: (d) => d.month === month && d.day === day });


const H = (name, native, match, extra = {}) => ({ tradition: 'jewish', name, native, lang: 'he', ...match, ...extra });
const he = (month, day) => on(hebrewFromFixed, month, day);

const ISLAMIC_NATIVE = {
  'Islamic New Year': 'رأس السنة الهجرية', 'ʿAshūrāʾ': 'عاشوراء', 'Mawlid an-Nabī': 'المولد النبوي',
  'Lailat-al-Miʿrāj': 'ليلة المعراج', 'Lailat-al-Barāʾa': 'ليلة البراءة', 'Ramaḍān': 'رمضان',
  'Lailat-al-Kadr': 'ليلة القدر', 'ʿĪd-al-Fiṭr': 'عيد الفطر', 'ʿĪd-al-ʾAḍḥā': 'عيد الأضحى',
};
const ISLAMIC_MAJOR = new Set(['Islamic New Year', 'Ramaḍān', 'ʿĪd-al-Fiṭr', 'ʿĪd-al-ʾAḍḥā']);

const ETHIOPIAN = {
  'Building of the Cross': ['Meskel', 'መስቀል'],
  Christmas: ['Genna (Christmas)', 'ገና'],
  Epiphany: ['Timkat (Epiphany)', 'ጥምቀት'],
};

export const HOLIDAYS = Object.freeze([
  // Jewish (CC ch. 7). Tishri = 7, Kislev = 9, Shevat = 11, Nisan = 1, Sivan = 3.
  H('Rosh ha-Shanah', 'ראש השנה', he(7, 1), { major: true }),
  H('Yom Kippur', 'יום כיפור', he(7, 10), { major: true }),
  H('Sukkot', 'סוכות', he(7, 15)),
  H('Simḥat Torah', 'שמחת תורה', he(7, 23), { note: 'outside Israel' }),
  H('Ḥanukkah', 'חנוכה', he(9, 25), { major: true, note: 'first of eight days' }),
  H('Tu bi-Shevat', 'ט״ו בשבט', he(11, 15)),
  H('Purim', 'פורים', { byYear: (y) => [purim(y)] }),
  H('Passover', 'פסח', he(1, 15), { major: true }),
  H('Shavuot', 'שבועות', he(3, 6)),
  H('Tishah be-Av', 'תשעה באב', { byYear: (y) => [tishahBeAv(y)] }),

  // Islamic (CC p. 87).
  ...ISLAMIC_HOLIDAYS.map((h) => ({
    tradition: 'islamic', name: h.name, native: ISLAMIC_NATIVE[h.name], lang: 'ar',
    ...on(islamicFromFixed, h.month, h.day), major: ISLAMIC_MAJOR.has(h.name),
    note: h.name === 'Ramaḍān' ? 'first day of the fast' : undefined,
  })),

  // Western Christian (CC ch. 8).
  { tradition: 'christian', name: 'Christmas', byYear: (y) => [fixedFromGregorian({ year: y, month: 12, day: 25 })], major: true },
  { tradition: 'christian', name: 'Epiphany', byYear: (y) => [fixedFromGregorian({ year: y, month: 1, day: 6 })] },
  { tradition: 'christian', name: 'Ash Wednesday', byYear: (y) => [easter(y) - 46] },
  { tradition: 'christian', name: 'Palm Sunday', byYear: (y) => [easter(y) - 7] },
  { tradition: 'christian', name: 'Good Friday', byYear: (y) => [easter(y) - 2] },
  { tradition: 'christian', name: 'Easter', byYear: (y) => [easter(y)], major: true },
  { tradition: 'christian', name: 'Ascension', byYear: (y) => [easter(y) + 39] },
  { tradition: 'christian', name: 'Pentecost', byYear: (y) => [easter(y) + 49] },
  { tradition: 'christian', name: 'Advent Sunday', byYear: (y) => [advent(y)] },

  // Orthodox (CC ch. 8): fixed feasts on the Julian calendar.
  { tradition: 'orthodox', name: 'Christmas (Julian)', native: 'Рождество', lang: 'ru', byYear: (y) => julianInGregorian(12, 25, y), major: true },
  { tradition: 'orthodox', name: 'Theophany (Julian)', byYear: (y) => julianInGregorian(1, 6, y) },
  { tradition: 'orthodox', name: 'Clean Monday', byYear: (y) => [orthodoxEaster(y) - 48], note: 'Great Lent begins' },
  { tradition: 'orthodox', name: 'Pascha (Orthodox Easter)', native: 'Πάσχα', lang: 'el', byYear: (y) => [orthodoxEaster(y)], major: true },
  { tradition: 'orthodox', name: 'Orthodox Pentecost', byYear: (y) => [orthodoxEaster(y) + 49] },

  // Coptic (CC p. 77) and Ethiopian (same month and day).
  { tradition: 'coptic', name: 'Nayrouz (New Year)', ...on(copticFromFixed, 1, 1) },
  ...COPTIC_HOLIDAYS.map((h) => ({ tradition: 'coptic', name: h.name, ...on(copticFromFixed, h.month, h.day) })),
  { tradition: 'coptic', name: 'Easter', byYear: (y) => [orthodoxEaster(y)], note: 'on the Orthodox (Julian) reckoning' },
  { tradition: 'ethiopian', name: 'Enkutatash (New Year)', native: 'እንቁጣጣሽ', lang: 'am', ...on(ethiopicFromFixed, 1, 1) },
  ...COPTIC_HOLIDAYS.filter((h) => ETHIOPIAN[h.name]).map((h) => ({
    tradition: 'ethiopian', name: ETHIOPIAN[h.name][0], native: ETHIOPIAN[h.name][1], lang: 'am', ...on(ethiopicFromFixed, h.month, h.day),
  })),
  { tradition: 'ethiopian', name: 'Fasika (Easter)', native: 'ፋሲካ', lang: 'am', byYear: (y) => [orthodoxEaster(y)] },

  // Hindu, by the Sūrya-Siddhānta rules of CC ch. 18 (§18.6): lunar
  // holidays by hindu-lunar-holiday, Śivarātri and Rāma Navamī by the time of
  // day the lunar day must be current, the saṃkrāntis by the true sun.
  { tradition: 'hindu', name: 'Makara Saṅkrānti', native: 'मकर संक्रान्ति', lang: 'sa', byYear: (y) => [Math.floor(hinduSolarLongitudeAtOrAfter(270, gregorianNewYear(y)))], major: true, note: 'the sun enters Makara (Pongal)' },
  { tradition: 'hindu', name: 'Mahā Śivarātri', native: 'महाशिवरात्रि', lang: 'sa', byYear: (y) => shiva(y), note: 'Māgha 29, current at midnight' },
  { tradition: 'hindu', name: 'Holī', native: 'होली', lang: 'sa', byYear: (y) => hinduLunarHoliday(12, 15, y), major: true, note: 'the full moon of Phālguna' },
  { tradition: 'hindu', name: 'Yugādi (lunar new year)', native: 'युगादि', lang: 'sa', byYear: (y) => [hinduLunarNewYear(y)] },
  { tradition: 'hindu', name: 'Rāma Navamī', native: 'राम नवमी', lang: 'sa', byYear: (y) => rama(y), note: 'Caitra 9, current at noon' },
  { tradition: 'hindu', name: 'Meṣa Saṅkrānti (solar new year)', native: 'मेष संक्रान्ति', lang: 'sa', byYear: (y) => [Math.floor(meshaSamkranti(y))] },
  { tradition: 'hindu', name: 'Buddha Pūrṇimā', native: 'बुद्ध पूर्णिमा', lang: 'sa', byYear: (y) => hinduLunarHoliday(2, 15, y) },
  { tradition: 'hindu', name: 'Kṛṣṇa Janmāṣṭamī', native: 'कृष्ण जन्माष्टमी', lang: 'sa', byYear: (y) => hinduLunarHoliday(5, 23, y), note: 'Śrāvaṇa 23 (amānta)' },
  { tradition: 'hindu', name: 'Gaṇeśa Caturthī', native: 'गणेश चतुर्थी', lang: 'sa', byYear: (y) => hinduLunarHoliday(6, 4, y) },
  { tradition: 'hindu', name: 'Durgā Aṣṭamī', native: 'दुर्गा अष्टमी', lang: 'sa', byYear: (y) => hinduLunarHoliday(7, 8, y) },
  { tradition: 'hindu', name: 'Dīpāvalī', native: 'दीपावली', lang: 'sa', byYear: (y) => diwali(y), major: true, note: 'main day, Kārtika 1' },

  // Chinese (CC §17.6 for New Year, the Dragon Festival and Qingming; the
  // others on their traditional lunar dates).
  { tradition: 'chinese', name: 'Spring Festival (New Year)', native: '春節', lang: 'zh-Hant', byYear: (y) => [chineseNewYear(y)], major: true },
  { tradition: 'chinese', name: 'New Year’s Eve', native: '除夕', lang: 'zh-Hant', byYear: (y) => [chineseNewYear(y) - 1] },
  { tradition: 'chinese', name: 'Lantern Festival', native: '元宵節', lang: 'zh-Hant', byYear: (y) => [chineseInGregorian(1, 15, y)] },
  { tradition: 'chinese', name: 'Qingming', native: '清明節', lang: 'zh-Hant', byYear: (y) => [qingMing(y)], note: 'the minor solar term Qīngmíng' },
  { tradition: 'chinese', name: 'Dragon Boat Festival', native: '端午節', lang: 'zh-Hant', byYear: (y) => [dragonFestival(y)] },
  { tradition: 'chinese', name: 'Qixi', native: '七夕', lang: 'zh-Hant', byYear: (y) => [chineseInGregorian(7, 7, y)] },
  { tradition: 'chinese', name: 'Ghost Festival', native: '中元節', lang: 'zh-Hant', byYear: (y) => [chineseInGregorian(7, 15, y)] },
  { tradition: 'chinese', name: 'Mid-Autumn Festival', native: '中秋節', lang: 'zh-Hant', byYear: (y) => [chineseInGregorian(8, 15, y)], major: true },
  { tradition: 'chinese', name: 'Double Ninth', native: '重陽節', lang: 'zh-Hant', byYear: (y) => [chineseInGregorian(9, 9, y)] },
  { tradition: 'chinese', name: 'Dongzhi (winter solstice)', native: '冬至', lang: 'zh-Hant', byYear: (y) => [Math.floor(chineseSolarLongitudeOnOrAfter(270, fixedFromGregorian({ year: y, month: 12, day: 1 })))] },
  { tradition: 'chinese', name: 'Laba Festival', native: '臘八節', lang: 'zh-Hant', byYear: (y) => [chineseInGregorian(12, 8, y - 1)] },

  // Persian (CC §14.4 for Naw Ruz; the others traditional).
  { tradition: 'persian', name: 'Nowruz (New Year)', native: 'نوروز', lang: 'fa', byYear: (y) => [nawRuz(y)], major: true, note: 'the vernal equinox before true noon in Tehran' },
  { tradition: 'persian', name: 'Sizdah Bedar', native: 'سیزده‌بدر', lang: 'fa', byYear: (y) => [persianInGregorian(1, 13, y)], note: 'Farvardīn 13, picnics outdoors' },
  { tradition: 'persian', name: 'Chaharshanbe Suri', native: 'چهارشنبه‌سوری', lang: 'fa', byYear: (y) => [kdayBefore(3, nawRuz(y)) - 1], note: 'bonfires on the eve of the last Wednesday of the year' },
  { tradition: 'persian', name: 'Yalda', native: 'شب یلدا', lang: 'fa', byYear: (y) => [persianInGregorian(9, 30, y - 1)], note: 'the longest night, Āzar 30' },

  // Tibetan (CC §19.2): Losar and the four great Buddhist festivals (düchen).
  { tradition: 'tibetan', name: 'Losar (New Year)', native: 'ལོ་གསར', lang: 'bo', byYear: (y) => tibetanNewYear(y), major: true },
  { tradition: 'tibetan', name: 'Chotrul Düchen', native: 'ཆོ་འཕྲུལ་དུས་ཆེན', lang: 'bo', byYear: (y) => tibetanHoliday(1, 15, y), note: 'the Buddha’s miracles, month 1 day 15' },
  { tradition: 'tibetan', name: 'Saga Dawa Düchen', native: 'ས་ག་ཟླ་བའི་དུས་ཆེན', lang: 'bo', byYear: (y) => tibetanHoliday(4, 15, y), note: 'the Buddha’s enlightenment, month 4 day 15' },
  { tradition: 'tibetan', name: 'Chökhor Düchen', native: 'ཆོས་འཁོར་དུས་ཆེན', lang: 'bo', byYear: (y) => tibetanHoliday(6, 4, y), note: 'the first turning of the wheel of Dharma, month 6 day 4' },
  { tradition: 'tibetan', name: 'Lhabab Düchen', native: 'ལྷ་བབས་དུས་ཆེན', lang: 'bo', byYear: (y) => tibetanHoliday(9, 22, y), note: 'the Buddha’s descent, month 9 day 22' },

  // Balinese Pawukon (CC §11.2).
  { tradition: 'balinese', name: 'Galungan', byYear: (y) => galungan(y), major: true, note: 'day 74 of the 210-day cycle: the gods descend' },
  { tradition: 'balinese', name: 'Kuningan', byYear: (y) => kuningan(y), note: 'day 84, closing the Galungan days' },
  { tradition: 'balinese', name: 'Tumpek', byYear: (y) => positionsInRange(14, 35, baliDayFromFixed(0), [fixedFromGregorian({ year: y, month: 1, day: 1 }), fixedFromGregorian({ year: y, month: 12, day: 31 })]), note: 'Saturday and Keliwon, every 35 days' },

  // Roman festivals, on the Julian calendar.
  ...[
    ['Matronalia', 'Matronalia', 3, 1], ['Ides of March', 'Idus Martiae', 3, 15], ['Parilia (founding of Rome)', 'Parilia', 4, 21],
    ['Floralia', 'Floralia', 4, 28], ['Vestalia', 'Vestalia', 6, 9], ['Consualia', 'Consualia', 8, 21],
    ['Saturnalia', 'Saturnalia', 12, 17], ['Lupercalia', 'Lupercalia', 2, 15],
  ].map(([name, native, month, day]) => ({ tradition: 'roman', name, native, lang: 'la', ...on((rd) => julian.fromFixed(rd), month, day) })),

  // Egyptian, Armenian and Zoroastrian: festivals on the 365-day calendars (CC §1.9).
  { tradition: 'egyptian', name: 'Wepet Renpet (New Year)', ...on(egyptianFromFixed, 1, 1), note: 'the “opening of the year”, I Akhet 1' },
  { tradition: 'egyptian', name: 'Birth of Osiris (first epagomenal day)', ...on(egyptianFromFixed, 13, 1) },
  { tradition: 'egyptian', name: 'Rising of Sopdet (Sirius)', byYear: (y) => [siriusRising(y)].filter((rd) => rd !== null), note: 'Sirius seen again at dawn after about 70 days hidden, the ideal New Year and herald of the Nile flood; computed for Memphis' },
  { tradition: 'armenian', name: 'Navasard (New Year)', native: 'Նավասարդ', lang: 'hy', ...on(armenianFromFixed, 1, 1) },
  { tradition: 'zoroastrian', name: 'Nowruz (Qadimi/Shenshai reckoning)', native: 'نوروز', lang: 'fa', ...on(zoroastrianFromFixed, 1, 1) },
  // The six gahambars, five-day seasonal feasts that divide the year (named by first day).
  ...[
    ['Maidyozarem (mid-spring)', 2, 11], ['Maidyoshahem (midsummer)', 4, 11],
    ['Paitishahem (harvest)', 6, 26], ['Ayathrem (herds return)', 7, 26],
    ['Maidyarem (midwinter)', 10, 16], ['Hamaspathmaedaya (all souls)', 13, 1],
  ].map(([name, month, day]) => ({ tradition: 'zoroastrian', name: `Gahambar: ${name}`, ...on(zoroastrianFromFixed, month, day), note: 'first of five days' })),
  { tradition: 'zoroastrian', name: 'Tiregan', native: 'تیرگان', lang: 'fa', ...on(zoroastrianFromFixed, 4, 13), note: 'day Tir of the month Tir, honouring Tishtrya, the star Sirius, bringer of rain' },
  { tradition: 'zoroastrian', name: 'Rising of Tishtrya (Sirius)', byYear: (y) => [siriusRising(y, YAZD)].filter((rd) => rd !== null), note: 'Sirius seen again at dawn; computed for Yazd' },
  { tradition: 'zoroastrian', name: 'Mehregan', native: 'مهرگان', lang: 'fa', ...on(zoroastrianFromFixed, 7, 16) },
  // Pagan (Wheel of the Year): the eight sabbats, and the esbats at each full moon (U.T. date).
  ...SABBATS.map((s, i) => ({
    tradition: 'pagan', name: s.name, major: false,
    note: `${s.kind} sabbat${s.also ? ` · ${s.also}` : ''}`,
    byYear: (y) => [sabbatDate(i + 1, y - 2), sabbatDate(i + 1, y - 1), sabbatDate(i + 1, y)],
  })),
  {
    tradition: 'pagan', name: 'Esbat', note: 'full moon',
    byYear: (y) => {
      const out = [];
      let t = lunarPhaseAtOrAfter(FULL, fixedFromGregorian({ year: y, month: 1, day: 1 }));
      while (gregorianYearFromFixed(Math.floor(t)) === y) { out.push(Math.floor(t)); t = lunarPhaseAtOrAfter(FULL, t + 1); }
      return out;
    },
    nameFor: (rd) => `Esbat · ${fullMoonName(lunarPhaseAtOrAfter(FULL, rd)).name}`,
  },
].map(Object.freeze));

/**
 * Holidays with fixed dates in [start, end], sorted by date:
 * [{ rd, name, native, lang, tradition, major, note }].
 * `traditions` is a list of tradition ids, or 'major' for the major
 * holidays of every tradition; omitted, all holidays are listed.
 */
export function holidaysBetween(start, end, { traditions } = {}) {
  const wanted = HOLIDAYS.filter((h) => (traditions === 'major' ? h.major
    : !traditions || traditions.includes(h.tradition)));
  const out = [];
  const add = (h, rd) => {
    if (rd >= start && rd <= end) {
      out.push({ rd, name: h.nameFor ? h.nameFor(rd) : h.name, native: h.native ?? null, lang: h.lang ?? null, tradition: h.tradition, major: Boolean(h.major), note: h.note ?? null });
    }
  };
  const byYear = wanted.filter((h) => h.byYear);
  for (let y = gregorianYearFromFixed(start); y <= gregorianYearFromFixed(end); y += 1) {
    for (const h of byYear) for (const rd of h.byYear(y)) add(h, rd);
  }
  // Matchers: convert each day once per calendar.
  const groups = new Map();
  for (const h of wanted.filter((x) => x.test)) {
    if (!groups.has(h.fromFixed)) groups.set(h.fromFixed, []);
    groups.get(h.fromFixed).push(h);
  }
  for (const [fromFixed, list] of groups) {
    for (let rd = start; rd <= end; rd += 1) {
      const d = fromFixed(rd);
      for (const h of list) if (h.test(d, rd)) add(h, rd);
    }
  }
  return out.sort((a, b) => a.rd - b.rd || a.name.localeCompare(b.name));
}

/** Holidays a calendar's view shows in [start, end]. */
export const holidaysForCalendar = (calendarId, start, end) => {
  const traditions = CALENDAR_TRADITIONS[calendarId];
  return traditions ? holidaysBetween(start, end, { traditions }) : [];
};
