// “Reading the sky from your place”: the diagrams of Mapping Time ch. 2 (The
// astronomical background), redrawn and computed live for the chosen place,
// date and time. Each figure notes which of the book's it follows.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { astronomy as A, gregorianFromFixed, gregorian, fixedFromGregorian } from '../src/index.js';

const D = Math.PI / 180;
const fmtDate = (rd) => { const g = gregorianFromFixed(Math.floor(rd)); return `${g.day} ${gregorian.monthName(g.month).slice(0, 3)} ${g.year}`; };

// ---------------------------------------------------------------------------
// A tiny 3D toolkit: rotate, project orthographically, draw circles with the
// far side dashed.

const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
/** A view: spin about the vertical axis, then tip toward the viewer. Screen y grows downward. */
const view = (spin, tilt, R) => (v) => { const p = rotX(rotZ(v, spin * D), tilt * D); return { x: p[0] * R, y: -p[2] * R, front: p[1] < 0.0001 }; };

function circle3d(g, project, points, cls) {
  const pts = points.map(project);
  const front = d3.line().defined((p) => p.front).x((p) => p.x).y((p) => p.y);
  const back = d3.line().defined((p) => !p.front).x((p) => p.x).y((p) => p.y);
  g.append('path').attr('class', `${cls} back`).attr('d', back(pts));
  g.append('path').attr('class', `${cls} front`).attr('d', front(pts));
}
const ring = (f, n = 180) => d3.range(n + 1).map((i) => f((i / n) * 2 * Math.PI));
const sph = (lon, lat) => [Math.cos(lat * D) * Math.cos(lon * D), Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D)];

function card(parent, title, after, caption) {
  const c = parent.append('figure').attr('class', 'sky-card-fig');
  c.append('h4').text(title);
  const svg = c.append('svg').attr('class', 'sky-fig');
  c.append('figcaption').html(`${caption}${after ? ` <span class="after">After ${after}.</span>` : ''}`);
  return svg;
}
const label = (g, x, y, text, cls = 'fig-label', anchor = 'middle') => g.append('text').attr('class', cls).attr('x', x).attr('y', y).attr('text-anchor', anchor).text(text);

// ---------------------------------------------------------------------------
// Fig. 2.1 — the observer and the horizon.

function figHorizon(parent, ctx) {
  const { t, locale, sunAA, star } = ctx;
  const target = sunAA.alt > -0.8 ? { name: 'the Sun', ...sunAA } : star;
  const svg = card(parent, 'Your horizon', 'Fig. 2.1',
    `Altitude (A) is the height above the horizon, azimuth (B) the bearing from north through east, and zenith distance (C) the angle from the point overhead. Shown for ${target.name}: altitude ${target.alt.toFixed(1)}°, azimuth ${target.az.toFixed(0)}°.`)
    .attr('viewBox', '-200 -170 400 300');
  // Local frame: x east, y north, z up; viewed from the south-east, above.
  const P = view(-35, 22, 150);
  const g = svg.append('g');
  g.append('path').attr('class', 'fig-ground').attr('d', d3.line().x((p) => p.x).y((p) => p.y)(ring((a) => [Math.cos(a), Math.sin(a), 0]).map(P)) + 'Z');
  circle3d(g, P, ring((a) => [Math.cos(a), Math.sin(a), 0]), 'fig-horizon');
  circle3d(g, P, ring((a) => [0, Math.cos(a), Math.sin(a)], 180).filter((p) => p[2] >= -1e-9), 'fig-meridian');
  for (const [v, txt] of [[[0, 1, 0], 'N'], [[0, -1, 0], 'S'], [[1, 0, 0], 'E'], [[-1, 0, 0], 'W']]) {
    const p = P(v.map((c) => c * 1.1));
    label(g, p.x, p.y + 4, txt, 'fig-cardinal');
  }
  const zen = P([0, 0, 1]);
  g.append('line').attr('class', 'fig-axis').attr('x1', P([0, 0, 0]).x).attr('y1', P([0, 0, 0]).y).attr('x2', zen.x).attr('y2', zen.y);
  label(g, zen.x, zen.y - 8, 'zenith');
  // The target: azimuth from north (y) toward east (x).
  const dir = [Math.sin(target.az * D) * Math.cos(target.alt * D), Math.cos(target.az * D) * Math.cos(target.alt * D), Math.sin(target.alt * D)];
  const foot = [Math.sin(target.az * D), Math.cos(target.az * D), 0];
  const s = P(dir);
  const f = P(foot);
  const o = P([0, 0, 0]);
  g.append('line').attr('class', 'fig-ray').attr('x1', o.x).attr('y1', o.y).attr('x2', s.x).attr('y2', s.y);
  g.append('line').attr('class', 'fig-ray dashed').attr('x1', o.x).attr('y1', o.y).attr('x2', f.x).attr('y2', f.y);
  // A: altitude arc (foot → star); B: azimuth arc along the horizon (north → foot); C: zenith → star.
  const arcPts = (fn, n = 40) => d3.range(n + 1).map((i) => P(fn(i / n)));
  const line = d3.line().x((p) => p.x).y((p) => p.y);
  g.append('path').attr('class', 'fig-arc arc-a').attr('d', line(arcPts((k) => { const a = target.alt * k * D; return [Math.sin(target.az * D) * Math.cos(a) * 0.55, Math.cos(target.az * D) * Math.cos(a) * 0.55, Math.sin(a) * 0.55]; })));
  g.append('path').attr('class', 'fig-arc arc-b').attr('d', line(arcPts((k) => { const z = target.az * k * D; return [Math.sin(z) * 0.4, Math.cos(z) * 0.4, 0]; })));
  g.append('path').attr('class', 'fig-arc arc-c').attr('d', line(arcPts((k) => { const a = (90 - (90 - target.alt) * k) * D; return [Math.sin(target.az * D) * Math.cos(a) * 0.75, Math.cos(target.az * D) * Math.cos(a) * 0.75, Math.sin(a) * 0.75]; })));
  const mid = (k, r) => P([Math.sin(target.az * D) * Math.cos(target.alt * k * D) * r, Math.cos(target.az * D) * Math.cos(target.alt * k * D) * r, Math.sin(target.alt * k * D) * r]);
  const la = mid(0.5, 0.62); label(g, la.x + 8, la.y, 'A', 'fig-letter');
  const lb = P([Math.sin(target.az * 0.5 * D) * 0.47, Math.cos(target.az * 0.5 * D) * 0.47, 0]); label(g, lb.x, lb.y + 12, 'B', 'fig-letter');
  const lc = P([Math.sin(target.az * D) * Math.cos(((90 + target.alt) / 2) * D) * 0.82, Math.cos(target.az * D) * Math.cos(((90 + target.alt) / 2) * D) * 0.82, Math.sin(((90 + target.alt) / 2) * D) * 0.82]);
  label(g, lc.x + 8, lc.y, 'C', 'fig-letter');
  g.append('circle').attr('class', target.name === 'the Sun' ? 'fig-sun' : 'fig-star').attr('cx', s.x).attr('cy', s.y).attr('r', 7);
  label(g, s.x, s.y - 12, target.name === 'the Sun' ? 'Sun' : target.name);
  void t; void locale;
}

