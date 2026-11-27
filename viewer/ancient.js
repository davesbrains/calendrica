// Prehistoric calendars (Richards, Mapping Time, ch. 9), drawn with D3:
//
// - Megalithic (Thom): the Stonehenge alignment plan after Fig. 9.6, with
//   the sunrise, sunset and moonrise of the selected day swinging between the
//   solstice and standstill lines, and below it the 16 “months” of Table 9.1
//   as the sunrise point's journey along the horizon.
// - Lunar tally: a serpentine tally of marks after Marshack's reading of the
//   Blanchard plaque (Fig. 9.2), turning at each new and full moon, and the
//   current lunation as a notched stick after the Winnebago stick (Fig. 9.3).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { prehistoric as P, CALENDARS, gregorianFromFixed } from '../src/index.js';
import { moonPath } from './tithi.js';

const TEXT = '︎';
const SUN = `☉${TEXT}`;
const MOON = `☽${TEXT}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (rd) => { const g = gregorianFromFixed(rd); return `${g.day} ${MONTHS[g.month - 1]}`; };

/** Azimuth (° east of north) and distance to SVG coordinates, north up. */
const at = (az, r) => [r * Math.sin((az * Math.PI) / 180), -r * Math.cos((az * Math.PI) / 180)];
const keyed = (sel, cls, tag = 'g') => sel.selectAll(`:scope > ${tag}.${cls}`).data([0]).join(tag).attr('class', cls);

// ---------------------------------------------------------------------------
// Stonehenge plan (Fig. 9.6)

const M = 3.3; // px per metre
const RAY = 225; // the selected day's markers: between the Aubrey circle and the heel stone
// Sun rays reach further out than moon rays, so labels of rays only a few
// degrees apart (minor standstill vs cross-quarter) sit at different radii.
const rayLength = (a) => (a.body === 'sun' ? 345 : 285);
const labelRadius = (a) => rayLength(a) + 12;

/** Short two-line labels for the rays, in the manner of Fig. 9.6. */
function rayLabel(a) {
  const m = a.name.match(/^(Summer solstice|Winter solstice|Equinox|Cross-quarter \((?:May\/Aug|Nov\/Feb)\)|Major standstill|Minor standstill)(?: (northern|southern))? (sunrise|sunset|moonrise|moonset)$/);
  if (!m) return [a.name];
  const [, what, side, event] = m;
  if (what.startsWith('Cross')) return [what.replace('Cross-quarter ', 'Cross-quarter '), event];
  return [what, `${side ? `${side} ` : ''}${event}`];
}

function drawPlan(svg, rd, { tip }) {
  const year = gregorianFromFixed(rd).year;
  const rays = P.alignments(P.STONEHENGE, year);
  const sun = P.sunOnHorizon(rd, P.STONEHENGE);
  const moon = P.moonOnHorizon(rd, P.STONEHENGE);
  const plan = P.STONEHENGE_PLAN;

  svg.attr('viewBox', '-490 -420 980 840');

  // Earthworks, Aubrey holes, sarsens and trilithons: drawn once.
  keyed(svg, 'monument').each(function () {
    const g = d3.select(this);
    if (!g.select('circle').empty()) return;
    g.append('circle').attr('class', 'ditch').attr('r', plan.ditchRadius * M);
    g.append('circle').attr('class', 'aubrey').attr('r', plan.aubreyRadius * M);
    g.selectAll('circle.hole').data(d3.range(56)).join('circle').attr('class', 'hole').attr('r', 1.6)
      .attr('cx', (i) => at((i * 360) / 56, plan.aubreyRadius * M)[0])
      .attr('cy', (i) => at((i * 360) / 56, plan.aubreyRadius * M)[1]);
    // The avenue: two banks running out of the entrance toward midsummer sunrise.
    for (const side of [-1, 1]) {
      const [x0, y0] = at(P.STONEHENGE_AXIS + side * 12, plan.ditchRadius * M);
      const [dx, dy] = at(P.STONEHENGE_AXIS, 95 * M);
      g.append('line').attr('class', 'avenue').attr('x1', x0).attr('y1', y0).attr('x2', x0 + dx).attr('y2', y0 + dy);
    }
    // Sarsen circle: 30 uprights. Trilithon horseshoe: 5, open to the north-east.
    g.selectAll('rect.sarsen').data(d3.range(30)).join('rect').attr('class', 'sarsen')
      .attr('x', -3.4).attr('y', -1.8).attr('width', 6.8).attr('height', 3.6)
      .attr('transform', (i) => { const az = (i * 12) + 6; const [x, y] = at(az, plan.sarsenRadius * M); return `translate(${x},${y}) rotate(${az})`; });
    const horseshoe = [-95, -150, 180, 150, 95].map((d, i) => ({ az: P.STONEHENGE_AXIS + d, r: [10.5, 9, 8, 9, 10.5][i] }));
    g.selectAll('rect.trilithon').data(horseshoe).join('rect').attr('class', 'trilithon')
      .attr('x', -6).attr('y', -2.2).attr('width', 12).attr('height', 4.4)
      .attr('transform', (t) => { const [x, y] = at(t.az, t.r * M); return `translate(${x},${y}) rotate(${t.az})`; });
    const stone = (name, [az, r], cls, label) => {
      const [x, y] = at(az, r * M);
      const s = g.append('g').attr('class', `named-stone ${cls}`).attr('transform', `translate(${x},${y})`);
      s.append('circle').attr('r', cls === 'station' ? 6 : 5);
      if (cls === 'station') s.append('circle').attr('r', 2.2).attr('class', 'pip');
      s.append('text').attr('dy', cls === 'station' ? 17 : '0.35em').attr('dx', cls === 'heel' ? -9 : 0)
        .attr('text-anchor', cls === 'heel' ? 'end' : 'middle').text(label);
      s.attr('aria-label', name)
        .on('mousemove', (event) => tip(event, name))
        .on('mouseleave', () => tip(null));
    };
    stone('Heel stone', plan.heelStone, 'heel', 'Heel stone');
    stone('Slaughter stone', plan.slaughterStone, 'slaughter', '');
    for (const [n, pos] of Object.entries(plan.stationStones)) stone(`Station stone ${n}`, pos, 'station', n);
    // The station-stone rectangle and its diagonals (93–91, 94–92).
    const pt = (n) => at(plan.stationStones[n][0], plan.stationStones[n][1] * M);
    const rect = [91, 92, 93, 94, 91].map(pt);
    g.append('path').attr('class', 'station-rect').attr('d', d3.line()(rect));
    g.append('path').attr('class', 'station-diag').attr('d', d3.line()([pt(93), pt(91)]));
    g.append('path').attr('class', 'station-diag').attr('d', d3.line()([pt(94), pt(92)]));
    g.append('circle').attr('class', 'centre').attr('r', 2.5);
    g.append('text').attr('class', 'plan-label').attr('y', plan.aubreyRadius * M + 14).attr('x', 0).text('AUBREY CIRCLE');
    g.append('text').attr('class', 'plan-label').attr('y', plan.sarsenRadius * M + 13).attr('x', 0).text('SARSEN CIRCLE');
    // Compass and scale.
    const c = g.append('g').attr('class', 'compass').attr('transform', 'translate(-430,-350)');
    c.append('line').attr('y1', 18).attr('y2', -14);
    c.append('path').attr('d', 'M0,-20 L-5,-10 L5,-10 Z');
    c.append('text').attr('y', -26).text('N');
    const sc = g.append('g').attr('class', 'scale').attr('transform', 'translate(-450,370)');
    sc.append('path').attr('d', `M0,-5 V0 H${50 * M} V-5`);
    sc.append('text').attr('x', 0).attr('y', 14).text('0');
    sc.append('text').attr('x', 50 * M).attr('y', 14).text('50 m');
  });

  // Alignment rays for the selected era (they drift with the obliquity).
  const gRays = keyed(svg, 'rays');
  gRays.lower();
  const ray = gRays.selectAll('g.ray').data(rays, (a) => a.name).join((e) => {
    const s = e.append('g').attr('class', (a) => `ray ${a.body} ${a.kind}`);
    s.append('line').attr('x1', 0).attr('y1', 0);
    s.append('text');
    s.append('line').attr('class', 'hit').attr('x1', 0).attr('y1', 0);
    return s;
  });
  ray.selectAll('line').attr('x2', (a) => at(a.azimuth, rayLength(a))[0]).attr('y2', (a) => at(a.azimuth, rayLength(a))[1]);
  ray.select('text')
    .attr('transform', (a) => `translate(${at(a.azimuth, labelRadius(a)).join(',')})`)
    .attr('text-anchor', (a) => (a.azimuth < 10 || a.azimuth > 350 ? 'middle' : a.azimuth < 180 ? 'start' : 'end'))
    .each(function (a) {
      const lines = rayLabel(a);
      const c = Math.cos((a.azimuth * Math.PI) / 180);
      // Moon labels sit on the side of their ray's end nearer the centre, sun
      // labels on the far side, so the two families never share a line of text.
      const h = (lines.length - 1) * 14;
      const toward = a.body === 'moon';
      const y0 = c > 0.3 ? (toward ? 14 : -h - 14) : c < -0.3 ? (toward ? -h - 14 : 12) : -5;
      d3.select(this).selectAll('tspan').data(lines).join('tspan').attr('x', 0).attr('dy', (_, i) => (i ? 14 : y0 + 4)).text((t) => t);
    });
  ray.on('mousemove', (event, a) => tip(event, `${a.name} · azimuth ${a.azimuth.toFixed(1)}° · declination ${a.declination >= 0 ? '+' : ''}${a.declination.toFixed(2)}° (year ${year})`))
    .on('mouseleave', () => tip(null));

  // The selected day's sun and moon on the horizon.
  const live = [
    sun.sunriseAzimuth !== null && { id: 'sunrise', az: sun.sunriseAzimuth, glyph: SUN, text: `Sunrise on ${shortDate(rd)}: azimuth ${sun.sunriseAzimuth.toFixed(1)}°` },
    sun.sunsetAzimuth !== null && { id: 'sunset', az: sun.sunsetAzimuth, glyph: SUN, text: `Sunset on ${shortDate(rd)}: azimuth ${sun.sunsetAzimuth.toFixed(1)}°` },
    moon.moonriseAzimuth !== null && { id: 'moonrise', az: moon.moonriseAzimuth, glyph: MOON, text: `Moonrise on ${shortDate(rd)}: azimuth ${moon.moonriseAzimuth.toFixed(1)}° (moon's declination ${moon.declination.toFixed(1)}°)` },
  ].filter(Boolean);
  const gLive = keyed(svg, 'live');
  const l = gLive.selectAll('g.today').data(live, (d) => d.id).join((e) => {
    const s = e.append('g').attr('class', (d) => `today today-${d.id}`);
    s.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', -RAY + 22);
    s.append('circle').attr('cy', -RAY + 12).attr('r', 10);
    s.append('text').attr('class', 'body-glyph').attr('y', -RAY + 12).attr('dy', '0.36em');
    return s;
  });
  l.transition().duration(600).attrTween('transform', function (d) {
    const prev = this.__az ?? d.az;
    // Turn the short way round.
    const delta = ((d.az - prev + 540) % 360) - 180;
    this.__az = d.az;
    return (k) => `rotate(${prev + delta * k})`;
  });
  l.select('text').attr('transform', (d) => `rotate(${-d.az} 0 ${-RAY + 12})`).text((d) => d.glyph);
  l.on('mousemove', (event, d) => tip(event, d.text)).on('mouseleave', () => tip(null));

  return { year, sun, moon, rays };
}

