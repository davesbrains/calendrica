// Two diagrams of the sky on a given day:
// 1. A heliocentric map of the solar system (orbits on a logarithmic scale,
//    the vernal equinox ♈ to the right, longitudes increasing counterclockwise
//    as seen from the north ecliptic pole).
// 2. The geocentric ecliptic: sun, moon, and planets placed at their ecliptic
//    longitudes, measured in the 12 tropical signs of 30° (the frame used for
//    solar longitude since antiquity; the constellations have drifted from
//    the signs through precession).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { astronomy as A } from '../src/index.js';

const mod = (x, y) => x - y * Math.floor(x / y);
const TEXT = '︎'; // text presentation for symbol characters

export const BODIES = Object.freeze({
  sun: { name: 'Sun', symbol: `☉${TEXT}` },
  moon: { name: 'Moon', symbol: `☽${TEXT}` },
  mercury: { name: 'Mercury', symbol: `☿${TEXT}` },
  venus: { name: 'Venus', symbol: `♀${TEXT}` },
  earth: { name: 'Earth', symbol: `♁${TEXT}` },
  mars: { name: 'Mars', symbol: `♂${TEXT}` },
  jupiter: { name: 'Jupiter', symbol: `♃${TEXT}` },
  saturn: { name: 'Saturn', symbol: `♄${TEXT}` },
});

export const SIGNS = Object.freeze([
  ['Aries', '♈'], ['Taurus', '♉'], ['Gemini', '♊'], ['Cancer', '♋'], ['Leo', '♌'], ['Virgo', '♍'],
  ['Libra', '♎'], ['Scorpio', '♏'], ['Sagittarius', '♐'], ['Capricorn', '♑'], ['Aquarius', '♒'], ['Pisces', '♓'],
].map(([name, glyph]) => Object.freeze({ name, glyph: glyph + TEXT })));

/** Ecliptic longitude λ to SVG coordinates at radius r: 0° to the right, counterclockwise. */
const polar = (lambda, r) => [r * Math.cos((lambda * Math.PI) / 180), -r * Math.sin((lambda * Math.PI) / 180)];

/** Everything the two diagrams and the conjunction list need, at moment t (U.T.). */
export function skySnapshot(t) {
  const planets = A.PLANETS.map((p) => ({ ...A.planetView(p, t), helio: A.heliocentricView(p, t) }));
  const earth = A.heliocentricView('earth', t);
  const sun = A.solarLongitude(t);
  const moon = A.lunarLongitude(t);
  const geo = [
    { id: 'sun', longitude: sun },
    { id: 'moon', longitude: moon, phase: A.lunarPhase(t) },
    ...planets.map((v) => ({ id: v.planet, longitude: v.longitude, retrograde: v.retrograde, sky: v.sky, elongation: v.elongation })),
  ];
  // Close approaches between bodies along the ecliptic (within 6°), the
  // astronomical sense of “conjunction”.
  const conjunctions = [];
  for (let i = 0; i < geo.length; i += 1) {
    for (let j = i + 1; j < geo.length; j += 1) {
      const gap = Math.abs(mod(geo[i].longitude - geo[j].longitude + 180, 360) - 180);
      if (gap <= 6) conjunctions.push({ a: geo[i].id, b: geo[j].id, gap });
    }
  }
  conjunctions.sort((x, y) => x.gap - y.gap);
  return { planets, earth, sun, moon, geo, conjunctions };
}

// ---------------------------------------------------------------------------
// Heliocentric map

const MAP_R = 150;
const AU_MIN = 0.25;
const AU_MAX = 10.5;
/** Logarithmic radius so Mercury and Saturn both fit. */
const radiusOf = (au) => 18 + (MAP_R - 18) * (Math.log(au / AU_MIN) / Math.log(AU_MAX / AU_MIN));

