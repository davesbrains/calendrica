// Moon calendars (src/planetary/moons.js): a face for each moon's day and its
// planet's year, a calendar card, and why the calendar works. The Science view;
// the peoples' lenses come later.
//
// The face: outside, the planet's year (Earth's months for the Moon) with its
// eclipse seasons; inside, the moon's own day, 24 local hours where the planet
// stands overhead (midnight when the planet is full, noon when the moon is
// behind it); at the centre, the planet as it looks now.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { planetary as P, gregorianFromFixed, gregorian } from '../src/index.js';
import { moonPath } from './tithi.js';
import { moonLensBar, effectiveLens, moonPeopleLine, moonPeopleName, drawMoonPeople } from './moon-peoples.js';

const TAU = Math.PI * 2;
const at = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (h) => `${pad2(Math.floor(h))}:${pad2(Math.floor((h % 1) * 60))}`;
const fmtDay = (t) => { const g = gregorianFromFixed(Math.floor(t)); return `${g.day} ${gregorian.monthName(g.month).slice(0, 3)} ${g.year}`; };
/** The planet's phase as an angle for moonPath: new (0°) at local noon, full (180°) at local midnight. */
const planetPhaseDeg = (localTime) => ((localTime * 15 + 180) % 360);

/** A planet's year sampled by Lₛ, with whether eclipses can happen: [{ ls, t, eclipses }]. */
function yearSamples(cal, d) {
  const m = P.moonById(cal.moon);
  const span = d.yearEnd - d.yearStart;
  return d3.range(0, 361, 2).map((k) => {
    const t = d.yearStart + (k / 360) * span;
    const ls = m.planet === 'earth' ? k : P.sunFromPlanet(m.planet, t).ls;
    return { k, t, ls, eclipses: P.eclipseSeason(cal.moon, t) };
  });
}