// ---------------------------------------------------------------------------
// The megalithic year on the horizon (Table 9.1)

const H = { left: 118, right: 24, top: 26, row: 15, width: 860 };

function drawHorizonYear(svg, rd, { tip, onSelect }) {
  const cal = CALENDARS.megalithic;
  const date = cal.fromFixed(rd);
  const months = cal.structure(date.year);
  const first = cal.toFixed({ year: date.year, month: 1, day: 1 });
  const days = d3.range(cal.daysInYear(date.year)).map((i) => {
    const day = first + i;
    const { sunriseAzimuth } = P.sunOnHorizon(day, P.STONEHENGE);
    return { rd: day, i, az: sunriseAzimuth };
  });
  const height = H.top + 16 * H.row + 34;
  svg.attr('viewBox', `0 0 ${H.width} ${height}`);
  const x = d3.scaleLinear().domain([40, 140]).range([H.left, H.width - H.right]);
  const yOf = (i) => H.top + (i / days.length) * 16 * H.row;

  let start = 0;
  const bands = months.map((m) => { const b = { ...m, start, end: start + m.days }; start += m.days; return b; });
  keyed(svg, 'bands').selectAll('g.band').data(bands, (b) => b.month).join((e) => {
    const s = e.append('g').attr('class', (b) => `band${b.month % 2 ? '' : ' even'}${b.event ? ' festival' : ''}`);
    s.append('rect');
    s.append('text').attr('class', 'band-label').attr('x', H.left - 8).attr('text-anchor', 'end');
    return s;
  })
    .classed('current', (b) => b.month === date.month)
    .call((s) => s.select('rect').attr('x', H.left).attr('width', H.width - H.left - H.right)
      .attr('y', (b) => yOf(b.start)).attr('height', (b) => yOf(b.end) - yOf(b.start)))
    .call((s) => s.select('text').attr('y', (b) => (yOf(b.start) + yOf(b.end)) / 2).attr('dy', '0.35em')
      .text((b) => `${b.month}${b.event ? ` · ${b.event}` : ''}`))
    .on('click', (_, b) => onSelect(first + b.start))
    .on('mousemove', (event, b) => tip(event, `Month ${b.month}${b.event ? ` (${b.event})` : ''}: ${b.days} days from ${shortDate(first + b.start)}${P.THOM_LATER_FEASTS[b.month] ? ` · later ${P.THOM_LATER_FEASTS[b.month]}` : ''}`))
    .on('mouseleave', () => tip(null));

  // Axis: azimuth along the eastern horizon.
  const axis = keyed(svg, 'h-axis').attr('transform', `translate(0,${H.top + 16 * H.row + 4})`);
  axis.call(d3.axisBottom(x).tickValues([45, 60, 75, 90, 105, 120, 135]).tickFormat((d) => `${d}°`).tickSizeOuter(0));
  keyed(svg, 'h-title', 'text').attr('x', (x(40) + x(140)) / 2).attr('y', height - 2).attr('text-anchor', 'middle')
    .text('Sunrise azimuth at Stonehenge (north-east ← east → south-east)');
  keyed(svg, 'h-east', 'line').attr('x1', x(90)).attr('x2', x(90)).attr('y1', H.top).attr('y2', H.top + 16 * H.row);

  const path = d3.line().x((d) => x(d.az)).y((d) => yOf(d.i + 0.5)).curve(d3.curveMonotoneY);
  keyed(svg, 'sun-path', 'path').attr('d', path(days.filter((d) => d.az !== null)));
  const sel = days.find((d) => d.rd === rd);
  const marker = keyed(svg, 'sun-now');
  if (marker.select('circle').empty()) {
    marker.append('line');
    marker.append('circle').attr('r', 8);
    marker.append('text').attr('class', 'body-glyph').attr('dy', '0.36em');
  }
  marker.transition().duration(400).attr('transform', `translate(${x(sel.az)},${yOf(sel.i + 0.5)})`);
  marker.select('line').attr('x1', -x(sel.az) + H.left).attr('x2', 0);
  marker.select('text').text(SUN);
  marker.on('mousemove', (event) => tip(event, `${shortDate(rd)}: the sun rises at ${sel.az.toFixed(1)}°`)).on('mouseleave', () => tip(null));
}

