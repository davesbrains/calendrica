// The two editions' extra panels for the planetary calendars.
//  · English: the astronomy behind each design. A to-scale orbit, computed
//    from the ephemeris and marked with the seasons, today's numbers against
//    Earth's, and the reasoning: what clock problem the calendar solves.
//  · Star Wars: the planet's twin in a galaxy far, far away, compared day for
//    day and year for year, and a parsec check.

import { planetary as P } from '../src/index.js';
import { scriptText } from './script.js';

const TAU = Math.PI * 2;
const AU_LIGHT_MIN = 8.3167;
/** Axial tilt (obliquity to the orbit, degrees) and orbital eccentricity: standard values (NASA planetary fact sheets). */
const PHYSICAL = {
  mercury: { tilt: 0.03, ecc: 0.2056 },
  venus: { tilt: 177.36, ecc: 0.0068 },
  earth: { tilt: 23.44, ecc: 0.0167 },
  mars: { tilt: 25.19, ecc: 0.0934 },
  jupiter: { tilt: 3.13, ecc: 0.0489 },
  saturn: { tilt: 26.73, ecc: 0.0565 },
  uranus: { tilt: 97.77, ecc: 0.0457 },
  neptune: { tilt: 28.32, ecc: 0.0113 },
};

// ---------------------------------------------------------------------------
// English edition: the reasoning, planet by planet.

const WHY = {
  mercury: {
    problem: 'Mercury’s day is longer than its year. It spins once every 58.6 Earth days but circles the sun in 88, locked in a 3 : 2 resonance — three turns for every two orbits — so from the ground one sunrise-to-sunrise takes 176 Earth days, exactly two Mercury years.',
    design: 'So the calendar cannot hang days inside a year, as ours does. It draws two orbit rings that together make one solar day, with dawn, noon, dusk and midnight at the reference meridian. In this scientific view, months and weeks would mean nothing; each people makes its own (switch the lens to see the Dawnwalkers’ marches or the Underfrost’s beats).',
    sky: 'With no tilt there are no seasons of the familiar kind. The “seasons” are of distance: the orbit is the most eccentric of any planet, and sunlight at perihelion is about 2.3 times as strong as at aphelion. Near perihelion the orbital motion briefly outruns the spin, and at some longitudes the sun stops, backs up and rises a second time.',
  },
  venus: {
    problem: 'Venus turns backwards, once in 243 Earth days, longer than its 225-day year. The two motions combine into a solar day of 117 Earth days, with the sun rising in the west: about 58 days of light, then 58 of night.',
    design: 'Under the clouds no one would see the sun, and on top of them the atmosphere races around the planet every four days or so (super-rotation). A station floating at the cloud tops lives on that four-day cycle, so the face has two dials: the orbit outside, the station’s light-and-work cycle inside.',
    sky: 'A tilt of 177° means Venus is turned almost exactly upside down: only 2.6° from upright, so there are practically no seasons, and the orbit is the most nearly circular of all. The year is marked by the orbit alone.',
  },
  mars: {
    problem: 'Mars is the easy one. A sol is 24 h 39 m 35 s, and its 25° tilt gives real seasons, just as Earth’s 23½° does. But the orbit is eccentric (0.093), so the planet hurries near perihelion and dawdles near aphelion: northern spring lasts about 50 sols longer than northern autumn.',
    design: 'Equal months of days would drift against the seasons. Instead each month is 30° of solar longitude (Lₛ), the scientists’ convention, so months stay pinned to the seasons and simply vary in length — about 46 sols near perihelion, 67 near aphelion. Four gates mark the equinoxes and solstices; the sol count at the Airy-0 meridian names the date.',
    sky: 'Perihelion falls in late southern spring (Lₛ 251°), just before southern summer begins at Lₛ 270°, so southern summers are short and hot, and that is when the great dust storms rise. The diagram shows why: the planet covers the near side of its orbit far faster.',
  },
  jupiter: {
    problem: 'Jupiter spins in under ten hours, about 10,500 times a year, and its 3° tilt gives it no seasons worth the name. A calendar of Jovian days would be a long row of nearly identical numbers.',
    design: 'The clock worth reading is the moons. Io, Europa and Ganymede run in a 1 : 2 : 4 resonance (the Laplace resonance), so their configuration repeats every seven days, and because the system is barely tilted they are eclipsed by Jupiter’s shadow on almost every orbit. The calendar is therefore a station almanac: the Jovian year at the head, and rows of eclipses, shadow transits and conjunctions.',
    sky: 'From Earth, Galileo’s moons were the first clock found off our planet; Rømer used their eclipses in 1676 to measure the speed of light.',
  },
  saturn: {
    problem: 'Saturn is tilted 26.7°, so it has seasons, but each lasts over seven Earth years, and its 10.7-hour day is lost in the count. What does change visibly is the rings: they are flat in the equator, so the sun lights them from the north for 15 years, then from the south.',
    design: 'The calendar is a ring of seasons marked at the equinoxes, when sunlight strikes the rings edge-on and they all but vanish. Daily life runs on Titan, whose 16-day orbit makes a natural working month at the centre.',
    sky: 'The ring shadow on the planet swings from one hemisphere to the other over the year; around the equinoxes, “spokes” appear in the B ring. The orbit is slightly eccentric, so the northern and southern summers are not quite equal.',
  },
  uranus: {
    problem: 'Uranus lies on its side, tilted 98°. For a quarter of its 84-year orbit one pole points almost straight at the sun; a quarter-orbit later the sun circles the equator. Each pole has about 42 years of daylight followed by 42 years of night.',
    design: 'Seasons of 21 years are the length of a human generation, so the calendar is a generational record: four panels, one per season, each naming who would be born, work and retire under it. Daily dates use a habitat cycle of Uranian days.',
    sky: 'Its 17-hour day runs backwards. Uranus is the planet whose orbit is barely bent but whose seasons are the most extreme in the solar system: tilt, not distance, makes seasons.',
  },
  neptune: {
    problem: 'Neptune takes 165 Earth years to go round once. It was discovered in 1846 and completed its first full orbit since then only in 2011. Its 28° tilt gives seasons, but each lasts about 41 years, and the sunlight is a nine-hundredth of ours.',
    design: 'So the calendar is a centuries-scale almanac: an outer arc of the orbit marked with history, and in the centre the station date and a track of Triton, the large moon that orbits backwards every 5.9 days and is probably a captured Kuiper-belt object.',
    sky: 'The orbit is nearly circular, so the seasons are nearly equal. From Neptune the sun is a brilliant star a thirtieth the width we see, still about 500 times brighter than the full moon.',
  },
};