/** Render a moon's face and legend for fixed date rd (noon U.T.). Returns the date. */
export function renderMoon(container, rd, cal, { tooltip }) {
  const tip = (e, text) => tooltip?.(e, text);
  const t = rd + 0.5;
  const d = cal.dateAt(t);
  const m = P.moonById(cal.moon);
  const wrap = container.selectAll('.planetary').data([0]).join('div').attr('class', 'planetary');
  const faceWrap = wrap.selectAll('.planet-face-wrap').data([0]).join('div').attr('class', 'planet-face-wrap');
  faceWrap.selectAll('*').remove();
  const svg = faceWrap.append('svg').attr('class', `planet-face moon-face moon-${cal.moon}`).attr('viewBox', '-340 -340 680 680').attr('role', 'img')
    .attr('aria-label', `${cal.name}: ${cal.format(d)}`);
  const arc = d3.arc();
  const earth = m.planet === 'earth';

  // Outside: the planet's year, with the eclipse seasons.
  const samples = yearSamples(cal, d);
  const seasonNames = earth ? null : ['Northern spring', 'Northern summer', 'Northern autumn', 'Northern winter'];
  if (earth) {
    for (let k = 0; k < 12; k += 1) {
      const a0 = (k / 12) * TAU;
      const a1 = ((k + 1) / 12) * TAU;
      svg.append('path').attr('class', `moon-year${k % 2 ? ' alt' : ''}`).attr('d', arc({ innerRadius: 252, outerRadius: 296, startAngle: a0, endAngle: a1 }));
      const [x, y] = at((k + 0.5) * 30, 274);
      svg.append('text').attr('class', 'moon-year-label').attr('x', x).attr('y', y + 4).attr('text-anchor', 'middle').text(gregorian.monthName(k + 1).slice(0, 3));
    }
  } else {
    seasonNames.forEach((name, q) => {
      svg.append('path').attr('class', `moon-year${q % 2 ? ' alt' : ''}`).attr('d', arc({ innerRadius: 252, outerRadius: 296, startAngle: (q / 4) * TAU, endAngle: ((q + 1) / 4) * TAU }))
        .on('mousemove', (e) => tip(e, `${name} on ${m.planetName} (and on ${cal.name}, which orbits in the same plane): Lₛ ${q * 90}°–${q * 90 + 90}°`)).on('mouseleave', () => tip(null));
    });
    // Season names along their arcs, drawn after all the sectors so none is covered.
    seasonNames.forEach((name, q) => {
      const mid = q * 90 + 45;
      const lower = Math.cos((mid * Math.PI) / 180) < 0;
      const r = 270;
      const [a0, a1] = [(mid - 40) * (Math.PI / 180), (mid + 40) * (Math.PI / 180)];
      const p = (a) => [Math.sin(a) * r, -Math.cos(a) * r];
      const id = `moon-season-${cal.moon}-${q}`;
      svg.append('path').attr('id', id).attr('fill', 'none').attr('d', lower ? `M${p(a1).join(',')} A${r},${r} 0 0 0 ${p(a0).join(',')}` : `M${p(a0).join(',')} A${r},${r} 0 0 1 ${p(a1).join(',')}`);
      svg.append('text').attr('class', 'moon-year-label').attr('dy', lower ? 10 : 4).append('textPath').attr('href', `#${id}`).attr('startOffset', '50%').attr('text-anchor', 'middle').text(name);
    });
  }
  // Eclipse seasons: arcs where the planet's shadow can reach the moon.
  for (let i = 0; i < samples.length - 1; i += 1) {
    if (!samples[i].eclipses) continue;
    const a0 = (samples[i].k / 360) * TAU;
    const a1 = (samples[i + 1].k / 360) * TAU;
    svg.append('path').attr('class', 'moon-eclipse-season').attr('d', arc({ innerRadius: 298, outerRadius: 308, startAngle: a0, endAngle: a1 + 0.002 }));
  }
  svg.append('path').attr('class', 'hover-target').attr('d', arc({ innerRadius: 296, outerRadius: 312, startAngle: 0, endAngle: TAU }))
    .on('mousemove', (e) => tip(e, earth ? 'Silver arcs: the eclipse seasons, when the Moon passes through Earth’s shadow at full moon (a lunar eclipse; seen from the Moon, a solar eclipse by Earth).' : `Silver arcs: the eclipse seasons, when ${m.planetName}’s shadow reaches ${cal.name} once every ${cal.name} day, around local noon.${samples.some((s) => s.eclipses) ? '' : ' This orbit is tilted enough that it misses the shadow all year.'}`))
    .on('mouseleave', () => tip(null));
  // Where the year stands now.
  const yearFrac = earth ? (t - d.yearStart) / (d.yearEnd - d.yearStart) : d.ls / 360;
  const [yx, yy] = at(yearFrac * 360, 316);
  svg.append('circle').attr('class', 'moon-year-now').attr('cx', yx).attr('cy', yy).attr('r', 6)
    .on('mousemove', (e) => tip(e, earth ? `Today, ${fmtDay(t)}` : `${m.planetName} year ${d.year}: Lₛ ${d.ls.toFixed(1)}°, the Sun ${Math.abs(d.sunLatitude).toFixed(1)}° ${d.sunLatitude >= 0 ? 'north' : 'south'} of the equator`)).on('mouseleave', () => tip(null));

  // Inside: the moon's day, 24 local hours, night below, day above.
  const H = (h) => (h / 24) * 360 + 180; // midnight at the bottom, noon at the top
  svg.append('path').attr('class', 'moon-day dark').attr('d', arc({ innerRadius: 160, outerRadius: 240, startAngle: (H(18) / 360) * TAU, endAngle: (H(30) / 360) * TAU }));
  svg.append('path').attr('class', 'moon-day lit').attr('d', arc({ innerRadius: 160, outerRadius: 240, startAngle: (H(6) / 360) * TAU, endAngle: (H(18) / 360) * TAU }));
  for (let h = 0; h < 24; h += 1) {
    const [x1, y1] = at(H(h), 232);
    const [x2, y2] = at(H(h), h % 6 === 0 ? 210 : 224);
    svg.append('line').attr('class', 'moon-tick').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  const marks = [[0, 'MIDNIGHT', `${m.planetName} full overhead`], [6, 'DAWN', `${m.planetName} half lit`], [12, 'NOON', `${m.planetName} dark (new)${samples.some((s) => s.eclipses) ? '; eclipses in season' : ''}`], [18, 'DUSK', `${m.planetName} half lit`]];
  for (const [h, name, note] of marks) {
    const [x, y] = at(H(h), 196);
    svg.append('text').attr('class', 'moon-mark').attr('x', x).attr('y', y + (h === 0 ? -4 : h === 12 ? 12 : 4)).attr('text-anchor', 'middle').text(name);
    const [px, py] = at(H(h), 250);
    svg.append('circle').attr('class', 'moon-dark').attr('cx', px).attr('cy', py).attr('r', 7);
    svg.append('path').attr('class', 'moon-mini-planet').attr('transform', `translate(${px},${py})`).attr('d', moonPath(7, planetPhaseDeg(h)));
    svg.append('circle').attr('class', 'moon-mini-ring').attr('cx', px).attr('cy', py).attr('r', 7)
      .on('mousemove', (e) => tip(e, `${name.toLowerCase()}: ${note}`)).on('mouseleave', () => tip(null));
  }
  // The hand: local time now.
  const [hx, hy] = at(H(d.localTime), 236);
  svg.append('line').attr('class', 'hand').attr('x1', 0).attr('y1', 0).attr('x2', hx).attr('y2', hy);
  svg.append('circle').attr('class', 'moon-hand-dot').attr('cx', hx).attr('cy', hy).attr('r', 6)
    .on('mousemove', (e) => tip(e, `Now: ${hhmm(d.localTime)} where ${m.planetName} stands overhead${d.eclipsed ? ` — in ${m.planetName}’s shadow` : ''}`)).on('mouseleave', () => tip(null));

  // Centre: the planet as it looks now, and the date.
  svg.append('circle').attr('class', 'hub').attr('r', 150);
  svg.append('text').attr('class', 'moon-hub-title').attr('y', -104).attr('text-anchor', 'middle').text(cal.name.toUpperCase());
  svg.append('circle').attr('class', 'moon-dark').attr('cy', -48).attr('r', 34);
  svg.append('path').attr('class', `moon-lit${d.eclipsed ? ' eclipsed' : ''}`).attr('transform', 'translate(0,-48)').attr('d', moonPath(34, planetPhaseDeg(d.localTime)));
  svg.append('circle').attr('class', 'hover-target').attr('cy', -48).attr('r', 36)
    .on('mousemove', (e) => tip(e, `${m.planetName} from ${cal.name} now: ${Math.round(d.planetLit * 100)}% lit, ${d.waxing ? 'growing' : 'shrinking'}. It never moves in the sky of the near side; it spans ${d.planetSize.toFixed(1)}° (our Moon spans 0.5°).`)).on('mouseleave', () => tip(null));
  svg.append('text').attr('class', 'moon-hub-date').attr('y', 22).attr('text-anchor', 'middle').text(`${earth ? '' : `${m.planetName} Year `}${d.year} · Day ${d.day}`);
  svg.append('text').attr('class', 'moon-hub-time').attr('y', 60).attr('text-anchor', 'middle').text(hhmm(d.localTime));
  svg.append('text').attr('class', 'moon-hub-note').attr('y', 86).attr('text-anchor', 'middle')
    .text(d.eclipsed ? `In ${m.planetName}’s shadow: an eclipse` : `${m.planetName} ${Math.round(d.planetLit * 100)}% lit · ${d.localTime >= 6 && d.localTime < 18 ? 'daytime' : 'night'}`);

  const S = d.dayLength;
  return {
    d,
    legend: [
      ['Outer ring', earth ? 'the Earth year, month by month' : cal.moon === 'triton' ? 'Neptune’s year, for reference: Triton’s tipped orbit gives it seasons of its own, some lasting centuries' : `${m.planetName}’s year, in its northern seasons. ${cal.name} orbits in ${m.planetName}’s equator, so it shares its seasons; each lasts ${(P.PERIODS[m.planet].orbit / 4 / 365.25).toFixed(1)} Earth years`],
      ['Silver arcs', earth ? 'eclipse seasons: lunar eclipses can happen at full moon' : `eclipse seasons: ${m.planetName} hides the Sun once each ${cal.name} day, around noon`],
      ['Inner dial', `one ${cal.name} day, ${S < 2 ? `${(S * 24).toFixed(1)} Earth hours` : `${S.toFixed(2)} Earth days`}, in 24 local hours where ${m.planetName} stands overhead: night below, day above. The small discs show how ${m.planetName} looks at each quarter`],
      ['Centre', `${m.planetName} as it looks now from the near side of ${cal.name}: it never moves in the sky, but goes through phases every day, full at midnight and dark at noon`],
    ],
  };
}

const PARTS = ['Midnight', 'Small hours', 'Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Evening'];

/** The moon's calendar card: its days, each in eight parts, with the planet's phase and any eclipse. */
export function moonGrid(cal, d, rd) {
  const m = P.moonById(cal.moon);
  const S = d.dayLength;
  const t = rd + 0.5;
  const rows = [];
  for (let k = -3; k <= 4; k += 1) {
    const start = d.dayStart + k * S;
    const cells = PARTS.map((name, j) => {
      const tm = start + (j * S) / 8;
      const sky = P.moonSky(cal.moon, tm + S / 16);
      // An eclipse anywhere in this part (they last only hours): sample it through.
      const eclipse = d3.range(0, 1.0001, 1 / 24).some((f) => P.moonSky(cal.moon, tm + (f * S) / 8).eclipsed);
      return {
        label: S < 8 ? `${pad2(gregorianFromFixed(Math.floor(tm)).day)}` : fmtDay(tm).replace(/ \d+$/, ''),
        rd: Math.floor(tm),
        current: t >= tm && t < tm + S / 8,
        title: `Day ${d.day + k}, ${name.toLowerCase()} (from ${hhmm(j * 3)} local) · ${fmtDay(tm)}${S < 3 ? ` ${hhmm(((tm % 1) + 1) % 1 * 24)} U.T.` : ''} · ${m.planetName} ${Math.round(sky.planetLit * 100)}% lit${eclipse ? ` · an eclipse: ${cal.name} passes through ${m.planetName}’s shadow` : ''}`,
        glyph: { type: 'planet', phase: planetPhaseDeg(j * 3 + 1.5), eclipse },
      };
    });
    rows.push({ label: `Day ${d.day + k}`, cells });
  }
  return {
    title: `${cal.name} · ${m.planet === 'earth' ? '' : `${m.planetName} Year `}${d.year}, day ${d.day}`,
    subtitle: `Each row one ${cal.name} day (${S < 2 ? `${(S * 24).toFixed(1)} Earth hours` : `${S.toFixed(2)} Earth days`}), in eight parts of three local hours`,
    key: `Disc: ${m.planetName} as it looks from the near side. Silver ring: an eclipse, ${m.planetName} hiding the Sun. Numbers: the Earth date (U.T.) each part begins.`,
    rowHead: 'Day',
    columns: PARTS.map((n, j) => ({ label: n, name: n, sub: hhmm(j * 3) })),
    rows,
    note: `${cal.name} keeps the same face toward ${m.planetName}, so its day lasts one trip around it. From the near side ${m.planetName} never rises or sets; it hangs in one place and goes through phases instead: full at midnight, dark at noon, when ${cal.name} passes behind it. Days are counted through ${m.planet === 'earth' ? 'the Earth year' : `${m.planetName}’s year`}, from local midnight. Positions from JPL’s mean orbital elements.`,
  };
}

/** What makes each moon worth a calendar, in plain words. */
const WHY = {
  moon: 'Our Moon keeps one face toward Earth, so a lunar day, sunrise to sunrise, lasts a whole month: 29.5 Earth days, about two weeks of light and two of night. From the near side, Earth hangs still in the sky, nearly four times wider than the Moon looks from here, going through phases opposite to the Moon’s: when we see a full moon, the Moon sees a “new Earth”.',
  io: 'Io is the most volcanic place in the solar system: about 400 active volcanoes, heated by Jupiter squeezing it on every 1.8-day orbit. It is too hot inside and too dry for life, and Jupiter’s radiation there is deadly, but it is a scientist’s dream outpost. Its day is 42.5 hours long, and Jupiter fills 19° of its sky.',
  europa: 'Under 15–25 km of ice, Europa hides a salty ocean with more water than all of Earth’s. Its day is one 3.55-day trip around Jupiter. On every orbit Jupiter stretches and squeezes it, heating the ocean, so it is one of the best places to look for life beyond Earth.',
  ganymede: 'Ganymede is the largest moon in the solar system, bigger than the planet Mercury, and the only moon with its own magnetic field. Hubble watched its auroras rock back and forth and showed that a salty ocean lies deep inside, sandwiched between layers of ice. Its day is a week long: 7.15 Earth days.',
  callisto: 'Callisto is the outermost of Jupiter’s four big moons, beyond the worst of Jupiter’s radiation, which makes it the safest place there for people. Its old, cratered ice may hide an ocean. Its day lasts 16.7 Earth days.',
  enceladus: 'Enceladus is small, only 500 km across, but its south pole sprays geysers of water into space from an ocean under the ice. Cassini flew through them and found salt, organic molecules, hydrogen and phosphorus: an ocean with energy that life could use. The geysers spray hardest when Enceladus is farthest from Saturn, once every 33-hour day.',
  titan: 'Titan is the only moon with thick air, and the only other world we know with rain, rivers and lakes, though they are liquid methane at −179 °C. Its day lasts 16 Earth days. Saturn’s seasons, each over seven years, move the rain from pole to pole.',
  titania: 'Titania is the largest moon of Uranus. Because Uranus lies on its side, Titania’s poles get about 42 years of sunlight, then 42 years of darkness. Models suggest it could hide a thin ocean. Its day lasts 8.7 Earth days.',
  triton: 'Triton orbits Neptune backwards, so it was probably a dwarf planet that Neptune captured. Voyager 2 saw geysers on it in 1989. Its day lasts 5.9 Earth days, and because of its tilted orbit its seasons are hundreds of years long.',
};

/**
 * The Archivists' Witness: Pluto, whose 3 : 2 rhythm with Neptune sets their
 * shelves of three volumes. Round the outside of Triton's face (Neptune's
 * year), each stretch is coloured by Pluto's distance from the Sun — Far,
 * Near, or Within (inside Neptune's orbit) — from JPL small-body elements.
 */
function drawWitness(svg, cal, d, rd, tooltip) {
  const tip = (e, text) => tooltip?.(e, text);
  const stateAt = (t) => { const p = P.plutoPosition(t); const r = Math.hypot(p.x, p.y, p.z); return { r, state: r < 30.1 ? 'Within' : r < 40 ? 'Near' : 'Far' }; };
  const span = d.yearEnd - d.yearStart;
  const arc = d3.arc();
  let current = null;
  for (let k = 0; k < 360; k += 3) {
    const t0 = d.yearStart + (k / 360) * span;
    const ls0 = P.sunFromPlanet('neptune', t0).ls;
    const ls1 = P.sunFromPlanet('neptune', d.yearStart + ((k + 3) / 360) * span).ls;
    const w = stateAt(t0 + (1.5 / 360) * span);
    const now = rd + 0.5 >= t0 && rd + 0.5 < t0 + (3 / 360) * span;
    if (now) current = w;
    svg.append('path').attr('class', `witness-station ${w.state.toLowerCase()}${now ? ' current' : ''}`)
      .attr('d', arc({ innerRadius: 322, outerRadius: 334, startAngle: (ls0 / 360) * TAU, endAngle: (((ls1 < ls0 ? ls1 + 360 : ls1)) / 360) * TAU + 0.002 }))
      .on('mousemove', (e) => tip(e, `The Witness (Pluto) ${w.state.toLowerCase()}: ${w.r.toFixed(1)} AU from the Sun around ${P.fmtUT(t0).replace(/^\d+ /, '').replace(/,.*$/, '')}${w.state === 'Within' ? ', inside Neptune’s orbit' : ''}`)).on('mouseleave', () => tip(null));
  }
  current = current ?? stateAt(rd + 0.5);
  const shelf = Math.ceil(d.year / 3);
  const volume = ((d.year - 1) % 3) + 1;
  svg.select('.moon-hub-people').attr('y', 100);
  svg.append('text').attr('class', 'moon-hub-people').attr('y', 118).attr('text-anchor', 'middle').text(`Witness ${current.state.toLowerCase()} · volume ${volume} of shelf ${shelf}`);
  return [['The Witness', `the outer ring: Pluto’s distance from the Sun through this Neptune year — far, near, or within (inside Neptune’s own orbit, last 1979–1999). Pluto goes round twice for every three Neptune orbits (the 3 : 2 resonance), so the Archivists shelve their volumes (Neptune years) in threes; Pluto from JPL small-body elements, fitted 1900–2100`]];
}

/** The Science view's "why" section and a table of facts. */
export function drawMoonWhy(extra, cal, d) {
  const m = P.moonById(cal.moon);
  extra.selectAll('*').remove();
  const section = extra.append('section').attr('class', 'planet-why');
  section.append('h3').text(`Why ${cal.name}’s calendar works the way it does`);
  section.append('p').text(WHY[cal.moon]);
  section.append('p').text(`So the calendar has two clocks. The moon’s own day sets daily life: ${m.planetName} full at midnight and dark at noon, with an eclipse around noon in the eclipse seasons. ${m.planet === 'earth' ? 'Earth’s year sets the seasons, though on the Moon they are tiny, because its axis is tilted only 1.5°.' : cal.moon === 'triton' ? 'Its seasons are its own: Triton’s orbit is tipped well away from Neptune’s equator and slowly swings round every 688 years, so the Sun over Triton follows both that swing and Neptune’s 165-year orbit, and some seasons last for centuries. The outer ring shows Neptune’s year for reference.' : `${m.planetName}’s year sets the seasons, because ${cal.name} orbits around ${m.planetName}’s equator and is tilted just as ${m.planetName} is.`}`);
  const S = d.dayLength;
  const rows = [
    ['Distance from ' + m.planetName, `${m.a.toLocaleString('en-US')} km`],
    ['One orbit (sidereal)', `${m.Psid.toFixed(3)} Earth days${m.i > 90 ? ', backwards' : ''}`],
    ['Day, sunrise to sunrise', S < 2 ? `${(S * 24).toFixed(1)} Earth hours` : `${S.toFixed(2)} Earth days`],
    [`${m.planetName} in the sky`, `${d.planetSize.toFixed(1)}° across (our Moon looks 0.5°)`],
    ['Size', `${Math.round(m.radius * 2).toLocaleString('en-US')} km across (our Moon: 3,475 km)`],
    ['Gravity', `${m.gravity} m/s² (${Math.round((m.gravity / 9.81) * 100)}% of Earth’s)`],
    ['Surface temperature', m.temp],
    ['Sunlight', m.planet === 'earth' ? 'the same as Earth’s' : `${(100 / (d.sunDistance * d.sunDistance)).toFixed(1)}% of Earth’s`],
  ];
  const table = section.append('table').attr('class', 'why-table');
  table.append('tbody').selectAll('tr').data(rows).join('tr').each(function row([k, v]) {
    const tr = d3.select(this);
    tr.append('th').attr('scope', 'row').text(k);
    tr.append('td').text(v);
  });
  section.append('p').attr('class', 'why-caption').text('Orbits from JPL’s planetary satellite mean elements (epoch 2000), carried round at each moon’s sidereal period; sizes, gravity and temperatures rounded from NASA fact sheets.');
}

/** Side-panel facts for a moon. */
export function moonFacts(cal, d, rd) {
  const m = P.moonById(cal.moon);
  const S = d.dayLength;
  return [
    ['Earth time', P.fmtUT(rd + 0.5)],
    ['Local time', `${hhmm(d.localTime)} where ${m.planetName} stands overhead`],
    [m.planetName, `${Math.round(d.planetLit * 100)}% lit, ${d.waxing ? 'growing' : 'shrinking'}${d.eclipsed ? ' · eclipse now' : ''}`],
    ['Day length', S < 2 ? `${(S * 24).toFixed(2)} Earth hours` : `${S.toFixed(2)} Earth days`],
    ...(m.planet === 'earth' ? [] : [cal.moon === 'triton' ? ['Season', (() => { const l = P.tritonSubsolarLatitude(rd + 0.5); return `the Sun ${Math.abs(l).toFixed(1)}° ${l >= 0 ? 'north' : 'south'} over Triton (its own seasons)`; })()] : ['Season', `Lₛ ${d.ls.toFixed(1)}° · Sun ${Math.abs(d.sunLatitude).toFixed(1)}° ${d.sunLatitude >= 0 ? 'north' : 'south'}`], ['Distance from sun', `${d.sunDistance.toFixed(2)} AU`]]),
    ['Orbit model', 'JPL mean elements (2000), sidereal periods'],
  ];
}

/**
 * The whole moon view: the lens bar (Science and the moon's peoples), the
 * face (with the people's date in a people's lens), the legend, and below it
 * either the Science "why" section or the people's own sections. Returns the date.
 */
export function renderMoonView(container, rd, cal, { tooltip, onLensChange }) {
  container.selectAll('.planetary').remove();
  const { d, legend } = renderMoon(container, rd, cal, { tooltip });
  const wrap = container.select('.planetary');
  moonLensBar(wrap, cal.moon, () => onLensChange?.());
  const lens = effectiveLens(cal.moon);
  const m = P.moonById(cal.moon);
  let items = legend;
  if (lens !== 'science') {
    const people = moonPeopleName(cal.moon, lens);
    const line = moonPeopleLine(cal, d, rd);
    if (line) {
      const svg = wrap.select('svg.moon-face');
      svg.select('.moon-hub-note').attr('y', 82);
      svg.append('text').attr('class', 'moon-hub-people').attr('y', 104).attr('text-anchor', 'middle').text(line);
    }
    items = [
      [people, `${line ? `their date, under the time: ${line}. ` : ''}The calendar card beside the face shows ${people}’s own weeks and days`],
      ['Dial and centre', `the ${cal.name} day as ${people} live it: ${m.planetName} full overhead at midnight and dark at noon`],
    ];
  }
  const list = wrap.append('dl').attr('class', 'planet-legend');
  list.selectAll('div').data(items).join((e) => { const r = e.append('div'); r.append('dt'); r.append('dd'); return r; })
    .call((r) => { r.select('dt').text((x) => x[0]); r.select('dd').text((x) => x[1]); });
  if (cal.moon === 'triton' && lens === 'settlers') items.splice(1, 0, ...drawWitness(wrap.select('svg.moon-face'), cal, d, rd, tooltip));
  const extra = wrap.append('div').attr('class', 'planet-extras');
  if (lens === 'science') {
    drawMoonWhy(extra, cal, d);
    wrap.append('p').attr('class', 'caption').text(`${cal.name}: ${cal.design}`);
  } else drawMoonPeople(extra, cal, d, rd);
  return d;
}