/** The megalithic view: the Stonehenge plan and the year on the horizon. */
export function renderMegalithic(container, rd, { tooltip, onSelect }) {
  const tip = (event, text) => tooltip?.(event, text);
  const wrap = container.selectAll('.megalithic').data([0]).join((e) => {
    const w = e.append('div').attr('class', 'megalithic');
    w.append('svg').attr('class', 'stonehenge').attr('role', 'img').attr('aria-label', 'Alignments at Stonehenge');
    w.append('p').attr('class', 'caption').text('Alignments at Stonehenge, after Fig. 9.6. Lines from the centre point to sunrise and sunset at the solstices, equinoxes and cross-quarter days, and to moonrise and moonset at the moon’s major and minor standstills, computed for the selected year. The ☉ and ☽ markers are the selected day’s sunrise, sunset and moonrise.');
    w.append('svg').attr('class', 'horizon-year').attr('role', 'img').attr('aria-label', 'The megalithic year on the horizon');
    w.append('p').attr('class', 'caption').text('Thom’s 16 “months” (Table 9.1) as the sunrise point’s journey along the horizon: north to the midsummer limit, south to midwinter, and back. Click a month to go to it.');
    return w;
  });
  const info = drawPlan(wrap.select('svg.stonehenge'), rd, { tip });
  drawHorizonYear(wrap.select('svg.horizon-year'), rd, { tip, onSelect });
  return info;
}