function drawMap(svg, snap, tip) {
  svg.attr('viewBox', `${-MAP_R - 22} ${-MAP_R - 22} ${2 * MAP_R + 44} ${2 * MAP_R + 44}`);
  const orbits = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'];
  svg.selectAll('circle.orbit').data(orbits).join('circle').attr('class', 'orbit').attr('r', (p) => radiusOf(A.ORBIT_RADII[p]));
  // The direction of the vernal equinox.
  svg.selectAll('g.equinox').data([0]).join((e) => {
    const g = e.append('g').attr('class', 'equinox');
    g.append('line').attr('x1', 10).attr('x2', MAP_R + 8).attr('y1', 0).attr('y2', 0);
    g.append('text').attr('x', MAP_R + 14).attr('dy', '0.35em').text(SIGNS[0].glyph);
    return g;
  });
  svg.selectAll('text.sun-mark').data([0]).join('text').attr('class', 'sun-mark body-glyph').attr('dy', '0.35em').text(BODIES.sun.symbol);

  const bodies = [
    ...snap.planets.map((v) => ({ id: v.planet, lambda: v.helio.longitude, r: radiusOf(v.helio.distance), info: `${BODIES[v.planet].name} · ${v.helio.distance.toFixed(2)} AU from the sun · heliocentric longitude ${v.helio.longitude.toFixed(1)}°` })),
    { id: 'earth', lambda: snap.earth.longitude, r: radiusOf(snap.earth.distance), info: `Earth · ${snap.earth.distance.toFixed(3)} AU from the sun` },
  ];
  const g = svg.selectAll('g.body').data(bodies, (b) => b.id).join((e) => {
    const s = e.append('g').attr('class', (b) => `body body-${b.id}`);
    s.append('circle').attr('r', 4.5);
    s.append('text').attr('class', 'body-glyph').attr('dy', '-0.75em');
    return s;
  });
  g.transition().duration(500).attr('transform', (b) => `translate(${polar(b.lambda, b.r).join(',')})`);
  g.select('text').text((b) => BODIES[b.id].symbol);
  g.on('mousemove', (event, b) => tip(event, b.info)).on('mouseleave', () => tip(null));

  // The moon beside Earth, not to scale, in the direction of its geocentric longitude.
  const [ex, ey] = polar(snap.earth.longitude, radiusOf(snap.earth.distance));
  const [mx, my] = polar(snap.moon, 10);
  svg.selectAll('circle.moon-mark').data([0]).join('circle').attr('class', 'moon-mark').attr('r', 2.2)
    .transition().duration(500).attr('cx', ex + mx).attr('cy', ey + my);
}

// ---------------------------------------------------------------------------
// Geocentric ecliptic ring

const RING = { outer: 150, inner: 122, track0: 112, step: 12 };

