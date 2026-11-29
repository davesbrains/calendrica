// Calendar faces for the eight planetary calendars (markdowns/Planetary_Calendars_Transcription.md).
// Two editions: in English (script 'latin'), and in the planet's Star Wars
// script with English beneath, plus the Galactic Standard overlay (cal.galactic).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { planetary as P, gregorianFromFixed, fixedFromGregorian } from '../src/index.js';

const rdOf = ([year, month, day]) => fixedFromGregorian({ year, month, day }) + 0.5;

/** SVG text wrapped to about `chars` characters a line. */
function wrapped(svg, text, { x, y, chars = 90, cls = 'axis-label', anchor = 'start', lh = 15 }) {
  const words = String(text).split(' ');
  const lines = [''];
  for (const w of words) {
    if ((lines[lines.length - 1] + ' ' + w).trim().length > chars) lines.push(w);
    else lines[lines.length - 1] = `${lines[lines.length - 1]} ${w}`.trim();
  }
  const el = svg.append('text').attr('class', cls).attr('x', x).attr('y', y).attr('text-anchor', anchor);
  lines.forEach((l, i) => el.append('tspan').attr('x', x).attr('dy', i ? lh : 0).text(l));
  return lines.length;
}
import { scriptText, scriptOnArc, scriptsReady } from './script.js';
import { moonPath } from './tithi.js';
import { drawWhy, drawLore } from './planet-notes.js';
import { drawStory } from './planet-stories.js';
import { getLens, lensNames, lensBar } from './planet-lens.js';

const TAU = Math.PI * 2;
const at = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (hours) => { const m = Math.floor(hours * 60); return `${pad2(Math.floor(m / 60) % 24)}:${pad2(m % 60)}`; };

/** Shared astronomical symbols across planets: sun, dawn, reference meridian. */
function sunSymbol(g, x, y, r = 9) {
  const s = g.append('g').attr('class', 'sym-sun').attr('transform', `translate(${x},${y})`);
  s.append('circle').attr('r', r);
  s.append('circle').attr('r', r * 0.28).attr('class', 'sym-sun-dot');
  return s;
}
function dawnSymbol(g, x, y, r = 8) {
  const s = g.append('g').attr('class', 'sym-dawn').attr('transform', `translate(${x},${y})`);
  s.append('path').attr('d', `M${-r},0 A${r},${r} 0 0 1 ${r},0 Z`);
  s.append('line').attr('x1', -r * 1.5).attr('x2', r * 1.5);
  return s;
}
function meridianSymbol(g, x, y, r = 8) {
  const s = g.append('g').attr('class', 'sym-meridian').attr('transform', `translate(${x},${y})`);
  s.append('line').attr('y1', -r).attr('y2', r);
  s.append('path').attr('d', `M${-r * 0.6},${-r * 0.3} L0,${-r} L${r * 0.6},${-r * 0.3}`);
  return s;
}

const face = (container, cls) => {
  container.selectAll('*').remove();
  const svg = container.append('svg').attr('class', `planet-face ${cls}`).attr('viewBox', '-340 -340 680 680').attr('role', 'img');
  return svg;
};

// ---------------------------------------------------------------------------
// Mercury: two concentric orbit rings make one solar cycle.

function drawMercury(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  const lens = getLens();
  const N = lensNames('mercury', lens);
  const SCI = lensNames('mercury', 'science');
  const story = lens !== 'science';
  // A label in the current lens, with the science name as a caption when they differ.
  const label = (name, sci, opts, ringLabel = false) => {
    const same = !story || name.s === sci.s;
    if (cal.script !== 'latin') {
      const el = scriptText(svg, name.s, { ...opts, en: same ? name.en : `${name.en} · ${sci.en}` });
      return ringLabel ? el.classed('ring-halo', true) : el;
    }
    const el = scriptText(svg, name.s, { ...opts, en: name.en });
    if (ringLabel) el.classed('ring-halo', true);
    if (!same) {
      svg.append('text').attr('class', `lens-caption${ringLabel ? ' on-ring' : ''}`).attr('x', opts.x).attr('y', opts.y + opts.h * 1.3 + 8)
        .attr('text-anchor', opts.anchor ?? 'middle').text(sci.en);
    }
    return el;
  };
  const rings = [{ ring: 1, r: 255 }, { ring: 2, r: 185 }];
  const days = 88;
  const arc = d3.arc();
  const cycle = P.solarDayLength('mercury');
  const dayAt = (g) => d.cycleStart + ((g + 0.5) / (2 * days)) * cycle; // g: day of the 176-day cycle, 0–175
  // Surface heat at the reference meridian for each day of the cycle.
  const heat = d3.range(2 * days).map((g) => {
    const t = dayAt(g);
    const alt = P.mercurySunAltitude(t, 0);
    const temp = P.mercuryTemperature(alt, P.sunFromPlanet('mercury', t).distance);
    return { t, alt, temp, level: Math.max(0, Math.min(1, (temp + 180) / 610)) };
  });
  // The heat pulse as the Underfrost feel it: smoothed and delayed as it soaks into the rock (a story value).
  const lag = N.lag ?? 0;
  const pulse = heat.map((_, g) => d3.mean(d3.range(-12, 13), (j) => heat[(((g - lag + j) % 176) + 176) % 176].level));
  const pMax = d3.max(pulse);
  const band = (r, k, inner, outer) => arc({ innerRadius: r + inner, outerRadius: r + outer, startAngle: (k / days) * TAU, endAngle: ((k + 1) / days) * TAU });
  const apsides = [];
  for (const R of rings) {
    svg.append('path').attr('class', 'merc-base').attr('d', arc({ innerRadius: R.r - 22, outerRadius: R.r + 22, startAngle: 0, endAngle: TAU }));
    for (let k = 0; k < days; k += 1) {
      const g = (R.ring - 1) * days + k;
      const h = heat[g];
      const split = lens === 'indigenous';
      svg.append('path').attr('class', `merc-heat${h.alt > 0 ? '' : ' night'}`)
        .style('fill', h.alt > 0 ? `color-mix(in srgb, var(--merc-hot) ${Math.round(h.level * 100)}%, var(--merc-cool))` : null)
        .attr('d', band(R.r, k, split ? -6 : -22, 22))
        .on('mousemove', (e) => tip(e, `${N.rings[R.ring - 1].en}, day ${k + 1}: ${P.fmtUT(h.t)} · sun ${h.alt > 0 ? `${Math.round(h.alt)}° high` : 'below the horizon'} · about ${Math.round(h.temp)} °C at the reference meridian`))
        .on('mouseleave', () => tip(null));
      if (split) {
        const level = pulse[g] / pMax;
        svg.append('path').attr('class', 'merc-pulse')
          .style('fill', `color-mix(in srgb, var(--merc-hot) ${Math.round(level * 85)}%, var(--merc-night))`)
          .attr('d', band(R.r, k, -22, -7))
          .on('mousemove', (e) => tip(e, `The heat pulse in the crater ice, ${N.rings[R.ring - 1].en} day ${k + 1}: ${Math.round(level * 100)}% of its peak. The surface heat arrives about ${lag} days late and blurred.`))
          .on('mouseleave', () => tip(null));
      }
    }
    // Perihelion and aphelion fall once in each orbit ring.
    let peri = null;
    let aph = null;
    for (let q = 0; q <= days * 4; q += 1) {
      const t = d.cycleStart + (((R.ring - 1) * days + q / 4) / (2 * days)) * cycle;
      const r = P.sunFromPlanet('mercury', t).distance;
      if (!peri || r < peri.r) peri = { g: (R.ring - 1) * days + q / 4, r, t, kind: 'peri' };
      if (!aph || r > aph.r) aph = { g: (R.ring - 1) * days + q / 4, r, t, kind: 'aph' };
    }
    apsides.push(peri, aph);
    for (const m of [peri, aph]) {
      const a = ((m.g % days) / days) * 360;
      const [x1, y1] = at(a, R.r - 22);
      const [x2, y2] = at(a, R.r + 22);
      svg.append('line').attr('class', `merc-apsis ${m.kind === 'peri' ? 'perihelion' : 'aphelion'}`).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2)
        .on('mousemove', (e) => tip(e, `${m.kind === 'peri' ? 'Perihelion' : 'Aphelion'} ${P.fmtUT(m.t)}: ${m.r.toFixed(3)} AU, sunlight ${Math.round((1 / m.r) ** 2 * 100)}% of Earth’s`))
        .on('mouseleave', () => tip(null));
    }
    for (let k = 0; k < days; k += 1) {
      const [x1, y1] = at((k / days) * 360, R.r - 22);
      const [x2, y2] = at((k / days) * 360, R.r - (k % 11 === 0 ? 8 : 15));
      svg.append('line').attr('class', 'tick').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    }
    label(N.rings[R.ring - 1], SCI.rings[R.ring - 1], { ...S, h: 13, x: 0, y: -R.r - (story && cal.script === 'latin' ? 15 : 9), anchor: 'middle', ink: 'white' }, true);
  }
  // Dawn, noon, dusk, midnight at the quarter points.
  const marks = [[0, 'MIDNIGHT', 1], [180, 'DAWN', 1], [0, 'NOON', 2], [180, 'DUSK', 2]];
  for (const [ang, key, ring] of marks) {
    const r = rings[ring - 1].r;
    const [x, y] = at(ang, ring === 1 && ang === 0 ? r + 44 : r + (ang === 180 ? (story && ring === 2 && cal.script === 'latin' ? 36 : 40) : -44));
    if (key === 'DAWN' || key === 'DUSK') dawnSymbol(svg, ...at(ang, r), 7);
    label(N.marks[key], SCI.marks[key], { ...S, h: 12, x, y: y - 6 - (story && cal.script === 'latin' && !(ring === 1 && ang === 0) ? 4 : 0) - (story && ring === 1 && ang === 0 && cal.script === 'latin' ? 8 : 0) });
  }
  meridianSymbol(svg, 0, -300, 9);
  // Where we are.
  const ringR = rings[d.ring - 1].r;
  const ang = ((d.day - 0.5) / days) * 360;
  const [mx, my] = at(ang, ringR);
  svg.append('line').attr('class', 'hand').attr('x1', 0).attr('y1', 0).attr('x2', mx).attr('y2', my);
  sunSymbol(svg, mx, my, 11).on('mousemove', (e) => tip(e, `${cal.format(d)} · local time ${hhmm(d.hour)} at the reference meridian`)).on('mouseleave', () => tip(null));
  svg.append('circle').attr('class', 'hub').attr('r', 120);
  // Apsis labels; in the Underfrost lens they move to where the heat arrives, weeks later.
  const tall = cal.script !== 'latin';
  for (const m of apsides) {
    const g = lens === 'indigenous' ? (m.g + lag) % 176 : m.g;
    const ring = g < days ? 1 : 2;
    const R = rings[ring - 1];
    const a = ((g % days) / days) * 360;
    const out = ring === 1 ? R.r + (tall ? 52 : 40) : R.r - (tall ? 42 : 46);
    const [ax, ly] = at(a, out);
    const lx = Math.max(-262, Math.min(262, ax));
    const name = m.kind === 'peri' ? N.peri : N.aph;
    const sci = m.kind === 'peri' ? SCI.peri : SCI.aph;
    if (story) {
      // A holiday mark on the ring, with who keeps it.
      const [hx, hy] = at(a, lens === 'indigenous' ? R.r - 22 : R.r + 22);
      svg.append('path').attr('class', `lens-holiday ${lens}`).attr('d', d3.symbol(d3.symbolDiamond, 70)()).attr('transform', `translate(${hx},${hy})`)
        .on('mousemove', (e) => tip(e, `${N.holidays[m.kind]} — kept by ${N.people}`)).on('mouseleave', () => tip(null));
    }
    const el = label(name, lens === 'indigenous' ? { s: '', en: `${sci.en} +${lag} d` } : sci, { ...S, h: 10, x: lx, y: ly - (tall ? 10 : 6) - (story && !tall ? 5 : 0) });
    if (!tall) el.classed('label-halo', true);
    else svg.selectAll('text.script-en').filter((_, i, all) => i === all.length - 1).classed('label-halo', true);
  }
  if (story) {
    emblem(svg, lens, 0, -92);
    scriptText(svg, `${N.cycle.s} ${d.cycle}`, { ...S, h: 11, x: 0, y: -74, en: `${N.cycle.en} ${d.cycle}` });
  }
  scriptText(svg, `${d.cycle} ${d.ring} ${pad2(d.day)}`, { ...S, h: 30, x: 0, y: -40 });
  scriptText(svg, hhmm(d.hour).replace(':', ' : '), { ...S, h: 18, x: 0, y: 6 });
  const part = N.parts[d.part] ?? SCI.parts[d.part];
  scriptText(svg, part.s, { ...S, h: 13, x: 0, y: 40, en: part.en });
  const nowSun = P.sunFromPlanet('mercury', rd + 0.5);
  const nowTemp = P.mercuryTemperature(P.mercurySunAltitude(rd + 0.5, 0), nowSun.distance);
  svg.append('text').attr('class', 'merc-hub-fact').attr('y', 82).attr('text-anchor', 'middle')
    .text(`${Math.round(nowTemp)} °C · sun ${(1 / nowSun.distance).toFixed(1)}× wider than from Earth`);
  drawMercurySun(extra, d, cal, tip, rd);
  drawMercuryResonance(extra, cal);
  const legend = [
    ['ORBIT 1 / ORBIT 2', 'first orbit (midnight → noon) and second orbit (noon → midnight) of the 176-day solar cycle'],
    ['MIDNIGHT · DAWN · NOON · DUSK', 'the four marks of local solar time at the reference meridian'],
    ['Heat ring', 'each day shaded by the surface temperature at the reference meridian: dark is night (about −180 °C), silver the perihelion noon (about 430 °C); hover for each day'],
    ['PERIHELION · APHELION', 'closest to and farthest from the sun, once in each orbit; at the reference meridian (a “hot pole”) perihelion comes at noon every other orbit'],
    [`${d.cycle} ${d.ring} ${pad2(d.day)}`, `solar cycle ${d.cycle}, orbit ${d.ring}, habitat day ${d.day}`],
  ];
  if (story) {
    legend.unshift(
      [`${N.rings[0].en} / ${N.rings[1].en}`, `as ${N.people} name the two orbits: ${N.ringNotes.join('; ')}`],
      [`${N.cycle.en} ${d.cycle}`, N.cycleNote],
      ['◆', `holidays of ${N.people}; hover for each`],
    );
    if (lens === 'indigenous') legend.unshift(['Inner band', `the heat pulse in the crater ice: the surface heat, smoothed and delayed about ${lag} days (a story value)`]);
  }
  return legend;
}

