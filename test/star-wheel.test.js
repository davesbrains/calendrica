// The Star Wheel: projection and orientation, horizon clipping, the poles,
// time-zone handling, link state, and cross-checks of star, Moon and planet
// positions against astronomy-engine (an independent ephemeris).
import { describe, test, expect } from '@jest/globals';
import * as AE from 'astronomy-engine';
import { readFileSync } from 'node:fs';
import { astronomy as A, fixedFromGregorian } from '../src/index.js';
import * as S from '../viewer/star-wheel-state.js';

const catalog = JSON.parse(readFileSync(new URL('../viewer/data/star-wheel.json', import.meta.url), 'utf8'));
const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const momentOf = (iso) => S.momentFromMs(Date.parse(iso));
const angleDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

describe('projection and orientation (held overhead)', () => {
  const R = 100;
  test('zenith at the centre, horizon at the rim', () => {
    expect(A.project(90, 123, R).map((v) => Math.round(v * 1e9) / 1e9 + 0)).toEqual([0, 0]);
    for (const az of [0, 77, 180, 300]) expect(Math.hypot(...A.project(0, az, R))).toBeCloseTo(R, 9);
    expect(Math.hypot(...A.project(45, 10, R))).toBeCloseTo(R / 2, 9);
  });
  test('north up, south down, east LEFT, west right', () => {
    const [nx, ny] = A.project(0, 0, R);
    const [ex, ey] = A.project(0, 90, R);
    const [sx, sy] = A.project(0, 180, R);
    const [wx, wy] = A.project(0, 270, R);
    const r = (v) => Math.round(v) + 0;
    expect([r(nx), r(ny)]).toEqual([0, -R]);
    expect([r(sx), r(sy)]).toEqual([0, R]);
    expect([r(ex), r(ey)]).toEqual([-R, 0]);
    expect([r(wx), r(wy)]).toEqual([R, 0]);
  });
  test('the sky turns the right way: an eastern star rises (gains altitude) as time passes', () => {
    const t = momentOf('2026-11-28T03:00:00Z');
    const rigel = [78.634, -8.202];
    const a = A.horizonFrame(t, 40.1, -88.2).fromJ2000(...rigel);
    const b = A.horizonFrame(t + 1 / 24, 40.1, -88.2).fromJ2000(...rigel);
    expect(a.az).toBeGreaterThan(90);
    expect(a.az).toBeLessThan(180);
    expect(b.alt).toBeGreaterThan(a.alt);
  });
  test('dot size grows with brightness', () => {
    expect(A.starRadius(-1.4)).toBeGreaterThan(A.starRadius(1));
    expect(A.starRadius(1)).toBeGreaterThan(A.starRadius(5));
    expect(A.starRadius(5)).toBeGreaterThan(0);
  });
});

describe('latitude, hemispheres and the poles', () => {
  const t = momentOf('2026-11-28T03:00:00Z');
  const polaris = [37.955, 89.264];
  test('Polaris stands at about the latitude in the north, and is below the horizon in the south', () => {
    for (const lat of [10, 40.1, 65]) expect(Math.abs(A.horizonFrame(t, lat, -88.2).fromJ2000(...polaris).alt - lat)).toBeLessThan(1);
    expect(A.horizonFrame(t, -33.9, 151.2).fromJ2000(...polaris).alt).toBeLessThan(0);
  });
  test('crossing the equator changes which stars are up, continuously', () => {
    let prev = null;
    for (let lat = -3; lat <= 3; lat += 0.5) {
      const up = catalog.stars.filter(([, ra, dec]) => A.horizonFrame(t, lat, -88.2).fromJ2000(ra, dec).alt >= 0).length;
      if (prev !== null) expect(Math.abs(up - prev)).toBeLessThan(80);
      prev = up;
    }
  });
  test('the exact poles render without NaN, and the azimuth is the limit from nearby latitudes', () => {
    for (const [pole, near] of [[90, 89.999], [-90, -89.999]]) {
      for (const [, ra, dec] of catalog.stars.slice(0, 40)) {
        const p = A.horizonFrame(t, pole, -88.2).fromJ2000(ra, dec);
        const q = A.horizonFrame(t, near, -88.2).fromJ2000(ra, dec);
        expect(Number.isFinite(p.alt) && Number.isFinite(p.az)).toBe(true);
        expect(Math.abs(p.alt - q.alt)).toBeLessThan(0.01);
        expect(angleDiff(p.az, q.az)).toBeLessThan(0.1);
      }
    }
  });
  test('at the North Pole, altitude equals declination of date', () => {
    const f = A.horizonFrame(t, 90, 0);
    const vega = A.precessFromJ2000(t)(279.234, 38.784);
    expect(f.fromJ2000(279.234, 38.784).alt).toBeCloseTo(vega.dec, 6);
  });
});