// ---------------------------------------------------------------------------
// Lunar tally (Figs 9.2 and 9.3)

const T = { step: 21, row: 46, left: 40, r: 7.5 };

function moonMark(sel, r) {
  sel.append('circle').attr('class', 'tally-dark').attr('r', r);
  sel.append('path').attr('class', 'tally-lit');
  sel.append('circle').attr('class', 'tally-ring').attr('r', r + 3.5);
}

function drawSerpentine(svg, rd, { tip, onSelect }) {
  const here = CALENDARS['lunar-tally'].fromFixed(rd);
  const lunations = [here.lunation - 1, here.lunation, here.lunation + 1].map(P.lunationDays);
  // Runs break at each new moon and at the day after full moon, as in Fig. 9.2.
  const runs = [];
  for (const l of lunations) {
    runs.push({ lunation: l.lunation, moon: l.moonName, days: l.days.slice(0, l.fullIndex + 1) });
    runs.push({ lunation: l.lunation, moon: l.moonName, days: l.days.slice(l.fullIndex + 1) });
  }
  // Boustrophedon: each run starts beneath where the last ended and runs back.
  let x = 0;
  const marks = [];
  const turns = [];
  runs.forEach((run, k) => {
    const dir = k % 2 ? -1 : 1;
    run.days.forEach((d, i) => {
      if (i > 0) x += dir * T.step;
      marks.push({ ...d, lunation: run.lunation, moon: run.moon, x, y: k * T.row });
    });
    if (k < runs.length - 1) turns.push({ x, y: k * T.row, dir });
  });
  const xs = d3.extent(marks, (m) => m.x);
  const width = xs[1] - xs[0] + 2 * T.left + 40;
  const height = runs.length * T.row + 12;
  svg.attr('viewBox', `${xs[0] - T.left - 20} -28 ${width} ${height}`);

  const line = keyed(svg, 'serpent', 'path');
  const pts = [];
  runs.forEach((_, k) => {
    const row = marks.filter((m) => m.y === k * T.row);
    pts.push(`M${row[0].x},${row[0].y + 14} L${row[row.length - 1].x},${row[0].y + 14}`);
  });
  turns.forEach((t) => {
    const r = T.row / 2;
    pts.push(`M${t.x},${t.y + 14} A${r} ${r} 0 0 ${t.dir > 0 ? 1 : 0} ${t.x},${t.y + 14 + T.row}`);
  });
  line.attr('d', pts.join(' '));

  const g = keyed(svg, 'marks').selectAll('g.mark').data(marks, (m) => m.rd).join((e) => {
    const s = e.append('g').attr('class', 'mark');
    moonMark(s, T.r);
    return s;
  })
    .attr('transform', (m) => `translate(${m.x},${m.y})`)
    .classed('invisible', (m) => !m.visible)
    .classed('full', (m) => Boolean(m.full))
    .classed('selected', (m) => m.rd === rd)
    .classed('other-lunation', (m) => m.lunation !== here.lunation);
  g.select('path.tally-lit').attr('d', (m) => (m.visible ? moonPath(T.r, m.phase) : null));
  g.on('click', (_, m) => onSelect(m.rd))
    .on('mousemove', (event, m) => tip(event, `${shortDate(m.rd)} · day ${m.day} of lunation ${m.lunation}${m.firstCrescent ? ' · first crescent' : ''}${m.full ? ` · full: the ${m.moon.name}${m.moon.blue ? ' (a blue moon)' : ''}` : ''}${m.lastCrescent ? ' · last crescent' : ''}${m.visible ? '' : ' · moon invisible'}`))
    .on('mouseleave', () => tip(null));

  keyed(svg, 'row-labels').selectAll('text').data(runs).join('text').attr('class', 'row-label')
    .attr('x', (run, k) => (k % 2 ? marks.find((m) => m.rd === run.days[0].rd).x + 16 : marks.find((m) => m.rd === run.days[0].rd).x - 16))
    .attr('y', (_, k) => k * T.row - 12)
    .attr('text-anchor', (_, k) => (k % 2 ? 'end' : 'start'))
    .text((run, k) => (k % 2 ? `waning · ${run.days.length}` : `${run.moon.name}${run.moon.blue ? ' (blue)' : ''} · lunation ${run.lunation} · waxing · ${run.days.length}`));
}