/** A small line emblem for the people of the current lens. */
function emblem(svg, lens, x, y) {
  const g = svg.append('g').attr('class', `emblem ${lens}`).attr('transform', `translate(${x},${y})`);
  if (lens === 'settlers') {
    // A rail habitat: a domed car on a curved rail.
    g.append('path').attr('d', 'M-16,2 L-16,-4 Q-16,-7 -13,-7 L13,-7 Q16,-7 16,-4 L16,2 Z');
    g.append('path').attr('d', 'M-8,-7 A8,7 0 0 1 8,-7');
    g.append('circle').attr('cx', -9).attr('cy', 5).attr('r', 3);
    g.append('circle').attr('cx', 9).attr('cy', 5).attr('r', 3);
    g.append('path').attr('class', 'rail').attr('d', 'M-24,10 Q0,6 24,10');
  } else {
    // Frost in the ice: a six-armed crystal.
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      const [ex, ey] = [Math.sin(a) * 11, -Math.cos(a) * 11];
      const [bx, by] = [Math.sin(a) * 6, -Math.cos(a) * 6];
      g.append('line').attr('x2', ex).attr('y2', ey);
      for (const s of [-1, 1]) g.append('line').attr('x1', bx).attr('y1', by).attr('x2', bx + Math.sin(a + s * 0.8) * 4).attr('y2', by - Math.cos(a + s * 0.8) * 4);
    }
  }
}

/** The Sun's path through one Mercury day at a hot pole and at a warm pole, with the double sunrise. */
function drawMercurySun(extra, d, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const W = 680;
  const H = 300;
  const cycle = P.solarDayLength('mercury');
  const svg = extra.append('svg').attr('class', 'planet-extra mercury-sun').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'THE SUN IN THE SKY', { ...S, h: 14, x: W / 2, y: 2 });
  const x = d3.scaleLinear().domain([0, cycle]).range([50, W - 20]);
  const y = d3.scaleLinear().domain([-20, 90]).range([H - 60, 50]);
  svg.append('rect').attr('class', 'sky-ground').attr('x', 50).attr('y', y(0)).attr('width', W - 70).attr('height', y(-20) - y(0));
  svg.append('line').attr('class', 'horizon').attr('x1', 50).attr('x2', W - 20).attr('y1', y(0)).attr('y2', y(0));
  const tracks = [[0, 'sky-sun', 'prime meridian (a hot pole)'], [90, 'sky-phobos', '90° E (a warm pole)']];
  for (const [lon, cls] of tracks) {
    const pts = P.mercurySunTrack(d.cycleStart, lon, 900);
    svg.append('path').attr('class', cls).attr('d', d3.line().defined((p) => p.altitude > -20).x((p) => x(p.t - d.cycleStart)).y((p) => y(Math.max(-20, p.altitude)))(pts));
    // Mark horizon crossings that come in quick succession: the double sunrise or sunset.
    for (let i = 1; i < pts.length; i += 1) {
      if ((pts[i - 1].altitude < 0) !== (pts[i].altitude < 0)) {
        const near = pts.some((q, j) => j !== i && Math.abs(q.t - pts[i].t) < 12 && (pts[j - 1]?.altitude < 0) !== (q.altitude < 0));
        if (near) svg.append('circle').attr('class', 'double-sunrise').attr('cx', x(pts[i].t - d.cycleStart)).attr('cy', y(0)).attr('r', 4)
          .on('mousemove', (e) => tip(e, 'Near perihelion Mercury’s orbital motion outpaces its spin: the Sun stops, backs up and rises (or sets) a second time.')).on('mouseleave', () => tip(null));
      }
    }
  }
  const now = rd + 0.5 - d.cycleStart;
  svg.append('line').attr('class', 'sky-now').attr('x1', x(now)).attr('x2', x(now)).attr('y1', y(90)).attr('y2', y(-20));
  for (let k = 0; k <= 175; k += 25) svg.append('text').attr('class', 'axis-label').attr('x', x(k)).attr('y', H - 44).attr('text-anchor', 'middle').text(`${k}`);
  wrapped(svg, 'Earth days into this 176-day Mercury day. Grey: the prime meridian (a hot pole); blue: 90° E (a warm pole); dots: double sunrise or sunset.', { x: W / 2, y: H - 28, chars: 100, anchor: 'middle' });
  const alt = P.mercurySunAltitude(rd + 0.5, 0);
  const temp = P.mercuryTemperature(alt, P.sunFromPlanet('mercury', rd + 0.5).distance);
  svg.attr('viewBox', `0 0 ${W} ${H + 40}`);
  wrapped(svg, `At the prime meridian now: about ${Math.round(temp)} °C. The terminator crawls at ${P.MERCURY_TERMINATOR_SPEED.toFixed(1)} km/h — you could walk ahead of the sunset.`, { x: W / 2, y: H + 2, chars: 80, cls: 'extra-value', anchor: 'middle', lh: 17 });
}

