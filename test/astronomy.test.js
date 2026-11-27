// Chapter 13 astronomy: the book's worked examples, then accuracy against
// astronomy-engine (a modern, independent ephemeris; test-only dependency).

import { describe, test, expect } from '@jest/globals';
import * as Engine from 'astronomy-engine';
import { mod } from '../src/core/math.js';
import { clockFromMoment } from '../src/core/time.js';
import { fixedFromGregorian } from '../src/calendars/gregorian.js';
import {
  URBANA, GREENWICH, JERUSALEM, MECCA, CFS_ALERT, direction, ephemerisCorrection, J2000, julianCenturies,
  obliquity, equationOfTime, solarLongitude, solarLongitudeAfter, seasonInGregorian, standardFromUniversal,
  universalFromStandard, estimatePriorSolarLongitude, SPRING, SUMMER, AUTUMN, WINTER, nthNewMoon, newMoonBefore,
  newMoonAtOrAfter, lunarLongitude, lunarLatitude, lunarDistance, lunarPhase, lunarPhaseAtOrAfter,
  lunarPhaseAtOrBefore, FULL, NEW, MEAN_SYNODIC_MONTH, sunrise, sunset, dateFromMoment, momentFromDate,
  planetView, PLANETS, midday, jewishSabbathEnds, daytimeTemporalHour, asr, heliocentricView, ORBIT_RADII,
} from '../src/astronomy/index.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const angleDiff = (a, b) => Math.abs(mod(a - b + 180, 360) - 180);
const MINUTE = 1 / 1440;

/** Largest absolute error over samples, with the sample where it occurred. */
function worst(samples, error) {
  let max = { error: -Infinity };
  for (const s of samples) {
    const e = error(s);
    if (e > max.error) max = { error: e, at: s };
  }
  return max;
}
const range = (start, end, step) => Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => start + i * step);

describe('worked examples from the book', () => {
  test('urbana-sunset of November 12, 1945 is 16:42:11 (p. 211)', () => {
    expect(clockFromMoment(sunset(g(1945, 11, 12), URBANA), { roundToSecond: true })).toEqual({ hour: 16, minute: 42, second: 11 });
  });

  test('at CFS Alert on the same date the sun does not set (bogus, p. 211)', () => {
    expect(sunset(g(1945, 11, 12), CFS_ALERT)).toBeNull();
    expect(sunrise(g(1945, 11, 12), CFS_ALERT)).toBeNull();
  });

  test('urbana-winter for 2000 is 7:37:13 a.m. on December 21 (p. 191)', () => {
    const t = standardFromUniversal(solarLongitudeAfter(WINTER, g(2000, 1, 1)), URBANA);
    expect(Math.floor(t)).toBe(g(2000, 12, 21));
    expect(clockFromMoment(t, { roundToSecond: true })).toEqual({ hour: 7, minute: 37, second: 13 });
    // The draft's “R.D. 730.475.3179” would be 7:37:47; .3175 is 7:37:13.
    expect(t).toBeCloseTo(730475.3175, 4);
  });

  test('the qibla from Urbana is about 49° east of north; Jerusalem about 45° (pp. 173–174)', () => {
    expect(direction(URBANA, MECCA)).toBeCloseTo(49, 0);
    expect(direction(URBANA, JERUSALEM)).toBeCloseTo(45, 0);
  });

  test('constants: j2000 = R.D. 730,120.5; obliquity 23°26′21.448″ at J2000', () => {
    expect(J2000).toBe(730120.5);
    expect(obliquity(J2000 - ephemerisCorrection(J2000))).toBeCloseTo(23.4392911, 6);
    expect(julianCenturies(J2000 - ephemerisCorrection(J2000))).toBeCloseTo(0, 9);
  });

  test('ephemeris correction: (year − 1933) seconds for 1988–2019; fits for earlier centuries', () => {
    expect(ephemerisCorrection(g(2000, 6, 1)) * 86400).toBeCloseTo(67, 6);
    for (const y of [1700, 1750, 1850, 1950]) {
      const s = ephemerisCorrection(g(y, 6, 1)) * 86400;
      expect(s).toBeGreaterThan(-10);
      expect(s).toBeLessThan(80);
    }
  });

  test('after 2019 the printed formula falls back to the long-term parabola (about 135 s in 2025; observed ΔT is about 69 s)', () => {
    const x = 0.5 + (g(2025, 1, 1) - g(1810, 1, 1));
    expect(ephemerisCorrection(g(2025, 6, 1)) * 86400).toBeCloseTo((x * x) / 41048480 - 15, 6);
    expect(ephemerisCorrection(g(2025, 6, 1)) * 86400).toBeGreaterThan(130);
  });

  test('equation of time: about +16 minutes early in November, about −14 in mid-February (p. 182)', () => {
    expect(equationOfTime(g(2025, 11, 3)) * 1440).toBeGreaterThan(16);
    expect(equationOfTime(g(2025, 2, 11)) * 1440).toBeLessThan(-14);
  });

  test('Table 13.2: equinoxes and solstices fall on their approximate dates', () => {
    const near = (t, month, day) => Math.abs(Math.floor(t) - g(2025, month, day)) <= 1;
    expect(near(seasonInGregorian(SPRING, 2025), 3, 20)).toBe(true);
    expect(near(seasonInGregorian(SUMMER, 2025), 6, 21)).toBe(true);
    expect(near(seasonInGregorian(AUTUMN, 2025), 9, 22)).toBe(true);
    expect(near(seasonInGregorian(WINTER, 2025), 12, 21)).toBe(true);
  });

  test('estimate-prior-solar-longitude lands within a day before the actual moment', () => {
    for (const lambda of [0, 90, 180, 270, 45]) {
      const t = g(2025, 11, 25);
      const estimate = estimatePriorSolarLongitude(lambda, t);
      const actual = solarLongitudeAfter(lambda, t - 370);
      const last = actual > t ? solarLongitudeAfter(lambda, t - 400) : actual;
      expect(Math.abs(estimate - last)).toBeLessThan(1.1);
    }
  });

  test('Table 13.8 depression angles: sabbath ends after sunset; temporal hours; asr between noon and sunset', () => {
    const d = g(2025, 6, 20);
    expect(jewishSabbathEnds(d, JERUSALEM)).toBeGreaterThan(sunset(d, JERUSALEM));
    expect(daytimeTemporalHour(d, JERUSALEM) * 1440).toBeGreaterThan(60); // summer daytime hours are long
    const a = asr(d, JERUSALEM);
    expect(a).toBeGreaterThan(midday(d, JERUSALEM));
    expect(a).toBeLessThan(sunset(d, JERUSALEM));
  });
});