// ---------------------------------------------------------------------------
// Fig. 2.2 — star trails around the pole.

function figTrails(parent, ctx) {
  const { t, locale } = ctx;
  const south = locale.latitude < 0;
  const svg = card(parent, `Star trails, facing ${south ? 'south' : 'north'}`, 'Fig. 2.2',
    `Four hours of a long exposure toward the ${south ? 'south' : 'north'} celestial pole, ${Math.abs(locale.latitude).toFixed(0)}° above your horizon. Stars closer to the pole than ${Math.abs(locale.latitude).toFixed(0)}° never set (circumpolar, solid); the rest rise and set.`)
    .attr('viewBox', '-200 -190 400 330');
  // Keep trails and labels inside the frame.
  svg.append('clipPath').attr('id', 'trails-clip').append('rect').attr('x', -200).attr('y', -190).attr('width', 400).attr('height', 330);
  const g = svg.append('g').attr('clip-path', 'url(#trails-clip)');
  // A fisheye of the sky around the pole: azimuth from the pole's direction across, altitude up.
  const face = south ? 180 : 0;
  const x = (az) => (((az - face + 540) % 360) - 180) * 2.1;
  const y = (alt) => 120 - alt * 3.4;
  g.append('rect').attr('class', 'fig-ground').attr('x', -200).attr('y', y(0)).attr('width', 400).attr('height', 60);
  g.append('line').attr('class', 'fig-horizon front').attr('x1', -200).attr('x2', 200).attr('y1', y(0)).attr('y2', y(0));
  const pole = { alt: Math.abs(locale.latitude), az: face };
  g.append('circle').attr('class', 'fig-pole').attr('cx', x(pole.az)).attr('cy', y(pole.alt)).attr('r', 3);
  label(g, x(pole.az), y(pole.alt) + 18, south ? 'south celestial pole' : 'north celestial pole', 'fig-small');
  for (const star of A.BRIGHT_STARS) {
    const pos = A.starOfDate(star, t);
    const pts = d3.range(0, 241, 3).map((m) => ({ ...A.altAz(t - 4 / 24 + m / 1440, locale, pos.ra, pos.dec) }));
    if (!pts.some((p) => p.alt > 0 && Math.abs(((p.az - face + 540) % 360) - 180) < 95)) continue;
    const circ = A.circumpolar(pos.dec, locale.latitude);
    const line = d3.line().defined((p, i) => p.alt > 0 && Math.abs(((p.az - face + 540) % 360) - 180) < 95 && (i === 0 || Math.abs(x(p.az) - x(pts[i - 1].az)) < 100)).x((p) => x(p.az)).y((p) => y(p.alt));
    g.append('path').attr('class', `fig-trail${circ ? ' circumpolar' : ''}`).attr('d', line(pts));
    const last = pts[pts.length - 1];
    if (last.alt > 0 && Math.abs(((last.az - face + 540) % 360) - 180) < 95 && !(Math.abs(x(last.az) - x(pole.az)) < 30 && Math.abs(y(last.alt) - y(pole.alt)) < 14)) {
      g.append('circle').attr('class', 'fig-star').attr('cx', x(last.az)).attr('cy', y(last.alt)).attr('r', 2.5);
      // Labels sit on the inward side of their star, so none hangs off the edge.
      const right = x(last.az) > 60;
      label(g, x(last.az) + (right ? -6 : 6), y(last.alt) - 4, star.name, 'fig-small', right ? 'end' : 'start');
    }
  }
  for (const [az, txt] of [[face - 90, south ? 'E' : 'W'], [face, south ? 'S' : 'N'], [face + 90, south ? 'W' : 'E']]) label(g, x(az), y(0) + 16, txt, 'fig-cardinal');
}