/**
 * The 3 : 2 spin–orbit resonance: Mercury at eight points in each of two
 * orbits (Kepler’s equation, e = 0.2056), with the reference meridian drawn
 * as a spoke. It faces the sun at the first perihelion and away at the second.
 */
function drawMercuryResonance(extra, cal) {
  const S = { script: cal.script, style: cal.style };
  const W = 680;
  const H = 420;
  const e = 0.2056;
  const orbit = P.PERIODS.mercury.orbit;
  const spin = P.PERIODS.mercury.rotation;
  const svg = extra.append('svg').attr('class', 'planet-extra mercury-resonance').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'THREE TURNS TWO ORBITS', { ...S, h: 14, x: W / 2, y: 2, en: 'Three turns, two orbits: the 3 : 2 lock' });
  const a = 105;
  const b = a * Math.sqrt(1 - e * e);
  const kepler = (t) => {
    const M = (TAU * t) / orbit;
    let E = M;
    for (let i = 0; i < 8; i += 1) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    return [a * (Math.cos(E) - e), b * Math.sin(E)]; // sun at the origin (focus), perihelion along +x
  };
  [0, 1].forEach((n) => {
    const ox = 170 + n * 340;
    const oy = 160;
    const g = svg.append('g').attr('transform', `translate(${ox},${oy})`);
    g.append('ellipse').attr('class', 'res-orbit').attr('cx', -a * e).attr('cy', 0).attr('rx', a).attr('ry', b);
    sunSymbol(g, 0, 0, 8);
    scriptText(svg, `ORBIT ${n + 1}`, { ...S, h: 12, x: ox - a * e, y: oy + b + 14 });
    for (let k = 0; k < 8; k += 1) {
      const t = n * orbit + (k * orbit) / 8;
      const [x, y] = kepler(t);
      // The meridian’s direction in space: it points at the sun (−x) at the first perihelion.
      const theta = Math.PI + (TAU * t) / spin;
      const toSun = Math.atan2(-y, -x);
      const pg = g.append('g').attr('transform', `translate(${x},${-y})`);
      // Day side toward the sun.
      pg.append('circle').attr('class', 'res-night').attr('r', 9);
      const sa = toSun - Math.PI / 2;
      const p1 = [Math.cos(sa) * 9, -Math.sin(sa) * 9];
      const p2 = [-p1[0], -p1[1]];
      pg.append('path').attr('class', 'res-day').attr('d', `M${p1.join(',')} A9,9 0 0 ${1} ${p2.join(',')} Z`)
        .attr('transform', null);
      const facing = Math.cos(theta - toSun);
      pg.append('line').attr('class', `res-meridian${facing > 0.95 ? ' noon' : facing < -0.95 ? ' midnight' : ''}`)
        .attr('x1', 0).attr('y1', 0).attr('x2', Math.cos(theta) * 16).attr('y2', -Math.sin(theta) * 16);
      if (k === 0) {
        const label = facing > 0 ? 'NOON' : 'MIDNIGHT';
        scriptText(svg, label, { ...S, h: 11, x: ox - a * e, y: oy + b + 40, en: `${label === 'NOON' ? 'Noon' : 'Midnight'} at perihelion` });
      }
    }
  });
  wrapped(svg, 'Mercury turns three times on its axis for every two trips around the sun (positions every 11 days). The spoke is one spot on the equator, its reference meridian. At the first perihelion it points at the sun: noon. One orbit later it has turned one and a half times, and points away: midnight. So a single day lasts two years, and the hot poles are the two longitudes that see noon at perihelion.', { x: W / 2, y: H - 60, chars: 100, anchor: 'middle' });
}

// ---------------------------------------------------------------------------
// Venus: outer orbit dial, inner habitat light cycle, pale lettering on amber.

function drawVenus(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style, ink: 'white' };
  svg.append('circle').attr('class', 'venus-field').attr('r', 330);
  const arc = d3.arc();
  // Outer: the orbit, by solar longitude.
  svg.append('path').attr('class', 'venus-ring').attr('d', arc({ innerRadius: 270, outerRadius: 312, startAngle: 0, endAngle: TAU }));
  for (let k = 0; k < 36; k += 1) {
    const [x1, y1] = at(k * 10, 270);
    const [x2, y2] = at(k * 10, k % 9 === 0 ? 312 : 285);
    svg.append('line').attr('class', 'venus-tick').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  festivalMarks(svg, d, cal, tip, (ls) => at(ls, 320));
  scriptOnArc(svg, 'ORBIT', { ...S, h: 13, r: 291, at: 45 });
  scriptOnArc(svg, `YEAR ${d.year}`, { ...S, h: 13, r: 291, at: 225 });
  const [ox, oy] = at(d.ls, 291);
  svg.append('circle').attr('class', 'venus-mark').attr('cx', ox).attr('cy', oy).attr('r', 9)
    .on('mousemove', (e) => tip(e, `Venus at Ls ${d.ls.toFixed(1)}° · year ${d.year}`)).on('mouseleave', () => tip(null));
  // Inner: the station's light and work cycle, dawn at the top.
  svg.append('path').attr('class', 'venus-light').attr('d', arc({ innerRadius: 170, outerRadius: 230, startAngle: 0, endAngle: Math.PI }));
  svg.append('path').attr('class', 'venus-dark').attr('d', arc({ innerRadius: 170, outerRadius: 230, startAngle: Math.PI, endAngle: TAU }));
  for (let h = 0; h < 24; h += 1) {
    const [x1, y1] = at(h * 15, 170);
    const [x2, y2] = at(h * 15, h % 6 === 0 ? 230 : 182);
    svg.append('line').attr('class', 'venus-tick').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  dawnSymbol(svg, 0, -250, 8).attr('class', 'sym-dawn venus');
  scriptOnArc(svg, 'LIGHT', { ...S, h: 12, r: 200, at: 90 });
  scriptOnArc(svg, 'DARK', { ...S, h: 12, r: 200, at: 270 });
  const [hx, hy] = at((d.hour / 24) * 360, 200);
  svg.append('line').attr('class', 'venus-hand').attr('x1', 0).attr('y1', 0).attr('x2', hx).attr('y2', hy);
  svg.append('circle').attr('class', 'venus-mark').attr('cx', hx).attr('cy', hy).attr('r', 7)
    .on('mousemove', (e) => tip(e, `Station hour ${d.hour.toFixed(1)} of the ${(d.habitat * 24).toFixed(1)}-hour light cycle`)).on('mouseleave', () => tip(null));
  // The Sun rises in the west on Venus (it spins backwards).
  scriptText(svg, 'SUN RISES WEST', { ...S, h: 11, x: 0, y: 238 });
  // The surface's own 117-day day, as a slow hand on the hub's rim.
  const surface = P.localSolarTime('venus', rd + 0.5);
  const [sxh, syh] = at((surface / 24) * 360, 118);
  svg.append('circle').attr('class', 'venus-hub').attr('r', 120);
  svg.append('line').attr('class', 'venus-slow').attr('x1', 0).attr('y1', 0).attr('x2', sxh).attr('y2', syh);
  svg.append('circle').attr('class', 'venus-mark').attr('cx', sxh).attr('cy', syh).attr('r', 4)
    .on('mousemove', (e) => tip(e, `The surface: local time ${hhmm(surface)} at the prime meridian, in a 117-Earth-day day`)).on('mouseleave', () => tip(null));
  scriptText(svg, `${d.year}`, { ...S, h: 32, x: 0, y: -74 });
  scriptText(svg, `${pad2(d.cycle)} ${pad2(Math.floor(d.hour))}`, { ...S, h: 24, x: 0, y: -24 });
  scriptText(svg, d.lit ? 'DAY' : 'NIGHT', { ...S, h: 14, x: 0, y: 26 });
  drawEarthFromVenus(extra, cal, tip, rd);
  return [
    ['ORBIT · YEAR', `outer dial: Venus’s orbit, from its northern spring equinox (Ls ${d.ls.toFixed(0)}° now)`],
    ['LIGHT · DARK', 'inner dial: the light and work cycle of a station drifting with the 4-day cloud tops (≈ 94-hour day)'],
    [`${d.year} · ${pad2(d.cycle)} ${pad2(Math.floor(d.hour))}`, `year ${d.year}, station cycle ${d.cycle}, hour ${Math.floor(d.hour)}`],
  ];
}

/** Earth in Venus's sky: the brightest planet there, full and closest every 584 days. */
function drawEarthFromVenus(extra, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const ev = P.earthFromVenus(rd + 0.5);
  const W = 680;
  const H = 220;
  const svg = extra.append('svg').attr('class', 'planet-extra earth-from-venus').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'EARTH IN THE SKY', { ...S, h: 14, x: W / 2, y: 2 });
  const g = svg.append('g').attr('transform', 'translate(110,120)');
  g.append('circle').attr('class', 'moon-dark').attr('r', 52);
  // moonPath takes a phase angle: illuminated fraction k is the angle acos(1 − 2k).
  g.append('path').attr('class', 'earth-lit').attr('d', moonPath(52, (Math.acos(1 - 2 * ev.illuminated) * 180) / Math.PI));
  const days = Math.round(ev.nextConjunction - (rd + 0.5));
  const since = 583.92 - days;
  const bx = 230;
  const bw = 410;
  svg.append('rect').attr('class', 'syn-track').attr('x', bx).attr('y', 110).attr('width', bw).attr('height', 14).attr('rx', 7);
  svg.append('rect').attr('class', 'syn-fill').attr('x', bx).attr('y', 110).attr('width', bw * Math.max(0, Math.min(1, since / 583.92))).attr('height', 14).attr('rx', 7);
  svg.append('text').attr('class', 'extra-value').attr('x', bx).attr('y', 92).text(`Earth is ${Math.round(ev.illuminated * 100)}% lit and ${ev.distance.toFixed(2)} AU away`);
  svg.append('text').attr('class', 'extra-value').attr('x', bx).attr('y', 150).text(`Full and closest in ${days} days (${P.fmtUT(ev.nextConjunction).replace(/, .*/, '')})`);
  wrapped(svg, 'The 584-day cycle — the same period as the Maya Venus table in the Dresden Codex.', { x: bx, y: 172, chars: 60 });
}

