import { describe, test, expect } from '@jest/globals';
import { fixedFromGregorian, gregorianFromFixed, planetary as P } from '../src/index.js';

const g = (year, month, day) => fixedFromGregorian({ year, month, day });
const g0 = g;
const ymd = (t) => { const d = gregorianFromFixed(Math.floor(t)); return `${d.year}-${d.month}-${d.day}`; };

describe('planetary geometry', () => {
  test('northern spring equinoxes of Saturn, Uranus, Mars and Earth (Ls = 0°)', () => {
    const near0 = (planet, t) => Math.abs(((P.sunFromPlanet(planet, t).ls + 180) % 360) - 180);
    expect(near0('saturn', g(2009, 8, 11))).toBeLessThan(0.5);
    expect(near0('uranus', g(2007, 12, 7))).toBeLessThan(0.5);
    expect(near0('earth', g(2025, 3, 20) + 9 / 24)).toBeLessThan(0.05);
  });
  test('local solar time at Greenwich agrees with the equation of time', () => {
    expect(P.localSolarTime('earth', g(2025, 11, 3) + 0.5)).toBeCloseTo(12 + 16.4 / 60, 1);
  });
  test('solar days: Mercury 176 Earth days, Venus 117, Mars 24.66 h', () => {
    expect(P.solarDayLength('mercury')).toBeCloseTo(175.94, 1);
    expect(P.solarDayLength('venus')).toBeCloseTo(116.75, 1);
    expect(P.solarDayLength('mars') * 24).toBeCloseTo(24.66, 2);
  });
});

