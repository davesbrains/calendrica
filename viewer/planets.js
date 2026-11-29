// Calendar faces for the eight planetary calendars (markdowns/Planetary_Calendars_Transcription.md).
// Two editions: in English (script 'latin'), and in the planets' own scripts
// (native-script.js) with English beneath, plus the Galactic Standard overlay (cal.galactic).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { planetary as P, astronomy as A, gregorianFromFixed, fixedFromGregorian } from '../src/index.js';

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
import { setNativeScript } from './native-script.js';
import { drawPeopleScience } from './planet-peoples.js';
import { moonPath } from './tithi.js';
import { drawWhy, drawLore } from './planet-notes.js';
import { drawStory } from './planet-stories.js';
import { getLens, lensNames, lensBar, venusAlignments, doorOfVisit, EMBRACE_NAMES } from './planet-lens.js';
import { faceWeek, archivistLongCount } from './planet-grids.js';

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

/** The current lens for a planet: its names, the science names, and whether a story lens is on. */
function lensOf(planet) {
  const lens = getLens();
  return { lens, N: lensNames(planet, lens), SCI: lensNames(planet, 'science'), story: lens !== 'science' };
}

/** A label in the current lens, with the science name as a caption when they differ. */
function lensLabel(svg, cal, name, sci, opts, { ring = false } = {}) {
  const same = getLens() === 'science' || !sci || name.s === sci.s;
  if (cal.script !== 'latin') {
    const el = scriptText(svg, name.s, { ...opts, en: same ? name.en : `${name.en} · ${sci.en}` });
    return ring ? el.classed('ring-halo', true) : el;
  }
  const el = scriptText(svg, name.s, { ...opts, en: name.en });
  if (ring) el.classed('ring-halo', true);
  if (!same) {
    svg.append('text').attr('class', `lens-caption${ring ? ' on-ring' : ''}`).attr('x', opts.x).attr('y', opts.y + opts.h * 1.3 + 8)
      .attr('text-anchor', opts.anchor ?? 'middle').text(sci.en);
  }
  return el;
}

/** The people's week and day on the face (same reckoning as the calendar card), with an explanation on hover. Returns true if drawn. */
function weekLine(svg, cal, d, rd, tip, S, x, y) {
  const w = faceWeek(cal, d, rd);
  if (!w) return false;
  // Script lettering is wide: there the face shows the week and day only (the card and the hover give the month too).
  if (cal.script === 'latin') scriptText(svg, w.text, { ...S, h: 11, x, y, en: w.en });
  else scriptText(svg, w.short, { ...S, h: 9, x, y, en: w.shortEn });
  svg.append('rect').attr('class', 'hover-target').attr('x', x - 130).attr('y', y - 4).attr('width', 260).attr('height', cal.script === 'latin' ? 22 : 34)
    .on('mousemove', (e) => tip(e, w.tip)).on('mouseleave', () => tip(null));
  return true;
}

/** A holiday diamond for the current story lens, with who keeps it on hover. */
function holidayMark(svg, tip, x, y, text, people) {
  const lens = getLens();
  if (lens === 'science' || !text) return;
  svg.append('path').attr('class', `lens-holiday ${lens}`).attr('d', d3.symbol(d3.symbolDiamond, 70)()).attr('transform', `translate(${x},${y})`)
    .on('mousemove', (e) => tip(e, `${text} — a fictional holiday, kept by ${people}`)).on('mouseleave', () => tip(null));
}


// ---------------------------------------------------------------------------
// Mercury: two concentric orbit rings make one solar cycle.

/** Mercury's heat scale: navy at the coldest predawn, steel blue around dusk, silver at the hottest noon. */
const heatColor = (level) => (level < 0.25
  ? `color-mix(in srgb, var(--merc-cool) ${Math.round((level / 0.25) * 100)}%, var(--merc-night))`
  : `color-mix(in srgb, var(--merc-hot) ${Math.round(((level - 0.25) / 0.75) * 100)}%, var(--merc-cool))`);

function drawMercury(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  const lens = getLens();
  const N = lensNames('mercury', lens);
  const SCI = lensNames('mercury', 'science');
  const story = lens !== 'science';
  // A label in the current lens, with the science name as a caption when they differ.
  const label = (name, sci, opts, ringLabel = false) => lensLabel(svg, cal, name, sci, opts, { ring: ringLabel });
  const rings = [{ ring: 1, r: 255 }, { ring: 2, r: 185 }];
  const days = 88;
  const arc = d3.arc();
  const cycle = P.solarDayLength('mercury');
  const dayAt = (g) => d.cycleStart + ((g + 0.5) / (2 * days)) * cycle; // g: day of the 176-day cycle, 0–175
  // Surface heat at the reference meridian for each day of the cycle.
  const heat = d3.range(2 * days).map((g) => {
    const t = dayAt(g);
    const alt = P.mercurySunAltitude(t, 0);
    const temp = P.mercurySurfaceTemperature(t, 0);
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
      svg.append('path').attr('class', 'merc-heat')
        .style('fill', heatColor(h.level))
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
        .on('mousemove', (e) => tip(e, `${N.holidays[m.kind]} — a fictional holiday, kept by ${N.people}`)).on('mouseleave', () => tip(null));
    }
    const el = label(name, lens === 'indigenous' ? { s: '', en: `${sci.en} +${lag} d` } : sci, { ...S, h: 10, x: lx, y: ly - (tall ? 10 : 6) - (story && !tall ? 5 : 0) });
    if (!tall) el.classed('label-halo', true);
    else svg.selectAll('text.script-en').filter((_, i, all) => i === all.length - 1).classed('label-halo', true);
  }
  if (story) {
    emblem(svg, 'mercury', lens, 0, -92);
    scriptText(svg, `${N.cycle.s} ${d.cycle}`, { ...S, h: 11, x: 0, y: -74, en: `${N.cycle.en} ${d.cycle}` });
  }
  scriptText(svg, `${d.cycle} ${d.ring} ${pad2(d.day)}`, { ...S, h: 30, x: 0, y: -40 });
  scriptText(svg, hhmm(d.hour).replace(':', ' : '), { ...S, h: 18, x: 0, y: 6 });
  const part = N.parts[d.part] ?? SCI.parts[d.part];
  scriptText(svg, part.s, { ...S, h: 13, x: 0, y: 40, en: part.en });
  const nowSun = P.sunFromPlanet('mercury', rd + 0.5);
  const nowTemp = P.mercurySurfaceTemperature(rd + 0.5, 0);
  const scriptStory = story && cal.script !== 'latin';
  weekLine(svg, cal, d, rd, tip, S, 0, scriptStory ? 80 : 60);
  if (!scriptStory) {
    svg.append('text').attr('class', 'merc-hub-fact').attr('y', story ? 92 : 82).attr('text-anchor', 'middle')
      .text(`${Math.round(nowTemp)} °C · sun ${(1 / nowSun.distance).toFixed(1)}× wider than from Earth`);
  }
  drawMercurySun(extra, d, cal, tip, rd);
  drawMercuryResonance(extra, cal);
  const legend = story ? storyLegend('mercury', lens, d, N) : [
    ['ORBIT 1 / ORBIT 2', 'first orbit (midnight → noon) and second orbit (noon → midnight) of the 176-day solar cycle'],
    ['MIDNIGHT · DAWN · NOON · DUSK', 'the time of day at the reference meridian, a fixed line on the planet (like Greenwich on Earth) that the calendar keeps its time by'],
    ['Heat ring', 'each day shaded by the surface temperature at the reference meridian, on one scale from navy (about −175 °C, just before dawn) through steel blue (dusk, about −20 °C) to silver (the perihelion noon, about 430 °C). The ground heats fast after dawn and cools fast after dusk, then slowly through the long night; hover for each day'],
    ['PERIHELION · APHELION', 'closest to and farthest from the sun, once in each orbit; at the reference meridian (a “hot pole”) perihelion comes at noon every other orbit'],
    [`${d.cycle} ${d.ring} ${pad2(d.day)}`, `solar cycle ${d.cycle}, orbit ${d.ring}, habitat day ${d.day}`],
  ];
  if (story) {
    legend.unshift(
      [`${N.rings[0].en} / ${N.rings[1].en}`, `as ${N.people} name the two orbits: ${N.ringNotes.join('; ')}`],
      [`${N.cycle.en} ${d.cycle}`, N.cycleNote],
      ['◆', `fictional holidays of ${N.people}; hover for each`],
    );
    if (lens === 'indigenous') legend.unshift(['Inner band', `the heat pulse in the crater ice: the surface heat, smoothed and delayed about ${lag} days (a story value)`]);
  }
  return legend;
}