// ---------------------------------------------------------------------------
// Mars: twelve sectors of solar longitude with four seasonal gates.

function gateShape(g, kind, x, y, size) {
  const s = g.append('g').attr('class', 'gate').attr('transform', `translate(${x},${y})`);
  const k = size;
  if (kind === 'open gate') s.append('path').attr('d', `M${-k},${k} V${-k} M${k},${k} V${-k} M${-k},${-k} H${-k * 0.4} M${k},${-k} H${k * 0.4}`);
  else if (kind === 'raised point') s.append('path').attr('d', `M${-k},${k} L0,${-k} L${k},${k}`);
  else if (kind === 'two equal opposing cuts') s.append('path').attr('d', `M${-k},${-k * 0.5} H${-k * 0.15} M${k * 0.15},${k * 0.5} H${k}`);
  else s.append('path').attr('d', `M${-k},${-k * 0.2} V${k} H${k} V${-k * 0.2} M${-k},${-k * 0.2} H${k}`);
  return s;
}

function drawMars(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  svg.attr('viewBox', '-450 -400 900 800');
  const months = cal.months(d.year);
  const arc = d3.arc();
  const R = { outerIn: 232, outerOut: 300, tickIn: 196, tickOut: 228, climateOut: 190, climateMid: 170, climateIn: 150 };
  for (const m of months) {
    const a0 = (m.ls / 360) * TAU;
    const a1 = ((m.ls + 30) / 360) * TAU;
    const current = m.month === d.month;
    svg.append('path').attr('class', `mars-sector${m.gate ? ' gate-sector' : ''}${current ? ' current' : ''}`)
      .attr('d', arc({ innerRadius: R.outerIn, outerRadius: R.outerOut, startAngle: a0, endAngle: a1 }))
      .on('mousemove', (e) => tip(e, `Month ${m.month}: Ls ${m.ls}°–${m.ls + 30}° · ${m.sols} sols · begins ${P.fmtUT(m.crossing)}${m.gate ? ` · gate: ${m.gate.name}` : ''}`))
      .on('mouseleave', () => tip(null));
    scriptOnArc(svg, pad2(m.month), { ...S, h: 16, r: (R.outerIn + R.outerOut) / 2 + 6, at: m.ls + 15 });
    for (let s2 = 0; s2 < m.sols; s2 += 1) {
      const ang = m.ls + (s2 / m.sols) * 30;
      const [x1, y1] = at(ang, R.tickIn);
      const [x2, y2] = at(ang, s2 % 5 === 0 ? R.tickOut : R.tickOut - 10);
      svg.append('line').attr('class', `mars-sol${current && s2 + 1 === d.sol ? ' current' : ''}`).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    }
    if (m.gate) {
      const [gx, gy] = at(m.ls, R.outerOut + 22);
      gateShape(svg, m.gate.marker, gx, gy, 9);
      const [lx, ly] = at(m.ls, R.outerOut + 46);
      const side = m.ls === 90 || m.ls === 270;
      scriptText(svg, m.gate.name.toUpperCase(), { ...S, h: 14, x: lx + (m.ls === 90 ? 40 : m.ls === 270 ? -40 : 0), y: side ? ly - 32 : m.ls === 0 ? ly - 30 : ly - 2 });
      const [x1, y1] = at(m.ls, R.climateIn);
      const [x2, y2] = at(m.ls, R.outerOut + 8);
      svg.append('line').attr('class', 'gate-line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    }
  }
  festivalMarks(svg, d, cal, tip, (ls) => at(ls, R.outerOut + 10));
  // The climate year: two lanes inside the sol ticks.
  for (const c of P.MARS_CLIMATE) {
    const lane = c.id.endsWith('cap') ? [R.climateIn, R.climateMid - 2] : [R.climateMid, R.climateOut];
    const active = d.ls >= c.from && d.ls < c.to;
    svg.append('path').attr('class', `mars-climate climate-${c.id}${active ? ' active' : ''}`)
      .attr('d', arc({ innerRadius: lane[0], outerRadius: lane[1], startAngle: (c.from / 360) * TAU, endAngle: (c.to / 360) * TAU }))
      .on('mousemove', (e) => tip(e, `${c.name} (Ls ${c.from}°–${c.to}°): ${c.note}`)).on('mouseleave', () => tip(null));
  }
  // Perihelion and aphelion.
  for (const [ls, label] of [[P.MARS_PERIHELION_LS, 'PERIHELION'], [P.MARS_APHELION_LS, 'APHELION']]) {
    const [x, y] = at(ls, R.outerOut + 8);
    svg.append('path').attr('class', 'apsis').attr('d', `M${x},${y} l-6,-10 h12 z`).attr('transform', `rotate(${ls} ${x} ${y})`);
    const [lx, ly] = at(ls, R.outerOut + 30);
    scriptText(svg, label, { ...S, h: 11, x: lx, y: ly - 5 });
  }
  const [mx, my] = at(d.ls, R.tickIn - 14);
  svg.append('line').attr('class', 'hand').attr('x1', 0).attr('y1', 0).attr('x2', mx).attr('y2', my);
  sunSymbol(svg, mx, my, 8).on('mousemove', (e) => tip(e, `Ls ${d.ls.toFixed(2)}° · ${hhmm(d.mtc)} MTC`)).on('mouseleave', () => tip(null));
  svg.append('circle').attr('class', 'hub').attr('r', 140);
  scriptText(svg, cal.short(d), { ...S, h: 30, x: 0, y: -62 });
  scriptText(svg, hhmm(d.mtc).replace(':', ' : '), { ...S, h: 16, x: 0, y: -14 });
  const stamp = svg.append('g').attr('class', 'mars-stamp').attr('transform', 'translate(-70,34)');
  gateShape(stamp, d.stamp.gate.marker, 0, 14, 10);
  for (let i = 0; i < d.stamp.afterGate; i += 1) stamp.append('line').attr('class', 'cut').attr('x1', 22 + i * 7).attr('x2', 22 + i * 7).attr('y1', 4).attr('y2', 24);
  for (let i = 0; i < d.stamp.bars; i += 1) stamp.append('rect').attr('x', 44 + i * 9).attr('y', 4).attr('width', 5).attr('height', 20);
  for (let i = 0; i < d.stamp.notches; i += 1) stamp.append('line').attr('class', 'notch').attr('x1', 44 + d.stamp.bars * 9 + i * 7).attr('x2', 44 + d.stamp.bars * 9 + i * 7).attr('y1', 14).attr('y2', 24);
  const active = P.marsClimateAt(d.ls);
  if (active.length) scriptText(svg, active[0].name.toUpperCase(), { ...S, h: 11, x: 0, y: 78 });

  drawMarsSky(extra, d, cal, tip, rd);
  drawEarthMars(extra, cal, tip, rd);
  return [
    [cal.short(d), `year ${d.year} (counted from 1 C.E.; Mars Year ${d.marsYear} in the scientific count from 1955) · month ${d.month} · sol ${d.sol}`],
    ['01 … 12', 'months: 30° sectors of solar longitude (Lₛ); ticks are sols'],
    ['FIRST LIGHT · HIGH SUN · BALANCE · LONG NIGHT', 'the seasonal gates at Lₛ 0°, 90°, 180°, 270° (northern seasons)'],
    ['inner rings', 'the climate year: aphelion cloud belt and dust storm season (outer lane), the polar caps retreating (inner lane)'],
    ['PERIHELION · APHELION', 'closest to and farthest from the Sun: dust storms gather near perihelion'],
  ];
}

/** The sky over Jezero Crater for the current sol: the Sun, and Phobos rising twice in the west. */
function drawMarsSky(extra, d, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const sol = P.solarDayLength('mars');
  const t0 = P.marsLocalSolStart(rd + 0.5);
  const track = P.marsSkyTrack(t0, sol);
  const W = 680;
  const H = 230;
  const svg = extra.append('svg').attr('class', 'planet-extra mars-sky').attr('viewBox', `0 0 ${W} ${H}`);
  const x = d3.scaleLinear().domain([0, 24]).range([50, W - 20]);
  const y = d3.scaleLinear().domain([-30, 90]).range([H - 40, 40]);
  scriptText(svg, 'SKY OVER JEZERO', { ...S, h: 14, x: W / 2, y: 2 });
  svg.append('rect').attr('class', 'sky-ground').attr('x', 50).attr('y', y(0)).attr('width', W - 70).attr('height', y(-30) - y(0));
  svg.append('line').attr('class', 'horizon').attr('x1', 50).attr('x2', W - 20).attr('y1', y(0)).attr('y2', y(0));
  for (let h = 0; h <= 24; h += 6) svg.append('text').attr('class', 'axis-label').attr('x', x(h)).attr('y', H - 22).attr('text-anchor', 'middle').text(`${pad2(h)}:00`);
  svg.append('text').attr('class', 'axis-label').attr('x', W / 2).attr('y', H - 6).attr('text-anchor', 'middle').text('local mean solar time at Jezero Crater (18.4° N, 77.6° E), this sol');
  const hours = (t) => ((t - t0) / sol) * 24;
  const line = (f) => d3.line().defined((p) => f(p) > -30).x((p) => x(hours(p.t))).y((p) => y(Math.max(-30, f(p))));
  svg.append('path').attr('class', 'sky-sun').attr('d', line((p) => p.sun.altitude)(track));
  svg.append('path').attr('class', 'sky-phobos').attr('d', line((p) => p.moons[0].altitude)(track));
  svg.append('path').attr('class', 'sky-deimos').attr('d', line((p) => p.moons[1].altitude)(track));
  const now = hours(rd + 0.5);
  if (now >= 0 && now <= 24) svg.append('line').attr('class', 'sky-now').attr('x1', x(now)).attr('x2', x(now)).attr('y1', y(90)).attr('y2', y(-30));
  const legend = [['SUN', 'sky-sun'], ['PHOBOS', 'sky-phobos'], ['DEIMOS', 'sky-deimos']];
  legend.forEach(([label, cls], i) => {
    svg.append('line').attr('class', cls).attr('x1', 60 + i * 150).attr('x2', 84 + i * 150).attr('y1', 34).attr('y2', 34);
    scriptText(svg, label, { ...S, h: 10, x: 90 + i * 150, y: 29, anchor: 'start' });
  });
  svg.on('mousemove', (e) => tip(e, 'Phobos orbits faster than Mars turns, so it rises in the west about every 11 hours; Deimos drifts slowly and stays up for more than two sols. (Moon positions from mean orbital elements, approximate.)')).on('mouseleave', () => tip(null));
}

/** Earth and Mars: signal delay, oppositions, conjunctions, launch windows. */
function drawEarthMars(extra, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const em = P.earthMars(rd + 0.5);
  const W = 680;
  const svg = extra.append('svg').attr('class', 'planet-extra earth-mars').attr('viewBox', `0 0 ${W} 190`);
  scriptText(svg, 'EARTH LINK', { ...S, h: 14, x: W / 2, y: 2 });
  const days = (t) => Math.round(t - (rd + 0.5));
  const rows = [
    ['SIGNAL', `${em.lightMinutes.toFixed(1)} min one way · ${em.distance.toFixed(2)} AU`],
    ['OPPOSITION', `${P.fmtUT(em.nextOpposition).replace(/, .*/, '')} · in ${days(em.nextOpposition)} days (closest, brightest)`],
    ['LAUNCH', `${P.fmtUT(em.nextLaunchWindow).replace(/, .*/, '')} · in ${days(em.nextLaunchWindow)} days (Mars leads Earth by 44°)`],
    ['CONJUNCTION', `${P.fmtUT(em.nextConjunction).replace(/, .*/, '')} · in ${days(em.nextConjunction)} days (Sun between: radio blackout)`],
  ];
  rows.forEach(([label, text], i) => {
    const yy = 42 + i * 36;
    scriptText(svg, label, { ...S, h: 13, x: 20, y: yy, anchor: 'start', en: false });
    svg.append('text').attr('class', 'extra-value').attr('x', 200).attr('y', yy + 11).text(`${label[0]}${label.slice(1).toLowerCase()}: ${text}`);
  });
}

// ---------------------------------------------------------------------------
// Jupiter: a station almanac.

function drawJupiter(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  // The face: the moons as nested rings turning in the 1 : 2 : 4 Laplace resonance, sunlight from the left.
  scriptText(svg, `JOVIAN YEAR ${d.year}`, { ...S, h: 24, x: 0, y: -330 });
  const radii = [120, 175, 230, 290];
  const theta = (m) => m.theta;
  svg.append('rect').attr('class', 'jup-shadow').attr('x', 0).attr('y', -40).attr('width', 320).attr('height', 80);
  sunSymbol(svg, -320, -300, 10);
  svg.append('text').attr('class', 'axis-label').attr('x', -300).attr('y', -296).text('sunlight');
  d.moons.forEach((m, i) => {
    const r = radii[i];
    svg.append('circle').attr('class', `gear-ring gear-${m.id}`).attr('r', r);
    const teeth = [12, 24, 48, 0][i];
    for (let k = 0; k < teeth; k += 1) {
      const [x1, y1] = at((k / teeth) * 360 + 90, r - 5);
      const [x2, y2] = at((k / teeth) * 360 + 90, r + 5);
      svg.append('line').attr('class', 'gear-tooth').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    }
    // θ = 0 is behind Jupiter (away from the Sun, to the right).
    const ang = 90 + theta(m);
    const [mx, my] = at(ang, r);
    svg.append('line').attr('class', 'gear-spoke').attr('x1', 0).attr('y1', 0).attr('x2', mx).attr('y2', my);
    svg.append('circle').attr('class', `jup-moon${m.behind && Math.abs(m.x) < 1 ? ' eclipsed' : ''}`).attr('cx', mx).attr('cy', my).attr('r', 9 - i * 0.5)
      .on('mousemove', (e) => tip(e, `${m.name}: period ${m.period.toFixed(2)} days${i < 3 ? ` (${[1, 2, 4][i]}× Io’s)` : ''}; ${m.behind && Math.abs(m.x) < 1 ? 'in Jupiter’s shadow' : `${m.theta.toFixed(0)}° from the far side`}`))
      .on('mouseleave', () => tip(null));
    scriptText(svg, m.name.toUpperCase(), { ...S, h: 11, x: mx, y: my + 12 });
  });
  svg.append('ellipse').attr('class', 'jup-disk').attr('rx', 46).attr('ry', 43);
  const phi = P.laplaceArgument(rd + 0.5);
  scriptText(svg, `LAPLACE ${Math.round(phi)}`, { ...S, h: 13, x: 0, y: 300 });

  drawJovianStrip(extra, d, cal, tip, rd);
  drawJovianAlmanac(extra, d, cal, tip, rd);
  return [
    [`JOVIAN YEAR ${d.year}`, `Jovian year ${d.year}, counted from 1 C.E.; Jovian solar day ${d.sol} of the year`],
    ['IO · EUROPA · GANYMEDE · CALLISTO', 'the moons on their orbits, sunlight from the left; the band is Jupiter’s shadow. Io, Europa and Ganymede turn 4 : 2 : 1 like meshed gears (12, 24, 48 teeth)'],
    [`LAPLACE ${Math.round(phi)}`, `the Laplace angle λ(Io) − 3λ(Europa) + 2λ(Ganymede) stays near 180°, so the three can never line up on one side of Jupiter`],
  ];
}

/** The classic strip chart: each moon's east–west offset over five days, Jupiter as a band. */
function drawJovianStrip(extra, d, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const W = 680;
  const H = 420;
  const t0 = rd - 2;
  const t1 = rd + 3;
  const strip = P.jovianStrip(t0, t1, 600);
  const svg = extra.append('svg').attr('class', 'planet-extra jovian-strip').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'MOON PATHS', { ...S, h: 14, x: W / 2, y: 2 });
  const x = d3.scaleLinear().domain([-28, 28]).range([60, W - 20]);
  const y = d3.scaleLinear().domain([t0, t1]).range([40, H - 30]);
  svg.append('rect').attr('class', 'strip-jupiter').attr('x', x(-1)).attr('width', x(1) - x(-1)).attr('y', 40).attr('height', H - 70);
  for (let day = Math.ceil(t0); day <= t1; day += 1) {
    svg.append('line').attr('class', 'strip-day').attr('x1', 60).attr('x2', W - 20).attr('y1', y(day)).attr('y2', y(day));
    const g = gregorianFromFixed(day);
    svg.append('text').attr('class', 'axis-label').attr('x', 54).attr('y', y(day) + 4).attr('text-anchor', 'end').text(`${g.day}/${g.month}`);
  }
  svg.append('line').attr('class', 'sky-now').attr('x1', 60).attr('x2', W - 20).attr('y1', y(rd + 0.5)).attr('y2', y(rd + 0.5));
  ['io', 'europa', 'ganymede', 'callisto'].forEach((id, i) => {
    const pts = strip.map((s) => ({ t: s.t, ...s.moons[i] }));
    const visible = d3.line().defined((p) => !p.eclipsed && !(p.behind && Math.abs(p.x) < 1)).x((p) => x(p.x)).y((p) => y(p.t));
    svg.append('path').attr('class', `strip-moon strip-${id}`).attr('d', visible(pts));
    const last = pts[pts.length - 1];
    svg.append('text').attr('class', 'axis-label').attr('x', x(last.x)).attr('y', H - 14).attr('text-anchor', 'middle').text(id.slice(0, 2).toUpperCase());
  });
  svg.append('text').attr('class', 'axis-label').attr('x', W / 2).attr('y', 34).attr('text-anchor', 'middle').text('east–west offset from Jupiter, seen from the Sun; gaps are eclipses (moon in Jupiter’s shadow)');
}

function drawJovianAlmanac(extra, d, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const svg = extra.append('svg').attr('class', 'planet-extra jovian-almanac').attr('viewBox', '0 0 680 340');
  const events = cal.events(rd, rd + 1);
  const cols = [['ECLIPSE', 'eclipse'], ['TRANSIT', 'transit'], ['CONJ', 'conjunction']];
  const colX = [20, 210, 385, 545];
  const y0 = 10;
  scriptText(svg, 'MOON', { ...S, h: 13, x: colX[0], y: y0, anchor: 'start' });
  cols.forEach(([label], i) => scriptText(svg, label, { ...S, h: 13, x: colX[i + 1], y: y0, anchor: 'start', en: ['Eclipse', 'Shadow transit', 'Conjunction'][i] }));
  svg.append('line').attr('class', 'rule').attr('x1', 20).attr('x2', 660).attr('y1', y0 + 46).attr('y2', y0 + 46);
  const time = (t) => (t === null || t === undefined ? '----' : hhmm((t - rd) * 24).replace(':', ''));
  P.GALILEAN_MOONS.forEach((moon, i) => {
    const y = y0 + 60 + i * 66;
    scriptText(svg, moon.name.toUpperCase(), { ...S, h: 14, x: colX[0], y, anchor: 'start' });
    cols.forEach(([, type], c) => {
      const list = events.filter((e) => e.type === type && e.moons[0] === moon.id);
      list.slice(0, 2).forEach((e, k) => {
        const text = type === 'conjunction' ? `${time(e.moment)} ${e.moons[1].slice(0, 2).toUpperCase()}` : `${time(e.start)}-${time(e.end)}`;
        scriptText(svg, text, { ...S, h: 13, x: colX[c + 1], y: y + k * 26, anchor: 'start', en: false });
      });
      if (!list.length) scriptText(svg, '-', { ...S, h: 13, x: colX[c + 1], y, anchor: 'start', en: false });
    });
  });
  svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', 334).text('times UT (hhmm) for this Earth day; “CONJ” pairs a moon with the one it aligns with, seen from Jupiter');
}

// ---------------------------------------------------------------------------
// Saturn: a ring-shaped seasonal calendar.

function drawSaturn(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  const B = d.ringOpening;
  // The year around the rings: Ls 0 (equinox) at the right.
  const rx = 300;
  const ry = Math.max(26, rx * Math.abs(Math.sin((B * Math.PI) / 180)) * 1.6);
  const pos = (lsDeg, k = 1) => [Math.cos((lsDeg * Math.PI) / 180) * rx * k, -Math.sin((lsDeg * Math.PI) / 180) * ry * k];
  const half = Math.max(ry * 1.08 + 12, 160) + 60;
  svg.attr('viewBox', `-360 ${-half} 720 ${2 * half}`);
  const ring = svg.append('g').attr('class', 'saturn-ring');
  for (const [k, cls] of [[1, 'ring-a'], [0.86, 'ring-b'], [0.7, 'ring-c']]) ring.append('ellipse').attr('class', cls).attr('rx', rx * k).attr('ry', ry * k);
  [[0, 'EQUINOX'], [90, 'SOLSTICE'], [180, 'EQUINOX'], [270, 'SOLSTICE']].forEach(([l, label]) => {
    const [x, y] = pos(l, 1.08);
    svg.append('circle').attr('class', `saturn-mark${label === 'EQUINOX' ? ' equinox' : ''}`).attr('cx', pos(l)[0]).attr('cy', pos(l)[1]).attr('r', label === 'EQUINOX' ? 7 : 4);
    const below = l === 0 || l === 180;
    const off = Math.max(Math.abs(y) + 12, 160);
    scriptText(svg, label, { ...S, h: 12, x: below ? pos(l)[0] * 0.9 : 0, y: below ? pos(l)[1] + 22 : (l === 90 ? -off - 30 : off) });
  });
  festivalMarks(svg, d, cal, tip, (ls) => pos(ls, 1.0));
  const [sx, sy] = pos(d.ls);
  sunSymbol(svg, sx, sy, 9).on('mousemove', (e) => tip(e, `Ls ${d.ls.toFixed(1)}° · sunlight ${Math.abs(B).toFixed(1)}° ${B >= 0 ? 'north' : 'south'} of the ring plane`)).on('mouseleave', () => tip(null));
  // The globe with the rings' shadow across it, sunlit from above or below the ring plane.
  const Rg = 120;
  const globe = svg.append('g').attr('class', 'saturn-globe-g');
  globe.append('circle').attr('class', 'saturn-globe').attr('r', Rg);
  const band = P.ringShadowBand(B);
  const latY = (lat) => -Math.sin((lat * Math.PI) / 180) * Rg;
  if (band) {
    const [a, b] = [band.from, band.to].sort((p, q) => p - q);
    const clip = globe.append('clipPath').attr('id', 'saturn-clip');
    clip.append('circle').attr('r', Rg);
    globe.append('rect').attr('class', 'ring-shadow').attr('clip-path', 'url(#saturn-clip)')
      .attr('x', -Rg).attr('width', 2 * Rg).attr('y', latY(b)).attr('height', Math.max(1.5, latY(a) - latY(b)))
      .on('mousemove', (e) => tip(e, `The rings’ shadow lies across ${Math.abs(a).toFixed(0)}°–${Math.abs(b).toFixed(0)}° ${band.hemisphere} latitude at noon; it narrows to the equator at equinox and broadens toward solstice.`))
      .on('mouseleave', () => tip(null));
  }
  for (const lat of [-60, -30, 0, 30, 60]) globe.append('line').attr('class', 'globe-lat').attr('x1', -Rg * Math.cos((lat * Math.PI) / 180)).attr('x2', Rg * Math.cos((lat * Math.PI) / 180)).attr('y1', latY(lat)).attr('y2', latY(lat));
  scriptText(svg, `YEAR ${d.year}`, { ...S, h: 18, x: 0, y: -70 });
  scriptText(svg, d.season.toUpperCase(), { ...S, h: 13, x: 0, y: 24 });
  if (P.spokeSeason(B)) scriptText(svg, 'SPOKE SEASON', { ...S, h: 11, x: 0, y: 66 });

  drawRingSection(extra, d, cal, tip);
  drawTitan(extra, d, cal, tip);
  return [
    ['EQUINOX · SOLSTICE', 'the year around the rings: at the equinoxes sunlight strikes the rings edge-on (last: May 2025)'],
    [`YEAR ${d.year}`, `Saturn year ${d.year}, counted from 1 C.E.; ${d.season}. The dark band on the globe is the rings’ shadow`],
    ['SPOKE SEASON', 'near equinox, dark radial “spokes” appear on the B ring (seen by Voyager, Hubble and Cassini)'],
  ];
}

/** Noon cross-section: sunlight crossing the ring plane and shading the winter hemisphere. */
function drawRingSection(extra, d, cal, tip) {
  const S = { script: cal.script, style: cal.style };
  const B = d.ringOpening;
  const W = 680;
  const H = 300;
  const svg = extra.append('svg').attr('class', 'planet-extra ring-section').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'RING SHADOW', { ...S, h: 14, x: W / 2, y: 2 });
  const cx = 230;
  const cy = 160;
  const u = 80; // one Saturn radius
  const r = P.SATURN_RINGS;
  svg.append('circle').attr('class', 'saturn-globe').attr('cx', cx).attr('cy', cy).attr('r', u);
  for (const [a, b, cls] of [[r.cInner, r.bInner, 'ring-c'], [r.bInner, r.bOuter, 'ring-b'], [r.aInner, r.aOuter, 'ring-a']]) {
    svg.append('rect').attr('class', `section-${cls}`).attr('x', cx + a * u).attr('width', (b - a) * u).attr('y', cy - 3).attr('height', 6);
    svg.append('rect').attr('class', `section-${cls}`).attr('x', cx - b * u).attr('width', (b - a) * u).attr('y', cy - 3).attr('height', 6);
  }
  // Rays from the Sun, coming from the right at angle B above (or below) the ring plane.
  const dir = [-Math.cos((B * Math.PI) / 180), Math.sin((B * Math.PI) / 180)]; // travel direction (screen y down)
  for (let k = 0; k < 9; k += 1) {
    const x0 = W - 10;
    const y0 = cy - 130 + k * 32 - (B < 0 ? -0 : 0);
    svg.append('line').attr('class', 'sun-ray').attr('x1', x0).attr('y1', y0).attr('x2', x0 + dir[0] * 520).attr('y2', y0 + dir[1] * 520);
  }
  const band = P.ringShadowBand(B);
  if (band) {
    const [a, b] = [band.from, band.to].map((lat) => (lat * Math.PI) / 180);
    const arc = d3.arc().innerRadius(u - 6).outerRadius(u + 2);
    // Mark the shadowed latitudes on the sunward (right) limb.
    svg.append('path').attr('class', 'ring-shadow').attr('transform', `translate(${cx},${cy})`)
      .attr('d', arc({ startAngle: Math.PI / 2 - Math.max(a, b), endAngle: Math.PI / 2 - Math.min(a, b) }));
  }
  svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', H - 34).text(`Noon cross-section. Sunlight comes from the right, ${Math.abs(B).toFixed(1)}° ${B >= 0 ? 'above' : 'below'} the ring plane;`);
  svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', H - 16).text(band ? `the rings shade ${Math.abs(band.from).toFixed(0)}°–${Math.abs(band.to).toFixed(0)}° ${band.hemisphere} (dark arc on the globe).` : 'at equinox the rings cast almost no shadow.');
}