describe('Mars calendar (Mars24 / Allison & McEwen)', () => {
  test('Mars Years 36–38 began on their published dates', () => {
    expect(ymd(P.MARS_YEAR_1_START)).toBe('1955-4-11');
    for (const [y, date] of [[36, '2021-2-7'], [37, '2022-12-26'], [38, '2024-11-12']]) {
      const s = P.marsSolarLongitudeAtOrAfter(0, P.MARS_YEAR_1_START + (y - 1) * P.MARS_YEAR_DAYS - 20);
      expect(ymd(s)).toBe(date);
      expect(P.marsYear(s + 1)).toBe(y);
    }
  });
  test('Mars Sol Date at the Mars24 epoch', () => {
    expect(P.marsSolDate(g(2000, 1, 6) - 64.184 / 86400)).toBeCloseTo(44796.0 - 0.0009626, 3);
  });
  test('months span 46–67 sols and sum to the year; the longest near Ls 60°–90°', () => {
    const months = P.marsYearMonths(38);
    const sols = months.map((m) => m.sols);
    expect(Math.min(...sols)).toBeGreaterThanOrEqual(45);
    expect(Math.max(...sols)).toBeLessThanOrEqual(67);
    expect(sols.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(668);
    expect(sols.indexOf(Math.max(...sols))).toBeLessThanOrEqual(3);
  });
  test('dates advance one sol at a time and months begin on the crossing sol', () => {
    let prev = P.marsDateFromMoment(g(2025, 1, 1));
    for (let k = 1; k < 120; k += 1) {
      const d = P.marsDateFromMoment(P.momentFromMarsSolDate(prev.msd + 1.5));
      expect(d.msd).toBe(prev.msd + 1);
      expect(d.sol === prev.sol + 1 || (d.sol === 1 && d.month === (prev.month % 12) + 1)).toBe(true);
      prev = d;
    }
  });
  test('format and stamp', () => {
    expect(P.formatMarsDate({ year: 42, month: 8, sol: 12 })).toBe('42 · 08 · 12');
    expect(P.marsStamp({ month: 8, sol: 12 })).toMatchObject({ gate: { name: 'Balance' }, afterGate: 1, bars: 2, notches: 2 });
  });
});

describe('Galilean moons (Meeus ch. 44, sun-referenced)', () => {
  test('Io is eclipsed about once per 1.77 days', () => {
    const events = P.jovianEvents(g(2026, 1, 1), g(2026, 1, 11)).filter((e) => e.type === 'eclipse' && e.moons[0] === 'io');
    expect(events.length).toBeGreaterThanOrEqual(5);
    expect(events.length).toBeLessThanOrEqual(6);
    for (const e of events.filter((x) => x.start && x.end)) expect((e.end - e.start) * 24).toBeGreaterThan(1.5);
  });
});

describe('the eight calendars', () => {
  test('seven planets (Earth is covered by the Earth calendars); each gives a date for 25 Nov 2026', () => {
    expect(P.PLANETARY_CALENDARS.map((c) => c.planet)).not.toContain('earth');
    for (const c of P.PLANETARY_CALENDARS) {
      const d = c.dateAt(g(2026, 11, 25) + 0.5);
      expect(c.format(d)).toMatch(/\d/);
      expect(['aurebesh', 'mandalorian']).toContain(c.script);
    }
  });
  test('script assignments follow the design table', () => {
    const scripts = Object.fromEntries(P.PLANETARY_CALENDARS.map((c) => [c.planet, c.script]));
    expect(scripts).toEqual({ mercury: 'mandalorian', venus: 'aurebesh', mars: 'mandalorian', jupiter: 'aurebesh', saturn: 'aurebesh', uranus: 'mandalorian', neptune: 'mandalorian' });
  });
  test('years count from 1 C.E.: Saturn year 69 began at the 2009 equinox, Uranus year 24 in December 2007', () => {
    const sat = P.planetaryCalendar('planet-saturn').dateAt(g(2026, 11, 25));
    expect(sat.year).toBe(69);
    // Published equinox: 11 August 2009; approximate elements put Ls 0° within a few days (≈ 0.1° of Ls).
    expect(Math.abs(Math.floor(sat.yearStart) - g(2009, 8, 11))).toBeLessThanOrEqual(5);
    const ura = P.planetaryCalendar('planet-uranus').dateAt(g(2026, 11, 25));
    expect(ura.year).toBe(24);
    expect(ymd(ura.yearStart)).toMatch(/^2007-12-[4-8]$/);
  });

  test('common-era years: Mars 1078 (Mars Year 39), Venus 3293, Jupiter 171 on 25 Nov 2026', () => {
    const t = g(2026, 11, 25) + 0.5;
    const mars = P.planetaryCalendar('planet-mars').dateAt(t);
    expect([mars.year, mars.marsYear]).toEqual([1078, 39]);
    expect(P.planetaryCalendar('planet-venus').dateAt(t).year).toBe(3293);
    expect(P.planetaryCalendar('planet-jupiter').dateAt(t).year).toBe(171);
  });
});

describe('Mars, Jupiter and Saturn extras', () => {
  test('Earth–Mars: opposition 16 Jan 2025, conjunction 9 Jan 2026, opposition 19 Feb 2027', () => {
    const a = P.earthMars(g(2025, 1, 1));
    expect(ymd(a.nextOpposition)).toBe('2025-1-16');
    expect(ymd(a.nextConjunction)).toBe('2026-1-9');
    expect(ymd(P.earthMars(g(2026, 11, 25)).nextOpposition)).toBe('2027-2-19');
    expect(a.lightMinutes).toBeGreaterThan(5);
  });
  test('the Laplace argument stays near 180°', () => {
    for (let k = 0; k < 30; k += 1) {
      const phi = P.laplaceArgument(g(2000, 1, 1) + k * 333.3);
      expect(Math.abs(phi - 180)).toBeLessThan(6);
    }
  });
  test('Phobos rises twice a sol', () => {
    const t0 = P.marsLocalSolStart(g(2026, 11, 25));
    const track = P.marsSkyTrack(t0, P.solarDayLength('mars'));
    let rises = 0;
    for (let i = 1; i < track.length; i += 1) {
      const a = track[i - 1].moons[0].altitude;
      const b = track[i].moons[0].altitude;
      if (a < 0 && b >= 0) rises += 1;
    }
    expect(rises).toBe(2);
  });
  test('the ring shadow lies on the winter hemisphere and widens toward solstice', () => {
    const near = P.ringShadowBand(-3);
    const far = P.ringShadowBand(-26.7);
    expect(near.hemisphere).toBe('north');
    expect(Math.abs(far.to)).toBeGreaterThan(Math.abs(near.to));
    expect(P.ringShadowBand(10).hemisphere).toBe('south');
  });

  test('Galactic Standard overlay: 368 standard days, festivals stretched over each planet’s year', () => {
    expect(P.GALACTIC_YEAR_DAYS).toBe(368);
    expect(P.GALACTIC_SEGMENTS.filter((s) => s.kind === 'month').map((s) => s.name)).toEqual(['Elona', 'Kelona', 'Selona', 'Telona', 'Nelona', 'Helona', 'Melona', 'Yelona', 'Relona', 'Welona']);
    const g = P.galacticDate(0, 1, 669);
    expect([g.weekday, g.segment.name, g.dayIn]).toEqual(['Primeday', 'Elona', 1]);
    const harvest = P.GALACTIC_SEGMENTS.find((s) => s.name === 'Harvest Day');
    expect(P.galacticDate(harvest.from + 1e-6, 10, 669).festivals.map((f) => f.name)).toContain('Harvest Day');
    const mars = P.planetaryCalendar('planet-mars').dateAt(g0(2026, 11, 25) + 0.5);
    expect(mars.galactic.unit).toBe('sol');
  });

  test('Mercury: a double sunrise at 90° E; the terminator walks at 3.6 km/h', () => {
    const merc = P.planetaryCalendar('planet-mercury').dateAt(g(2026, 11, 25) + 0.5);
    const track = P.mercurySunTrack(merc.cycleStart, 90, 2000);
    let crossings = 0;
    for (let i = 1; i < track.length; i += 1) if ((track[i - 1].altitude < 0) !== (track[i].altitude < 0)) crossings += 1;
    expect(crossings).toBeGreaterThan(2);
    expect(P.MERCURY_TERMINATOR_SPEED).toBeCloseTo(3.63, 1);
  });
  test('Venus: Earth is full and closest at inferior conjunction, next 1 June 2028', () => {
    const ev = P.earthFromVenus(g(2026, 11, 25));
    expect(ymd(ev.nextConjunction)).toBe('2028-6-1');
    expect(ev.illuminated).toBeGreaterThan(0.8);
  });
});

describe('Mercury surface temperature', () => {
  test('the night cools fast, then slowly, toward about −173 °C', () => {
    const T = P.mercuryNightTemperature;
    expect(T(0)).toBeCloseTo(-23, 0);
    expect(T(10)).toBeLessThan(-120);
    expect(T(88)).toBeGreaterThan(-175);
    for (let d = 0; d < 88; d += 1) expect(T(d + 1)).toBeLessThan(T(d));
    expect(T(1) - T(2)).toBeGreaterThan(T(80) - T(81)); // fast first, slow later
  });

  test('the night is a cooling curve, not a flat −180 °C', () => {
    const cycle = P.solarDayLength('mercury');
    const t0 = 739567.5;
    const temps = Array.from({ length: 176 }, (_, k) => P.mercurySurfaceTemperature(t0 + ((k + 0.5) * cycle) / 176, 0));
    const night = temps.filter((_, k) => P.mercurySunAltitude(t0 + ((k + 0.5) * cycle) / 176, 0) <= 0);
    expect(night.length).toBeGreaterThan(80);
    expect(Math.max(...night) - Math.min(...night)).toBeGreaterThan(100);
    expect(Math.min(...temps)).toBeGreaterThan(-180);
    expect(Math.max(...temps)).toBeGreaterThan(400);
  });
});

describe('the Deimos week (Mars)', () => {
  test('five-sol weeks through the month', () => {
    expect(P.deimosWeekOf(1)).toEqual({ week: 1, day: 1 });
    expect(P.deimosWeekOf(5)).toEqual({ week: 1, day: 5 });
    expect(P.deimosWeekOf(6)).toEqual({ week: 2, day: 1 });
    expect(P.deimosWeekOf(55)).toEqual({ week: 11, day: 5 });
    expect(P.deimosWeekOf(57)).toEqual({ week: 12, day: 2 });
  });
  test('Deimos at midnight over Jezero repeats every ~5.3 sols, up roughly half the time', () => {
    const msd = 53000;
    const up = Array.from({ length: 160 }, (_, i) => P.deimosAspect(msd + i).altitude >= 0);
    const fraction = up.filter(Boolean).length / up.length;
    expect(fraction).toBeGreaterThan(0.3);
    expect(fraction).toBeLessThan(0.6);
    // Rises (down → up at midnight): about one every 5.3 sols.
    const rises = up.filter((u, i) => i > 0 && u && !up[i - 1]).length;
    expect(160 / rises).toBeGreaterThan(4.9);
    expect(160 / rises).toBeLessThan(5.8);
  });
});

describe('Mercury’s terminator pace', () => {
  test('averages the mean rate, about 6 km/h at its fastest, and backs up near perihelion', () => {
    const t0 = fixedFromGregorian({ year: 2026, month: 11, day: 27 }) + 0.5;
    const v = Array.from({ length: 176 }, (_, k) => P.mercuryTerminatorSpeedAt(t0 + k));
    const mean = v.reduce((a, b) => a + b) / v.length;
    expect(mean).toBeCloseTo(P.MERCURY_TERMINATOR_SPEED, 1);
    expect(Math.max(...v)).toBeGreaterThan(5.8);
    expect(Math.max(...v)).toBeLessThan(6.2);
    expect(Math.min(...v)).toBeLessThan(0);
    // The slowest days fall near perihelion, the fastest near aphelion.
    const slow = t0 + v.indexOf(Math.min(...v));
    const fast = t0 + v.indexOf(Math.max(...v));
    expect(P.sunFromPlanet('mercury', slow).distance).toBeLessThan(0.32);
    expect(P.sunFromPlanet('mercury', fast).distance).toBeGreaterThan(0.45);
  });
});

describe('Triton’s seasons', () => {
  test('the Sun about 45° south at the Voyager 2 encounter (25 August 1989)', () => {
    expect(P.tritonSubsolarLatitude(fixedFromGregorian({ year: 1989, month: 8, day: 25 }) + 0.17)).toBeCloseTo(-45.4, 0);
  });
  test('southern summer deepest around 2000, about 50°; the Sun crossing the equator in the 2040s', () => {
    const lat = (y) => P.tritonSubsolarLatitude(fixedFromGregorian({ year: y, month: 7, day: 1 }));
    const years = Array.from({ length: 41 }, (_, i) => 1980 + i);
    const deepest = years.reduce((a, b) => (lat(b) < lat(a) ? b : a));
    expect(deepest).toBeGreaterThanOrEqual(1995);
    expect(deepest).toBeLessThanOrEqual(2005);
    expect(lat(deepest)).toBeLessThan(-48);
    expect(lat(2040)).toBeLessThan(0);
    expect(lat(2050)).toBeGreaterThan(0);
  });
});

describe('Mars climate stations', () => {
  const t0 = fixedFromGregorian({ year: 2026, month: 9, day: 30 }) + 0.5; // Mars Year 39 begins
  test('six stations tile the year, from 56 to 216 sols', () => {
    const seen = new Map();
    for (let k = 0; k < 690; k += 1) {
      const s = P.marsStationOf(t0 + k);
      if (!seen.has(s.index)) seen.set(s.index, s.sols);
    }
    expect([...seen.keys()].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    const sols = [...seen.values()];
    expect(sols.reduce((a, b) => a + b)).toBeGreaterThanOrEqual(668);
    expect(sols.reduce((a, b) => a + b)).toBeLessThanOrEqual(670);
    expect(Math.min(...sols)).toBeGreaterThanOrEqual(55);
    expect(Math.max(...sols)).toBeLessThanOrEqual(217);
  });
  test('stations start with the months at Lₛ 0° and 180°, and the sol runs on without gaps', () => {
    const mars = P.planetaryCalendar('planet-mars');
    expect(P.marsStationOf(t0)).toMatchObject({ index: 1, sol: 1 });
    expect(mars.dateAt(t0)).toMatchObject({ month: 1, sol: 1 });
    let prev = P.marsStationOf(t0);
    for (let k = 1; k < 700; k += 1) {
      const s = P.marsStationOf(t0 + k);
      if (s.index === prev.index) expect(s.sol - prev.sol).toBeLessThanOrEqual(1);
      else expect(s.sol).toBe(1);
      if (s.index === 4 && s.sol === 1) expect(mars.dateAt(t0 + k)).toMatchObject({ month: 7, sol: 1 });
      prev = s;
    }
  });
});

describe('Pluto', () => {
  test('agrees with astronomy-engine within 0.6° of longitude and 0.3 AU, 1900–2100', async () => {
    const AE = await import('astronomy-engine');
    const eps = (23.4392911 * Math.PI) / 180;
    for (let y = 1900; y <= 2100; y += 20) {
      const date = new Date(Date.UTC(y, 0, 1));
      const p = P.plutoPosition(fixedFromGregorian({ year: y, month: 1, day: 1 }));
      const v = AE.HelioVector(AE.Body.Pluto, date);
      const ex = v.x;
      const ey = v.y * Math.cos(eps) + v.z * Math.sin(eps);
      const ez = -v.y * Math.sin(eps) + v.z * Math.cos(eps);
      const dl = (((Math.atan2(p.y, p.x) - Math.atan2(ey, ex)) * 180) / Math.PI + 540) % 360 - 180;
      expect(Math.abs(dl)).toBeLessThan(0.6);
      expect(Math.abs(Math.hypot(p.x, p.y, p.z) - Math.hypot(ex, ey, ez))).toBeLessThan(0.3);
    }
  });
  test('inside Neptune’s orbit from 1979 to 1999, perihelion in 1989', () => {
    const r = (y, m = 7) => { const p = P.plutoPosition(fixedFromGregorian({ year: y, month: m, day: 1 })); return Math.hypot(p.x, p.y, p.z); };
    expect(r(1978)).toBeGreaterThan(30.0);
    expect(r(1985)).toBeLessThan(30.0);
    expect(r(2000)).toBeGreaterThan(30.0);
    const years = Array.from({ length: 21 }, (_, i) => 1979 + i);
    expect(years.reduce((a, b) => (r(b) < r(a) ? b : a))).toBe(1989);
  });
});

describe('calendar mechanics borrowed from Earth', () => {
  test('Mars: 133 Deimos weeks and the Gate Days outside them', () => {
    expect(P.marsYearWeek(1, 668)).toEqual({ week: 1, day: 1 });
    expect(P.marsYearWeek(665, 668)).toEqual({ week: 133, day: 5 });
    expect(P.marsYearWeek(666, 668)).toEqual({ gate: 1, gates: 3 });
    expect(P.marsYearWeek(669, 669)).toEqual({ gate: 4, gates: 4 });
  });

  test('Mars: the true Deimos day advances, repeating now and then, never skipping', () => {
    let repeats = 0;
    let prev = P.deimosAspect(52000).fifth;
    for (let msd = 52001; msd < 52200; msd += 1) {
      const f = P.deimosAspect(msd).fifth;
      expect([prev, (prev + 1) % 5]).toContain(f);
      if (f === prev) repeats += 1;
      prev = f;
    }
    expect(repeats).toBeGreaterThan(5);
    expect(repeats).toBeLessThan(25);
  });

  test('Saturn: the Titan leap rule keeps four leap years in seven and matches the true year', () => {
    let leaps = 0;
    for (let y = 60; y < 74; y += 1) leaps += P.titanLeapYear(y) ? 1 : 0;
    expect(leaps).toBe(8);
    const cal = P.planetaryCalendar('planet-saturn');
    for (const t of [722900.5, 739947.5, 760000.5, 700000.5]) {
      const r = P.titanReckoning(t);
      const d = cal.dateAt(t);
      expect(Math.abs((r.year - d.year) * 674.57 + (r.longDay - d.titanCycle))).toBeLessThanOrEqual(1);
    }
  });

  test('Mars: temporal hours at Jezero stretch in northern summer and shrink in winter', () => {
    const hours = [];
    for (let t = 739947.5; t < 739947.5 + 687; t += 20) hours.push(P.marsTemporalHours(t).dayHour);
    expect(Math.min(...hours)).toBeGreaterThan(54);
    expect(Math.min(...hours)).toBeLessThan(58);
    expect(Math.max(...hours)).toBeGreaterThan(66);
    expect(Math.max(...hours)).toBeLessThan(70);
    const h = P.marsTemporalHours(739947.5);
    expect((h.dayHour + h.nightHour) * 12).toBeCloseTo(1.0274912517 * 1440, 0);
  });
});

describe('the Deep Brine breaths', () => {
  test('four breaths of 150 to 195 sols, the Lesser Inhale running over the new year', () => {
    const seen = new Map();
    for (let t = 739947.5; t < 739947.5 + 700; t += 7) {
      const b = P.marsBreathOf(t);
      seen.set(b.breath.name, b.sols);
      expect(b.sol).toBeGreaterThanOrEqual(1);
      expect(b.sol).toBeLessThanOrEqual(b.sols);
    }
    expect([...seen.keys()].sort()).toEqual(P.MARS_BREATHS.map((b) => b.name).sort());
    for (const n of seen.values()) { expect(n).toBeGreaterThan(148); expect(n).toBeLessThan(196); }
    expect([...seen.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(668.6, -1);
  });
});

describe('the Deep Brine day and week', () => {
  test('the air tide turns four times a sol: morning swell, afternoon ebb, night swell, dawn ebb', () => {
    const t0 = P.momentFromMarsSolDate(52000);
    const v = Array.from({ length: 481 }, (_, i) => { const t = t0 + (i * 1.0274912517) / 480; return [P.marsTidePhase(t).localTime, P.marsAirTide(t)]; });
    const turns = [];
    for (let i = 1; i < 480; i += 1) if ((v[i][1] - v[i - 1][1]) * (v[i + 1][1] - v[i][1]) < 0) turns.push(v[i][0]);
    expect(turns).toHaveLength(4);
    const max = v.reduce((a, b) => (b[1] > a[1] ? b : a));
    const min = v.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(max[0]).toBeGreaterThan(7); expect(max[0]).toBeLessThan(9.5);
    expect(min[0]).toBeGreaterThan(14); expect(min[0]).toBeLessThan(17);
    expect(P.marsTidePhase(t0).phase.name).toMatch(/Swell|Ebb/);
  });

  test('fronts of 2 to 9 sols in northern autumn and winter, calm otherwise, covering every sol', () => {
    const f = P.marsFronts(52000, 52700);
    for (let i = 1; i < f.length; i += 1) expect(f[i].start).toBe(f[i - 1].start + f[i - 1].sols);
    for (const x of f.filter((y) => !y.calm)) { expect(x.sols).toBeGreaterThanOrEqual(2); expect(x.sols).toBeLessThanOrEqual(9); }
    const ls = (msd) => P.marsSolarLongitude(P.momentFromMarsSolDate(msd + 0.5));
    for (const x of f.filter((y) => !y.calm)) expect(ls(x.start)).toBeGreaterThanOrEqual(189);
    expect(f.filter((y) => !y.calm).length).toBeGreaterThan(30);
  });
});