/** One orbit sampled from today: [{ t, ls, distance }] at n points. */
function sampleOrbit(planet, t0, n = 360) {
  const orbit = P.PERIODS[planet].orbit;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + (orbit * i) / n;
    const s = P.sunFromPlanet(planet, t);
    return { t, ls: s.ls, distance: s.distance };
  });
}

/** Times at which Lₛ next crosses 0, 90, 180 and 270 (interpolated from the samples). */
function seasonTimes(samples) {
  const out = {};
  let unwrapped = samples[0].ls;
  for (let i = 1; i < samples.length; i += 1) {
    let step = samples[i].ls - samples[i - 1].ls;
    if (step < -180) step += 360;
    if (step > 180) step -= 360;
    const a = unwrapped;
    const b = unwrapped + step;
    for (const target of [0, 90, 180, 270]) {
      if (out[target] !== undefined) continue;
      for (let k = Math.ceil((Math.min(a, b) - target) / 360); target + 360 * k <= Math.max(a, b); k += 1) {
        const x = target + 360 * k;
        if (x === a && i > 1) continue;
        const f = (x - a) / (b - a || 1);
        out[target] = samples[i - 1].t + f * (samples[i].t - samples[i - 1].t);
        break;
      }
    }
    unwrapped = b;
  }
  return out;
}

const fmt = (x, digits = 0) => x.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
const days = (earthDays) => (earthDays >= 3 * 365.25 ? `${fmt(earthDays / 365.25, 1)} Earth years` : `${fmt(earthDays)} Earth days`);