// ---------------------------------------------------------------------------
// Fig. 2.3 — the celestial sphere: equator, ecliptic, equinoxes, solstices.

function figSphere(parent, ctx) {
  const { t, sunLon } = ctx;
  const eps = A.obliquity(t);
  const svg = card(parent, 'The celestial sphere', 'Fig. 2.3',
    `The ecliptic (the Sun’s yearly path) is tilted ${eps.toFixed(2)}° to the celestial equator. They cross at the equinoxes: V, the vernal equinox or first point of Aries, and A, the autumnal (first point of Libra); S and W are the solstices. The Sun is now at ecliptic longitude ${sunLon.toFixed(0)}°.`)
    .attr('viewBox', '-200 -185 400 360');
  const P = view(-35, 30, 150);
  const g = svg.append('g');
  g.append('circle').attr('class', 'fig-sphere').attr('r', 150);
  circle3d(g, P, ring((a) => [Math.cos(a), Math.sin(a), 0]), 'fig-equator');
  const eclipticPt = (l) => { const [x0, y0, z0] = sph(l, 0); return [x0, y0 * Math.cos(eps * D) - z0 * Math.sin(eps * D), y0 * Math.sin(eps * D) + z0 * Math.cos(eps * D)]; };
  circle3d(g, P, ring((a) => eclipticPt(a / D)), 'fig-ecliptic');
  const np = P([0, 0, 1.15]);
  const sp = P([0, 0, -1.15]);
  g.append('line').attr('class', 'fig-axis').attr('x1', sp.x).attr('y1', sp.y).attr('x2', np.x).attr('y2', np.y);
  label(g, np.x, np.y - 6, 'north celestial pole');
  label(g, sp.x, sp.y + 14, 'south celestial pole');
  for (const [l, txt] of [[0, 'V'], [90, 'S'], [180, 'A'], [270, 'W']]) {
    const p = P(eclipticPt(l));
    g.append('circle').attr('class', 'fig-point').attr('cx', p.x).attr('cy', p.y).attr('r', 4);
    label(g, p.x + 10, p.y - 6, txt, 'fig-letter', 'start');
  }
  const sun = P(eclipticPt(sunLon));
  g.append('circle').attr('class', 'fig-sun').attr('cx', sun.x).attr('cy', sun.y).attr('r', 8).attr('opacity', sun.front ? 1 : 0.45);
  label(g, sun.x, sun.y + 20, 'Sun');
  label(g, P([1.02, 0, 0]).x + 4, P([0.95, 0.3, 0]).y + 14, 'equator', 'fig-small', 'start');
}

// ---------------------------------------------------------------------------
// Fig. 2.4 — the movement of the stars at different latitudes.