/** A small line emblem for the people of the current lens, one per planet and lens. */
function emblem(svg, planet, lens, x, y) {
  if (lens === 'science') return;
  const g = svg.append('g').attr('class', `emblem ${lens}`).attr('transform', `translate(${x},${y})`);
  const line = (x1, y1, x2, y2) => g.append('line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  const path = (dd) => g.append('path').attr('d', dd);
  const key = `${planet}-${lens}`;
  switch (key) {
    case 'mercury-settlers': // a rail habitat: a domed car on a curved rail
      path('M-16,2 L-16,-4 Q-16,-7 -13,-7 L13,-7 Q16,-7 16,-4 L16,2 Z'); path('M-8,-7 A8,7 0 0 1 8,-7');
      g.append('circle').attr('cx', -9).attr('cy', 5).attr('r', 3); g.append('circle').attr('cx', 9).attr('cy', 5).attr('r', 3);
      path('M-24,10 Q0,6 24,10');
      break;
    case 'mercury-indigenous': // frost in the ice: a six-armed crystal
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3;
        const [bx, by] = [Math.sin(a) * 6, -Math.cos(a) * 6];
        line(0, 0, Math.sin(a) * 11, -Math.cos(a) * 11);
        for (const s of [-1, 1]) line(bx, by, bx + Math.sin(a + s * 0.8) * 4, by - Math.cos(a + s * 0.8) * 4);
      }
      break;
    case 'venus-settlers': // a cloud station: an envelope over a gondola
      path('M-18,-4 Q-18,-14 0,-14 Q18,-14 18,-4 Q18,4 0,4 Q-18,4 -18,-4 Z'); line(-8, 4, -5, 10); line(8, 4, 5, 10); path('M-7,10 L7,10 L5,14 L-5,14 Z');
      break;
    case 'venus-indigenous': // a veil: three drifting folds
      for (const dy of [-8, 0, 8]) path(`M-20,${dy} Q-10,${dy - 6} 0,${dy} T20,${dy}`);
      break;
    case 'mars-settlers': // a farming dome with a shoot
      path('M-20,8 L20,8'); path('M-15,8 A15,15 0 0 1 15,8'); line(0, 8, 0, -1); path('M0,1 Q-5,-2 -6,-6 Q-1,-5 0,1'); path('M0,-1 Q5,-4 6,-8 Q1,-7 0,-1');
      break;
    case 'mars-indigenous': // brine in the rock: a drop between strata
      path('M-22,-10 L22,-10'); path('M-22,12 L22,12'); path('M0,-6 Q7,3 0,8 Q-7,3 0,-6 Z');
      break;
    case 'jupiter-settlers': // the almanac: an open ledger
      path('M0,-8 Q-9,-12 -18,-9 L-18,9 Q-9,6 0,10 Q9,6 18,9 L18,-9 Q9,-12 0,-8 Z'); line(0, -8, 0, 10); line(-13, -3, -5, -4); line(5, -4, 13, -3); line(-13, 2, -5, 1); line(5, 1, 13, 2);
      break;
    case 'jupiter-indigenous': // a vent and its tide: rising ripples
      path('M-6,12 L-3,2 L3,2 L6,12 Z'); path('M-12,-2 Q0,-8 12,-2'); path('M-17,-8 Q0,-15 17,-8');
      break;
    case 'saturn-settlers': // a ring station: a balloon station under a ring arc
      g.append('circle').attr('r', 7).attr('cy', -1); line(0, 6, 0, 11); path('M-5,11 L5,11'); path('M-22,0 Q0,-12 22,0');
      break;
    case 'saturn-indigenous': // a methane lake: ripples on the shore
      g.append('ellipse').attr('rx', 18).attr('ry', 7); g.append('ellipse').attr('rx', 11).attr('ry', 4); g.append('ellipse').attr('rx', 4).attr('ry', 1.5);
      break;
    case 'uranus-settlers': // a habitat ring
      g.append('ellipse').attr('rx', 18).attr('ry', 7); g.append('ellipse').attr('rx', 11).attr('ry', 3.5); line(-18, 0, -11, 0); line(11, 0, 18, 0);
      break;
    case 'uranus-indigenous': // the march: chevrons along a road
      for (const dx of [-14, -2, 10]) path(`M${dx},-7 L${dx + 7},0 L${dx},7`);
      break;
    case 'neptune-settlers': // the archive: a bound volume
      path('M-12,-12 L10,-12 L10,12 L-12,12 Z'); line(-7, -12, -7, 12); line(-2, -5, 6, -5); line(-2, 0, 6, 0);
      break;
    case 'neptune-indigenous': // the fall: a spiral inward
      path('M0,0 m0,-2 a2,2 0 1,1 -2,2 a5,5 0 1,1 5,5 a9,9 0 1,1 -9,-9 a13,13 0 1,1 13,13');
      break;
    default:
      g.remove();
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
  const temp = P.mercurySurfaceTemperature(rd + 0.5, 0);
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
  const { lens, N, SCI, story } = lensOf('venus');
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
  // The pentagram: the next five Earth–Venus alignments, joined in time order (each ~144° on from the last).
  if (story) {
    const pts = venusAlignments(rd + 0.5).map((t) => ({ t, ls: P.sunFromPlanet('venus', t).ls }));
    svg.append('path').attr('class', `venus-pentagram ${lens}`).attr('d', `M${pts.map((p) => at(p.ls, 262).join(',')).join(' L')} Z`);
    for (const p of pts) holidayMark(svg, tip, ...at(p.ls, 262), `${N.holidays.align}, about ${P.fmtUT(p.t).replace(/ \d\d:\d\d.*$/, '')}`, N.people);
    if (story) {
      // The year in five months, the arcs between the points where Earth passes: the Cloudborne's Doors, the Veil's Embraces.
      const word = lens === 'settlers' ? 'Door' : 'Embrace';
      // The Cloudborne's year: five months, the Doors — the arcs between the points where Earth passes.
      // Numbered in the order Earth visits them (Door I that of March 2025), so Venus meets them in the pentagram's order.
      const doors = pts.map((p) => ({ ...p, door: doorOfVisit(p.t), when: P.fmtUT(p.t).replace(/^\d+ /, '').replace(/,.*$/, '') })).sort((a, b) => a.ls - b.ls);
      const here = doors.findIndex((p, i) => { const next = doors[(i + 1) % 5].ls; return next > p.ls ? d.ls >= p.ls && d.ls < next : d.ls >= p.ls || d.ls < next; });
      doors.forEach((p, i) => {
        const l0 = p.ls;
        const l1 = doors[(i + 1) % 5].ls + (i === 4 ? 360 : 0);
        const current = i === here;
        const days = ((l1 - l0) / 360) * P.PERIODS.venus.orbit;
        svg.append('path').attr('class', `venus-station${i % 2 ? ' alt' : ''}${current ? ' current' : ''}`)
          .attr('d', d3.arc()({ innerRadius: 270, outerRadius: 312, startAngle: (l0 / 360) * TAU, endAngle: (l1 / 360) * TAU }))
          .on('mousemove', (e) => tip(e, `${lens === 'indigenous' ? `${EMBRACE_NAMES[p.door][0]} (${EMBRACE_NAMES[p.door][1]}), Embrace` : word} ${p.door}: the arc of the orbit from the point where ${lens === 'settlers' ? 'Earth' : 'the Visitor'} next passes, in ${p.when}, to the next · about ${Math.round(days)} days`)).on('mouseleave', () => tip(null));
        const veilName = lens === 'indigenous' ? EMBRACE_NAMES[p.door] : null;
        scriptOnArc(svg, veilName ? veilName[0].toUpperCase() : `${word.toUpperCase()} ${p.door}`, { ...S, h: 12, r: 291, at: (l0 + l1) / 2, en: veilName ? `${veilName[0]}, ${veilName[1]} · ${p.when}` : `${word} ${p.door} · ${p.when}` });
      });
    }
  }
  if (!story) scriptOnArc(svg, N.orbit.s, { ...S, h: 13, r: 291, at: 45, en: N.orbit.en });
  if (!story) scriptOnArc(svg, `${N.year.s} ${d.year}`, { ...S, h: 13, r: 291, at: 225, en: `${N.year.en} ${d.year}` });
  const [ox, oy] = at(d.ls, 291);
  svg.append('circle').attr('class', 'venus-mark').attr('cx', ox).attr('cy', oy).attr('r', 9)
    .on('mousemove', (e) => tip(e, `Venus at Ls ${d.ls.toFixed(1)}° · year ${d.year}`)).on('mouseleave', () => tip(null));
  // Inner: the station's light and work cycle, dawn at the top.
  svg.append('path').attr('class', 'venus-light').attr('d', arc({ innerRadius: 170, outerRadius: 230, startAngle: 0, endAngle: Math.PI }));
  svg.append('path').attr('class', 'venus-dark').attr('d', arc({ innerRadius: 170, outerRadius: 230, startAngle: Math.PI, endAngle: TAU }));
  if (lens === 'indigenous') {
    // The shimmer: the Veil colonies brightening as the light returns.
    svg.append('path').attr('class', 'veil-shimmer').attr('d', arc({ innerRadius: 222, outerRadius: 236, startAngle: 0, endAngle: (40 / 360) * TAU }))
      .on('mousemove', (e) => tip(e, 'The shimmer: the Veil colonies brighten their pigments as the drift carries them into sunlight')).on('mouseleave', () => tip(null));
  }
  for (let h = 0; h < 24; h += 1) {
    const [x1, y1] = at(h * 15, 170);
    const [x2, y2] = at(h * 15, h % 6 === 0 ? 230 : 182);
    svg.append('line').attr('class', 'venus-tick').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  dawnSymbol(svg, 0, -250, 8).attr('class', 'sym-dawn venus');
  holidayMark(svg, tip, 16, -244, N.holidays?.west, N.people);
  scriptOnArc(svg, N.light.s, { ...S, h: 12, r: 200, at: 90, en: N.light.en });
  scriptOnArc(svg, N.dark.s, { ...S, h: 12, r: 200, at: 270, en: N.dark.en });
  const [hx, hy] = at((d.hour / 24) * 360, 200);
  svg.append('line').attr('class', 'venus-hand').attr('x1', 0).attr('y1', 0).attr('x2', hx).attr('y2', hy);
  svg.append('circle').attr('class', 'venus-mark').attr('cx', hx).attr('cy', hy).attr('r', 7)
    .on('mousemove', (e) => tip(e, `Station hour ${d.hour.toFixed(1)} of the ${(d.habitat * 24).toFixed(1)}-hour light cycle`)).on('mouseleave', () => tip(null));
  // The Sun rises in the west on Venus (it spins backwards).
  lensLabel(svg, cal, N.west, SCI.west, { ...S, h: 11, x: 0, y: 238 - (story && cal.script === 'latin' ? 4 : 0) }, { ring: true });
  // The surface's own 117-day day, as a slow hand on the hub's rim.
  const surface = P.localSolarTime('venus', rd + 0.5);
  const [sxh, syh] = at((surface / 24) * 360, 118);
  svg.append('circle').attr('class', 'venus-hub').attr('r', 120);
  svg.append('line').attr('class', 'venus-slow').attr('x1', 0).attr('y1', 0).attr('x2', sxh).attr('y2', syh);
  svg.append('circle').attr('class', 'venus-mark').attr('cx', sxh).attr('cy', syh).attr('r', 4)
    .on('mousemove', (e) => tip(e, `The surface: local time ${hhmm(surface)} at the prime meridian, in a 117-Earth-day day`)).on('mouseleave', () => tip(null));
  emblem(svg, 'venus', lens, 0, -96);
  scriptText(svg, `${d.year}`, { ...S, h: 32, x: 0, y: -74 });
  scriptText(svg, `${pad2(d.cycle)} ${pad2(Math.floor(d.hour))}`, { ...S, h: 24, x: 0, y: -24 });
  const part = d.lit ? N.day : N.night;
  scriptText(svg, part.s, { ...S, h: 14, x: 0, y: 26, en: part.en });
  weekLine(svg, cal, d, rd, tip, S, 0, cal.script === 'latin' ? 54 : 64);
  drawEarthFromVenus(extra, cal, tip, rd);
  const legend = story ? storyLegend('venus', lens, d, N) : [
    ['ORBIT · YEAR', `outer dial: Venus’s trip around the Sun, starting at its northern spring equinox; today it is ${d.ls.toFixed(0)}° of the way round (this angle is written Lₛ)`],
    ['LIGHT · DARK', 'inner dial: the light and work cycle of a station drifting with the 4-day cloud tops (≈ 94-hour day)'],
    [`${d.year} · ${pad2(d.cycle)} ${pad2(Math.floor(d.hour))}`, `year ${d.year}, station cycle ${d.cycle}, hour ${Math.floor(d.hour)}`],
  ];
  if (story) {
    legend.unshift(
      [`${N.orbit.en} · ${N.year.en}`, `as ${N.people} name it: ${N.notes.orbit}`],
      [`${N.light.en} · ${N.dark.en}`, N.notes.light],
      ['◆', `fictional holidays of ${N.people}; hover for each`],
    );
  }
  return legend;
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

const marsPressure = (ls) => P.marsPressureSchematic(ls);

/** The Deep Brine's breath markers: how full the air is at each turn — empty at the Deep Exhale, half at the Lesser, full at the Full Breath. */
function breathShape(g, ls, x, y, r) {
  const s = g.append('g').attr('class', 'breath-mark').attr('transform', `translate(${x},${y})`);
  s.append('circle').attr('r', r).attr('class', 'breath-ring');
  if (ls === 250) s.append('circle').attr('r', r * 0.62).attr('class', 'breath-fill');
  if (ls === 345) s.append('path').attr('class', 'breath-fill').attr('d', `M${-r * 0.62},0 A${r * 0.62},${r * 0.62} 0 0 0 ${r * 0.62},0 Z`);
  if (ls === 60) s.append('path').attr('class', 'breath-fill').attr('d', `M${-r * 0.62},0 A${r * 0.62},${r * 0.62} 0 0 1 ${r * 0.62},0 Z`);
  return s;
}

function drawMars(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  const { lens, N, SCI, story } = lensOf('mars');
  svg.attr('viewBox', '-450 -400 900 800');
  const months = cal.months(d.year);
  const arc = d3.arc();
  const R = { outerIn: 232, outerOut: 300, tickIn: 196, tickOut: 228, climateOut: 190, climateMid: 170, climateIn: 150 };
  // Labels outside the ring, nudged at the sides as the gate names are.
  const outside = (ls, h) => {
    const [lx, ly] = at(ls, R.outerOut + 46);
    const side = ls === 90 || ls === 270;
    return { x: lx + (ls === 90 ? 40 : ls === 270 ? -40 : 0), y: side ? ly - 32 : ls === 0 ? ly - 30 : ly - (Math.cos((ls * Math.PI) / 180) > 0 ? h + 16 : 2) };
  };
  // The Gatekeepers' year: six climate stations of unequal length, cut by the weather, in place of twelve equal months.
  const st = lens === 'settlers' ? P.marsStationOf(rd + 0.5) : null;
  if (st) {
    P.MARS_STATIONS.forEach((s0, i) => {
      const l0 = s0.ls;
      const l1 = P.MARS_STATIONS[i + 1]?.ls ?? 360;
      const current = i + 1 === st.index;
      const sols = Math.round((P.MARS_YEAR_SOLS * (l1 - l0)) / 360);
      svg.append('path').attr('class', `mars-sector station${i % 2 ? ' alt' : ''}${current ? ' current' : ''}`)
        .attr('d', arc({ innerRadius: R.outerIn, outerRadius: R.outerOut, startAngle: (l0 / 360) * TAU, endAngle: (l1 / 360) * TAU }))
        .on('mousemove', (e) => tip(e, `${s0.name}, station ${i + 1} of 6: Lₛ ${l0}°–${l1}° · ${current ? `${st.sols} sols this year` : `about ${sols} sols`} — ${s0.note}`))
        .on('mouseleave', () => tip(null));
      scriptOnArc(svg, s0.name.toUpperCase(), { ...S, h: 13, r: (R.outerIn + R.outerOut) / 2 + 5, at: (l0 + l1) / 2, en: s0.name });
    });
  }
  // The Deep Brine's year: four breaths between the turns of the air, in place of twelve months.
  const br = lens === 'indigenous' ? P.marsBreathOf(rd + 0.5) : null;
  if (br) {
    P.MARS_BREATHS.forEach((b0, i) => {
      const l0 = b0.ls;
      const l1 = P.MARS_BREATHS[i + 1]?.ls ?? P.MARS_BREATHS[0].ls + 360;
      const current = i + 1 === br.index;
      svg.append('path').attr('class', `mars-sector station${i % 2 ? ' alt' : ''}${current ? ' current' : ''}`)
        .attr('d', arc({ innerRadius: R.outerIn, outerRadius: R.outerOut, startAngle: (l0 / 360) * TAU, endAngle: (l1 / 360) * TAU }))
        .on('mousemove', (e) => tip(e, `${b0.name}, breath ${i + 1} of 4: from the ${b0.turn} (Lₛ ${l0}°) to the next turn (Lₛ ${l1 % 360}°)${current ? ` · ${br.sols} sols this time` : ''} — ${b0.note}`))
        .on('mouseleave', () => tip(null));
      scriptOnArc(svg, b0.name.replace(/^The /, '').toUpperCase(), { ...S, h: 13, r: (R.outerIn + R.outerOut) / 2 + 5, at: (l0 + l1) / 2, en: b0.name });
    });
  }
  for (const m of months) {
    const a0 = (m.ls / 360) * TAU;
    const a1 = ((m.ls + 30) / 360) * TAU;
    const current = m.month === d.month;
    if (!st && !br) {
      svg.append('path').attr('class', `mars-sector${m.gate && lens !== 'indigenous' ? ' gate-sector' : ''}${current ? ' current' : ''}`)
        .attr('d', arc({ innerRadius: R.outerIn, outerRadius: R.outerOut, startAngle: a0, endAngle: a1 }))
        .on('mousemove', (e) => tip(e, `Month ${m.month}: Ls ${m.ls}°–${m.ls + 30}° · ${m.sols} sols · begins ${P.fmtUT(m.crossing)}${m.gate ? ` · gate: ${m.gate.name}` : ''}`))
        .on('mouseleave', () => tip(null));
      scriptOnArc(svg, pad2(m.month), { ...S, h: 16, r: (R.outerIn + R.outerOut) / 2 + 6, at: m.ls + 15 });
    }
    for (let s2 = 0; s2 < m.sols; s2 += 1) {
      const ang = m.ls + (s2 / m.sols) * 30;
      const [x1, y1] = at(ang, R.tickIn);
      const [x2, y2] = at(ang, s2 % 5 === 0 ? R.tickOut : R.tickOut - 10);
      svg.append('line').attr('class', `mars-sol${current && s2 + 1 === d.sol ? ' current' : ''}`).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    }
    if (m.gate && lens !== 'indigenous') { // the four gates are the settlers' tilt seasons; the Deep Brine mark the breath instead
      const [gx, gy] = at(m.ls, R.outerOut + 22);
      gateShape(svg, m.gate.marker, gx, gy, 9);
      if (lens !== 'indigenous') {
        const [lx, ly] = at(m.ls, R.outerOut + 46);
        const side = m.ls === 90 || m.ls === 270;
        scriptText(svg, m.gate.name.toUpperCase(), { ...S, h: 14, x: lx + (m.ls === 90 ? 40 : m.ls === 270 ? -40 : 0), y: side ? ly - 32 : m.ls === 0 ? ly - 30 : ly - 2 });
      }
      const [x1, y1] = at(m.ls, R.climateIn);
      const [x2, y2] = at(m.ls, R.outerOut + 8);
      svg.append('line').attr('class', 'gate-line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    }
  }
  festivalMarks(svg, d, cal, tip, (ls) => at(ls, R.outerOut + 10));
  if (lens === 'indigenous') {
    // The planet's breath: air pressure through the year, as the Deep Brine feel it.
    for (let ls = 0; ls < 360; ls += 3) {
      const p = marsPressure(ls + 1.5);
      svg.append('path').attr('class', 'mars-breath')
        .style('fill', `color-mix(in srgb, var(--merc-hot) ${Math.round(p * 90)}%, var(--merc-night))`)
        .attr('d', arc({ innerRadius: R.climateIn, outerRadius: R.climateOut, startAngle: (ls / 360) * TAU, endAngle: ((ls + 3.2) / 360) * TAU }))
        .on('mousemove', (e) => tip(e, `Lₛ ${ls}°: the air at ${Math.round(p * 100)}% of the way from its thinnest to its fullest (schematic, after the Viking pressure record)`))
        .on('mouseleave', () => tip(null));
    }
    for (const [ls, name] of N.breaths) {
      const o = outside(ls, 14);
      scriptText(svg, name.s, { ...S, h: 13, x: o.x, y: o.y, en: name.en });
      // A line across the ring and a breath marker, where the settlers have their gates.
      const [x1, y1] = at(ls, R.climateIn);
      const [x2, y2] = at(ls, R.outerOut + 8);
      svg.append('line').attr('class', 'gate-line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
      breathShape(svg, ls, ...at(ls, R.outerOut + 22), 8)
        .on('mousemove', (e) => tip(e, `${name.en} (Lₛ ${ls}°): ${{ 60: 'the lesser swell, as the north cap gives up its frost', 150: 'the thinnest air of the year, the south cap at its largest', 250: 'the fullest air of the year', 345: 'the lesser dip, as the north cap freezes' }[ls]}`)).on('mouseleave', () => tip(null));
    }
  } else {
    // The climate year: two lanes inside the sol ticks.
    for (const c of P.MARS_CLIMATE) {
      const lane = c.id.endsWith('cap') ? [R.climateIn, R.climateMid - 2] : [R.climateMid, R.climateOut];
      const active = d.ls >= c.from && d.ls < c.to;
      svg.append('path').attr('class', `mars-climate climate-${c.id}${active ? ' active' : ''}`)
        .attr('d', arc({ innerRadius: lane[0], outerRadius: lane[1], startAngle: (c.from / 360) * TAU, endAngle: (c.to / 360) * TAU }))
        .on('mousemove', (e) => tip(e, `${c.name} (Ls ${c.from}°–${c.to}°): ${c.note}`)).on('mouseleave', () => tip(null));
    }
  }
  // Perihelion and aphelion.
  for (const [ls, key] of [[P.MARS_PERIHELION_LS, 'peri'], [P.MARS_APHELION_LS, 'aph']]) {
    if (lens === 'indigenous') continue; // the Deep Brine feel the breath, not the orbit: the Full Breath marker takes this place
    const [x, y] = at(ls, R.outerOut + 8);
    svg.append('path').attr('class', 'apsis').attr('d', `M${x},${y} l-6,-10 h12 z`).attr('transform', `rotate(${ls} ${x} ${y})`);
    const [lx, ly] = at(ls, R.outerOut + 30);
    lensLabel(svg, cal, N[key], SCI[key], { ...S, h: 11, x: lx, y: ly - 5 });
  }
  for (const [ls, text] of N.holidays ?? []) holidayMark(svg, tip, ...at(ls, R.outerIn - 1), text, N.people);
  const [mx, my] = at(d.ls, R.tickIn - 14);
  svg.append('line').attr('class', 'hand').attr('x1', 0).attr('y1', 0).attr('x2', mx).attr('y2', my);
  sunSymbol(svg, mx, my, 8).on('mousemove', (e) => tip(e, `Ls ${d.ls.toFixed(2)}° · ${hhmm(d.mtc)} MTC`)).on('mouseleave', () => tip(null));
  svg.append('circle').attr('class', 'hub').attr('r', 140);
  emblem(svg, 'mars', lens, 0, -104);
  scriptText(svg, st ? `${d.year} · ${st.index} · ${pad2(st.sol)}` : br ? `${d.year} · ${br.index} · ${br.sol}` : cal.short(d), { ...S, h: 30, x: 0, y: -62 });
  scriptText(svg, hhmm(d.mtc).replace(':', ' : '), { ...S, h: 16, x: 0, y: -14 });
  const stamp = svg.append('g').attr('class', 'mars-stamp').attr('transform', 'translate(-70,34)').style('display', st ? 'none' : null);
  if (st) {
    // The station and the sol of it, in place of the month tally.
    scriptText(svg, `${st.station.name.toUpperCase()} SOL ${st.sol} OF ${st.sols}`, { ...S, h: 11, x: 0, y: 36, en: `${st.station.name}, sol ${st.sol} of ${st.sols}` });
    svg.append('rect').attr('class', 'hover-target').attr('x', -110).attr('y', 32).attr('width', 220).attr('height', cal.script === 'latin' ? 20 : 30)
      .on('mousemove', (e) => tip(e, `${st.station.name}, station ${st.index} of 6, sol ${st.sol} of ${st.sols}: ${st.station.note}. The Gatekeepers’ six stations follow the weather, not twelve equal arcs, so they run from 56 to 216 sols.`)).on('mouseleave', () => tip(null));
  }
  if (lens === 'indigenous') {
    // The Deep Brine's stamp begins with the last turn of the breath, not a gate.
    const last = [...N.breaths].map(([ls]) => ls).filter((ls) => ls <= d.ls).pop() ?? 345;
    breathShape(stamp, last, 0, 14, 9);
  } else gateShape(stamp, d.stamp.gate.marker, 0, 14, 10);
  for (let i = 0; i < (lens === 'indigenous' ? 0 : d.stamp.afterGate); i += 1) stamp.append('line').attr('class', 'cut').attr('x1', 22 + i * 7).attr('x2', 22 + i * 7).attr('y1', 4).attr('y2', 24);
  // The tally: the Gatekeepers count the sol of the month in five-sol bars; the Deep Brine the sol of the breath in ten-sol bars.
  const tally = br ? { bars: Math.floor(br.sol / 10), notches: br.sol % 10, step: 6, notch: 5 } : { bars: d.stamp.bars, notches: d.stamp.notches, step: 9, notch: 7 };
  for (let i = 0; i < tally.bars; i += 1) stamp.append('rect').attr('x', 44 + i * tally.step).attr('y', 4).attr('width', br ? 4 : 5).attr('height', 20);
  for (let i = 0; i < tally.notches; i += 1) stamp.append('line').attr('class', 'notch').attr('x1', 44 + tally.bars * tally.step + i * tally.notch).attr('x2', 44 + tally.bars * tally.step + i * tally.notch).attr('y1', 14).attr('y2', 24);
  if (br) stamp.attr('transform', `translate(${-(44 + tally.bars * tally.step + tally.notches * tally.notch) / 2},34)`);
  const scriptStory = story && cal.script !== 'latin'; // two-line script labels: the week line takes the climate line's place
  if (scriptStory) {
    // (the climate and breath stay in the legend and the Science lens)
  } else if (lens === 'indigenous') {
    const p = marsPressure(d.ls);
    const rising = marsPressure(d.ls + 2) > p;
    scriptText(svg, rising ? 'BREATHING IN' : 'BREATHING OUT', { ...S, h: 11, x: 0, y: 78, en: rising ? 'Breathing in' : 'Breathing out' });
  } else if (!st) { // the Settlers' station already names the weather
    const active = P.marsClimateAt(d.ls);
    if (active.length) scriptText(svg, active[0].name.toUpperCase(), { ...S, h: 11, x: 0, y: 78 });
  }
  if (lens === 'indigenous') weekLine(svg, cal, d, rd, tip, S, 0, scriptStory ? 70 : 96);
  if (lens === 'settlers') {
    // The five-sol Deimos week of the year, which sol of it, and a five-slot strip; or a Gate Day outside the weeks.
    const yearStart = cal.months(d.year)[0].startSol;
    const yearSols = cal.months(d.year + 1)[0].startSol - yearStart;
    const yw = P.marsYearWeek(d.msd - yearStart + 1, yearSols);
    const dw = yw.gate ? { week: 0, day: yw.gate, gate: true, gates: yw.gates } : yw;
    const days = N.deimosDays;
    const dayName = dw.gate ? { s: 'GATE DAY', en: `Gate Day ${dw.day} of ${dw.gates}` } : days[dw.day - 1];
    const weekTip = dw.gate
      ? `${dayName.en}: one of the 3 or 4 sols left over after the last full Deimos week of the year. They belong to no week: a pause before the New Year at First Light, like the five extra days at the end of the ancient Egyptian year or the Maya Wayeb.`
      : `Deimos week ${dw.week} of the year: sol ${dw.day} of 5, ${dayName.en}. The Gatekeepers count sols in fives because Deimos, the smaller of Mars’s two moons, comes back to the same place in their sky about every 5.3 sols. The five sols are named for its trip across the sky: Risesol, Highsol, Setsol, then Darksol and Watchsol while it is below the horizon. The real Deimos slips about a third of a sol each week against the names; the calendar card shows where it really is each night.`;
    if (dw.gate) scriptText(svg, `GATE DAY ${dw.day}`, { ...S, h: 11, x: 0, y: scriptStory ? 70 : 92, en: dayName.en });
    else scriptText(svg, `WEEK ${dw.week} ${dayName.s}`, { ...S, h: 11, x: 0, y: scriptStory ? 70 : 92, en: `Deimos week ${dw.week} · ${dayName.en}, sol ${dw.day} of 5` });
    svg.append('rect').attr('class', 'hover-target').attr('x', -110).attr('y', scriptStory ? 66 : 88).attr('width', 220).attr('height', scriptStory ? 50 : 40)
      .on('mousemove', (e) => tip(e, weekTip)).on('mouseleave', () => tip(null));
    const strip = svg.append('g').attr('class', 'deimos-strip').attr('transform', `translate(-45,${scriptStory ? 104 : 112})`);
    for (let i = 0; i < (dw.gate ? dw.gates : 5); i += 1) { // on the Gate Days, one slot each
      strip.append('rect').attr('class', `deimos-slot${i < dw.day ? ' done' : ''}${i === dw.day - 1 ? ' today' : ''}`).attr('x', i * 19).attr('y', 0).attr('width', 15).attr('height', 8).attr('rx', 2)
        .on('mousemove', (e) => tip(e, `${dw.gate ? `Gate Day ${i + 1}` : `${days[i].en}: sol ${i + 1} of the Deimos week`}${i === dw.day - 1 ? ' (today)' : ''}. ${weekTip}`)).on('mouseleave', () => tip(null));
    }
  }

  if (lens === 'settlers') marsSundial(svg, rd + 0.5, tip);
  drawMarsSky(extra, d, cal, tip, rd);
  drawEarthMars(extra, cal, tip, rd);
  const legend = story ? storyLegend('mars', lens, d, N) : [
    [cal.short(d), `civil year ${d.year} (a proposed count from 1 C.E.) · month ${d.month} · sol ${d.sol}. Scientific Mars Year ${d.marsYear} is a separate count, from 11 April 1955`],
    ['Tally', 'the date stamp under the time: the gate of the season, a cut for each month after it, then the sol counted through the month — each bar is five sols, each notch one more'],
    ['01 … 12', 'months: each is a 30° slice of Mars’s trip around the Sun, measured from the northern spring equinox (an angle scientists write Lₛ). Mars moves faster when it is nearer the Sun, so the months vary from 46 to 67 sols. Ticks are sols (Mars days)'],
    ['FIRST LIGHT · HIGH SUN · BALANCE · LONG NIGHT', 'the four gates: the northern spring equinox, summer solstice, autumn equinox and winter solstice (Lₛ 0°, 90°, 180°, 270°)'],
    ['inner rings', 'the climate year: aphelion cloud belt and dust storm season (outer lane), the polar caps retreating (inner lane)'],
    ['PERIHELION · APHELION', 'closest to and farthest from the Sun: dust storms gather near perihelion'],
  ];
  if (lens === 'settlers') {
    legend.unshift(
      ['Thaw · Cloudbelt · Stillness · Dustrise · Storm · Settling', 'the Gatekeepers’ six climate stations in place of twelve equal months: cut by the weather, from 56 sols (Settling) to 216 (Cloudbelt), because Mars moves slowly near aphelion and fast near perihelion. The hub gives the station number and the sol of it'],
      ['Deimos week', 'five sols, Risesol, Highsol, Setsol, Darksol and Watchsol (the rest day), named for the little moon Deimos crossing the sky: it comes back to the same place about every 5.3 sols. The strip shows today’s sol of the week; the calendar card shows where Deimos really is each night'],
      ['Gate Days', 'the 3 or 4 sols left at the end of the year after the last full week: they belong to no week, a pause before the New Year'],
      ['Sundial', 'bottom right: the Gatekeepers keep “temporal hours”, as Romans did: daylight cut into twelve equal hours and the night into twelve more, so an hour is longer in summer than in winter (about 56 to 68 minutes at Jezero Crater). The shadow points to the hour; at night the dial goes dark'],
      ['◆', 'fictional holidays of the Gatekeepers; hover for each'],
    );
  }
  if (lens === 'indigenous') {
    legend.unshift(
      ['Breath band', 'the inner band shows Mars’s air pressure through the year, which rises and falls by about 25–30% as part of the air (carbon dioxide) freezes onto each pole in its winter (a simplified curve, after the Viking landers’ measurements). The Deep Brine sense the sky only as this breath'],
      ['Long Exhale · Great Inhale · Great Exhale · Lesser Inhale', 'the Deep Brine’s four breaths, their months: the stretches between the four turns of the air, 154 to 191 sols, in place of twelve equal arcs of an orbit they cannot see. The hub gives the year, the breath and the sol of it'],
      ['Tally', 'for the Deep Brine: the turn the breath last passed, then the sol of the breath, each bar ten sols and each notch one more'],
      ['Tide · front', 'the line under the tally: their week and day. A front is a few sols of passing weather (in a calm they count ten-sols instead); the tide is the daily rise and fall of the air: Great Swell, Long Ebb, Lesser Swell, Lesser Ebb'],
      ['Lesser Fullness · Deep Exhale · Full Breath · Lesser Exhale', 'the Deep Brine’s holy days, at the four turns of the breath, marked by how full the air is: ○ empty at the Deep Exhale, ◒ at the Lesser Exhale, ◓ at the Lesser Fullness, ● full at the Full Breath. They replace the settlers’ four gates, which follow the tilt the Deep Brine cannot see'],
      ['◆', 'fictional holidays of the Deep Brine; hover for each'],
    );
  }
  return legend;
}

/**
 * The Gatekeepers' sundial: temporal hours at Jezero, as Roman and medieval
 * dials kept them — daylight from sunrise to sunset in twelve equal hours, the
 * night in twelve more, so the hours stretch in summer and shrink in winter.
 * The gnomon's shadow points to the current hour; at night the dial is dark.
 */
function marsSundial(svg, t, tip) {
  const h = P.marsTemporalHours(t);
  const cx = 350;
  const cy = 336;
  const r = 72;
  const g = svg.append('g').attr('class', `sundial${h.isDay ? '' : ' night'}`).attr('transform', `translate(${cx},${cy})`);
  // Hour k of 12 spans the angles from 180° (sunrise, east, left) to 0° (sunset); the shadow falls opposite the Sun.
  const ang = (k) => Math.PI - (k / 12) * Math.PI;
  g.append('path').attr('class', 'sundial-face').attr('d', `M${-r},0 A${r},${r} 0 0 1 ${r},0 Z`);
  for (let k = 0; k <= 12; k += 1) {
    const a = ang(k);
    g.append('line').attr('class', `sundial-line${k % 6 === 0 ? ' major' : ''}`).attr('x1', Math.cos(a) * 10).attr('y1', -Math.sin(a) * 10).attr('x2', Math.cos(a) * r).attr('y2', -Math.sin(a) * r);
  }
  [1, 6, 12].forEach((k) => { const a = ang(k - 0.5); g.append('text').attr('class', 'sundial-num').attr('x', Math.cos(a) * (r - 11)).attr('y', -Math.sin(a) * (r - 11) + 3).text(k); });
  if (h.isDay) {
    const frac = (t - h.sunrise) / h.daylight;
    const a = Math.PI - frac * Math.PI; // where the Sun is along the day; the shadow points the other way across the dial
    g.append('line').attr('class', 'sundial-shadow').attr('x1', 0).attr('y1', 0).attr('x2', Math.cos(Math.PI - a) * (r - 4)).attr('y2', -Math.sin(Math.PI - a) * (r - 4));
    g.append('path').attr('class', 'sundial-hour-now').attr('d', d3.arc()({ innerRadius: r - 4, outerRadius: r, startAngle: Math.PI / 2 - ang(h.hour - 1) + 0, endAngle: Math.PI / 2 - ang(h.hour) }));
  }
  g.append('line').attr('class', 'sundial-gnomon').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', -14);
  g.append('line').attr('class', 'sundial-base').attr('x1', -r - 6).attr('y1', 0).attr('x2', r + 6).attr('y2', 0);
  const what = h.isDay ? `Day hour ${h.hour}` : `Night hour ${h.hour}`;
  const len = Math.round(h.isDay ? h.dayHour : h.nightHour);
  g.append('text').attr('class', 'sundial-label').attr('y', 20).text(`${what} of 12 · ${len} min`);
  g.append('text').attr('class', 'sundial-sub').attr('y', 37).text(`Day hours ${Math.round(h.dayHour)} min, night ${Math.round(h.nightHour)}`);
  const fmt = (x) => P.fmtUT(x).replace(/^.*?, /, '');
  g.append('path').attr('class', 'hover-target').attr('d', `M${-r - 8},${42} L${-r - 8},${-r - 4} L${r + 8},${-r - 4} L${r + 8},${42} Z`)
    .on('mousemove', (e) => tip(e, `${what} of 12 at Jezero, ${len} minutes long. The Gatekeepers keep temporal hours, as Roman and medieval sundials did: daylight, sunrise (${fmt(h.sunrise)} UT) to sunset (${fmt(h.sunset)} UT), cut into twelve equal hours by the gnomon’s shadow, and the night into twelve more. This sol a day hour is ${Math.round(h.dayHour)} minutes and a night hour ${Math.round(h.nightHour)}; at Jezero the day hours stretch to about 68 minutes in northern summer and shrink to about 56 in winter.`))
    .on('mouseleave', () => tip(null));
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

/** Earth and Mars: signal delay, opposition and closest approach, conjunction, and an idealized transfer marker. */
function drawEarthMars(extra, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const em = P.earthMars(rd + 0.5);
  const W = 680;
  const rows = [
    ['SIGNAL', 'Signal', `${em.lightMinutes.toFixed(1)} min one way · ${em.distance.toFixed(2)} AU`],
    ['OPPOSITION', 'Opposition', `${P.fmtUT(em.nextOpposition).replace(/, .*/, '')} · in ${Math.round(em.nextOpposition - (rd + 0.5))} days (Earth between the Sun and Mars)`],
    ['CLOSEST', 'Closest approach', `${P.fmtUT(em.nextClosestApproach).replace(/, .*/, '')} · ${em.closestDistance.toFixed(3)} AU (near, but not at, opposition)`],
    ['TRANSFER', 'Idealized transfer marker', `${P.fmtUT(em.nextTransferMarker).replace(/, .*/, '')} · in ${Math.round(em.nextTransferMarker - (rd + 0.5))} days (Mars 44° ahead)`],
    ['CONJUNCTION', 'Conjunction', `${P.fmtUT(em.nextConjunction).replace(/, .*/, '')} · in ${Math.round(em.nextConjunction - (rd + 0.5))} days (Sun between: radio blackout)`],
  ];
  const H = 72 + rows.length * 36 + 40;
  const svg = extra.append('svg').attr('class', 'planet-extra earth-mars').attr('viewBox', `0 0 ${W} ${H}`);
  scriptText(svg, 'EARTH LINK', { ...S, h: 14, x: W / 2, y: 2 });
  rows.forEach(([label, english, text], i) => {
    const yy = 42 + i * 36;
    scriptText(svg, label, { ...S, h: 13, x: 20, y: yy, anchor: 'start', en: false });
    svg.append('text').attr('class', 'extra-value').attr('x', 200).attr('y', yy + 11).text(`${english}: ${text}`);
  });
  const y = 42 + rows.length * 36 + 4;
  wrapped(svg, 'The transfer marker is the 44° phase angle of a Hohmann transfer between circular orbits: a rule of thumb for an idealized Earth–Mars trip, not a mission launch period.', { x: 20, y, chars: 104 });
  wrapped(svg, modelNote(rd + 0.5), { x: 20, y: y + 32, chars: 104, cls: `axis-label${P.isExtrapolated(rd + 0.5) ? ' extrapolated' : ''}` });
}

/** The fitted range of the planet position model, and whether this date is outside it. */
function modelNote(t) {
  const { from, to, source } = P.PLANET_MODEL_RANGE;
  return P.isExtrapolated(t)
    ? `Extrapolated: this date is outside ${from}–${to}, the range the ${source} were fitted to; positions and event dates are less accurate.`
    : `Positions from the ${source}, fitted to ${from}–${to}.`;
}

// ---------------------------------------------------------------------------
// Jupiter: a station almanac.

function drawJupiter(svg, d, cal, tip, rd, extra) {
  const S = { script: cal.script, style: cal.style };
  const { lens, N, SCI, story } = lensOf('jupiter');
  const yearRing = lens === 'settlers'; // the Callistans' year of Earth passings, round the outside
  const top = yearRing ? -400 : -340;
  if (story) svg.attr('viewBox', `-340 ${top} 680 ${(cal.script === 'latin' ? 720 : 740) + (yearRing ? 80 : 0)}`); // room for the week line below
  // The face: the moons as nested rings turning in the 1 : 2 : 4 Laplace resonance, sunlight from the left.
  scriptText(svg, `${N.year.s} ${d.year}`, { ...S, h: 24, x: 0, y: yearRing ? -392 : -330, en: `${N.year.en} ${d.year}` });
  const radii = [120, 175, 230, 290];
  const theta = (m) => m.theta;
  const t = rd + 0.5;
  svg.append('rect').attr('class', 'jup-shadow').attr('x', 0).attr('y', -40).attr('width', 320).attr('height', 80);
  const cornerY = yearRing ? -362 : -300;
  sunSymbol(svg, -320, cornerY, 10);
  svg.append('text').attr('class', 'axis-label').attr('x', -300).attr('y', cornerY + 4).text('sunlight');
  emblem(svg, 'jupiter', lens, 300, cornerY);
  if (yearRing) {
    // Earth passes between Jupiter and the Sun about eleven times a Jovian year: the Callistans' stations of the year,
    // the seasons of the shortest signal and the easiest supply runs. Placed by Jupiter's solar longitude.
    const passes = [];
    let from = d.yearStart - 420;
    for (let k = 0; k < 16; k += 1) {
      const tp = A.nextSynodicEvent('jupiter', from, 0.5);
      if (tp > d.yearEnd + 420) break;
      passes.push({ t: tp, ls: P.sunFromPlanet('jupiter', tp).ls });
      from = tp + 1;
    }
    const inYear = passes.filter((p) => p.t >= d.yearStart && p.t < d.yearEnd);
    passes.forEach((p, i) => {
      const next = passes[i + 1];
      if (!next || next.t < d.yearStart || p.t >= d.yearEnd) return;
      const n = inYear.indexOf(p) + 1; // 0 for the station carried over from last year
      const current = p.t <= t && t < next.t;
      const l1 = next.ls < p.ls ? next.ls + 360 : next.ls;
      const e = A.heliocentricPosition('earth', p.t);
      const j = A.heliocentricPosition('jupiter', p.t);
      const au = Math.hypot(j.x - e.x, j.y - e.y, j.z - e.z);
      svg.append('path').attr('class', `jup-station${n % 2 ? ' alt' : ''}${current ? ' current' : ''}`)
        .attr('d', d3.arc()({ innerRadius: 300, outerRadius: 318, startAngle: (p.ls / 360) * TAU, endAngle: (l1 / 360) * TAU }))
        .on('mousemove', (e2) => tip(e2, `${n ? `Passing ${n} of Jovian year ${d.year}` : `The last passing of year ${d.year - 1}`}: Earth between Jupiter and the Sun on ${P.fmtUT(p.t).replace(/,.*$/, '')}, ${au.toFixed(2)} AU away (signals ${Math.round((au * 499) / 60)} minutes each way), until the next passing on ${P.fmtUT(next.t).replace(/,.*$/, '')}`))
        .on('mouseleave', () => tip(null));
      if (n) scriptOnArc(svg, `PASSING ${n}`, { ...S, h: 9, r: 309, at: (p.ls + l1) / 2, en: false });
    });
    const [jx, jy] = at(d.ls, 309);
    svg.append('circle').attr('class', 'jup-year-mark').attr('cx', jx).attr('cy', jy).attr('r', 5)
      .on('mousemove', (e2) => tip(e2, `Jupiter now, at Lₛ ${d.ls.toFixed(1)}° in Jovian year ${d.year}`)).on('mouseleave', () => tip(null));
  }
  if (story) weekLine(svg, cal, d, rd, tip, S, 0, (cal.script === 'latin' ? 320 : 340) + (yearRing ? 38 : 0));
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
    if (lens === 'indigenous' && m.id === 'europa') {
      // The Tideborn's world, rippling with the squeeze.
      for (const rr of [15, 21, 27]) svg.append('circle').attr('class', 'tide-ripple').attr('cx', mx).attr('cy', my).attr('r', rr);
    }
    svg.append('circle').attr('class', `jup-moon${m.behind && Math.abs(m.x) < 1 ? ' eclipsed' : ''}`).attr('cx', mx).attr('cy', my).attr('r', 9 - i * 0.5)
      .on('mousemove', (e) => tip(e, `${m.name}${story ? ` (${N.moons[i].en})` : ''}: period ${m.period.toFixed(2)} days${i < 3 ? ` (${[1, 2, 4][i]}× Io’s)` : ''}; ${m.behind && Math.abs(m.x) < 1 ? 'in Jupiter’s shadow' : `${m.theta.toFixed(0)}° from the far side`}`))
      .on('mouseleave', () => tip(null));
    lensLabel(svg, cal, N.moons[i], SCI.moons[i], { ...S, h: 11, x: mx, y: my + 12 });
  });
  holidayMark(svg, tip, radii[2], 0, N.holidays?.shadow, N.people);
  svg.append('ellipse').attr('class', 'jup-disk').attr('rx', 46).attr('ry', 43);
  const phi = P.laplaceArgument(t);
  scriptText(svg, `${N.laplace.s} ${Math.round(phi)}`, { ...S, h: 13, x: 0, y: yearRing ? 330 : 296, en: `${N.laplace.en} ${Math.round(phi)}°` });
  holidayMark(svg, tip, -110, yearRing ? 338 : 304, N.holidays?.never, N.people);

  drawJovianStrip(extra, d, cal, tip, rd);
  drawJovianAlmanac(extra, d, cal, tip, rd);
  const legend = story ? storyLegend('jupiter', lens, d, N) : [
    [`JOVIAN YEAR ${d.year}`, `Jovian year ${d.year}, counted from 1 C.E.; Jovian solar day ${d.sol} of the year`],
    ['IO · EUROPA · GANYMEDE · CALLISTO', 'the moons on their orbits, sunlight from the left; the band is Jupiter’s shadow. Io, Europa and Ganymede turn 4 : 2 : 1 like meshed gears (12, 24, 48 teeth)'],
    [`LAPLACE ${Math.round(phi)}`, `the Laplace angle λ(Io) − 3λ(Europa) + 2λ(Ganymede) stays near 180°, so the three can never line up on one side of Jupiter`],
  ];
  if (lens === 'settlers') {
    legend.unshift(
      [N.moons.map((x) => x.en).join(' · '), 'the moons as the Callistans use them: Ganymede’s 7.15-day orbit is the civil week, Europa’s the half-week, Io’s the work shift; Callisto is home'],
      ['Ledger year', 'Jupiter’s 3° tilt gives it almost no seasons: “only paperwork”'],
      ['◆', 'fictional holidays of the Callistans; hover for each'],
    );
  }
  if (lens === 'indigenous') {
    legend.unshift(
      [N.moons.map((x) => x.en).join(' · '), 'the moons as the Tideborn feel them, from under Europa’s ice: Io the Burner, Europa home, Ganymede the slow pull; Callisto, which is not locked into the others’ rhythm, the silent one'],
      ['Squeeze', 'Europa’s tide, every 3.55 days; the ripples mark the Tideborn’s ocean'],
      ['◆', 'fictional holidays of the Tideborn; hover for each'],
    );
  }
  return legend;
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
  const { lens, N, SCI, story } = lensOf('saturn');
  const B = d.ringOpening;
  // The year around the rings: Ls 0 (equinox) at the right.
  const rx = 300;
  const ry = Math.max(26, rx * Math.abs(Math.sin((B * Math.PI) / 180)) * 1.6);
  const pos = (lsDeg, k = 1) => [Math.cos((lsDeg * Math.PI) / 180) * rx * k, -Math.sin((lsDeg * Math.PI) / 180) * ry * k];
  const half = Math.max(ry * 1.08 + 12, 160) + 60;
  svg.attr('viewBox', `-360 ${-half} 720 ${2 * half}`);
  const ring = svg.append('g').attr('class', 'saturn-ring');
  for (const [k, cls] of [[1, 'ring-a'], [0.86, 'ring-b'], [0.7, 'ring-c']]) ring.append('ellipse').attr('class', cls).attr('rx', rx * k).attr('ry', ry * k);
  [0, 90, 180, 270].forEach((l, i) => {
    const [, y] = pos(l, 1.08);
    const equinox = l === 0 || l === 180;
    svg.append('circle').attr('class', `saturn-mark${equinox ? ' equinox' : ''}`).attr('cx', pos(l)[0]).attr('cy', pos(l)[1]).attr('r', equinox ? 7 : 4);
    const off = Math.max(Math.abs(y) + 12, 160);
    const ly = equinox ? pos(l)[1] + 22 : (l === 90 ? -off - 30 - (story ? 8 : 0) : off);
    lensLabel(svg, cal, N.marks[i], SCI.marks[i], { ...S, h: 12, x: equinox ? pos(l)[0] * 0.9 : 0, y: ly });
    // Equinox marks sit on the ring; the solstice points are hidden by the globe, so their marks go beside the label.
    if (equinox) holidayMark(svg, tip, pos(l)[0], pos(l)[1] - 14, N.holidays?.[l], N.people);
    else holidayMark(svg, tip, -78, ly + 9, N.holidays?.[l], N.people);
  });
  festivalMarks(svg, d, cal, tip, (ls) => pos(ls, 1.0));
  // The ring stations: the settlers' year by how open the rings look — Thin (edge-on, within 5°), Opening, Wide (18° and more), Closing — once on each face.
  let station = null;
  if (lens === 'settlers') {
    const stateAt = (t) => {
      const b = P.sunFromPlanet('saturn', t).declination;
      const a = Math.abs(b);
      const next = Math.abs(P.sunFromPlanet('saturn', t + 30).declination);
      const face = b >= 0 ? 'north face' : 'south face';
      return a < 5 ? 'Thin' : a >= 18 ? `Wide, ${face}` : next > a ? `Opening, ${face}` : `Closing, ${face}`;
    };
    const span = d.yearEnd - d.yearStart;
    const marks = [];
    let prev = stateAt(d.yearStart);
    let start = d.yearStart;
    for (let k = 1; k <= 360; k += 1) {
      const tk = d.yearStart + (span * k) / 360;
      const sk = k === 360 ? null : stateAt(tk);
      if (sk !== prev) { marks.push({ name: prev, from: start, to: tk }); prev = sk; start = tk; }
    }
    const tNow = rd + 0.5;
    station = marks.find((m) => tNow >= m.from && tNow < m.to) ?? marks[marks.length - 1];
    marks.forEach((m, i) => {
      const l0 = P.sunFromPlanet('saturn', m.from).ls;
      let l1 = P.sunFromPlanet('saturn', m.to - 1).ls;
      if (l1 < l0) l1 += 360;
      const pts = d3.range(l0, l1 + 0.5, 2).map((l) => pos(l, 1.1));
      const current = m === station;
      svg.append('path').attr('class', `saturn-station${i % 2 ? ' alt' : ''}${current ? ' current' : ''}`).attr('d', d3.line()(pts))
        .on('mousemove', (e) => tip(e, `${m.name}: ${P.fmtUT(m.from).replace(/,.*$/, '')} to ${P.fmtUT(m.to).replace(/,.*$/, '')}, about ${((m.to - m.from) / 365.25).toFixed(1)} Earth years`))
        .on('mouseleave', () => tip(null));
      const [bx, by] = pos(l0, 1.1);
      svg.append('circle').attr('class', 'saturn-station-edge').attr('cx', bx).attr('cy', by).attr('r', 2.5);
    });
  }
  const [sx, sy] = pos(d.ls);
  sunSymbol(svg, sx, sy, 9).on('mousemove', (e) => tip(e, `Ls ${d.ls.toFixed(1)}° · sunlight ${Math.abs(B).toFixed(1)}° ${B >= 0 ? 'north' : 'south'} of the ring plane`)).on('mouseleave', () => tip(null));
  // The globe with the rings' shadow across it, sunlit from above or below the ring plane.
  const Rg = 120;
  const globe = svg.append('g').attr('class', 'saturn-globe-g');
  globe.append('circle').attr('class', 'saturn-globe').attr('r', Rg);
  const clip = globe.append('clipPath').attr('id', 'saturn-clip');
  clip.append('circle').attr('r', Rg);
  const band = P.ringShadowBand(B);
  const latY = (lat) => -Math.sin((lat * Math.PI) / 180) * Rg;
  if (band) {
    const [a, b] = [band.from, band.to].sort((p, q) => p - q);
    globe.append('rect').attr('class', 'ring-shadow').attr('clip-path', 'url(#saturn-clip)')
      .attr('x', -Rg).attr('width', 2 * Rg).attr('y', latY(b)).attr('height', Math.max(1.5, latY(a) - latY(b)))
      .on('mousemove', (e) => tip(e, `The rings’ shadow lies across ${Math.abs(a).toFixed(0)}°–${Math.abs(b).toFixed(0)}° ${band.hemisphere} latitude at noon; it narrows to the equator at equinox and broadens toward solstice.`))
      .on('mouseleave', () => tip(null));
  }
  if (lens === 'indigenous') {
    // The Slow Ones' rain, falling in the summer hemisphere and moving pole to pole over the decades.
    const north = d.ls < 180;
    const rain = globe.append('g').attr('class', 'slow-rain').attr('clip-path', 'url(#saturn-clip)')
      .on('mousemove', (e) => tip(e, `Rain over the ${north ? 'northern' : 'southern'} lakes: on Titan the methane rain follows Saturn’s seasons from pole to pole`)).on('mouseleave', () => tip(null));
    for (let k = 0; k < 18; k += 1) {
      const x = -100 + (k * 37) % 200;
      const lat = 52 + ((k * 13) % 30);
      const y = latY(north ? lat : -lat);
      rain.append('line').attr('x1', x).attr('y1', y - 7).attr('x2', x - 3).attr('y2', y + 7);
    }
  }
  for (const lat of [-60, -30, 0, 30, 60]) globe.append('line').attr('class', 'globe-lat').attr('x1', -Rg * Math.cos((lat * Math.PI) / 180)).attr('x2', Rg * Math.cos((lat * Math.PI) / 180)).attr('y1', latY(lat)).attr('y2', latY(lat));
  emblem(svg, 'saturn', lens, -320, -half + 34);
  const quarter = Math.floor(d.ls / 90) + 1;
  const yearNo = lens === 'indigenous' ? (d.year - 1) * 4 + quarter : d.year;
  scriptText(svg, `${N.year.s} ${yearNo}`, { ...S, h: 18, x: 0, y: -70, en: `${N.year.en} ${yearNo}` });
  if (station) scriptText(svg, station.name.toUpperCase().replace(/,/g, ''), { ...S, h: 13, x: 0, y: 24, en: station.name });
  else scriptText(svg, d.season.toUpperCase(), { ...S, h: 13, x: 0, y: 24 });
  if (P.spokeSeason(B)) scriptText(svg, 'SPOKE SEASON', { ...S, h: 11, x: 0, y: 66 });
  weekLine(svg, cal, d, rd, tip, S, 0, cal.script === 'latin' ? 92 : 100);

  drawRingSection(extra, d, cal, tip);
  drawTitan(extra, d, cal, tip);
  const legend = story ? storyLegend('saturn', lens, d, N) : [
    ['EQUINOX · SOLSTICE', 'the year around the rings: at the equinoxes sunlight strikes the rings edge-on (last: May 2025)'],
    [`YEAR ${d.year}`, `Saturn year ${d.year}, counted from 1 C.E.; ${d.season}. The dark band on the globe is the rings’ shadow`],
    ['SPOKE SEASON', 'near equinox, dark radial “spokes” appear on the B ring (seen by Voyager, Hubble and Cassini)'],
  ];
  if (lens === 'settlers') {
    legend.unshift(
      ['Thin Day · Wide Rings', 'as the ring stations name the year: the Thin Day, when the rings vanish edge-on, comes about every 14.7 years'],
      ['◆', 'fictional holidays of the ring stations; hover for each'],
    );
  }
  if (lens === 'indigenous') {
    legend.unshift(
      [`Rain ${yearNo}`, `the Slow Ones count Saturn’s seasons, each 7.4 Earth years, as we count seasons: this is the ${yearNo}th since the count began (four to a Saturn year)`],
      ['Eye Closing · North Rains · South Rains', 'the equinoxes are “the ring closing its eye”; the solstices bring the long rains to one pole or the other'],
      ['Rain', 'the dashes on the globe: the summer hemisphere, where the rain falls now'],
      ['◆', 'fictional holidays of the Slow Ones; hover for each'],
    );
  }
  return legend;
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
  const { lens, N, SCI, story } = lensOf('uranus');
  svg.attr('viewBox', '-340 -260 680 520');
  const w = 150;
  const x0 = -310;
  const yearSpan = d.yearEnd - d.yearStart;
  for (let i = 0; i < 4; i += 1) {
    const x = x0 + i * (w + 10);
    const current = i + 1 === d.panel;
    svg.append('rect').attr('class', `uranus-panel${current ? ' current' : ''}`).attr('x', x).attr('y', -180).attr('width', w).attr('height', 260).attr('rx', 6);
    lensLabel(svg, cal, N.panels[i], SCI.panels[i], { ...S, h: 14, x: x + w / 2, y: -166 });
    for (let k = 0; k < 6; k += 1) svg.append('line').attr('class', 'uranus-rule').attr('x1', x + 12).attr('x2', x + w - 12).attr('y1', -120 + k * 30).attr('y2', -120 + k * 30);
    const startYear = gregorianFromFixed(Math.floor(d.yearStart + (yearSpan * i) / 4)).year;
    scriptText(svg, `${startYear}`, { ...S, h: 13, x: x + w / 2, y: 50 });
    if (current) {
      const frac = (d.ls - i * 90) / 90;
      svg.append('rect').attr('class', 'uranus-progress').attr('x', x + 12).attr('y', 30).attr('width', (w - 24) * frac).attr('height', 8);
    }
    holidayMark(svg, tip, x, -180, N.holidays?.[i], N.people);
  }
  if (lens === 'indigenous') {
    // The March: the sun's latitude through the year, which the Migrants follow under the ice.
    const xAt = (ls) => { const i = Math.min(3, Math.floor(ls / 90)); return x0 + i * (w + 10) + 12 + ((ls - i * 90) / 90) * (w - 24); };
    const yAt = (dec) => -45 - dec * 0.85;
    const pts = d3.range(0, 361, 2).map((f) => {
      const tt = d.yearStart + (f / 360) * yearSpan;
      const s = P.sunFromPlanet('uranus', tt);
      return { ls: Math.min(359.9, s.ls < 1 && f > 300 ? 359.9 : s.ls), dec: s.declination };
    });
    for (let i = 0; i < 4; i += 1) {
      const seg = pts.filter((p) => p.ls >= i * 90 && p.ls < (i + 1) * 90);
      svg.append('path').attr('class', 'march-path').attr('d', d3.line().x((p) => xAt(p.ls)).y((p) => yAt(p.dec))(seg))
        .on('mousemove', (e) => tip(e, 'The March: the sun’s latitude through the Uranus year. Up is north. The Migrants follow the light under Titania’s ice, turning around at each equinox')).on('mouseleave', () => tip(null));
    }
    const now = P.sunFromPlanet('uranus', rd + 0.5);
    svg.append('circle').attr('class', 'march-now').attr('cx', xAt(d.ls)).attr('cy', yAt(now.declination)).attr('r', 6)
      .on('mousemove', (e) => tip(e, `The Migrants now: the sun ${Math.abs(now.declination).toFixed(0)}° ${now.declination >= 0 ? 'north' : 'south'}; the march heads ${now.declination >= 0 ? 'north' : 'south'}`)).on('mouseleave', () => tip(null));
  }
  emblem(svg, 'uranus', lens, -290, -230);
  scriptText(svg, `${N.year.s} ${d.year}`, { ...S, h: 22, x: 0, y: -240, en: `${N.year.en} ${d.year}` });
  scriptText(svg, `${N.panel.s} ${d.panel} DAY ${d.habitatDay}`, { ...S, h: 22, x: 0, y: 120, en: `${N.panel.en} ${d.panel} Day ${d.habitatDay}` });
  weekLine(svg, cal, d, rd, tip, S, 0, cal.script === 'latin' ? 162 : 176);
  drawUranusLife(extra, d, cal, tip, rd);
  const legend = story ? storyLegend('uranus', lens, d, N) : [
    ['SPRING · SUMMER · AUTUMN · WINTER', 'the four seasonal panels (northern seasons), each about 21 Earth years; the number is the Earth year each began'],
    [`URANUS YEAR ${d.year}`, `Uranus year ${d.year}, from the northern spring equinox of ${gregorianFromFixed(Math.floor(d.yearStart)).year}`],
    [`PANEL ${d.panel} DAY ${d.habitatDay}`, `habitat day ${d.habitatDay} (Uranian solar days of 17.2 hours) of panel ${d.panel}`],
  ];
  if (lens === 'settlers') {
    legend.unshift(
      [N.panels.map((x) => x.en).join(' · '), 'the panels as generations: you belong to the panel you were born in, and contracts, land and debts are written in panels'],
      ['◆', 'fictional holidays of the Generations: the Turning at each equinox, Midsummer at each solstice; hover for each'],
    );
  }
  if (lens === 'indigenous') {
    legend.unshift(
      [N.panels.map((x) => x.en).join(' · '), 'the four stages of the Migrants’ march, following the light from pole to pole under Titania’s ice'],
      ['The March', 'the line: the sun’s latitude through the year (up is north), which the Migrants follow; the dot is now'],
      ['◆', 'the Turnings, when the whole people turns around; hover for each'],
    );
  }
  return legend;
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

function drawNeptune(svg, d, cal, tip, rd) {
  const S = { script: cal.script, style: cal.style };
  const { lens, N, SCI, story } = lensOf('neptune');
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
  [0, 90, 180, 270].forEach((l, i) => {
    const [x, y] = at(l, 250);
    svg.append('circle').attr('class', 'saturn-mark').attr('cx', at(l, 280)[0]).attr('cy', at(l, 280)[1]).attr('r', 4);
    // With the Witness band round the arc, the side labels move inward to clear it.
    const inset = lens === 'settlers' && (l === 90 || l === 270) ? (l === 90 ? -16 : 16) : 0;
    lensLabel(svg, cal, N.marks[i], SCI.marks[i], { ...S, h: 10, x: x + inset, y: y - 5 - (story && l === 180 && cal.script === 'latin' ? 12 : 0) });
  });
  festivalMarks(svg, d, cal, tip, (ls) => at(ls, 280));
  // The Archivists' year: stations of the volume set by Pluto, the Witness — Far, Near, and Within (inside Neptune's own orbit) —
  // the one world that keeps time with Neptune, twice round for every three volumes.
  let witness = null;
  if (lens === 'settlers') {
    const lonOf = (p) => (Math.atan2(p.y, p.x) * 180) / Math.PI;
    const plutoAt = (t) => { const p = P.plutoPosition(t); return { r: Math.hypot(p.x, p.y, p.z), lon: lonOf(p) }; };
    const stateOf = (r) => (r < 30.1 ? 'Within' : r < 40 ? 'Near' : 'Far');
    const span = d.yearEnd - d.yearStart;
    const runs = [];
    for (let k = 0; k <= 330; k += 1) {
      const tk = d.yearStart + (span * k) / 330;
      const st = stateOf(plutoAt(tk).r);
      if (!runs.length || runs[runs.length - 1].state !== st) runs.push({ state: st, from: tk, to: tk });
      runs[runs.length - 1].to = tk;
    }
    const tNow = rd + 0.5;
    runs.forEach((run, i) => {
      const l0 = P.sunFromPlanet('neptune', run.from).ls;
      let l1 = P.sunFromPlanet('neptune', run.to).ls;
      if (l1 < l0) l1 += 360;
      const current = tNow >= run.from && tNow <= run.to;
      const y0 = gregorianFromFixed(Math.floor(run.from)).year;
      const y1 = gregorianFromFixed(Math.floor(run.to)).year;
      svg.append('path').attr('class', `witness-station ${run.state.toLowerCase()}${current ? ' current' : ''}`)
        .attr('d', d3.arc()({ innerRadius: 284, outerRadius: 296, startAngle: (l0 / 360) * TAU, endAngle: (l1 / 360) * TAU }))
        .on('mousemove', (e) => tip(e, `Witness ${run.state.toLowerCase()}, ${y0}–${y1}: Pluto ${run.state === 'Within' ? 'inside Neptune’s orbit' : run.state === 'Near' ? 'nearer the Sun than 40 AU' : 'out toward its aphelion, beyond 40 AU'}`)).on('mouseleave', () => tip(null));
      if (current) witness = { ...run, y0, y1 };
    });
    const pl = plutoAt(tNow);
    const nl = lonOf(A.heliocentricPosition('neptune', tNow));
    const ang = d.ls + (pl.lon - nl);
    const pn = P.plutoPosition(tNow);
    const ne = A.heliocentricPosition('neptune', tNow);
    const apart = Math.hypot(pn.x - ne.x, pn.y - ne.y, pn.z - ne.z);
    const [wx, wy] = at(ang, 290);
    svg.append('circle').attr('class', 'witness-mark').attr('cx', wx).attr('cy', wy).attr('r', 6)
      .on('mousemove', (e) => tip(e, `Pluto, the Witness: ${pl.r.toFixed(1)} AU from the Sun, ${apart.toFixed(1)} AU from Neptune. Its direction from the Sun, on Neptune’s year. Orbit from JPL’s small-body database, good to about half a degree 1900–2100.`)).on('mouseleave', () => tip(null));
  }
  // History on the arc, by where Neptune was: discovery (1846) and one full orbit later (2011) land together.
  P.NEPTUNE_HISTORY.forEach((h, i) => {
    const t = rdOf(h.date);
    const ls = P.sunFromPlanet('neptune', t).ls;
    const [hx, hy] = at(ls, 248 - i * 16);
    svg.append('circle').attr('class', 'history-mark').attr('cx', hx).attr('cy', hy).attr('r', 5)
      .on('mousemove', (e) => tip(e, `${h.name}, ${h.date[0]}: ${h.note}`)).on('mouseleave', () => tip(null));
    if (i === 0) holidayMark(svg, tip, ...at(ls, 294), N.holidays?.found, N.people);
  });
  if (lens === 'indigenous') holidayMark(svg, tip, ...at(270, 294), N.holidays.geyser, N.people);
  const [px, py] = at(d.ls, 280);
  sunSymbol(svg, px, py, 9).on('mousemove', (e) => tip(e, `Neptune at Ls ${d.ls.toFixed(1)}°, ${(d.orbitFraction * 100).toFixed(1)}% through year ${d.year} (${y0}–${y1})`)).on('mouseleave', () => tip(null));
  svg.append('circle').attr('class', 'hub').attr('r', 200);
  if (lens === 'indigenous') {
    // The fall: Triton spiralling slowly inward, toward the ring it will become.
    const pts = d3.range(0, 3.2 * 360, 4).map((a) => at(a, 186 - (a / (3.2 * 360)) * 150));
    svg.append('path').attr('class', 'fallen-spiral').attr('d', d3.line()(pts))
      .on('mousemove', (e) => tip(e, 'Until the ring: tides are drawing Triton slowly inward; in a few billion years it will be torn apart and may become rings. The Fallen have always known')).on('mouseleave', () => tip(null));
  }
  emblem(svg, 'neptune', lens, 0, -178);
  scriptText(svg, `${N.year.s} ${d.year}`, { ...S, h: 22, x: 0, y: -150, en: `${N.year.en} ${d.year}` });
  scriptText(svg, `${d.tritonCycle} ${d.stationDay}`, { ...S, h: 30, x: 0, y: -105 });
  if (witness) {
    const shelf = Math.ceil(d.year / 3);
    const place = ((d.year - 1) % 3) + 1;
    const lc = archivistLongCount(d);
    const text = `Witness ${witness.state.toLowerCase()} · volume ${place} of shelf ${shelf}`;
    const shown = `${lc.text} · Witness ${witness.state.toLowerCase()}`;
    scriptText(svg, shown.toUpperCase().replace(/ · /g, ' '), { ...S, h: 10, x: 0, y: cal.script === 'latin' ? -62 : -68, en: shown });
    svg.append('rect').attr('class', 'hover-target').attr('x', -150).attr('y', -66).attr('width', 300).attr('height', 22)
      .on('mousemove', (e) => tip(e, `Long count ${lc.text}: shelf ${lc.shelf}, volume ${lc.volume}, quintet ${lc.quintet}, week ${lc.week}, day ${lc.day} — the Archivists write dates Maya-fashion, largest place first. ${text}. The Archivists number Neptune years as volumes and shelve them in threes: in three volumes Pluto goes round twice (the 3 : 2 resonance), so every shelf the two worlds return to the same arrangement, about 492 years. Within a volume, the stations follow the Witness: Far, Near, and Within, when Pluto passes inside Neptune’s orbit (${witness.state === 'Within' ? 'now' : 'last 1979–1999'}).`)).on('mouseleave', () => tip(null));
  }
  // The Triton track: the last 12 cycles of 5.88 days, the current one filling (draining, counted down, for the Archivists).
  lensLabel(svg, cal, N.triton, SCI.triton, { ...S, h: 13, x: 0, y: -36 });
  const backward = story;
  for (let k = 0; k < 12; k += 1) {
    const x = -165 + k * 28;
    const fill = k < 11 ? 1 : (backward ? 1 - d.tritonPhase : d.tritonPhase);
    svg.append('rect').attr('class', 'triton-cell').attr('x', x).attr('y', 0).attr('width', 24).attr('height', 40);
    svg.append('rect').attr('class', 'triton-fill').attr('x', x).attr('y', 40 - 40 * fill).attr('width', 24).attr('height', 40 * fill);
  }
  scriptText(svg, `${d.tritonCycle - 11}`, { ...S, h: 11, x: -153, y: 52 });
  scriptText(svg, `${d.tritonCycle}`, { ...S, h: 11, x: 155, y: 52 });
  weekLine(svg, cal, d, rd, tip, S, 0, 76);
  if (lens === 'settlers') {
    const left = Math.max(1, Math.ceil((1 - d.tritonPhase) * 5.877));
    scriptText(svg, `DAY ${left} TO FEAST`, { ...S, h: 12, x: 0, y: cal.script === 'latin' ? 104 : 116, en: `${left} ${left === 1 ? 'day' : 'days'} to the feast` });
  }
  if (lens === 'indigenous') scriptText(svg, 'UNTIL THE RING', { ...S, h: 12, x: 0, y: cal.script === 'latin' ? 104 : 116, en: 'Until the ring' });
  const legend = story ? storyLegend('neptune', lens, d, N) : [
    ['EQUINOX · SOLSTICE', `the outer arc: Neptune year ${d.year}, ${y0}–${y1}, with Earth decades as ticks and years every half-century`],
    [`${d.tritonCycle} ${d.stationDay}`, `station date: Triton cycle ${d.tritonCycle} since the year began, station day ${d.stationDay}`],
    ['TRITON', 'the Triton track: the last twelve 5.88-day cycles. Triton orbits backwards, against Neptune’s spin, and is slowly spiralling in; Voyager 2 saw nitrogen geysers in its southern summer'],
    ['● on the arc', 'discovery (1846, Galle), Voyager 2 (1989) and the first full orbit since discovery (2011) — the first and last at the same place'],
  ];
  if (lens === 'settlers') {
    legend.unshift(
      [`Volume ${d.year}`, 'the Archivists number Neptune years as volumes of the archive, each 164.8 Earth years, three volumes to a shelf'],
      [archivistLongCount(d).text, 'the long count under the date, written the Maya way, biggest unit first: shelf . volume . quintet (five weeks) . week . day'],
      ['Backward week', 'Triton’s 5.88-day backwards orbit is the week, and it counts down: the current cell drains toward the feast'],
      ['◆', 'Return Day, when Neptune comes back to where it was discovered; hover for it'],
    );
  }
  if (lens === 'indigenous') {
    legend.unshift(
      ['The spiral', 'Triton is falling: tides draw it slowly inward, toward the ring it will one day become'],
      ['Quiet · Vents · Geysers', 'the Fallen’s seasons, named by the nitrogen geysers that erupt when summer reaches Triton’s southern cap'],
      ['◆', 'Geyser Season; hover for it'],
    );
  }
  return legend;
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

/**
 * A people's lens legend for the parts of the face it shares with the Science
 * lens, in that people's terms (the Science lens has its own, more technical
 * list). Each draw function adds the people's own entries in front.
 */
function storyLegend(planet, lens, d, N) {
  const L = {
    mercury: () => ({
      settlers: [
        ['MIDNIGHT · DAWN · NOON · DUSK', 'where the Sun stands back at the home meridian, the line of the first mines; the towns themselves always stay at dusk'],
        ['Heat ring', 'how hot the ground is back at the home meridian each day: the towns roll west to keep ahead of the scorching noon'],
        [`${N.peri.en} · ${N.aph.en}`, 'the Sun closest (the towns halt; the Hot Noon festival) and farthest (the season for repairs and weddings)'],
        [`${d.cycle} ${d.ring} ${pad2(d.day)}`, `walk ${d.cycle} (the times their people have circled the world), orbit ${d.ring}, day ${d.day}`],
      ],
      indigenous: [
        ['MIDNIGHT · DAWN · NOON · DUSK', `each part of the Sun’s day, marked where it is finally felt in the ice, about ${N.lag ?? 21} days late`],
        [`${N.peri.en} · ${N.aph.en}`, 'the strongest and weakest heat pulses, weeks after the Sun’s closest and farthest points'],
        [`${d.cycle} ${d.ring} ${pad2(d.day)}`, `pulse ${d.cycle}, half ${d.ring}, day ${d.day}`],
      ],
    }),
    venus: () => ({
      settlers: [
        ['LIGHT · DARK', 'inner dial: the station’s drift-day, one trip round the planet on the winds, about two sleeps in sunlight and two in the dark'],
        [`${d.year} · ${pad2(d.cycle)} ${pad2(Math.floor(d.hour))}`, `year ${d.year}, drift-day ${d.cycle}, hour ${Math.floor(d.hour)}`],
      ],
      indigenous: [
        ['LIGHT · DARK', 'inner dial: a turn of the Veil on the four-day winds: they Open to the light, Bask, Fold at dusk and Dream'],
        [`${d.year} · ${pad2(d.cycle)} ${pad2(Math.floor(d.hour))}`, `year ${d.year}, turn ${d.cycle}, hour ${Math.floor(d.hour)}`],
      ],
    }),
    mars: () => ({
      settlers: [
        ['FIRST LIGHT · HIGH SUN · BALANCE · LONG NIGHT', 'the Gatekeepers’ four gates: the start of northern spring (their New Year), summer, autumn and winter'],
        ['inner rings', 'the weather their stations follow: the ice-cloud belt and the dust-storm season (outer lane), the polar caps shrinking (inner lane)'],
        [`${N.peri.en} · ${N.aph.en}`, 'the Sun closest and farthest; the great dust storms gather near the Southern Burn'],
        ['ticks', 'each tick is a sol (a Mars day, 24 h 40 min)'],
      ],
      indigenous: [
        ['ticks', 'each tick is a sol: to the Deep Brine, one air tide'],
      ],
    }),
    jupiter: () => ({
      settlers: [
        ['LAPLACE', 'why Io, Europa and Ganymede can never all line up on one side of Jupiter: the angle that measures it always stays near 180°. The Callistans took the story from the Tideborn'],
      ],
      indigenous: [
        ['LAPLACE', 'the Three Who Never Meet: Io, Europa and Ganymede can never all line up. This angle measures how far apart they stay; it never strays far from 180°'],
      ],
    }),
    saturn: () => ({
      settlers: [
        ['Globe', `Saturn year ${d.year}. The dark band across Saturn is the rings’ shadow, which falls on the winter hemisphere`],
      ],
      indigenous: [],
    }),
    uranus: () => ({
      settlers: [
        [`PANEL ${d.panel} DAY ${d.habitatDay}`, `day ${d.habitatDay} of the panel, counted in Uranus’s own days of 17.2 hours`],
      ],
      indigenous: [],
    }),
    neptune: () => ({
      settlers: [
        ['Arc', 'the current volume: one Neptune year of 164.8 Earth years, with Earth decades as ticks'],
        ['● on the arc', 'the archive’s landmarks: discovery (1846), Voyager 2 (1989), and Return Day (2011), when Neptune came back to where it was found'],
      ],
      indigenous: [
        ['Arc', 'one Neptune year, a short stretch of one of Triton’s long seasons'],
      ],
    }),
  };
  return L[planet]?.()[lens] ?? [];
}

const DRAW = { mercury: drawMercury, venus: drawVenus, mars: drawMars, jupiter: drawJupiter, saturn: drawSaturn, uranus: drawUranus, neptune: drawNeptune };

/** Render a planetary calendar's face and legend for fixed date rd (noon U.T.). */
export async function renderPlanetary(container, rd, cal, { tooltip, onLensChange }) {
  await scriptsReady;
  const tip = (e, text) => tooltip?.(e, text);
  const t = rd + 0.5;
  const d = cal.dateAt(t);
  const wrap = container.selectAll('.planetary').data([0]).join('div').attr('class', 'planetary');
  lensBar(wrap, cal.planet, () => renderPlanetary(container, rd, cal, { tooltip, onLensChange }).then(() => onLensChange?.()));
  const svg = face(wrap.selectAll('.planet-face-wrap').data([0]).join('div').attr('class', 'planet-face-wrap'), `planet-${cal.planet}`);
  const extra = wrap.selectAll('.planet-extras').data([0]).join('div').attr('class', 'planet-extras');
  extra.selectAll('*').remove();
  setNativeScript(cal.script === 'latin' ? null : cal.planet, getLens());
  const legend = DRAW[cal.planet](svg, d, cal, tip, rd, extra);
  const lens = getLens();
  if (lens === 'science') {
    // The Science lens: the planet's own panels, then why the calendar works (or, in the native-script edition, the lore).
    if (cal.galactic) {
      drawLore(extra, d, cal, rd);
      drawGalactic(extra, d, cal);
      legend.push(['◆', 'Galactic Standard festivals and holidays (Star Wars lore), placed through this planet’s year; hover for names']);
    } else drawWhy(extra, d, cal, rd);
  } else {
    // A people's lens: only that people — who they are, their holidays, and the science of their world.
    extra.selectAll('*').remove();
    drawStory(extra, cal, rd, lens);
    drawPeopleScience(extra, d, cal, rd, lens);
  }
  const list = wrap.selectAll('dl.planet-legend').data([0]).join('dl').attr('class', 'planet-legend');
  list.selectAll('div').data(legend).join((e) => { const r = e.append('div'); r.append('dt'); r.append('dd'); return r; })
    .call((r) => { r.select('dt').text((x) => x[0]); r.select('dd').text((x) => x[1]); });
  extra.raise(); // extra panels after the legend
  // The design note describes the Science lens's calendar; the peoples' lenses explain their own.
  wrap.selectAll('p.caption').data(lens === 'science' ? [0] : []).join('p').attr('class', 'caption')
    .text(`${cal.name}: ${cal.design}`);
  return d;
}