/** Titan shares Saturn's seasons: subsolar latitude, lakes, and the 16-day Titan cycle. */
function drawTitan(extra, d, cal, tip) {
  const S = { script: cal.script, style: cal.style };
  const W = 680;
  const H = 260;
  const svg = extra.append('svg').attr('class', 'planet-extra titan').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'TITAN', { ...S, h: 14, x: W / 2, y: 2 });
  const cx = 150;
  const cy = 140;
  const R = 90;
  svg.append('circle').attr('class', 'titan-globe').attr('cx', cx).attr('cy', cy).attr('r', R);
  // The subsolar latitude, and the lake regions.
  const latY = (lat) => cy - Math.sin((lat * Math.PI) / 180) * R;
  const sub = d.declination;
  svg.append('line').attr('class', 'subsolar').attr('x1', cx - R * Math.cos((sub * Math.PI) / 180)).attr('x2', cx + R * Math.cos((sub * Math.PI) / 180)).attr('y1', latY(sub)).attr('y2', latY(sub));
  for (const lake of P.TITAN_LAKES) {
    svg.append('circle').attr('class', 'titan-lake').attr('cx', cx + (lake.name.length % 5 - 2) * 9).attr('cy', latY(lake.latitude)).attr('r', lake.name.includes('Mare') ? 7 : 4)
      .on('mousemove', (e) => tip(e, `${lake.name}, ${Math.abs(lake.latitude)}° ${lake.latitude > 0 ? 'N' : 'S'} — liquid methane and ethane`)).on('mouseleave', () => tip(null));
  }
  svg.append('text').attr('class', 'axis-label').attr('x', 20).attr('y', H - 10).text(`Sun overhead at ${Math.abs(sub).toFixed(1)}° ${sub >= 0 ? 'N' : 'S'}; northern seas, southern Ontario Lacus`);
  // The Titan working calendar: 16 days a cycle.
  scriptText(svg, `CYCLE ${d.titanCycle}`, { ...S, h: 16, x: 470, y: 50 });
  for (let k = 0; k < 16; k += 1) {
    const x = 360 + (k % 8) * 28;
    const y = 110 + Math.floor(k / 8) * 30;
    svg.append('circle').attr('class', `titan-day${k + 1 === d.titanDay ? ' current' : ''}${k === 15 ? ' partial' : ''}`).attr('cx', x).attr('cy', y).attr('r', 9);
  }
  scriptText(svg, `DAY ${d.titanDay}`, { ...S, h: 14, x: 470, y: 170 });
  svg.append('text').attr('class', 'axis-label').attr('x', 470).attr('y', H - 10).attr('text-anchor', 'middle').text('Titan orbits (and turns) once in 15.95 Earth days');
}