function drawRing(svg, snap, tip) {
  svg.attr('viewBox', `${-RING.outer - 12} ${-RING.outer - 12} ${2 * RING.outer + 24} ${2 * RING.outer + 24}`);
  const arc = d3.arc().innerRadius(RING.inner).outerRadius(RING.outer);
  // d3.arc measures clockwise from 12 o'clock; ecliptic λ is counterclockwise from 3 o'clock.
  const toArc = (lambda) => ((90 - lambda) * Math.PI) / 180;
  svg.selectAll('path.sign').data(SIGNS).join('path')
    .attr('class', (_, i) => `sign${i % 2 ? ' odd' : ''}`)
    .attr('d', (_, i) => arc({ startAngle: toArc(i * 30 + 30), endAngle: toArc(i * 30) }))
    .on('mousemove', (event, s) => tip(event, `${s.name} · tropical sign, ecliptic longitude ${SIGNS.indexOf(s) * 30}°–${SIGNS.indexOf(s) * 30 + 30}°`))
    .on('mouseleave', () => tip(null));
  svg.selectAll('text.sign-glyph').data(SIGNS).join('text').attr('class', 'sign-glyph').attr('dy', '0.35em')
    .each(function (_, i) {
      const [x, y] = polar(i * 30 + 15, (RING.inner + RING.outer) / 2);
      d3.select(this).attr('x', x).attr('y', y);
    })
    .text((s) => s.glyph);
  svg.selectAll('circle.ring-inner').data([0]).join('circle').attr('class', 'ring-inner').attr('r', RING.inner);
  svg.selectAll('text.earth-mark').data([0]).join('text').attr('class', 'earth-mark body-glyph').attr('dy', '0.35em').text(BODIES.earth.symbol);

  // Each body on its own track so neighbours never overlap.
  const order = ['moon', 'mercury', 'venus', 'sun', 'mars', 'jupiter', 'saturn'];
  const placed = snap.geo.map((b) => ({ ...b, r: RING.track0 - order.indexOf(b.id) * RING.step }));
  svg.selectAll('line.ray').data(placed, (b) => b.id).join('line').attr('class', (b) => `ray ray-${b.id}`)
    .attr('x1', 0).attr('y1', 0)
    .transition().duration(500)
    .attr('x2', (b) => polar(b.longitude, b.r)[0]).attr('y2', (b) => polar(b.longitude, b.r)[1]);
  const g = svg.selectAll('g.geo').data(placed, (b) => b.id).join((e) => {
    const s = e.append('g').attr('class', (b) => `geo geo-${b.id}`);
    s.append('circle').attr('r', 8.5);
    s.append('text').attr('class', 'body-glyph').attr('dy', '0.36em');
    s.append('text').attr('class', 'retro').attr('dx', 9).attr('dy', '-0.45em');
    return s;
  });
  g.transition().duration(500).attr('transform', (b) => `translate(${polar(b.longitude, b.r).join(',')})`);
  g.select('.body-glyph').text((b) => BODIES[b.id].symbol);
  g.select('.retro').text((b) => (b.retrograde ? '℞' : ''));
  g.on('mousemove', (event, b) => {
    const sign = SIGNS[Math.floor(b.longitude / 30)];
    const within = (b.longitude % 30).toFixed(1);
    const extra = b.id === 'moon' ? ` · phase ${b.phase.toFixed(0)}°`
      : b.id === 'sun' ? '' : ` · ${b.elongation.toFixed(0)}° from the sun · ${b.sky}${b.retrograde ? ' · retrograde (℞)' : ''}`;
    tip(event, `${BODIES[b.id].name} · ${b.longitude.toFixed(1)}° (${within}° ${sign.name})${extra}`);
  }).on('mouseleave', () => tip(null));
}

/** Draw both diagrams into `container` and list conjunctions. */
export function renderSkyChart(container, t, { tooltip }) {
  const tip = (event, text) => tooltip?.(event, text);
  const snap = skySnapshot(t);
  const wrap = container.selectAll('.sky-charts').data([0]).join((e) => {
    const w = e.append('div').attr('class', 'sky-charts');
    const left = w.append('figure').attr('class', 'sky-chart');
    left.append('svg').attr('class', 'helio-map').attr('role', 'img').attr('aria-label', 'Solar system seen from above');
    left.append('figcaption').text(`Solar system from above (distances on a log scale; ${SIGNS[0].glyph} marks the vernal equinox)`);
    const right = w.append('figure').attr('class', 'sky-chart');
    right.append('svg').attr('class', 'geo-ring').attr('role', 'img').attr('aria-label', 'Sun, moon, and planets along the ecliptic');
    right.append('figcaption').text('Along the ecliptic from Earth (tropical signs of 30°; ℞ = retrograde; hover for details)');
    return w;
  });
  drawMap(wrap.select('.helio-map'), snap, tip);
  drawRing(wrap.select('.geo-ring'), snap, tip);

  const text = snap.conjunctions.length
    ? `Close together in the sky: ${snap.conjunctions.map((c) => `${BODIES[c.a].name}–${BODIES[c.b].name} ${c.gap.toFixed(1)}°`).join(', ')}`
    : 'No two bodies within 6° of each other along the ecliptic.';
  container.selectAll('p.conjunctions').data([0]).join('p').attr('class', 'conjunctions').text(text);
  return snap;
}