function figLatitudes(parent, ctx) {
  const { locale } = ctx;
  const svg = card(parent, 'Star paths at three latitudes', 'Fig. 2.4',
    'Seen side-on, looking west: the horizon is the flat line and each star’s daily path a line square to the polar axis, solid while above the horizon. At the equator stars rise straight up and none is circumpolar; at the pole none rises or sets.')
    .attr('viewBox', '0 0 600 230');
  const lats = [[0, 'Equator 0°'], [locale.latitude, `You ${locale.latitude.toFixed(0)}°`], [90, 'North pole 90°']];
  lats.forEach(([phi, title], i) => {
    const g = svg.append('g').attr('transform', `translate(${100 + i * 200},115)`);
    const R = 80;
    g.append('circle').attr('class', 'fig-sphere').attr('r', R);
    g.append('rect').attr('class', 'fig-ground').attr('x', -R).attr('y', 0).attr('width', 2 * R).attr('height', R).attr('clip-path', null);
    g.append('line').attr('class', 'fig-horizon front').attr('x1', -R - 8).attr('x2', R + 8).attr('y1', 0).attr('y2', 0);
    // Axis tilted up by the latitude toward the north (left).
    const ax = [-Math.cos(phi * D), -Math.sin(phi * D)];
    g.append('line').attr('class', 'fig-axis').attr('x1', -ax[0] * (R + 10)).attr('y1', -ax[1] * (R + 10)).attr('x2', ax[0] * (R + 10)).attr('y2', ax[1] * (R + 10));
    for (const dec of [-60, -30, 0, 30, 60]) {
      // A parallel of declination: a chord perpendicular to the axis, offset along it by sin(dec).
      const c = [ax[0] * Math.sin(dec * D) * R, ax[1] * Math.sin(dec * D) * R];
      const half = Math.cos(dec * D) * R;
      const perp = [-ax[1], ax[0]];
      const p1 = [c[0] + perp[0] * half, c[1] + perp[1] * half];
      const p2 = [c[0] - perp[0] * half, c[1] - perp[1] * half];
      // Split at the horizon (y = 0).
      const seg = [p1, p2].sort((a, b) => a[1] - b[1]);
      if (seg[1][1] <= 0) g.append('line').attr('class', 'fig-path above').attr('x1', p1[0]).attr('y1', p1[1]).attr('x2', p2[0]).attr('y2', p2[1]);
      else if (seg[0][1] >= 0) g.append('line').attr('class', 'fig-path below').attr('x1', p1[0]).attr('y1', p1[1]).attr('x2', p2[0]).attr('y2', p2[1]);
      else {
        const k = -seg[0][1] / (seg[1][1] - seg[0][1]);
        const mid = [seg[0][0] + (seg[1][0] - seg[0][0]) * k, 0];
        g.append('line').attr('class', 'fig-path above').attr('x1', seg[0][0]).attr('y1', seg[0][1]).attr('x2', mid[0]).attr('y2', 0);
        g.append('line').attr('class', 'fig-path below').attr('x1', mid[0]).attr('y1', 0).attr('x2', seg[1][0]).attr('y2', seg[1][1]);
      }
    }
    label(g, -R - 4, 14, 'N', 'fig-cardinal');
    label(g, R + 4, 14, 'S', 'fig-cardinal');
    label(g, 0, -R - 14, title, 'fig-title');
  });
}

// ---------------------------------------------------------------------------
// Fig. 2.5 — declination and right ascension.

function figRaDec(parent, ctx) {
  const { t } = ctx;
  const star = A.BRIGHT_STARS.find((s) => s.name === 'Capella');
  const pos = A.starOfDate(star, t);
  const svg = card(parent, 'Declination and right ascension', 'Fig. 2.5',
    `A star’s fixed latitude and longitude on the celestial sphere. For ${star.name}: right ascension R = ${(pos.ra / 15).toFixed(2)} h (${pos.ra.toFixed(1)}°) east from the first point of Aries (A), declination D = ${pos.dec.toFixed(1)}° north of the equator, north polar distance N = ${(90 - pos.dec).toFixed(1)}°.`)
    .attr('viewBox', '-200 -185 400 360');
  const P = view(-pos.ra + 60, 20, 150);
  const g = svg.append('g');
  g.append('circle').attr('class', 'fig-sphere').attr('r', 150);
  circle3d(g, P, ring((a) => [Math.cos(a), Math.sin(a), 0]), 'fig-equator');
  const np = P([0, 0, 1]);
  g.append('line').attr('class', 'fig-axis').attr('x1', P([0, 0, -1]).x).attr('y1', P([0, 0, -1]).y).attr('x2', np.x).attr('y2', np.y);
  label(g, np.x, np.y - 8, 'pole');
  const arc = (fn, n = 60) => d3.line().x((p) => p.x).y((p) => p.y)(d3.range(n + 1).map((i) => P(fn(i / n))));
  g.append('path').attr('class', 'fig-arc arc-b').attr('d', arc((k) => sph(pos.ra * k, 0)));
  g.append('path').attr('class', 'fig-arc arc-a').attr('d', arc((k) => sph(pos.ra, pos.dec * k)));
  g.append('path').attr('class', 'fig-arc arc-c').attr('d', arc((k) => sph(pos.ra, pos.dec + (90 - pos.dec) * k)));
  for (const [l, txt] of [[0, 'A'], [180, 'L']]) { const p = P(sph(l, 0)); g.append('circle').attr('class', 'fig-point').attr('cx', p.x).attr('cy', p.y).attr('r', 4).attr('opacity', p.front ? 1 : 0.4); label(g, p.x + 8, p.y + 14, txt, 'fig-letter', 'start'); }
  const s = P(sph(pos.ra, pos.dec));
  g.append('circle').attr('class', 'fig-star').attr('cx', s.x).attr('cy', s.y).attr('r', 6);
  label(g, s.x + 10, s.y - 6, star.name, 'fig-label', 'start');
  const lr = P(sph(pos.ra / 2, -6)); label(g, lr.x, lr.y + 4, 'R', 'fig-letter');
  const ld = P(sph(pos.ra + 8, pos.dec / 2)); label(g, ld.x, ld.y, 'D', 'fig-letter');
  const ln = P(sph(pos.ra + 8, (pos.dec + 90) / 2)); label(g, ln.x, ln.y, 'N', 'fig-letter');
}