// ---------------------------------------------------------------------------
// Uranus: four seasonal panels, a generational record.

function drawUranus(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  svg.attr('viewBox', '-340 -260 680 520');
  const names = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
  const w = 150;
  const x0 = -310;
  const yearSpan = d.yearEnd - d.yearStart;
  for (let i = 0; i < 4; i += 1) {
    const x = x0 + i * (w + 10);
    const current = i + 1 === d.panel;
    svg.append('rect').attr('class', `uranus-panel${current ? ' current' : ''}`).attr('x', x).attr('y', -180).attr('width', w).attr('height', 260).attr('rx', 6);
    scriptText(svg, names[i], { ...S, h: 14, x: x + w / 2, y: -160 });
    for (let k = 0; k < 6; k += 1) svg.append('line').attr('class', 'uranus-rule').attr('x1', x + 12).attr('x2', x + w - 12).attr('y1', -120 + k * 30).attr('y2', -120 + k * 30);
    const startYear = gregorianFromFixed(Math.floor(d.yearStart + (yearSpan * i) / 4)).year;
    scriptText(svg, `${startYear}`, { ...S, h: 13, x: x + w / 2, y: 50 });
    if (current) {
      const frac = (d.ls - i * 90) / 90;
      svg.append('rect').attr('class', 'uranus-progress').attr('x', x + 12).attr('y', 30).attr('width', (w - 24) * frac).attr('height', 8);
    }
  }
  scriptText(svg, `URANUS YEAR ${d.year}`, { ...S, h: 22, x: 0, y: -240 });
  scriptText(svg, `PANEL ${d.panel} DAY ${d.habitatDay}`, { ...S, h: 22, x: 0, y: 120 });
  drawUranusLife(extra, d, cal, tip, rd);
  return [
    ['SPRING · SUMMER · AUTUMN · WINTER', 'the four seasonal panels (northern seasons), each about 21 Earth years; the number is the Earth year each began'],
    [`URANUS YEAR ${d.year}`, `Uranus year ${d.year}, from the northern spring equinox of ${gregorianFromFixed(Math.floor(d.yearStart)).year}`],
    [`PANEL ${d.panel} DAY ${d.habitatDay}`, `habitat day ${d.habitatDay} (Uranian solar days of 17.2 hours) of panel ${d.panel}`],
  ];
}