/** The English edition's “why” section. */
export function drawWhy(extra, d, cal, rd) {
  const planet = cal.planet;
  const t = rd + 0.5;
  const why = WHY[planet];
  const phys = PHYSICAL[planet];
  const now = P.sunFromPlanet(planet, t);
  const samples = sampleOrbit(planet, t);
  const seasons = seasonTimes(samples);
  const solar = P.solarDayLength(planet);
  const { rotation, orbit } = P.PERIODS[planet];
  const dMin = Math.min(...samples.map((s) => s.distance));
  const dMax = Math.max(...samples.map((s) => s.distance));

  const section = extra.append('section').attr('class', 'planet-why');
  section.append('h3').text('Why this calendar works the way it does');
  section.append('p').text(why.problem);

  // The orbit, to scale, seen from the planet’s north, with the sun at the focus.
  const W = 680;
  const cx = 340;
  const cy = 200;
  const scale = 150 / dMax;
  const svg = section.append('svg').attr('class', 'planet-extra why-orbit').attr('viewBox', `0 0 ${W} 560`).attr('role', 'img')
    .attr('aria-label', `${cal.name.replace(/ .*/, '')}'s orbit to scale, with the seasons marked`);
  const angleOf = (ls) => ((ls + 180) * Math.PI) / 180;
  const pos = (ls, r, extraPx = 0) => { const a = angleOf(ls); const rr = r * scale + extraPx; return [cx + Math.sin(a) * rr, cy - Math.cos(a) * rr]; };
  const anchorAt = (ls) => { const sx = Math.sin(angleOf(ls)); return sx > 0.3 ? 'start' : sx < -0.3 ? 'end' : 'middle'; };
  const nearest = (ls) => samples.reduce((best, s) => (Math.abs(((s.ls - ls + 540) % 360) - 180) < Math.abs(((best.ls - ls + 540) % 360) - 180) ? s : best));
  svg.append('path').attr('class', 'why-orbit-path').attr('d', `M${samples.map((s) => pos(s.ls, s.distance).join(',')).join(' L')} Z`);
  svg.append('circle').attr('class', 'why-sun').attr('cx', cx).attr('cy', cy).attr('r', 7);
  const order = [0, 90, 180, 270];
  const sideways = phys.tilt > 60 && phys.tilt < 120;
  const untilted = phys.tilt < 5 || phys.tilt > 175;
  const names = untilted
    ? ['First quarter', 'Second quarter', 'Third quarter', 'Fourth quarter']
    : sideways
      ? ['Equinox', 'North pole to the sun', 'Equinox', 'South pole to the sun']
      : ['Northern spring', 'Northern summer', 'Northern autumn', 'Northern winter'];
  const lengths = order.map((ls, i) => {
    let len = seasons[order[(i + 1) % 4]] - seasons[ls];
    if (len <= 0) len += orbit;
    return len;
  });
  order.forEach((ls, i) => {
    const r = nearest(ls).distance;
    const [x, y] = pos(ls, r);
    svg.append('line').attr('class', 'why-season-spoke').attr('x1', cx).attr('y1', cy).attr('x2', x).attr('y2', y);
    svg.append('circle').attr('class', 'why-season-dot').attr('cx', x).attr('cy', y).attr('r', 4);
    const [lx, ly] = pos(ls, r, 16);
    svg.append('text').attr('class', 'axis-label').attr('x', lx).attr('y', ly).attr('dy', '0.35em').attr('text-anchor', anchorAt(ls)).text(untilted ? `Lₛ ${ls}°` : `${names[i]} · Lₛ ${ls}°`);
  });
  // Perihelion (label inside the orbit) and today (label inside, stepped clear of perihelion).
  const peri = samples.reduce((a, b) => (b.distance < a.distance ? b : a));
  const [px, py] = pos(peri.ls, peri.distance);
  svg.append('text').attr('class', 'why-peri').attr('x', px).attr('y', py).attr('dy', '0.35em').attr('text-anchor', 'middle').text('×');
  const [plx, ply] = pos(peri.ls, peri.distance, -30);
  svg.append('text').attr('class', 'axis-label').attr('x', plx).attr('y', ply).attr('dy', '0.35em').attr('text-anchor', 'middle').text('perihelion');
  const [tx, ty] = pos(now.ls, now.distance);
  svg.append('circle').attr('class', 'why-today').attr('cx', tx).attr('cy', ty).attr('r', 7);
  const close = Math.abs(((now.ls - peri.ls + 540) % 360) - 180) < 25;
  const [tlx, tly] = pos(now.ls, now.distance, close ? -50 : -30);
  svg.append('text').attr('class', 'why-today-label').attr('x', tlx).attr('y', tly).attr('dy', '0.35em').attr('text-anchor', 'middle').text('today');

  // The quarter lengths: why months or seasons are unequal.
  const y0 = 400;
  const max = Math.max(...lengths);
  svg.append('text').attr('class', 'why-head').attr('x', 20).attr('y', y0).text(untilted ? 'Each quarter of the orbit takes (no tilt, so no seasons: only the distance changes)' : 'Each quarter of the orbit takes');
  order.forEach((ls, i) => {
    const y = y0 + 22 + i * 24;
    const len = lengths[i];
    svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', y + 9).text(untilted ? `Lₛ ${ls}° → ${(ls + 90) % 360}°` : names[i]);
    svg.append('rect').attr('class', 'why-bar').attr('x', 190).attr('y', y).attr('height', 11).attr('width', (len / max) * 300);
    svg.append('text').attr('class', 'axis-label').attr('x', 190 + (len / max) * 300 + 8).attr('y', y + 9)
      .text(`${days(len)}${solar < orbit / 3 ? ` · ${fmt(len / solar)} local days` : ''}`);
  });
  svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', y0 + 128)
    .text(`Eccentricity ${phys.ecc} (Earth 0.0167): ${fmt(dMin, 2)}–${fmt(dMax, 2)} AU from the sun; sunlight ${fmt((dMax / dMin) ** 2, 2)}× stronger at perihelion.`);
  svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', y0 + 146)
    .text(`Axial tilt ${phys.tilt}° (Earth 23.44°): ${untilted ? 'no seasons from tilt' : sideways ? 'the poles take turns facing the sun' : 'seasons, as on Earth'}.`);
  section.append('p').attr('class', 'why-caption').text('The orbit drawn to scale from the ephemeris, seen from above the north pole: spokes mark the seasons by solar longitude Lₛ, × the point closest to the sun.');
  section.append('p').text(why.design);
  section.append('p').text(why.sky);

  // Today’s numbers beside Earth’s.
  const earth = 1;
  const rows = [
    ['Rotation (sidereal)', `${Math.abs(rotation) < 2 ? `${fmt(Math.abs(rotation) * 24, 2)} hours` : days(Math.abs(rotation))}${rotation < 0 ? ', backwards' : ''}`, '23.93 hours'],
    ['Solar day, sunrise to sunrise', solar < 2 ? `${fmt(solar * 24, 2)} hours` : days(solar), '24 hours'],
    ['Year', `${days(orbit)} · ${fmt(orbit / solar, orbit / solar < 10 ? 2 : 0)} local days`, '365.24 days'],
    ['Distance from the sun today', `${fmt(now.distance, 3)} AU · light takes ${fmt(now.distance * AU_LIGHT_MIN, 1)} min`, '1 AU · 8.3 min'],
    ['Sunlight today', `${fmt((earth / now.distance) ** 2 * 100, (earth / now.distance) ** 2 < 0.1 ? 2 : 0)}% of Earth’s`, '100%'],
    ['Sun’s width in the sky', `${fmt(1 / now.distance, 2)}× as seen from Earth`, '0.53°'],
    ['Sun over the equator today', `${now.declination >= 0 ? '+' : ''}${fmt(now.declination, 1)}° (Lₛ ${fmt(now.ls, 1)}°)`, `±23.44° over a year`],
  ];
  const table = section.append('table').attr('class', 'why-table');
  const head = table.append('thead').append('tr');
  ['', cal.name.replace(/ .*/, ''), 'Earth'].forEach((h) => head.append('th').text(h));
  table.append('tbody').selectAll('tr').data(rows).join('tr')
    .selectAll('td').data((r) => r).join('td').text((x) => x);
}