describe('constellation lines are clipped at the horizon', () => {
  const t = momentOf('2026-11-28T03:00:00Z');
  const frame = A.horizonFrame(t, 40.1, -88.2);
  const all = catalog.constellations.flatMap((c) => c[5].flatMap((pl) => pl.slice(1).map((p, i) => [pl[i], p])));
  test('segments with both ends below are dropped; both above are kept whole', () => {
    for (const [a, b] of all) {
      const [ha, hb] = [frame.fromJ2000(...a), frame.fromJ2000(...b)];
      const s = A.clipSegment(frame, a, b);
      if (ha.alt < 0 && hb.alt < 0) expect(s).toBeNull();
      if (ha.alt >= 0 && hb.alt >= 0) expect(s).toEqual([[ha.alt, ha.az], [hb.alt, hb.az]]);
    }
  });
  test('a segment with one end below ends on the horizon, between its endpoints', () => {
    let n = 0;
    for (const [a, b] of all) {
      const [ha, hb] = [frame.fromJ2000(...a), frame.fromJ2000(...b)];
      if ((ha.alt < 0) === (hb.alt < 0)) continue;
      const s = A.clipSegment(frame, a, b);
      const edge = ha.alt < 0 ? s[0] : s[1];
      const kept = ha.alt < 0 ? s[1] : s[0];
      expect(edge[0]).toBe(0);
      expect(kept[0]).toBeGreaterThanOrEqual(0);
      expect(angleDiff(edge[1], ha.alt < 0 ? ha.az : hb.az)).toBeLessThan(30);
      n += 1;
    }
    expect(n).toBeGreaterThan(5);
  });
});

/*
 * Cross-checks against astronomy-engine 2.x (Equator of date with aberration,
 * Horizon with no refraction). Observers at sea level.
 *   North: Urbana, Illinois, 40.1° N 88.2° W, 2026-11-28 03:00:00 UTC (21:00 CST, 27 Nov).
 *   South: Sydney, 33.8688° S 151.2093° E, 2026-11-27 10:00:00 UTC (21:00 AEDT).
 * Tolerances: stars 0.05° (nutation, aberration and proper motion are not
 * applied here); planets 0.1° (JPL approximate elements); Moon 0.3° (CC lunar
 * theory).
 */
const SITES = [
  { name: 'Urbana', lat: 40.1, lon: -88.2, iso: '2026-11-28T03:00:00Z' },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093, iso: '2026-11-27T10:00:00Z' },
];
const STARS = { Vega: 91262, Sirius: 32349, Capella: 24608, Canopus: 30438, Achernar: 7588, Fomalhaut: 113368, Rigel: 24436, Acrux: 60718, Polaris: 11767, Betelgeuse: 27989 };
const star = (hip) => catalog.stars.find((s) => s[0] === hip);

describe.each(SITES)('cross-check with astronomy-engine at $name', ({ lat, lon, iso }) => {
  const t = momentOf(iso);
  const frame = A.horizonFrame(t, lat, lon);
  const observer = new AE.Observer(lat, lon, 0);
  const time = AE.MakeTime(new Date(iso));
  test.each(Object.entries(STARS))('%s within 0.05°', (name, hip) => {
    const [, ra, dec] = star(hip);
    AE.DefineStar(AE.Body.Star1, ra / 15, dec, 1000);
    const eq = AE.Equator(AE.Body.Star1, time, observer, true, true);
    const hor = AE.Horizon(time, observer, eq.ra, eq.dec, null);
    const ours = frame.fromJ2000(ra, dec);
    expect(Math.abs(ours.alt - hor.altitude)).toBeLessThan(0.05);
    if (Math.abs(hor.altitude) < 89) expect(angleDiff(ours.az, hor.azimuth) * Math.cos((hor.altitude * Math.PI) / 180)).toBeLessThan(0.05);
  });
  test('Moon within 0.3° and planets within 0.1°', () => {
    const bodies = A.solarSystem(frame).bodies;
    for (const b of bodies) {
      const eq = AE.Equator(AE.Body[b.name], time, observer, true, true);
      const hor = AE.Horizon(time, observer, eq.ra, eq.dec, null);
      const tol = b.kind === 'moon' ? 0.3 : 0.1;
      expect(Math.abs(b.alt - hor.altitude)).toBeLessThan(tol);
      expect(angleDiff(b.az, hor.azimuth) * Math.cos((hor.altitude * Math.PI) / 180)).toBeLessThan(tol);
    }
  });
  test('sky state from the Sun', () => {
    const eq = AE.Equator(AE.Body.Sun, time, observer, true, true);
    const hor = AE.Horizon(time, observer, eq.ra, eq.dec, null);
    expect(Math.abs(A.skyState(frame).sun.alt - hor.altitude)).toBeLessThan(0.05);
  });
});