describe('accuracy against astronomy-engine, 1900–2100', () => {
  const start = g(1900, 1, 1);
  const end = g(2100, 12, 31);

  test('solar longitude within 2′ of arc (the book’s claim, p. 189)', () => {
    const w = worst(range(start, end, 37.3), (t) => angleDiff(solarLongitude(t), Engine.SunPosition(dateFromMoment(t)).elon));
    expect(w.error).toBeLessThan(2 / 60);
  });

  test('equinoxes and solstices within 3 minutes', () => {
    const w = worst(range(1900, 2100, 1), (y) => {
      const s = Engine.Seasons(y);
      return Math.max(
        Math.abs(seasonInGregorian(SPRING, y) - momentFromDate(s.mar_equinox.date)),
        Math.abs(seasonInGregorian(SUMMER, y) - momentFromDate(s.jun_solstice.date)),
        Math.abs(seasonInGregorian(AUTUMN, y) - momentFromDate(s.sep_equinox.date)),
        Math.abs(seasonInGregorian(WINTER, y) - momentFromDate(s.dec_solstice.date)),
      );
    });
    expect(w.error).toBeLessThan(3 * MINUTE);
  });

  // Within 2 minutes to 2019; afterwards the ephemeris correction (above) adds up to about a minute.
  test('new moons within 3 minutes', () => {
    const n0 = Math.round((start - nthNewMoon(0)) / MEAN_SYNODIC_MONTH);
    const w = worst(range(n0, n0 + 2480, 1), (n) => {
      const t = nthNewMoon(n);
      const found = Engine.SearchMoonPhase(0, dateFromMoment(t - 2), 4);
      return Math.abs(t - momentFromDate(found.date));
    });
    expect(w.error).toBeLessThan(3 * MINUTE);
  });

  test('new-moon-before and new-moon-at-or-after bracket any moment', () => {
    for (const t of range(start, end, 97.7)) {
      const before = newMoonBefore(t);
      const after = newMoonAtOrAfter(t);
      expect(before).toBeLessThan(t);
      expect(after).toBeGreaterThanOrEqual(t);
      expect(after - before).toBeLessThan(30);
      expect(after - before).toBeGreaterThan(29);
    }
  });

  test('full moons (lunar-phase-at-or-after 180°) within 3 minutes', () => {
    const w = worst(range(g(1990, 1, 1), g(2060, 1, 1), 29.53 * 3.1), (t) => {
      const full = lunarPhaseAtOrAfter(FULL, t);
      const found = Engine.SearchMoonPhase(180, dateFromMoment(t), 40);
      return Math.abs(full - momentFromDate(found.date));
    });
    expect(w.error).toBeLessThan(3 * MINUTE);
  });

  test('lunar-phase-at-or-before finds the preceding new moon', () => {
    const t = g(2025, 11, 25);
    expect(Math.abs(lunarPhaseAtOrBefore(NEW, t) - newMoonBefore(t))).toBeLessThan(2 * MINUTE);
  });

  // The moon moves 0.01° in about 66 seconds, the size of the post-2019 ephemeris-correction error.
  test('lunar longitude within 0.02°, latitude within 0.01°, distance within 30 km', () => {
    const samples = range(start, end, 7.77);
    const lon = worst(samples, (t) => angleDiff(lunarLongitude(t), Engine.EclipticGeoMoon(dateFromMoment(t)).lon));
    const lat = worst(samples, (t) => Math.abs(lunarLatitude(t) - Engine.EclipticGeoMoon(dateFromMoment(t)).lat));
    const dist = worst(samples, (t) => {
      const v = Engine.GeoMoon(dateFromMoment(t));
      return Math.abs(lunarDistance(t) - Math.hypot(v.x, v.y, v.z) * 149597870700);
    });
    expect(lon.error).toBeLessThan(0.02);
    expect(lat.error).toBeLessThan(0.01);
    expect(dist.error).toBeLessThan(30000);
  });

  test('lunar phase within 0.03°', () => {
    const w = worst(range(start, end, 5.31), (t) => angleDiff(lunarPhase(t), Engine.MoonPhase(dateFromMoment(t))));
    expect(w.error).toBeLessThan(0.03);
  });

  // Compared at sea level: the book also lowers the horizon for the observer's
  // elevation (dip), which astronomy-engine does not; Jerusalem's 800 m alone
  // moves sunrise about 5 minutes earlier.
  test('sunrise and sunset within 2 minutes at the latitudes of Urbana, Greenwich, Jerusalem, and Mecca (2000–2030)', () => {
    const places = [URBANA, GREENWICH, JERUSALEM, MECCA].map((p) => ({ ...p, elevation: 0 }));
    const errors = [];
    for (const place of places) {
      const observer = new Engine.Observer(place.latitude, place.longitude, place.elevation);
      for (const d of range(g(2000, 1, 1), g(2030, 12, 31), 61)) {
        const search = (direction, standard) => {
          const ut = universalFromStandard(standard, place);
          const found = Engine.SearchRiseSet(Engine.Body.Sun, observer, direction, dateFromMoment(ut - 0.25), 1);
          return Math.abs(ut - momentFromDate(found.date));
        };
        errors.push(search(+1, sunrise(d, place)), search(-1, sunset(d, place)));
      }
    }
    expect(Math.max(...errors)).toBeLessThan(2 * MINUTE);
  });
});