// ---------------------------------------------------------------------------
// Star Wars edition: the twin in a galaxy far, far away.

/** Day (standard hours) and year (local days) from Wookieepedia (Legends sourcebooks); standard hour = Earth hour. */
const TWINS = {
  mercury: { name: 'Ryloth', day: 30, year: 305, why: 'Twi’lek homeworld, long thought tidally locked: a scorched day side, a frozen night side, and life in the twilight band. Mercury was once thought locked too, until radar found its 3 : 2 spin in 1965.' },
  venus: { name: 'Mustafar', day: 36, year: 412, why: 'Volcanic world of lava rivers where Anakin fell. Venus has the hotter surface (465 °C, hot enough to melt lead) and no Jedi to show for it.' },
  mars: { name: 'Tatooine', day: 23, year: 304, why: 'Desert world, dust storms, a homestead under twin suns. Mars has one sun, two potato-shaped moons, and dust storms that can swallow the planet.' },
  jupiter: { name: 'Bespin', day: 12, year: 5110, why: 'Gas giant with Cloud City floating in the habitable layer, mining tibanna gas. Jupiter’s numbers are uncannily close: a 10-hour day and 10,476 of them to the year, against Bespin’s 12 hours and 5,110.' },
  saturn: { name: 'Yavin 4', day: 24, year: 4818, why: 'The jungle moon of a gas giant, Rebel base for the Death Star run. Saturn’s Titan is the real moon with weather, methane rain and lakes; Yavin 4 circles its star in 13 standard years, Saturn in 29.' },
  uranus: { name: 'Hoth', day: 23, year: 549, why: 'Ice world at the edge of its system, home of Echo Base and tauntauns. Uranus is an ice giant, its poles spend 42 years in darkness, and it is colder than Hoth’s worst night (−224 °C).' },
  neptune: { name: 'Kamino', day: 27, year: 463, why: 'Storm-wracked ocean world beyond the Outer Rim, where the clone army was made. Neptune has the fastest winds in the solar system, 2,100 km/h, and may hide a deep water-ammonia ocean.' },
};
const PARSEC_AU = 206264.806;