describe('observing time and time zones', () => {
  const chicago = { tz: 'America/Chicago' };
  const iso = (r) => new Date(Math.round(S.msFromMoment(r.moment) / 1000) * 1000).toISOString();
  test('21:00 local in standard and daylight time', () => {
    expect(iso(S.localToMoment(g(2026, 11, 27), 21 * 60, chicago))).toBe('2026-11-28T03:00:00.000Z');
    expect(iso(S.localToMoment(g(2026, 7, 4), 21 * 60, chicago))).toBe('2026-07-05T02:00:00.000Z');
    expect(iso(S.localToMoment(g(2026, 11, 27), 21 * 60, { tz: 'Australia/Sydney' }))).toBe('2026-11-27T10:00:00.000Z');
  });
  test('a fixed-offset place keeps its offset all year', () => {
    const fixed = { fixed: -360 };
    expect(iso(S.localToMoment(g(2026, 7, 4), 21 * 60, fixed))).toBe('2026-07-05T03:00:00.000Z');
    expect(S.zoneDescription(fixed, -360, -360)).toContain('fixed offset');
  });
  test('a skipped local time moves forward; a repeated one takes the earlier instant', () => {
    const gap = S.localToMoment(g(2026, 3, 8), 2 * 60 + 30, chicago);
    expect(gap.status).toBe('nonexistent');
    expect(iso(gap)).toBe('2026-03-08T08:30:00.000Z'); // 03:30 CDT
    const twice = S.localToMoment(g(2026, 11, 1), 60 + 30, chicago);
    expect(twice.status).toBe('ambiguous');
    expect(iso(twice)).toBe('2026-11-01T06:30:00.000Z'); // 01:30 CDT, the first of the two
  });
  test('across local midnight the instant advances by the clock time', () => {
    const late = S.localToMoment(g(2026, 11, 27), 23 * 60 + 30, chicago).moment;
    const early = S.localToMoment(g(2026, 11, 28), 30, chicago).moment;
    expect((early - late) * 24).toBeCloseTo(1, 6);
  });
  test('U.T. back to local date and time', () => {
    for (const [rd, minutes, zone] of [[g(2026, 11, 27), 23 * 60 + 59, chicago], [g(2026, 1, 1), 0, { tz: 'Australia/Sydney' }], [g(2026, 6, 30), 21 * 60, { tz: 'Europe/London' }]]) {
      const back = S.momentToLocal(S.localToMoment(rd, minutes, zone).moment, zone);
      expect([back.rd, back.minutes]).toEqual([rd, minutes]);
    }
  });
  test('the observing instant is not the calendar’s noon instant', () => {
    const rd = g(2026, 11, 27);
    expect(S.localToMoment(rd, S.DEFAULT_MINUTES, chicago).moment).not.toBeCloseTo(rd + 0.5, 3);
  });
});

describe('link state', () => {
  const place = { id: 'sydney', location: { latitude: -33.8688, longitude: 151.2093, zone: 10 / 24 } };
  test('time, place and latitude override round-trip', () => {
    const text = S.serializeParams({ minutes: 21 * 60 + 5, latitude: 12.34, place });
    expect(text).toBe('t=2105&place=sydney&lat=12.34');
    expect(S.parseParams(new URLSearchParams(text))).toEqual({ minutes: 21 * 60 + 5, latitude: 12.34, place: { id: 'sydney' } });
  });
  test('no override means none in the link', () => {
    const text = S.serializeParams({ minutes: 0, latitude: null, place });
    expect(text).toBe('t=0000&place=sydney');
    expect(S.parseParams(new URLSearchParams(text)).latitude).toBeNull();
  });
  test('a custom place carries its coordinates and zone', () => {
    const here = { id: 'here', tz: 'America/Denver', location: { latitude: 39.7392, longitude: -104.9903, zone: -7 / 24 } };
    const parsed = S.parseParams(new URLSearchParams(S.serializeParams({ minutes: 1260, latitude: -90, place: here })));
    expect(parsed.place).toEqual({ id: 'here', latitude: 39.7392, longitude: -104.9903, zone: -7 / 24, tz: 'America/Denver' });
    expect(parsed.latitude).toBe(-90);
  });
  test('bad values are ignored', () => {
    const p = S.parseParams(new URLSearchParams('t=2575&lat=91&place=Bad!'));
    expect(p).toEqual({ minutes: null, latitude: null, place: null });
  });
});