function drawStick(svg, rd, { tip, onSelect }) {
  const here = CALENDARS['lunar-tally'].fromFixed(rd);
  const l = P.lunationDays(here.lunation);
  const step = 26;
  const w = l.length * step + 60;
  svg.attr('viewBox', `-30 -50 ${w} 120`);
  keyed(svg, 'stick', 'rect').attr('x', -16).attr('y', -12).attr('width', l.length * step + 6).attr('height', 24).attr('rx', 4);
  const g = keyed(svg, 'notches').selectAll('g.notch').data(l.days, (d) => d.rd).join((e) => {
    const s = e.append('g').attr('class', 'notch');
    s.append('line').attr('y1', -12).attr('y2', 12);
    s.append('rect').attr('class', 'hit').attr('x', -step / 2).attr('width', step).attr('y', -40).attr('height', 64);
    s.append('text').attr('class', 'sign').attr('y', -22).attr('text-anchor', 'middle');
    return s;
  })
    .attr('transform', (d) => `translate(${(d.day - 1) * step},0)`)
    .classed('selected', (d) => d.rd === rd)
    .classed('invisible', (d) => !d.visible);
  // Signs above the stick, as on the Winnebago stick: invisibility (·),
  // crescents (☽ waxing, ☾ waning), and the full moon (○).
  g.select('text.sign').text((d) => (d.full ? '○' : d.firstCrescent ? `☽${TEXT}` : d.lastCrescent ? `☾${TEXT}` : d.visible ? '' : '·'));
  g.on('click', (_, d) => onSelect(d.rd))
    .on('mousemove', (event, d) => tip(event, `${shortDate(d.rd)} · day ${d.day} of ${l.length}${d.firstCrescent ? ' · first crescent' : ''}${d.full ? ` · full: the ${l.moonName.name}` : ''}${d.lastCrescent ? ' · last crescent' : ''}${d.visible ? '' : ' · moon invisible'}`))
    .on('mouseleave', () => tip(null));
  keyed(svg, 'stick-name', 'text').attr('x', -16).attr('y', -36).text(`${l.moonName.name}${l.moonName.blue ? ' · a blue moon' : ''}`);
  // Brackets for the three 10-day periods.
  const tens = [[0, 10], [10, 20], [20, l.length]];
  keyed(svg, 'tens').selectAll('g').data(tens).join((e) => { const s = e.append('g'); s.append('path'); s.append('text').attr('text-anchor', 'middle'); return s; })
    .call((s) => s.select('path').attr('d', ([a, b]) => `M${a * step - 6},22 V30 H${(b - 1) * step + 6} V22`))
    .call((s) => s.select('text').attr('x', ([a, b]) => ((a + b - 1) * step) / 2).attr('y', 44).text(([a, b]) => b - a));
}

