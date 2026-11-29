// The Star Wheel: an all-sky chart for the shared date and place at a chosen
// local observing time, after the style of a monthly evening sky map. The
// zenith is the centre and the horizon the rim (azimuthal equidistant); the
// chart is read held overhead, so with north at the top, east is on the left.
// A latitude slider overrides the place's latitude for this view only.
// Astronomy in src/astronomy/star-wheel.js; time and link state in
// star-wheel-state.js; catalog in data/star-wheel.json (d3-celestial, BSD-3).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { astronomy as A, gregorianFromFixed, gregorian } from '../src/index.js';
import { getPlace, placeKey } from './sky.js';
import * as S from './star-wheel-state.js';
import { moonPath } from './tithi.js';
import { drawPlanisphere } from './planisphere.js';

const R = 270;
const LABEL_MAG = 1.6; // star names shown at the default density: the brightest stars only
const DIRECTIONS = [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']];

let catalog = null;
export const catalogReady = fetch(new URL('data/star-wheel.json', import.meta.url)).then((r) => r.json()).then((d) => { catalog = d; });

/** The wheel's own state: observing time, latitude override (null = the place's), display toggles, selection. */
export const sw = { minutes: S.DEFAULT_MINUTES, latitude: null, forPlace: null, lines: true, labels: true, solar: true, selected: null, view: 'wheel' };

/** Apply parsed link parameters (after the shared place has been set from the link). */
export function applyLink(parsed) {
  if (parsed.minutes !== null) sw.minutes = parsed.minutes;
  sw.latitude = parsed.latitude;
  sw.view = parsed.view ?? 'wheel';
  sw.forPlace = placeKey();
}
/** The wheel's hash parameters. */
export const linkParams = (ring) => S.serializeParams({ minutes: sw.minutes, latitude: sw.latitude, place: getPlace(), view: sw.view, ring });

const fmtLat = (x) => `${Math.abs(x).toFixed(1)}° ${x > 0 ? 'N' : x < 0 ? 'S' : ''}`.trim();
const fmtDate = (rd) => { const g = gregorianFromFixed(rd); return `${g.day} ${gregorian.monthName(g.month)} ${g.year}`; };
const describe = (o) => `${o.name}: altitude ${o.alt.toFixed(1)}°, azimuth ${o.az.toFixed(1)}° (${A.compassPoint(o.az)})`;

/** Everything the chart shows at this state: frame, sky state, stars, lines, labels, bodies. */
function compute(rd, place) {
  const zone = S.zoneOf(place);
  const local = S.localToMoment(rd, sw.minutes, zone);
  const lat = sw.latitude ?? place.location.latitude;
  const frame = A.horizonFrame(local.moment, lat, place.location.longitude);
  const sky = A.skyState(frame);
  const stars = [];
  for (const [hip, ra, dec, mag] of catalog.stars) {
    const h = frame.fromJ2000(ra, dec);
    if (h.alt >= 0) stars.push({ hip, mag, alt: h.alt, az: h.az, ra, dec, name: catalog.names[hip] ?? null });
  }
  const lines = [];
  const labels = [];
  for (const [id, name, rank, lra, ldec, polylines] of catalog.constellations) {
    const segs = [];
    for (const pl of polylines) for (let i = 1; i < pl.length; i += 1) { const s = A.clipSegment(frame, pl[i - 1], pl[i]); if (s) segs.push(s); }
    if (segs.length) lines.push({ id, name, segs });
    const lh = frame.fromJ2000(lra, ldec);
    if (rank === 1 && lh.alt >= 8) labels.push({ name, alt: lh.alt, az: lh.az });
  }
  const system = A.solarSystem(frame);
  const bodies = [...(sky.sun.alt >= 0 ? [{ ...sky.sun, mag: -26 }] : []), ...system.bodies.filter((b) => b.alt >= 0)];
  return { zone, local, lat, frame, sky, stars, lines, labels, bodies, system };
}

/**
 * Render the Star Wheel into container for date rd. Callbacks: onChange()
 * when the wheel's own state changes (to update the link), onDate(rd) when an
 * action moves the shared date, tooltip(event, text).
 */
export async function renderStarWheel(container, rd, { onChange, onDate, tooltip, ring }) {
  await catalogReady;
  const place = getPlace();
  if (sw.forPlace !== placeKey(place)) { sw.latitude = null; sw.forPlace = placeKey(place); } // a new place clears the override
  const root = container.selectAll('.sw').data([0]).join((e) => build(e.append('div').attr('class', 'sw')));
  const redraw = () => draw(root, rd, place, tooltip, { ring, onDate, onChange });
  // Controls: wired on each render so their closures see this date and place.
  const changed = () => { redraw(); onChange(); };
  root.select('.sw-time-input').on('change', function () {
    const [h, m] = this.value.split(':').map(Number);
    if (Number.isFinite(h) && Number.isFinite(m)) { sw.minutes = h * 60 + m; changed(); }
  });
  const step = (delta) => {
    let minutes = sw.minutes + delta;
    let day = rd;
    while (minutes < 0) { minutes += 1440; day -= 1; }
    while (minutes >= 1440) { minutes -= 1440; day += 1; }
    sw.minutes = minutes;
    if (day !== rd) onDate(day); else changed();
  };
  root.select('.sw-back').on('click', () => step(-60));
  root.select('.sw-forward').on('click', () => step(60));
  root.select('.sw-now').on('click', () => {
    const now = S.momentToLocal(S.momentFromMs(Date.now()), S.zoneOf(place));
    sw.minutes = now.minutes;
    if (now.rd !== rd) onDate(now.rd); else changed();
  });
  const setLat = (value, from) => {
    const v = Math.max(-90, Math.min(90, Math.round(value * 10) / 10));
    sw.latitude = Math.abs(v - place.location.latitude) < 0.05 ? null : v;
    if (from !== 'slider') root.select('.sw-lat-slider').property('value', v);
    if (from !== 'number') root.select('.sw-lat-number').property('value', v);
    changed();
  };
  root.select('.sw-lat-slider').on('input', function () { setLat(Number(this.value), 'slider'); });
  root.select('.sw-lat-number').on('input', function () { if (this.value !== '' && Number.isFinite(Number(this.value))) setLat(Number(this.value), 'number'); });
  root.select('.sw-lat-reset').on('click', () => { sw.latitude = null; syncLatitude(root, place); changed(); });
  root.selectAll('.sw-tab').attr('aria-pressed', function () { return String(this.dataset.view === sw.view); })
    .on('click', function () { sw.view = this.dataset.view; changed(); });
  for (const key of ['lines', 'labels', 'solar']) {
    root.select(`.sw-toggle-${key}`).property('checked', sw[key]).on('change', function () { sw[key] = this.checked; redraw(); });
  }
  syncLatitude(root, place);
  redraw();
}

function syncLatitude(root, place) {
  const lat = sw.latitude ?? place.location.latitude;
  root.select('.sw-lat-slider').property('value', lat);
  root.select('.sw-lat-number').property('value', Math.round(lat * 10) / 10);
}

function build(root) {
  const chartCol = root.append('div').attr('class', 'sw-chart-col');
  const tabs = chartCol.append('div').attr('class', 'sw-tabs').attr('role', 'group').attr('aria-label', 'View');
  tabs.append('button').attr('type', 'button').attr('class', 'sw-tab').attr('data-view', 'wheel').text('Star wheel');
  tabs.append('button').attr('type', 'button').attr('class', 'sw-tab').attr('data-view', 'sky').text('Sky view');
  chartCol.append('svg').attr('class', 'sw-plani').attr('tabindex', 0).attr('role', 'application')
    .attr('aria-label', 'Planisphere. Drag the star disc, or use the arrow keys (10 minutes), Page Up and Page Down (an hour), Shift with arrows (a day), to turn it.');
  chartCol.append('p').attr('class', 'sw-wheel-help').text('Turn the star disc until the date on its rim meets the time on the hour ring: the window then shows the sky. Stars near the Sun are faded: they are up by day, lost in its glare.');
  chartCol.append('svg').attr('class', 'sw-chart').attr('viewBox', `${-R - 40} ${-R - 40} ${2 * R + 80} ${2 * R + 80}`)
    .attr('role', 'group').attr('aria-label', 'All-sky chart: zenith at the centre, horizon at the rim');
  chartCol.append('p').attr('class', 'sw-sky-state').attr('role', 'status');
  chartCol.append('p').attr('class', 'sw-selected').attr('aria-live', 'polite');
  const side = root.append('div').attr('class', 'sw-side');
  side.append('dl').attr('class', 'sw-info');

  const time = side.append('fieldset').attr('class', 'sw-field');
  time.append('legend').text('Observing time');
  const row = time.append('div').attr('class', 'sw-row');
  row.append('button').attr('type', 'button').attr('class', 'sw-back').attr('aria-label', 'One hour earlier').text('−1 h');
  row.append('input').attr('type', 'time').attr('class', 'sw-time-input').attr('step', 60).attr('aria-label', 'Local observing time');
  row.append('button').attr('type', 'button').attr('class', 'sw-forward').attr('aria-label', 'One hour later').text('+1 h');
  row.append('button').attr('type', 'button').attr('class', 'sw-now').text('Now');

  const lat = side.append('fieldset').attr('class', 'sw-field');
  lat.append('legend').text('Latitude');
  const lrow = lat.append('div').attr('class', 'sw-row');
  lrow.append('input').attr('type', 'range').attr('class', 'sw-lat-slider').attr('id', 'sw-lat-slider')
    .attr('min', -90).attr('max', 90).attr('step', 0.1).attr('aria-label', 'Latitude, 90° south to 90° north');
  lrow.append('input').attr('type', 'number').attr('class', 'sw-lat-number').attr('min', -90).attr('max', 90).attr('step', 0.1)
    .attr('aria-label', 'Latitude in degrees, negative for south');
  lrow.append('span').attr('aria-hidden', 'true').text('°');
  const lrow2 = lat.append('div').attr('class', 'sw-row');
  lrow2.append('span').attr('class', 'sw-custom').text('Custom latitude');
  lrow2.append('button').attr('type', 'button').attr('class', 'sw-lat-reset').text('Reset to place latitude');
  lat.append('p').attr('class', 'sw-hint').text('Changes this chart only; the place, its longitude and time zone, and the other views stay as they are.');

  const show = side.append('fieldset').attr('class', 'sw-field');
  show.append('legend').text('Show');
  for (const [key, label] of [['lines', 'Constellation lines'], ['labels', 'Labels'], ['solar', 'Sun, Moon and planets']]) {
    const l = show.append('label').attr('class', 'sw-check');
    l.append('input').attr('type', 'checkbox').attr('class', `sw-toggle-${key}`);
    l.append('span').text(label);
  }

  side.append('h4').attr('class', 'sw-list-head').text('Bright objects above the horizon');
  side.append('ul').attr('class', 'sw-list');
  side.append('p').attr('class', 'sw-how').text('How to read it: hold the chart overhead and turn it so the direction you face is at the bottom edge. The centre is the point straight above you; the rim is the horizon. Because you look up at it, east is on the left when north is at the top.');
  side.append('p').attr('class', 'sw-notes');
  return root;
}

function draw(root, rd, place, tooltip, opts) {
  const c = compute(rd, place);
  const tip = (e, text) => tooltip?.(e, text);
  const custom = sw.latitude !== null;
  const offsetStd = S.standardOffset(c.zone, c.local.moment);
  const localText = `${fmtDate(rd)}, ${S.hhmm(sw.minutes)}${c.local.status === 'nonexistent' ? ` (skipped by the clock change; shown as ${S.hhmm(S.momentToLocal(c.local.moment, c.zone).minutes)})` : c.local.status === 'ambiguous' ? ' (occurs twice; the earlier is shown)' : ''}`;
  root.select('.sw-info').selectAll('div').data([
    ['Place', place.name],
    ['Local date and time', localText],
    ['Time zone', S.zoneDescription(c.zone, c.local.offset, offsetStd)],
    ['U.T.', new Date(Math.round(S.msFromMoment(c.local.moment) / 1000) * 1000).toISOString().replace('T', ' ').slice(0, 16)],
    ['Latitude', `${fmtLat(c.lat)}${custom ? ` (custom; place is ${fmtLat(place.location.latitude)})` : ''}`],
    ['Longitude', `${Math.abs(place.location.longitude).toFixed(2)}° ${place.location.longitude >= 0 ? 'E' : 'W'}`],
  ]).join((e) => { const d = e.append('div'); d.append('dt'); d.append('dd'); return d; })
    .call((d) => { d.select('dt').text((x) => x[0]); d.select('dd').text((x) => x[1]); });
  root.select('.sw-time-input').property('value', S.hhmm(sw.minutes));
  root.select('.sw-custom').attr('hidden', custom ? null : true);
  root.select('.sw-lat-reset').attr('disabled', custom ? null : true);
  root.select('.sw-sky-state').attr('class', `sw-sky-state ${c.sky.state}`).text(c.sky.text);
  const { from, to, source } = c.system.range;
  root.select('.sw-notes').text(`Stars: d3-celestial catalog (Olaf Frohn, BSD-3-Clause), J2000, to magnitude ${catalog.about.magnitudeLimit}, precessed to the date; dot size follows magnitude. Moon: Calendrical Calculations lunar theory, with parallax. Planets: ${source}, fitted to ${from}–${to}${c.system.extrapolated ? ' — extrapolated for this date, so planet positions are less accurate' : ''}. Altitudes are geometric (no refraction), so objects within about half a degree of the horizon may differ from what you see.`);

  const svg = root.select('.sw-chart');
  svg.selectAll('*').remove();
  svg.append('circle').attr('class', `sw-sky ${c.sky.state}`).attr('r', R);
  const clip = svg.append('clipPath').attr('id', 'sw-clip');
  clip.append('circle').attr('r', R + 0.5);
  const sky = svg.append('g').attr('clip-path', 'url(#sw-clip)');
  for (const a of [30, 60]) sky.append('circle').attr('class', 'sw-alt').attr('r', (R * (90 - a)) / 90);
  for (const [az] of DIRECTIONS) {
    const [x, y] = A.project(0, az, R);
    sky.append('line').attr('class', 'sw-spoke').attr('x1', 0).attr('y1', 0).attr('x2', x).attr('y2', y);
  }
  // Constellation figures, clipped at the horizon.
  if (sw.lines) {
    for (const l of c.lines) {
      const d = l.segs.map(([p, q]) => `M${A.project(...p, R).join(',')}L${A.project(...q, R).join(',')}`).join('');
      sky.append('path').attr('class', 'sw-line').attr('d', d);
    }
  }
  // The Sun's glare: a glow around it (even below the horizon, where it brightens the rim) and stars faded by their distance from it.
  const sunXY = A.project(c.sky.sun.alt, c.sky.sun.az, R);
  const g0 = svg.append('defs').append('radialGradient').attr('id', 'sw-glow');
  g0.append('stop').attr('offset', '0%').attr('stop-color', '#f2f6fb').attr('stop-opacity', 0.5);
  g0.append('stop').attr('offset', '40%').attr('stop-color', '#c9d4e2').attr('stop-opacity', 0.22);
  g0.append('stop').attr('offset', '100%').attr('stop-color', '#c9d4e2').attr('stop-opacity', 0);
  sky.append('circle').attr('class', 'sw-glow').attr('cx', sunXY[0]).attr('cy', sunXY[1]).attr('r', (R * 48) / 90).attr('fill', 'url(#sw-glow)');
  // The Moon's glow, smaller and scaled by its phase.
  const moonBody = c.system.bodies.find((b) => b.kind === 'moon');
  const mg = svg.select('defs').append('radialGradient').attr('id', 'sw-moon-glow');
  mg.append('stop').attr('offset', '0%').attr('stop-color', '#f2f6fb').attr('stop-opacity', 0.4);
  mg.append('stop').attr('offset', '45%').attr('stop-color', '#dfe8f5').attr('stop-opacity', 0.14);
  mg.append('stop').attr('offset', '100%').attr('stop-color', '#dfe8f5').attr('stop-opacity', 0);
  if (moonBody) {
    const [mx, my] = A.project(moonBody.alt, moonBody.az, R);
    sky.append('circle').attr('class', 'sw-glow').attr('cx', mx).attr('cy', my).attr('r', (R * A.moonGlowRadius(moonBody.illumination)) / 90)
      .attr('fill', 'url(#sw-moon-glow)').attr('opacity', 0.35 + 0.65 * moonBody.illumination);
  }
  const sunRaDec = [c.sky.sun.ra, c.sky.sun.dec];
  const precess = A.precessFromJ2000(c.frame.t);
  const sepFrom = (ra, dec, [ra2, dec2]) => {
    const r = Math.PI / 180;
    const p = precess(ra, dec);
    const cc = Math.sin(p.dec * r) * Math.sin(dec2 * r) + Math.cos(p.dec * r) * Math.cos(dec2 * r) * Math.cos((p.ra - ra2) * r);
    return Math.acos(Math.max(-1, Math.min(1, cc))) / r;
  };
  const sepFromSun = (ra, dec) => sepFrom(ra, dec, sunRaDec);
  const moonFade = (s) => (moonBody ? A.moonGlareOpacity(sepFrom(s.ra, s.dec, [moonBody.ra, moonBody.dec]), moonBody.illumination, s.mag) : 1);
  // Stars, brightest last so they sit on top.
  const starG = sky.append('g').attr('class', 'sw-stars');
  for (const s of [...c.stars].reverse()) {
    const [x, y] = A.project(s.alt, s.az, R);
    s.sep = sepFromSun(s.ra, s.dec);
    const dot = starG.append('circle').attr('class', 'sw-star').attr('cx', x).attr('cy', y).attr('r', A.starRadius(s.mag)).attr('opacity', Math.min(A.glareOpacity(s.sep), moonFade(s)));
    if (s.name || s.mag < 3) {
      const label = `${s.name ?? `HIP ${s.hip}`} (magnitude ${s.mag.toFixed(1)}${s.sep < 45 ? `; ${s.sep.toFixed(0)}° from the Sun, faded by its glare` : ''})`;
      dot.classed('pick', true).on('mousemove', (e) => tip(e, describe({ ...s, name: label }))).on('mouseleave', () => tip(null))
        .on('click', () => select(root, { ...s, name: s.name ?? `HIP ${s.hip}` }));
    }
  }
  // Labels: bodies first, then the brightest stars, then constellations; a label that would overlap one already placed is skipped.
  const placed = [];
  const fits = (x0, y0, w, h) => {
    if (placed.some(([a, b, c2, d]) => x0 < c2 && x0 + w > a && y0 < d && y0 + h > b)) return false;
    placed.push([x0, y0, x0 + w, y0 + h]);
    return true;
  };
  if (sw.solar) for (const b of c.bodies) { const [x, y] = A.project(b.alt, b.az, R); fits(x - 6, y - 8, b.name.length * 7 + 16, 16); }
  if (sw.labels) {
    for (const s of c.stars.filter((x) => x.name && x.mag <= LABEL_MAG)) {
      const [x, y] = A.project(s.alt, s.az, R);
      const w = s.name.length * 6.2;
      const inward = x + 6 + w > Math.sqrt(Math.max(0, R * R - y * y)) - 4; // would run past the horizon: set it on the left
      if (fits(inward ? x - 6 - w : x + 5, y - 15, w, 13)) {
        sky.append('text').attr('class', 'sw-star-label').attr('x', inward ? x - 6 : x + 6).attr('y', y - 5).attr('text-anchor', inward ? 'end' : 'start').text(s.name);
      }
    }
    for (const l of c.labels) {
      const [x, y] = A.project(l.alt, l.az, R);
      const w = l.name.length * 7.4;
      if (fits(x - w / 2, y - 10, w, 13)) sky.append('text').attr('class', 'sw-con-label').attr('x', x).attr('y', y).attr('text-anchor', 'middle').text(l.name.toUpperCase());
    }
  }
  if (sw.solar) {
    for (const b of c.bodies) {
      const [x, y] = A.project(b.alt, b.az, R);
      const g = sky.append('g').attr('class', `sw-body ${b.kind}`).attr('transform', `translate(${x},${y})`)
        .attr('tabindex', 0).attr('role', 'button').attr('aria-label', describe(b))
        .on('mousemove', (e) => tip(e, describe(b))).on('mouseleave', () => tip(null))
        .on('click', () => select(root, b)).on('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(root, b); } });
      if (b.kind === 'moon') {
        g.append('circle').attr('class', 'sw-moon-disc').attr('r', 9);
        g.append('path').attr('class', 'sw-moon-lit').attr('d', moonPath(9, b.phase));
      } else g.append('circle').attr('r', b.kind === 'sun' ? 10 : 4.5);
      if (sw.labels) g.append('text').attr('class', 'sw-body-label').attr('x', b.kind === 'planet' ? 7 : 12).attr('y', 4).text(b.name);
    }
  }
  // The horizon: a ground band around the sky, labelled, with the compass outside it.
  const ground = d3.arc()({ innerRadius: R, outerRadius: R + 12, startAngle: 0, endAngle: 2 * Math.PI });
  svg.append('path').attr('class', 'sw-ground').attr('d', ground);
  svg.append('circle').attr('class', 'sw-rim').attr('r', R);
  const defs = svg.append('defs');
  defs.append('path').attr('id', 'sw-horizon-arc').attr('d', `M${-(R + 4)},0 A${R + 4},${R + 4} 0 0 0 ${R + 4},0`);
  for (const [offset, text] of [['25%', 'HORIZON'], ['75%', 'HORIZON']]) {
    svg.append('text').attr('class', 'sw-horizon-label').attr('dy', '0.35em')
      .append('textPath').attr('href', '#sw-horizon-arc').attr('startOffset', offset).attr('text-anchor', 'middle').text(text);
  }
  for (const a of [30, 60]) {
    const [x, y] = A.project(a, 180, R);
    svg.append('text').attr('class', 'sw-alt-label').attr('x', x + 4).attr('y', y - 3).text(`${a}°`);
  }
  svg.append('text').attr('class', 'sw-alt-label').attr('x', 4).attr('y', -4).text('zenith');
  for (const [az, name] of DIRECTIONS) {
    const [x, y] = A.project(0, az, R + (name.length === 1 ? 28 : 24));
    svg.append('text').attr('class', `sw-compass${name.length === 1 ? ' major' : ''}`).attr('x', x).attr('y', y).attr('dy', '0.35em').attr('text-anchor', 'middle').text(name);
  }
  svg.append('text').attr('class', 'sw-chart-lat').attr('x', -R - 34).attr('y', -R - 22).text(`Latitude ${fmtLat(c.lat)}${custom ? ' · custom' : ''}`);
  svg.append('text').attr('class', 'sw-chart-time').attr('x', R + 34).attr('y', -R - 22).attr('text-anchor', 'end').text(`${S.hhmm(sw.minutes)} ${S.offsetText(c.local.offset)}`);
  if (Math.abs(c.lat) >= 89.95) svg.append('text').attr('class', 'sw-chart-note').attr('x', 0).attr('y', R + 34).attr('text-anchor', 'middle').text('At the pole every direction is south (north): “N” follows the selected meridian.');

  // The accessible list of bright objects above the horizon.
  const bright = [
    ...(sw.solar ? c.bodies : []),
    ...c.stars.filter((s) => s.name && s.mag <= 1.6),
  ].sort((a, b) => a.mag - b.mag).slice(0, 18);
  root.select('.sw-list').selectAll('li').data(bright, (o) => o.name).join('li')
    .selectAll('button').data((o) => [o]).join((e) => e.append('button').attr('type', 'button'))
    .text((o) => `${o.name} — ${o.alt.toFixed(0)}° up, ${A.compassPoint(o.az)} (${o.az.toFixed(0)}°)`)
    .attr('aria-pressed', (o) => String(sw.selected === o.name))
    .on('click', (_, o) => select(root, o));
  root.select('.sw-list-head').text(bright.length ? 'Bright objects above the horizon' : 'No bright objects above the horizon');
  const sel = [...c.bodies, ...c.stars].find((o) => (o.name ?? `HIP ${o.hip}`) === sw.selected);
  if (sel) {
    const [x, y] = A.project(sel.alt, sel.az, R);
    sky.append('circle').attr('class', 'sw-selected-ring').attr('cx', x).attr('cy', y).attr('r', 12);
  }
  root.select('.sw-selected').text(sel ? describe({ ...sel, name: sel.name ?? `HIP ${sel.hip}` }) : sw.selected ? `${sw.selected} is below the horizon now.` : 'Select a star, planet or the Moon for its altitude and azimuth.');
  root.node().__redraw = () => draw(root, rd, place, tooltip, opts);

  // The planisphere view.
  // SVG elements ignore the HTML hidden attribute, so the two views are switched with display.
  const wheel = sw.view === 'wheel';
  root.select('.sw-chart').style('display', wheel ? 'none' : null);
  root.select('.sw-plani').style('display', wheel ? null : 'none');
  root.select('.sw-wheel-help').style('display', wheel ? null : 'none');
  root.selectAll('.sw-tab').attr('aria-pressed', function () { return String(this.dataset.view === sw.view); });
  if (!wheel || !opts?.ring) return;
  const std = S.standardOffset(c.zone, c.local.moment);
  const stdLocal = S.momentToLocal(c.local.moment, { fixed: std });
  const timeCaption = `${S.hhmm(stdLocal.minutes)} ${S.offsetText(std)}${c.local.offset !== std ? ` (standard time; clocks read ${S.hhmm(sw.minutes)})` : ''}`;
  const base = c.local.moment;
  drawPlanisphere(root.select('.sw-plani'), {
    catalog,
    frameTime: base,
    lat: c.lat,
    lon: place.location.longitude,
    zone: std / 1440,
    stdMinutes: stdLocal.minutes,
    ring: opts.ring,
    holidays: opts.ring.holidays,
    show: { lines: sw.lines, labels: sw.labels, solar: sw.solar },
    sun: { ra: c.sky.sun.ra, dec: c.sky.sun.dec },
    solarRaDec: c.system.bodies,
    sky: c.sky,
    timeCaption,
    tip: (e, text) => tooltip?.(e, text),
    onSelect: (o) => { sw.selected = o.name; root.node().__redraw?.(); },
    onTurn: (deltaMinutes, done) => {
      const next = S.momentToLocal(base + deltaMinutes / 1440, c.zone);
      if (!done) {
        root.select('.sw-time-input').property('value', S.hhmm(next.minutes));
        return;
      }
      sw.minutes = next.minutes;
      if (next.rd !== rd) opts.onDate(next.rd); else { root.node().__redraw?.(); opts.onChange(); }
    },
  });
}

function select(root, o) {
  sw.selected = o.name ?? `HIP ${o.hip}`;
  root.node().__redraw?.();
}