/** Uranus: the sunlit pole now, and a lifetime laid along the 84-year year. */
function drawUranusLife(extra, d, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const W = 680;
  const H = 300;
  const svg = extra.append('svg').attr('class', 'planet-extra uranus-life').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'BORN TODAY', { ...S, h: 14, x: W / 2, y: 2 });
  // The globe tipped on its side: the subsolar latitude is the Sun's declination.
  const cx = 110;
  const cy = 150;
  const R = 70;
  const dec = d.declination;
  svg.append('circle').attr('class', 'uranus-globe').attr('cx', cx).attr('cy', cy).attr('r', R);
  const lit = d3.arc().innerRadius(0).outerRadius(R);
  // The lit half faces the Sun (to the right); tilt it by the declination.
  svg.append('path').attr('class', 'uranus-lit').attr('transform', `translate(${cx},${cy}) rotate(${-dec})`).attr('d', lit({ startAngle: 0, endAngle: Math.PI }));
  svg.append('line').attr('class', 'uranus-axis').attr('x1', cx).attr('x2', cx).attr('y1', cy - R - 12).attr('y2', cy + R + 12);
  svg.append('text').attr('class', 'axis-label').attr('x', cx).attr('y', cy - R - 16).attr('text-anchor', 'middle').text('N');
  svg.append('text').attr('class', 'axis-label').attr('x', cx).attr('y', H - 10).attr('text-anchor', 'middle').text(`Sun overhead at ${Math.abs(dec).toFixed(0)}° ${dec >= 0 ? 'N' : 'S'}`);
  // A lifeline: the next 84 Earth years, with the coming solstices and equinoxes.
  const x0 = 230;
  const x1 = 660;
  const t0 = rd + 0.5;
  const span = 84 * 365.25;
  const x = d3.scaleLinear().domain([t0, t0 + span]).range([x0, x1]);
  svg.append('line').attr('class', 'lifeline').attr('x1', x0).attr('x2', x1).attr('y1', 150).attr('y2', 150);
  const events = [];
  for (const [ls, name] of [[0, 'Equinox · north spring'], [90, 'Solstice · north summer'], [180, 'Equinox · north autumn'], [270, 'Solstice · north winter']]) {
    const t = P.nextSeason('uranus', ls, t0, 30685);
    events.push({ t, name });
    if (t + 30685 < t0 + span) events.push({ t: t + 30685, name });
  }
  events.sort((a, b) => a.t - b.t).forEach((ev, i) => {
    svg.append('circle').attr('class', 'life-event').attr('cx', x(ev.t)).attr('cy', 150).attr('r', 5);
    const age = Math.round((ev.t - t0) / 365.25);
    svg.append('text').attr('class', 'axis-label').attr('x', x(ev.t)).attr('y', i % 2 ? 178 : 132).attr('text-anchor', 'middle').text(`age ${age}`);
    svg.append('text').attr('class', 'axis-label').attr('x', x(ev.t)).attr('y', i % 2 ? 192 : 118).attr('text-anchor', 'middle').text(ev.name.split(' · ')[0]);
  });
  const n = wrapped(svg, 'A child born today sees the poles trade 42 years of daylight for 42 of night: one Uranus year is a long human life.', { x: x0, y: 232, chars: 58, cls: 'extra-value', lh: 17 });
  wrapped(svg, 'Voyager 2 (1986) saw the south pole facing the Sun; the 2007 equinox began the north’s long day.', { x: x0, y: 232 + n * 17 + 8, chars: 75 });
}

