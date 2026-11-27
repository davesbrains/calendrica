import { describe, test, expect } from '@jest/globals';
import { fixedFromGregorian, astronomy as A } from '../src/index.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });

describe('astrolabe stars and traditional astrology', () => {
  test('stars precess: Sirius’s right ascension grows by about 0.3° from 2000 to 2026', () => {
    const sirius = A.BRIGHT_STARS.find((s) => s.name === 'Sirius');
    const then = A.starOfDate(sirius, g(2000, 1, 1) + 0.5);
    const now = A.starOfDate(sirius, g(2026, 1, 1) + 0.5);
    expect(Math.abs(then.ra - sirius.ra)).toBeLessThan(0.02);
    expect(now.ra - then.ra).toBeGreaterThan(0.25);
    expect(now.ra - then.ra).toBeLessThan(0.4);
  });
  test('the ascendant lies on the eastern horizon and the midheaven on the meridian', () => {
    const t = A.universalFromStandard(g(2026, 11, 25) + 21 / 24, A.URBANA);
    const { ascendant, midheaven, localSiderealTime } = A.angles(t, A.URBANA);
    const alt = (l) => {
      const ra = A.rightAscension(t, 0, l);
      const dec = A.declination(t, 0, l);
      const h = localSiderealTime - ra;
      return Math.asin(Math.sin(A.URBANA.latitude * Math.PI / 180) * Math.sin(dec * Math.PI / 180) + Math.cos(A.URBANA.latitude * Math.PI / 180) * Math.cos(dec * Math.PI / 180) * Math.cos(h * Math.PI / 180)) * 180 / Math.PI;
    };
    expect(Math.abs(alt(ascendant))).toBeLessThan(0.05);
    const haMc = ((localSiderealTime - A.rightAscension(t, 0, midheaven)) % 360 + 540) % 360 - 180;
    expect(Math.abs(haMc)).toBeLessThan(0.05);
    expect(A.signOf(ascendant).name).toBe('Leo');
  });
  test('planetary hours follow the Chaldean order from the day ruler', () => {
    // Wednesday 25 Nov 2026 (Mercury's day): first day hour Mercury, first night hour the Sun.
    const day = g(2026, 11, 25);
    const rise = A.sunrise(day, A.URBANA);
    const set = A.sunset(day, A.URBANA);
    expect(A.planetaryHour(rise + 0.001, A.URBANA)).toMatchObject({ ruler: 'Mercury', hour: 1, daytime: true, dayRuler: 'Mercury' });
    expect(A.planetaryHour(rise + ((set - rise) / 12) * 2.5, A.URBANA).ruler).toBe('Saturn');
    expect(A.planetaryHour(set + 0.001, A.URBANA)).toMatchObject({ ruler: 'Sun', hour: 1, daytime: false });
  });
  test('sun signs', () => {
    expect(A.signOf(A.solarLongitude(g(2026, 11, 25))).name).toBe('Sagittarius');
    expect(A.signOf(0).name).toBe('Aries');
    expect(A.ZODIAC.map((s) => s.ruler).slice(0, 3)).toEqual(['Mars', 'Venus', 'Mercury']);
  });
});

describe('reading the sky (Mapping Time ch. 2)', () => {
  test('the celestial pole: near Thuban about 2800 BC, near Vega about AD 14,000', () => {
    const near = (t, ra, dec) => {
      const p = A.celestialPoleJ2000(t);
      const cos = Math.sin(p.dec * Math.PI / 180) * Math.sin(dec * Math.PI / 180) + Math.cos(p.dec * Math.PI / 180) * Math.cos(dec * Math.PI / 180) * Math.cos((p.ra - ra) * Math.PI / 180);
      return Math.acos(Math.min(1, cos)) * 180 / Math.PI;
    };
    expect(near(g(-2800, 1, 1), 211.1, 64.38)).toBeLessThan(2); // Thuban
    expect(near(g(14000, 1, 1), 279.23, 38.78)).toBeLessThan(7); // Vega
    expect(A.celestialPoleJ2000(g(2000, 1, 1)).dec).toBeGreaterThan(89.99);
  });
  test('altitude and azimuth: the pole stands at your latitude, due north', () => {
    const t = A.universalFromStandard(g(2026, 11, 25) + 0.9, A.URBANA);
    const pole = A.altAz(t, A.URBANA, 0, 90);
    expect(pole.alt).toBeCloseTo(A.URBANA.latitude, 6);
    expect(Math.min(pole.az, 360 - pole.az)).toBeLessThan(1e-6);
  });
  test('circumpolar and never-visible stars (p. 24)', () => {
    expect(A.circumpolar(60, 40)).toBe(true);
    expect(A.circumpolar(45, 40)).toBe(false);
    expect(A.neverVisible(-55, 40)).toBe(true);
    expect(A.neverVisible(-45, 40)).toBe(false);
  });
  test('the lunar nodes regress once in 18.6 years', () => {
    const a = A.lunarNodeLongitude(g(2000, 1, 1));
    const b = A.lunarNodeLongitude(g(2000, 1, 1) + 18.6 * 365.25);
    expect(Math.abs(((a - b + 540) % 360) - 180)).toBeLessThan(1);
  });
  test('Tables 2.1–2.4', () => {
    expect(A.ZODIAC_NAMES[9]).toMatchObject({ latin: 'Capricorn', sanskrit: 'Makarus', babylonian: 'Goat-fish' });
    expect(A.HOUSES_OF_THE_SUN.find((e) => e.era === '100 BC–AD 2050').houses[0]).toBe('Pisces');
    expect(A.TROPICAL_YEAR_DETERMINATIONS.find((d) => d.author === 'Hipparchus').error).toBeCloseTo(0.0043, 4);
    expect(A.SYNODIC_MONTH_DETERMINATIONS.find((d) => d.author === 'Cidenus').errorSeconds).toBeCloseTo(0.52, 1);
  });
});