// ---------------------------------------------------------------------------
// Fig. 2.6 — the orbits of the Earth and Moon: the tilted orbit and its nodes.

function figMoonOrbit(parent, ctx) {
  const { t, sunLon } = ctx;
  const node = A.lunarNodeLongitude(t);
  const moonLon = A.lunarLongitude(t);
  const moonLat = A.lunarLatitude(t);
  // Eclipse season: the Sun within about 15° of either node.
  const gap = Math.min(Math.abs(((sunLon - node + 540) % 360) - 180), Math.abs(((sunLon - node - 180 + 540) % 360) - 180));
  const daysToSeason = gap <= 15 ? 0 : Math.round((gap - 15) / 1.04);
  const svg = card(parent, 'The Moon’s tilted orbit', 'Fig. 2.6',
    `The Moon’s orbit is tilted about 5° to the ecliptic, crossing it at two nodes that regress around the zodiac every 18.61 years. Eclipses come when the Sun is near a node — ${gap <= 15 ? 'as it is now: an eclipse season' : `next eclipse season in about ${daysToSeason} days`}. The ascending node is at ${node.toFixed(0)}°; the Moon is ${Math.abs(moonLat).toFixed(1)}° ${moonLat >= 0 ? 'north' : 'south'} of the ecliptic.`)
    .attr('viewBox', '-200 -150 400 290');
  const P = view(-25, 24, 145);
  const g = svg.append('g');
  circle3d(g, P, ring((a) => [Math.cos(a), Math.sin(a), 0]), 'fig-ecliptic');
  const inc = 5.145 * 3; // exaggerated ×3 to be visible
  const moonPt = (l) => { const u = (l - node) * D; const p = [Math.cos(u), Math.sin(u) * Math.cos(inc * D), Math.sin(u) * Math.sin(inc * D)]; return rotZ(p, node * D); };
  circle3d(g, P, ring((a) => moonPt(a / D)), 'fig-moon-orbit');
  const e = P([0, 0, 0]);
  g.append('circle').attr('class', 'fig-earth').attr('cx', e.x).attr('cy', e.y).attr('r', 10);
  for (const [l, txt] of [[node, 'ascending node ☊'], [node + 180, 'descending node ☋']]) {
    const p = P(sph(l, 0));
    g.append('circle').attr('class', 'fig-point').attr('cx', p.x).attr('cy', p.y).attr('r', 4);
    label(g, p.x, p.y + 16, txt, 'fig-small');
  }
  const m = P(moonPt(moonLon));
  g.append('circle').attr('class', 'fig-moon').attr('cx', m.x).attr('cy', m.y).attr('r', 6);
  label(g, m.x, m.y - 10, 'Moon');
  const s = P(sph(sunLon, 0).map((c) => c * 1.12));
  g.append('line').attr('class', 'fig-ray dashed').attr('x1', e.x).attr('y1', e.y).attr('x2', s.x).attr('y2', s.y);
  g.append('circle').attr('class', 'fig-sun').attr('cx', s.x).attr('cy', s.y).attr('r', 8);
  label(g, s.x, s.y - 12, 'toward the Sun');
  label(g, -190, 135, 'tilt shown ×3', 'fig-small', 'start');
}

// ---------------------------------------------------------------------------
// The equation of time (p. 25), with Wing's verse of 1752.

function figEquationOfTime(parent, ctx) {
  const { rd, locale } = ctx;
  const year = gregorianFromFixed(rd).year;
  const jan1 = fixedFromGregorian({ year, month: 1, day: 1 });
  const days = d3.range(0, 366).map((i) => ({ i, rd: jan1 + i, eot: A.equationOfTime(A.universalFromStandard(jan1 + i + 0.5, locale)) * 1440 }));
  const zeros = days.filter((d, i) => i > 0 && Math.sign(d.eot) !== Math.sign(days[i - 1].eot));
  const svg = card(parent, 'Sundial and watch', 'p. 25',
    `The equation of time: how far a sundial runs ahead of (above the line) or behind the mean time of your watch, up to ${Math.round(d3.max(days, (d) => Math.abs(d.eot)))} minutes. Wing’s Sheet Almanac of 1752 named “April the Fourth, and June the Sixth … August the Twentieth, and Twenty-fourth December” as the days they agree; in ${year} they agree on ${zeros.map((z) => fmtDate(z.rd).replace(` ${year}`, '')).join(', ')} — Britain was still on the Julian calendar in early 1752.`)
    .attr('viewBox', '0 0 600 240');
  const x = d3.scaleLinear().domain([0, 365]).range([40, 580]);
  const y = d3.scaleLinear().domain([-18, 18]).range([210, 20]);
  const g = svg.append('g');
  g.append('line').attr('class', 'fig-horizon front').attr('x1', 40).attr('x2', 580).attr('y1', y(0)).attr('y2', y(0));
  for (const v of [-15, -10, -5, 5, 10, 15]) label(g, 34, y(v) + 4, `${v > 0 ? '+' : ''}${v}`, 'fig-small', 'end');
  for (let m = 1; m <= 12; m += 1) { const i = fixedFromGregorian({ year, month: m, day: 1 }) - jan1; g.append('line').attr('class', 'fig-grid').attr('x1', x(i)).attr('x2', x(i)).attr('y1', 20).attr('y2', 210); label(g, x(i) + 4, 230, gregorian.monthName(m).slice(0, 3), 'fig-small', 'start'); }
  g.append('path').attr('class', 'fig-curve').attr('d', d3.line().x((d) => x(d.i)).y((d) => y(d.eot))(days));
  for (const z of zeros) g.append('circle').attr('class', 'fig-point').attr('cx', x(z.i)).attr('cy', y(0)).attr('r', 4);
  const today = rd - jan1;
  if (today >= 0 && today <= 365) g.append('line').attr('class', 'fig-now').attr('x1', x(today)).attr('x2', x(today)).attr('y1', 20).attr('y2', 210);
}