/** The lunar tally view: a serpentine of three lunations and the current one as a stick. */
export function renderTally(container, rd, { tooltip, onSelect }) {
  const tip = (event, text) => tooltip?.(event, text);
  const wrap = container.selectAll('.tally').data([0]).join((e) => {
    const w = e.append('div').attr('class', 'tally');
    w.append('svg').attr('class', 'serpentine').attr('role', 'img').attr('aria-label', 'Serpentine lunar tally');
    w.append('p').attr('class', 'caption').text('A tally of days in the manner Marshack reads the Blanchard plaque (Figs 9.1–9.2): one mark a day, the line turning back at each new and full moon. Three real lunations around the selected day; dots are days the moon cannot be seen. Each is labelled with the traditional name of its full moon (Old Farmer’s Almanac, after mostly Algonquian names; peoples’ own names varied).');
    w.append('svg').attr('class', 'stick-svg').attr('role', 'img').attr('aria-label', 'Calendar stick for the current lunation');
    w.append('p').attr('class', 'caption').text('The current lunation as a notched stick, after the Winnebago calendar stick of 1825 (Fig. 9.3): days of invisibility, the first and last crescents and the full moon marked, in periods of ten days.');
    return w;
  });
  drawSerpentine(wrap.select('svg.serpentine'), rd, { tip, onSelect });
  drawStick(wrap.select('svg.stick-svg'), rd, { tip, onSelect });
  const here = CALENDARS['lunar-tally'].fromFixed(rd);
  const l = P.lunationDays(here.lunation);
  return { lunation: l, day: l.days[here.day - 1] };
}