// ---------------------------------------------------------------------------
// Neptune: a centuries-scale almanac with a Triton track.

function drawNeptune(svg, d, cal, tip) {
  const S = { script: cal.script, style: cal.style };
  const span = d.yearEnd - d.yearStart;
  // The outer arc: the whole Neptune year, Earth decades as ticks.
  svg.append('circle').attr('class', 'neptune-arc').attr('r', 280);
  const y0 = gregorianFromFixed(Math.floor(d.yearStart)).year;
  const y1 = gregorianFromFixed(Math.floor(d.yearEnd)).year;
  for (let y = Math.ceil(y0 / 10) * 10; y <= y1; y += 10) {
    const frac = (y - y0) / (y1 - y0);
    const [xa, ya] = at(frac * 360, 280);
    const [xb, yb] = at(frac * 360, y % 50 === 0 ? 306 : 292);
    svg.append('line').attr('class', 'tick').attr('x1', xa).attr('y1', ya).attr('x2', xb).attr('y2', yb);
    if (y % 50 === 0) {
      const [lx, ly] = at(frac * 360, 322);
      scriptText(svg, String(y), { ...S, h: 11, x: lx, y: ly - 6 });
    }
  }
  [[0, 'EQUINOX'], [90, 'SOLSTICE'], [180, 'EQUINOX'], [270, 'SOLSTICE']].forEach(([l, label]) => {
    const [x, y] = at(l, 250);
    svg.append('circle').attr('class', 'saturn-mark').attr('cx', at(l, 280)[0]).attr('cy', at(l, 280)[1]).attr('r', 4);
    scriptText(svg, label, { ...S, h: 10, x, y: y - 5 });
  });
  festivalMarks(svg, d, cal, tip, (ls) => at(ls, 280));
  // History on the arc, by where Neptune was: discovery (1846) and one full orbit later (2011) land together.
  P.NEPTUNE_HISTORY.forEach((h, i) => {
    const t = rdOf(h.date);
    const ls = P.sunFromPlanet('neptune', t).ls;
    const [hx, hy] = at(ls, 248 - i * 16);
    svg.append('circle').attr('class', 'history-mark').attr('cx', hx).attr('cy', hy).attr('r', 5)
      .on('mousemove', (e) => tip(e, `${h.name}, ${h.date[0]}: ${h.note}`)).on('mouseleave', () => tip(null));
  });
  const [px, py] = at(d.ls, 280);
  sunSymbol(svg, px, py, 9).on('mousemove', (e) => tip(e, `Neptune at Ls ${d.ls.toFixed(1)}°, ${(d.orbitFraction * 100).toFixed(1)}% through year ${d.year} (${y0}–${y1})`)).on('mouseleave', () => tip(null));
  svg.append('circle').attr('class', 'hub').attr('r', 200);
  scriptText(svg, `YEAR ${d.year}`, { ...S, h: 22, x: 0, y: -150 });
  scriptText(svg, `${d.tritonCycle} ${d.stationDay}`, { ...S, h: 30, x: 0, y: -105 });
  // The Triton track: the last 12 cycles of 5.88 days, the current one filling.
  scriptText(svg, 'TRITON', { ...S, h: 13, x: 0, y: -30 });
  for (let k = 0; k < 12; k += 1) {
    const x = -165 + k * 28;
    const fill = k < 11 ? 1 : d.tritonPhase;
    svg.append('rect').attr('class', 'triton-cell').attr('x', x).attr('y', 0).attr('width', 24).attr('height', 40);
    svg.append('rect').attr('class', 'triton-fill').attr('x', x).attr('y', 40 - 40 * fill).attr('width', 24).attr('height', 40 * fill);
  }
  scriptText(svg, `${d.tritonCycle - 11}`, { ...S, h: 11, x: -153, y: 52 });
  scriptText(svg, `${d.tritonCycle}`, { ...S, h: 11, x: 155, y: 52 });
  return [
    ['EQUINOX · SOLSTICE', `the outer arc: Neptune year ${d.year}, ${y0}–${y1}, with Earth decades as ticks and years every half-century`],
    [`${d.tritonCycle} ${d.stationDay}`, `station date: Triton cycle ${d.tritonCycle} since the year began, station day ${d.stationDay}`],
    ['TRITON', 'the Triton track: the last twelve 5.88-day cycles. Triton orbits backwards (retrograde) and is slowly spiralling in; Voyager 2 saw nitrogen geysers in its southern summer'],
    ['● on the arc', 'discovery (1846, Galle), Voyager 2 (1989) and the first full orbit since discovery (2011) — the first and last at the same place'],
  ];
}

// ---------------------------------------------------------------------------
// The Galactic Standard overlay (Star Wars lore, src/planetary/galactic.js).

/** Festival diamonds on a year ring, placed by the planet's solar longitude at each festival's start. */
function festivalMarks(svg, d, cal, tip, place) {
  if (!cal.galactic) return;
  const span = d.yearEnd - d.yearStart;
  for (const f of P.GALACTIC_FESTIVALS) {
    const t = d.yearStart + f.from * span;
    const ls = P.sunFromPlanet(cal.planet, t).ls;
    const [x, y] = place(ls);
    svg.append('path').attr('class', `galactic-mark ${f.kind}`).attr('d', 'M0,-7 L6,0 L0,7 L-6,0 Z').attr('transform', `translate(${x},${y})`)
      .on('mousemove', (e) => tip(e, `${f.name} (Galactic Standard ${f.kind}${f.note ? `; ${f.note}` : ''}) · begins ${P.fmtUT(t)}`)).on('mouseleave', () => tip(null));
  }
}

/** A panel with the Galactic Standard date in the planet's script: weekday, month and day, festival — one row each. */
function drawGalactic(extra, d, cal) {
  const S = { script: cal.script, style: cal.style };
  const G = d.galactic;
  const svg = extra.append('svg').attr('class', 'planet-extra galactic').attr('viewBox', '0 0 680 250');
  scriptText(svg, 'GALACTIC STANDARD', { ...S, h: 14, x: 340, y: 2 });
  scriptText(svg, G.weekday.toUpperCase(), { ...S, h: 18, x: 340, y: 48 });
  scriptText(svg, `${G.segment.name.toUpperCase()} ${G.dayIn}`, { ...S, h: 18, x: 340, y: 100 });
  if (G.festivals.length) scriptText(svg, G.festivals.map((f) => f.name).join(' ').toUpperCase(), { ...S, h: 16, x: 340, y: 152 });
  else if (G.next) scriptText(svg, G.next.name.toUpperCase(), { ...S, h: 16, x: 340, y: 152, en: `Next: ${G.next.name}, in ${G.next.inDays.toLocaleString('en-US')} ${G.unit}s` });
  wrapped(svg, `The Galactic Standard Calendar of Star Wars lore (Tapani month names), stretched over this planet’s year; its ${G.unit}s take the five weekday names in turn.`, { x: 340, y: 222, chars: 95, anchor: 'middle' });
}

const DRAW = { mercury: drawMercury, venus: drawVenus, mars: drawMars, jupiter: drawJupiter, saturn: drawSaturn, uranus: drawUranus, neptune: drawNeptune };

/** Render a planetary calendar's face and legend for fixed date rd (noon U.T.). */
export async function renderPlanetary(container, rd, cal, { tooltip }) {
  await scriptsReady;
  const tip = (e, text) => tooltip?.(e, text);
  const t = rd + 0.5;
  const d = cal.dateAt(t);
  const wrap = container.selectAll('.planetary').data([0]).join('div').attr('class', 'planetary');
  lensBar(wrap, cal.planet, () => renderPlanetary(container, rd, cal, { tooltip }));
  const svg = face(wrap.selectAll('.planet-face-wrap').data([0]).join('div').attr('class', 'planet-face-wrap'), `planet-${cal.planet}`);
  const extra = wrap.selectAll('.planet-extras').data([0]).join('div').attr('class', 'planet-extras');
  extra.selectAll('*').remove();
  const legend = DRAW[cal.planet](svg, d, cal, tip, rd, extra);
  if (cal.galactic) {
    drawLore(extra, d, cal, rd);
    drawGalactic(extra, d, cal);
    legend.push(['◆', 'Galactic Standard festivals and holidays (Star Wars lore), placed through this planet’s year; hover for names']);
  } else drawWhy(extra, d, cal, rd);
  drawStory(extra, cal, rd);
  const list = wrap.selectAll('dl.planet-legend').data([0]).join('dl').attr('class', 'planet-legend');
  list.selectAll('div').data(legend).join((e) => { const r = e.append('div'); r.append('dt'); r.append('dd'); return r; })
    .call((r) => { r.select('dt').text((x) => x[0]); r.select('dd').text((x) => x[1]); });
  extra.raise(); // extra panels after the legend
  wrap.selectAll('p.caption').data([0]).join('p').attr('class', 'caption')
    .text(`${cal.name}: ${cal.design}`);
  return d;
}