// ---------------------------------------------------------------------------
// The Sun's year at your place (pp. 30–31): rising and setting points, day
// length, and the noon shadow of a gnomon.

function figSunYear(parent, ctx) {
  const { rd, locale } = ctx;
  const year = gregorianFromFixed(rd).year;
  const jan1 = fixedFromGregorian({ year, month: 1, day: 1 });
  const sample = d3.range(0, 366, 2).map((i) => {
    const date = jan1 + i;
    const rise = A.sunrise(date, locale);
    const set = A.sunset(date, locale);
    const noon = A.universalFromStandard(A.midday(date, locale), locale);
    const dec = A.declination(noon, 0, A.solarLongitude(noon));
    const noonAlt = 90 - Math.abs(locale.latitude - dec);
    const riseAz = rise === null ? null : A.altAz(A.universalFromStandard(rise, locale), locale, A.rightAscension(noon, 0, A.solarLongitude(noon)), dec).az;
    return { i, date, rise, set, length: rise !== null && set !== null ? (set - rise) * 24 : null, noonAlt, shadow: noonAlt > 0 ? 1 / Math.tan(noonAlt * D) : null, riseAz };
  });
  const svg = card(parent, 'The Sun’s year where you are', 'pp. 30–31',
    `Sunrise swings along the horizon between its solstice limits (top); the day lengthens and shortens (middle); and the noon shadow of a 1-unit gnomon is shortest at the summer solstice (bottom) — how the Chinese astronomers measured the year with ever-taller gnomons (Fig. 2.8).`)
    .attr('viewBox', '0 0 600 400');
  const x = d3.scaleLinear().domain([0, 365]).range([50, 580]);
  const today = rd - jan1;
  const panel = (y0, h, key, domain, fmt, title) => {
    const vals = sample.filter((s) => s[key] !== null);
    const y = d3.scaleLinear().domain(domain ?? d3.extent(vals, (s) => s[key])).nice().range([y0 + h, y0]);
    svg.append('text').attr('class', 'fig-title').attr('x', 50).attr('y', y0 - 6).text(title);
    svg.append('path').attr('class', 'fig-curve').attr('d', d3.line().defined((s) => s[key] !== null).x((s) => x(s.i)).y((s) => y(s[key]))(sample));
    for (const v of y.ticks(3)) { svg.append('line').attr('class', 'fig-grid').attr('x1', 50).attr('x2', 580).attr('y1', y(v)).attr('y2', y(v)); label(svg, 44, y(v) + 4, fmt(v), 'fig-small', 'end'); }
    if (today >= 0 && today <= 365) svg.append('line').attr('class', 'fig-now').attr('x1', x(today)).attr('x2', x(today)).attr('y1', y0).attr('y2', y0 + h);
  };
  panel(30, 80, 'riseAz', null, (v) => `${v}°`, 'Sunrise bearing (from north)');
  panel(150, 80, 'length', null, (v) => `${v} h`, 'Hours of daylight');
  panel(270, 80, 'shadow', [0, Math.min(6, d3.max(sample, (s) => s.shadow ?? 0))], (v) => `${v}`, 'Noon shadow of a 1-unit gnomon');
  for (let m = 1; m <= 12; m += 1) { const i = fixedFromGregorian({ year, month: m, day: 1 }) - jan1; label(svg, x(i) + 4, 392, gregorian.monthName(m).slice(0, 3), 'fig-small', 'start'); }
}

// ---------------------------------------------------------------------------
// The precession of the equinoxes (p. 29): the pole's circle among the stars.