describe('planets (not in the book; JPL approximate elements), 1900–2050', () => {
  test.each(PLANETS)('%s: geocentric longitude within 0.25°, elongation within 0.25°', (planet) => {
    const body = Engine.Body[planet[0].toUpperCase() + planet.slice(1)];
    const samples = range(g(1900, 1, 1), g(2050, 12, 31), 41.3);
    const lon = worst(samples, (t) => angleDiff(planetView(planet, t).longitude, Engine.Ecliptic(Engine.GeoVector(body, dateFromMoment(t), true)).elon));
    const elong = worst(samples, (t) => Math.abs(planetView(planet, t).elongation - Engine.AngleFromSun(body, dateFromMoment(t))));
    expect(lon.error).toBeLessThan(0.25);
    expect(elong.error).toBeLessThan(0.25);
  });

  test('morning/evening sky and retrograde agree with astronomy-engine for Venus and Mars', () => {
    let checked = 0;
    for (const t of range(g(2000, 1, 1), g(2040, 1, 1), 9.7)) {
      for (const [planet, body] of [['venus', Engine.Body.Venus], ['mars', Engine.Body.Mars]]) {
        const view = planetView(planet, t);
        if (view.sky === 'too close to the sun') continue;
        const e = Engine.Elongation(body, dateFromMoment(t));
        expect(view.sky).toBe(e.visibility === 'morning' ? 'morning sky' : 'evening sky');
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  test('synodic phase is near 0 at Venus inferior conjunction (June 8, 2004 transit)', () => {
    const view = planetView('venus', g(2004, 6, 8) + 0.35);
    expect(Math.min(view.synodicPhase, 1 - view.synodicPhase)).toBeLessThan(0.01);
    expect(view.mayaPeriod).toBe(584);
  });

  test('heliocentric view: Earth is opposite the sun (within 0.02°) at about 1 AU; orbits ordered outward', () => {
    for (const t of range(g(1950, 1, 1), g(2050, 1, 1), 101.3)) {
      const earth = heliocentricView('earth', t);
      expect(angleDiff(earth.longitude, solarLongitude(t) + 180)).toBeLessThan(0.02);
      expect(earth.distance).toBeGreaterThan(0.98);
      expect(earth.distance).toBeLessThan(1.02);
    }
    const radii = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'].map((p) => ORBIT_RADII[p]);
    expect([...radii].sort((a, b) => a - b)).toEqual(radii);
  });
});