/** The Star Wars edition's lore panel, in the planet's script with English beneath. */
export function drawLore(extra, d, cal, rd) {
  const planet = cal.planet;
  const twin = TWINS[planet];
  const S = { script: cal.script, style: cal.style };
  const now = P.sunFromPlanet(planet, rd + 0.5);
  const realDay = P.solarDayLength(planet) * 24;
  const realYear = P.PERIODS[planet].orbit / P.solarDayLength(planet);
  const svg = extra.append('svg').attr('class', 'planet-extra lore').attr('viewBox', '0 0 680 330');
  scriptText(svg, 'A GALAXY FAR FAR AWAY', { ...S, h: 14, x: 340, y: 2 });
  scriptText(svg, twin.name.toUpperCase(), { ...S, h: 26, x: 340, y: 48 });
  const bars = [
    ['DAY', realDay, twin.day, (h) => (h >= 48 ? `${fmt(h / 24, 1)} days` : `${fmt(h, 1)} h`)],
    ['YEAR', realYear * realDay / 24, twin.year * twin.day / 24, (x) => `${fmt(x)} Earth days`],
  ];
  const name = cal.name.replace(/ .*/, '');
  bars.forEach(([label, real, lore, f], i) => {
    const y = 128 + i * 70;
    const max = Math.max(real, lore);
    const lg = (v) => Math.log10(1 + v) / Math.log10(1 + max);
    scriptText(svg, label, { ...S, h: 12, x: 40, y: y - 2, anchor: 'start' });
    for (const [k, v, cls, who] of [[0, real, 'real', name], [1, lore, 'lore', twin.name]]) {
      const yy = y + k * 20;
      svg.append('rect').attr('class', `lore-bar ${cls}`).attr('x', 150).attr('y', yy).attr('height', 12).attr('width', Math.max(2, lg(v) * 360));
      svg.append('text').attr('class', 'axis-label').attr('x', 150 + Math.max(2, lg(v) * 360) + 8).attr('y', yy + 10).text(`${who}: ${f(v)}`);
    }
  });
  const kessel = 12 * PARSEC_AU;
  svg.append('text').attr('class', 'axis-label').attr('x', 340).attr('y', 286).attr('text-anchor', 'middle')
    .text(`Kessel Run check: 12 parsecs is ${fmt(kessel / 1e6, 2)} million AU, ${fmt(kessel / now.distance)} times ${name}’s distance from the sun today.`);
  svg.append('text').attr('class', 'axis-label').attr('x', 340).attr('y', 318).attr('text-anchor', 'middle')
    .text('Lore figures from the Star Wars sourcebooks (standard hours and local days); bars on a log scale.');
  extra.append('p').attr('class', 'lore-note').text(twin.why);
}