function figPrecession(parent, ctx) {
  const { rd } = ctx;
  const year = gregorianFromFixed(rd).year;
  const svg = card(parent, 'The wandering pole', 'p. 29',
    `The Earth’s axis sweeps a cone every 25,800 years, so the celestial pole circles among the stars: Thuban was the pole star when the pyramids were built, Polaris is nearest in about 2100, and Vega will be in about 14,000. The equinoxes slide 50″ a year along the zodiac with it.`)
    .attr('viewBox', '-200 -200 400 400');
  // Azimuthal map centred on the ecliptic pole (RA 18h, dec 66.56°), north up.
  const center = { ra: 270, dec: 66.5607 };
  const proj = (ra, dec) => {
    const cosc = Math.sin(center.dec * D) * Math.sin(dec * D) + Math.cos(center.dec * D) * Math.cos(dec * D) * Math.cos((ra - center.ra) * D);
    const k = 3.4 * (Math.acos(Math.max(-1, Math.min(1, cosc))) / D) / Math.max(1e-9, Math.sin(Math.acos(Math.max(-1, Math.min(1, cosc)))));
    const xx = Math.cos(dec * D) * Math.sin((ra - center.ra) * D);
    const yy = Math.cos(center.dec * D) * Math.sin(dec * D) - Math.sin(center.dec * D) * Math.cos(dec * D) * Math.cos((ra - center.ra) * D);
    return [-xx * k, -yy * k];
  };
  const g = svg.append('g');
  const pts = d3.range(-13000, 13001, 200).map((y) => ({ y, ...A.celestialPoleJ2000(fixedFromGregorian({ year: y, month: 1, day: 1 })) }));
  g.append('path').attr('class', 'fig-ecliptic front').attr('d', d3.line().x((p) => proj(p.ra, p.dec)[0]).y((p) => proj(p.ra, p.dec)[1])(pts));
  for (const y of [-6000, -3000, 7500, 10000, 14000]) {
    const p = A.celestialPoleJ2000(fixedFromGregorian({ year: y, month: 1, day: 1 }));
    const [px, py] = proj(p.ra, p.dec);
    g.append('circle').attr('class', 'fig-tick').attr('cx', px).attr('cy', py).attr('r', 2);
    label(g, px, py - 6, y < 0 ? `${-y} BC` : `AD ${y}`, 'fig-small');
  }
  for (const s of A.POLE_STARS) {
    const [sx, sy] = proj(s.ra, s.dec);
    g.append('circle').attr('class', 'fig-star').attr('cx', sx).attr('cy', sy).attr('r', 4).append('title').text(`${s.name}: ${s.note}`);
    label(g, sx + 7, sy + 4, s.name, 'fig-label', 'start');
  }
  const now = A.celestialPoleJ2000(fixedFromGregorian({ year, month: 1, day: 1 }));
  const [nx, ny] = proj(now.ra, now.dec);
  g.append('circle').attr('class', 'fig-sun').attr('cx', nx).attr('cy', ny).attr('r', 6);
  label(g, nx - 10, ny + 4, `pole in ${year}`, 'fig-label', 'end');
  g.append('circle').attr('class', 'fig-point').attr('r', 3);
  label(g, 0, 16, 'ecliptic pole', 'fig-small');
}

// ---------------------------------------------------------------------------
// Tables 2.1–2.4 as figures.

function figZodiac(parent, ctx) {
  const { rd } = ctx;
  const year = gregorianFromFixed(rd).year;
  const era = A.HOUSES_OF_THE_SUN.find((e) => year >= e.from && year <= e.to) ?? A.HOUSES_OF_THE_SUN[A.HOUSES_OF_THE_SUN.length - 1];
  const c = parent.append('figure').attr('class', 'sky-card-fig wide');
  c.append('h4').text('The signs of the zodiac, and the houses of the Sun');
  const table = c.append('table').attr('class', 'fig-table');
  table.append('thead').append('tr').selectAll('th').data(['', 'Babylonian', 'Latin', 'Sanskrit', 'English', 'Season']).join('th').text((d) => d);
  table.append('tbody').selectAll('tr').data(A.ZODIAC_NAMES).join('tr').selectAll('td')
    .data((z) => [z.symbol, z.babylonian, z.latin, z.sanskrit, z.english, z.season]).join('td').text((d) => d);
  const houses = c.append('table').attr('class', 'fig-table houses');
  houses.append('thead').append('tr').selectAll('th').data(['The Sun at', ...A.HOUSES_OF_THE_SUN.map((e) => e.era)]).join('th').text((d) => d);
  houses.append('tbody').selectAll('tr').data(['Vernal equinox', 'Summer solstice', 'Autumn equinox', 'Winter solstice']).join('tr')
    .html((name, i) => `<th>${name}</th>${A.HOUSES_OF_THE_SUN.map((e) => `<td class="${e === era ? 'current' : ''}">${e.houses[i]}</td>`).join('')}`);
  c.append('figcaption').html('The Sun’s sign by season in four traditions (Table 2.1), and the constellation it actually stands in at the equinoxes and solstices in successive 2150-year ages (Table 2.2): precession has carried the vernal equinox from Aries into Pisces, and toward Aquarius. <span class="after">After Mapping Time, Tables 2.1–2.2.</span>');
}

function figDeterminations(parent) {
  const svg = card(parent, 'Measuring the year and the month', 'Tables 2.3–2.4',
    'Each dot is a historical estimate of the tropical year (left, error in minutes) or the synodic month (right, error in seconds) against the modern value: Hipparchus, the Chinese and Arab astronomers, Ulugh Beg, Copernicus and Tycho converge on the truth.')
    .attr('viewBox', '0 0 600 280');
  const years = A.TROPICAL_YEAR_DETERMINATIONS;
  const x = d3.scaleLinear().domain([-800, 1700]).range([40, 320]);
  const y = d3.scaleLinear().domain([-4, 12]).range([240, 30]);
  svg.append('line').attr('class', 'fig-horizon front').attr('x1', 40).attr('x2', 320).attr('y1', y(0)).attr('y2', y(0));
  label(svg, 180, 18, 'Tropical year: error (minutes)', 'fig-title');
  for (const v of [-4, 0, 4, 8, 12]) label(svg, 34, y(v) + 4, v, 'fig-small', 'end');
  for (const d of years) {
    const err = d.error * 1440;
    svg.append('circle').attr('class', 'fig-dot').attr('cx', x(d.year)).attr('cy', y(Math.max(-4, Math.min(12, err)))).attr('r', 5)
      .append('title').text(`${d.author} (${d.place}, ${d.year < 0 ? `${-d.year} BC` : `AD ${d.year}`}): ${d.estimate} days, ${err >= 0 ? '+' : ''}${err.toFixed(1)} min`);
  }
  for (const yr of [-500, 500, 1500]) label(svg, x(yr), 262, yr < 0 ? `${-yr} BC` : `AD ${yr}`, 'fig-small');
  const months = A.SYNODIC_MONTH_DETERMINATIONS;
  const x2 = d3.scaleLinear().domain([-600, 600]).range([360, 580]);
  const y2 = d3.scaleLinear().domain([-1, 3]).range([240, 30]);
  svg.append('line').attr('class', 'fig-horizon front').attr('x1', 360).attr('x2', 580).attr('y1', y2(0)).attr('y2', y2(0));
  label(svg, 470, 18, 'Synodic month: error (seconds)', 'fig-title');
  for (const v of [-1, 0, 1, 2, 3]) label(svg, 354, y2(v) + 4, v, 'fig-small', 'end');
  for (const d of months) {
    svg.append('circle').attr('class', 'fig-dot month').attr('cx', x2(d.year)).attr('cy', y2(d.errorSeconds)).attr('r', 5)
      .append('title').text(`${d.author} (${d.place}): ${d.estimate} days, ${d.errorSeconds >= 0 ? '+' : ''}${d.errorSeconds.toFixed(2)} s`);
  }
  for (const yr of [-500, 0, 500]) label(svg, x2(yr), 262, yr < 0 ? `${-yr} BC` : yr === 0 ? '0' : `AD ${yr}`, 'fig-small');
}

/** Render the whole section. */
export function renderSkyReading(container, rd, { locale, placeName, hour }) {
  container.selectAll('*').remove();
  const t = A.universalFromStandard(rd + hour / 24, locale);
  const sunLon = A.solarLongitude(t);
  const sunRA = A.rightAscension(t, 0, sunLon);
  const sunDec = A.declination(t, 0, sunLon);
  const sunAA = A.altAz(t, locale, sunRA, sunDec);
  // The brightest star above the horizon, for the horizon figure at night.
  const visible = A.BRIGHT_STARS.map((s) => { const p = A.starOfDate(s, t); return { name: s.name, ...A.altAz(t, locale, p.ra, p.dec) }; }).filter((s) => s.alt > 10);
  const star = visible.find((s) => ['Sirius', 'Vega', 'Arcturus', 'Capella', 'Rigel', 'Procyon', 'Betelgeuse', 'Altair', 'Aldebaran'].includes(s.name)) ?? visible[0] ?? { name: 'Polaris', alt: Math.abs(locale.latitude), az: 0 };
  const ctx = { rd, t, locale, sunLon, sunAA, star };
  const wrap = container.append('section').attr('class', 'sky-reading');
  wrap.append('h3').text(`Reading the sky from ${placeName}`);
  wrap.append('p').attr('class', 'sky-reading-note').text('The diagrams of Mapping Time’s chapter on the astronomical background, redrawn and computed for your place, the date, and the time set on the astrolabe.');
  const grid = wrap.append('div').attr('class', 'sky-reading-grid');
  for (const f of [figHorizon, figTrails, figSphere, figLatitudes, figRaDec, figMoonOrbit, figEquationOfTime, figSunYear, figPrecession, figDeterminations, figZodiac]) f(grid, ctx);
}
