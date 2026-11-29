// The Star Wheel's planisphere: a star disc that turns under a fixed holder,
// like the paper wheels of Sky & Telescope or the Lawrence Hall of Science.
// The disc carries the stars, constellation figures, ecliptic, Sun, Moon and
// planets, and on its rim a date ring in the calendar you last viewed; the
// holder carries the hour ring (local standard time) and a window cut to the
// horizon of the effective latitude. Turning the disc changes the observing
// time. Stars near the Sun are faded by their distance from it, with a glow
// around the Sun, to show why they are out of sight at this season.
// Geometry in src/astronomy/star-wheel.js (planisphereFrame and friends).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { astronomy as A } from '../src/index.js';

const RS = 222; // star field radius
const RING_IN = RS + 6; // date ring
const RING_OUT = RS + 36;
const HOUR_IN = RS + 40; // hour ring on the holder
const HOUR_OUT = RS + 66;
const SIDEREAL_RATE = 15.0410686; // degrees of sidereal time per hour

const glareOpacity = A.glareOpacity;

const angularSep = (ra1, dec1, ra2, dec2) => {
  const r = Math.PI / 180;
  const c = Math.sin(dec1 * r) * Math.sin(dec2 * r) + Math.cos(dec1 * r) * Math.cos(dec2 * r) * Math.cos((ra1 - ra2) * r);
  return Math.acos(Math.max(-1, Math.min(1, c))) / r;
};

const local = (frame, ra, dec) => A.planispherePoint(frame, -ra, dec); // disc coordinates, before the disc turns
/** Holder point at hour angle H (degrees) and radius r. */
const holderPoint = (frame, H, r) => [frame.s * r * Math.sin((H * Math.PI) / 180), r * Math.cos((H * Math.PI) / 180)];
const ringPoint = (frame, angle, radius) => [frame.s * radius * Math.sin((-angle * Math.PI) / 180), radius * Math.cos((-angle * Math.PI) / 180)];

/**
 * Draw the planisphere into svg. ctx: { catalog, frameTime (U.T. moment),
 * lat, lon, zone (standard offset, days), stdMinutes (local standard time),
 * ring: { title, months: [{ name, startRd, days }], length, firstRd, today },
 * holidays: [{ rd, name }], show: { lines, labels, solar }, bodies (from the
 * sky computation), sun: { ra, dec }, sky (state), selectedName,
 * onTurn(deltaMinutes, done), onSelect(object), tip }.
 */
export function drawPlanisphere(svg, ctx) {
  const frame = A.planisphereFrame(ctx.lat, RS);
  const { s } = frame;
  const precess = A.precessFromJ2000(ctx.frameTime);
  let lst = A.localSidereal(ctx.frameTime, ctx.lon);
  svg.selectAll('*').remove();
  svg.attr('viewBox', `${-HOUR_OUT - 34} ${-HOUR_OUT - 34} ${2 * HOUR_OUT + 68} ${2 * HOUR_OUT + 68}`);
  const defs = svg.append('defs');
  const glow = defs.append('radialGradient').attr('id', 'pl-glow');
  glow.append('stop').attr('offset', '0%').attr('stop-color', '#f2f6fb').attr('stop-opacity', 0.55);
  glow.append('stop').attr('offset', '35%').attr('stop-color', '#c9d4e2').attr('stop-opacity', 0.28);
  glow.append('stop').attr('offset', '100%').attr('stop-color', '#c9d4e2').attr('stop-opacity', 0);

  const mglow = defs.append('radialGradient').attr('id', 'pl-moon-glow');
  mglow.append('stop').attr('offset', '0%').attr('stop-color', '#f2f6fb').attr('stop-opacity', 0.4);
  mglow.append('stop').attr('offset', '45%').attr('stop-color', '#dfe8f5').attr('stop-opacity', 0.14);
  mglow.append('stop').attr('offset', '100%').attr('stop-color', '#dfe8f5').attr('stop-opacity', 0);
  svg.append('circle').attr('class', 'pl-holder-back').attr('r', HOUR_OUT + 4);

  // --- The disc (turns) --------------------------------------------------
  const disc = svg.append('g').attr('class', 'pl-disc');
  disc.append('circle').attr('class', 'pl-disc-face').attr('r', RING_OUT);
  disc.append('circle').attr('class', 'pl-field').attr('r', RS);
  // Everything on the star field is clipped at its edge, so labels slip under the date ring as on a printed wheel.
  defs.append('clipPath').attr('id', 'pl-field-clip').append('circle').attr('r', RS);
  const field = disc.append('g').attr('class', 'pl-field-content').attr('clip-path', 'url(#pl-field-clip)');
  // Declination circles and hour lines, faint.
  for (const dec of [60, 30, 0, -30, -60]) {
    const p = 90 - s * dec;
    if (p < frame.pMax) field.append('circle').attr('class', `pl-grid${dec === 0 ? ' equator' : ''}`).attr('r', frame.k * p);
  }
  for (let h = 0; h < 24; h += 2) {
    const [x, y] = local(frame, h * 15, -s * (frame.pMax - 90));
    field.append('line').attr('class', 'pl-grid').attr('x1', 0).attr('y1', 0).attr('x2', x).attr('y2', y);
  }
  // The Sun's glow, under the stars.
  const sun = ctx.sun;
  const [sx, sy] = local(frame, sun.ra, sun.dec);
  field.append('circle').attr('class', 'pl-sun-glow').attr('cx', sx).attr('cy', sy).attr('r', frame.k * 48).attr('fill', 'url(#pl-glow)');
  // The ecliptic.
  const ecl = d3.range(0, 361, 3).map((lambda) => {
    const ra = A.rightAscension(ctx.frameTime, 0, lambda);
    const dec = A.declination(ctx.frameTime, 0, lambda);
    return 90 - s * dec < frame.pMax ? local(frame, ra, dec) : null;
  });
  field.append('path').attr('class', 'pl-ecliptic').attr('d', d3.line().defined((p) => p).x((p) => p[0]).y((p) => p[1])(ecl));
  // Constellation figures.
  const inField = (dec) => 90 - s * dec <= frame.pMax;
  if (ctx.show.lines) {
    let d = '';
    for (const [, , , , , polylines] of ctx.catalog.constellations) {
      for (const pl of polylines) {
        const pts = pl.map(([ra, dec]) => precess(ra, dec));
        for (let i = 1; i < pts.length; i += 1) {
          if (!inField(pts[i - 1].dec) || !inField(pts[i].dec)) continue;
          d += `M${local(frame, pts[i - 1].ra, pts[i - 1].dec).join(',')}L${local(frame, pts[i].ra, pts[i].dec).join(',')}`;
        }
      }
    }
    field.append('path').attr('class', 'pl-line').attr('d', d);
  }
  // Stars, faded near the Sun.
  const labels = [];
  // The Moon's glow: smaller than the Sun's, growing with its phase.
  const moon = ctx.solarRaDec.find((b) => b.kind === 'moon');
  if (moon) {
    const [mx, my] = local(frame, moon.ra, moon.dec);
    field.append('circle').attr('class', 'pl-moon-glow').attr('cx', mx).attr('cy', my)
      .attr('r', frame.k * A.moonGlowRadius(moon.illumination)).attr('fill', 'url(#pl-moon-glow)').attr('opacity', 0.35 + 0.65 * moon.illumination);
  }
  const fade = (ra, dec, mag) => Math.min(glareOpacity(angularSep(ra, dec, sun.ra, sun.dec)), moon ? A.moonGlareOpacity(angularSep(ra, dec, moon.ra, moon.dec), moon.illumination, mag) : 1);
  const starsG = field.append('g').attr('class', 'pl-stars');
  for (let i = ctx.catalog.stars.length - 1; i >= 0; i -= 1) {
    const [hip, ra0, dec0, mag] = ctx.catalog.stars[i];
    const { ra, dec } = precess(ra0, dec0);
    if (!inField(dec)) continue;
    const [x, y] = local(frame, ra, dec);
    const sep = angularSep(ra, dec, sun.ra, sun.dec);
    const name = ctx.catalog.names[hip];
    starsG.append('circle').attr('class', 'pl-star').attr('cx', x).attr('cy', y).attr('r', A.starRadius(mag) * 0.9)
      .attr('opacity', fade(ra, dec, mag)).datum({ name: name ?? `HIP ${hip}`, ra, dec, mag, sep });
    if (name && mag <= 1.6) labels.push({ x, y, text: name, cls: 'pl-star-label', dx: 5, dy: -4, opacity: fade(ra, dec, mag) });
  }
  for (const [, cname, rank, lra, ldec] of ctx.catalog.constellations) {
    if (rank !== 1) continue;
    const { ra, dec } = precess(lra, ldec);
    if (!inField(dec)) continue;
    const [x, y] = local(frame, ra, dec);
    labels.push({ x, y, text: cname.toUpperCase(), cls: 'pl-con-label', dx: 0, dy: 0, anchor: 'middle', opacity: glareOpacity(angularSep(ra, dec, sun.ra, sun.dec)) });
  }
  // Sun, Moon and planets at their places among the stars.
  if (ctx.show.solar) {
    field.append('circle').attr('class', 'pl-sun').attr('cx', sx).attr('cy', sy).attr('r', 7);
    labels.push({ x: sx, y: sy, text: 'Sun', cls: 'pl-body-label', dx: 9, dy: 4 });
    for (const b of ctx.solarRaDec) {
      if (!inField(b.dec)) continue;
      const [x, y] = local(frame, b.ra, b.dec);
      field.append('circle').attr('class', `pl-body ${b.kind}`).attr('cx', x).attr('cy', y).attr('r', b.kind === 'moon' ? 6 : 3.8);
      labels.push({ x, y, text: b.name, cls: 'pl-body-label', dx: 8, dy: 4 });
    }
  }
  // The date ring: one tick a day of the ring calendar's year, months named, holidays marked, today highlighted.
  const ring = ctx.ring;
  disc.append('circle').attr('class', 'pl-ring-face').attr('r', (RING_IN + RING_OUT) / 2).attr('stroke-width', RING_OUT - RING_IN);
  const angleOf = (rd) => A.dateRingAngle(rd, ctx.lon, ctx.zone);
  const lane = (i) => (i >= 365 ? 6 : 0); // a year longer than the Sun's circuit wraps into an outer lane
  for (let i = 0; i < ring.length; i += 1) {
    const rd = ring.firstRd + i;
    const a = angleOf(rd);
    const monthStart = ring.months.some((m) => m.startRd === rd);
    const r0 = RING_IN + lane(i);
    const [x1, y1] = ringPoint(frame, a, r0);
    const [x2, y2] = ringPoint(frame, a, r0 + (monthStart ? 14 : i % 5 === 0 ? 7 : 4));
    disc.append('line').attr('class', `pl-day${monthStart ? ' month' : ''}${rd === ring.today ? ' today' : ''}`).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  ring.months.forEach((m) => {
    const mid = m.startRd + Math.floor(m.days / 2); // a whole day: the ring is defined at each date's local noon
    const [x, y] = ringPoint(frame, angleOf(mid), RING_OUT - 9 + lane(mid - ring.firstRd));
    labels.push({ x, y, text: m.label, cls: 'pl-month-label', dx: 0, dy: 3.5, anchor: 'middle' });
  });
  for (const h of ctx.holidays) {
    const [x, y] = ringPoint(frame, angleOf(h.rd), RING_IN + 18 + lane(h.rd - ring.firstRd));
    disc.append('path').attr('class', 'pl-holiday').attr('d', d3.symbol(d3.symbolDiamond, 22)()).attr('transform', `translate(${x},${y})`)
      .datum({ name: h.name, holiday: true });
  }
  const [tx, ty] = ringPoint(frame, angleOf(ring.today), RING_OUT + 1);
  disc.append('circle').attr('class', 'pl-today').attr('cx', tx).attr('cy', ty).attr('r', 3.2);
  // Labels stay upright: each is counter-rotated against the disc.
  // Field labels: bodies first, then bright stars, then constellations; one that would overlap another at this setting is left out.
  const turn0 = (-s * lst * Math.PI) / 180;
  const placed = [];
  const rank = (l) => (l.cls === 'pl-body-label' ? 0 : l.cls === 'pl-star-label' ? 1 : 2);
  const keep = new Set();
  for (const l of labels.filter((x) => x.cls !== 'pl-month-label').sort((p, q) => rank(p) - rank(q))) {
    const X = l.x * Math.cos(turn0) - l.y * Math.sin(turn0);
    const Y = l.x * Math.sin(turn0) + l.y * Math.cos(turn0);
    const w = l.text.length * (l.cls === 'pl-con-label' ? 6.8 : 6);
    const x0 = l.anchor === 'middle' ? X - w / 2 : X + l.dx;
    const y0 = Y + l.dy - 10;
    if (placed.some(([a1, b1, c1, d1]) => x0 < c1 && x0 + w > a1 && y0 < d1 && y0 + 12 > b1)) continue;
    placed.push([x0, y0, x0 + w, y0 + 12]);
    keep.add(l);
  }
  const shown = (ctx.show.labels ? labels : []).filter((l) => l.cls === 'pl-month-label' || keep.has(l)).concat(ctx.show.labels ? [] : labels.filter((l) => l.cls === 'pl-month-label'));
  field.append('g').attr('class', 'pl-labels').selectAll('g').data(shown.filter((l) => l.cls !== 'pl-month-label')).join('g');
  disc.append('g').attr('class', 'pl-labels').selectAll('g').data(shown.filter((l) => l.cls === 'pl-month-label')).join('g');
  const labelSel = disc.selectAll('.pl-labels > g').attr('opacity', (l) => l.opacity ?? 1);
  labelSel.append('text').attr('class', (l) => l.cls).attr('x', (l) => l.dx).attr('y', (l) => l.dy).attr('text-anchor', (l) => l.anchor ?? 'start').text((l) => l.text);

  // --- The holder (fixed) ------------------------------------------------
  const outline = A.horizonOutline(ctx.lat, 1).map((p) => ({ ...p, xy: A.planispherePoint(frame, p.H, p.dec) }));
  const windowPath = `M${outline.map((p) => p.xy.join(',')).join('L')}Z`;
  const holder = svg.append('g').attr('class', 'pl-holder');
  holder.append('path').attr('class', 'pl-mask').attr('fill-rule', 'evenodd')
    .attr('d', `M${-(RS + 3)},0a${RS + 3},${RS + 3} 0 1,0 ${2 * (RS + 3)},0a${RS + 3},${RS + 3} 0 1,0 ${-2 * (RS + 3)},0Z ${windowPath}`);
  holder.append('path').attr('class', `pl-window ${ctx.sky.state}`).attr('d', windowPath);
  holder.append('path').attr('class', 'pl-hour-band').attr('fill-rule', 'evenodd')
    .attr('d', `M${-HOUR_OUT},0a${HOUR_OUT},${HOUR_OUT} 0 1,0 ${2 * HOUR_OUT},0a${HOUR_OUT},${HOUR_OUT} 0 1,0 ${-2 * HOUR_OUT},0Z M${-HOUR_IN},0a${HOUR_IN},${HOUR_IN} 0 1,0 ${2 * HOUR_IN},0a${HOUR_IN},${HOUR_IN} 0 1,0 ${-2 * HOUR_IN},0Z`);
  for (let q = 0; q < 96; q += 1) {
    const H = A.hourRingAngle(q / 4);
    const [x1, y1] = holderPoint(frame, H, HOUR_IN);
    const [x2, y2] = holderPoint(frame, H, HOUR_IN + (q % 4 === 0 ? 9 : 4));
    holder.append('line').attr('class', `pl-hour-tick${q % 4 === 0 ? ' major' : ''}`).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  for (let h = 0; h < 24; h += 1) {
    const [x, y] = holderPoint(frame, A.hourRingAngle(h), HOUR_IN + 17);
    holder.append('text').attr('class', `pl-hour-label${h % 6 === 0 ? ' major' : ''}`).attr('x', x).attr('y', y).attr('dy', '0.35em').attr('text-anchor', 'middle')
      .text(h === 0 ? 'Midnight' : h === 12 ? 'Noon' : String(h));
  }
  // The setting: a pointer from the hour ring to the date ring at the current standard time.
  const pointer = holder.append('line').attr('class', 'pl-pointer');
  // The pointer follows today's date mark as the disc turns: it shows the time being set.
  const setPointer = (stdMinutes) => {
    const H = A.hourRingAngle(stdMinutes / 60);
    const [p1x, p1y] = holderPoint(frame, H, HOUR_OUT + 2);
    const [p2x, p2y] = holderPoint(frame, H, RING_IN - 2);
    pointer.attr('x1', p1x).attr('y1', p1y).attr('x2', p2x).attr('y2', p2y);
  };
  setPointer(ctx.stdMinutes);
  // Compass letters just inside the window edge (nudged toward the zenith), and the zenith.
  const [zx, zy] = A.planispherePoint(frame, 0, ctx.lat);
  for (const [az, name] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
    const [ex, ey] = outline.find((o) => o.az === az).xy;
    const d = Math.hypot(zx - ex, zy - ey);
    const f = d > 1 ? Math.min(1, 16 / d) : 0;
    holder.append('text').attr('class', 'pl-compass').attr('x', ex + (zx - ex) * f).attr('y', ey + (zy - ey) * f).attr('dy', '0.35em').attr('text-anchor', 'middle').text(name);
  }
  holder.append('path').attr('class', 'pl-zenith').attr('d', `M${zx - 6},${zy}h12M${zx},${zy - 6}v12`);
  holder.append('text').attr('class', 'pl-caption').attr('x', -HOUR_OUT - 30).attr('y', -HOUR_OUT - 16).text(ring.title);
  holder.append('text').attr('class', 'pl-caption').attr('x', HOUR_OUT + 30).attr('y', -HOUR_OUT - 16).attr('text-anchor', 'end').text(ctx.timeCaption);

  // --- Turning ------------------------------------------------------------
  const turnTo = (newLst) => {
    lst = newLst;
    disc.attr('transform', `rotate(${-s * lst})`);
    // Most labels stay upright; month names follow the ring's curve, turned so they never read upside down.
    const turn = (-s * lst * Math.PI) / 180;
    labelSel.attr('transform', (l) => {
      if (l.cls !== 'pl-month-label') return `translate(${l.x},${l.y}) rotate(${s * lst})`;
      const sx2 = l.x * Math.cos(turn) - l.y * Math.sin(turn);
      const sy2 = l.x * Math.sin(turn) + l.y * Math.cos(turn);
      let along = (Math.atan2(sy2, sx2) * 180) / Math.PI + 90;
      along = ((along % 360) + 360) % 360;
      if (along > 90 && along < 270) along -= 180;
      return `translate(${l.x},${l.y}) rotate(${s * lst + along})`;
    });
  };
  turnTo(lst);
  const screenAngle = (event) => { const [x, y] = d3.pointer(event, svg.node()); return { a: (Math.atan2(y, x) * 180) / Math.PI, r: Math.hypot(x, y) }; };
  let drag = null;
  svg.on('pointerdown', (event) => {
    const { a, r } = screenAngle(event);
    if (r > RING_OUT) return;
    drag = { a, lst0: lst, moved: 0, target: event.target };
    svg.node().setPointerCapture?.(event.pointerId);
  }).on('pointermove', (event) => {
    if (!drag) return;
    const { a } = screenAngle(event);
    let delta = a - drag.a;
    delta = ((delta + 540) % 360) - 180;
    drag.moved = Math.max(drag.moved, Math.abs(delta));
    if (drag.moved < 1) return;
    drag.a = a;
    drag.total = (drag.total ?? 0) + delta;
    turnTo(drag.lst0 - s * drag.total);
    const minutes = (-s * drag.total * 60) / SIDEREAL_RATE;
    setPointer(ctx.stdMinutes + minutes);
    ctx.onTurn(Math.round(minutes), false);
  }).on('pointerup pointercancel', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved < 1) {
      const datum = d3.select(d.target).datum();
      if (datum?.name) ctx.onSelect(datum);
      return;
    }
    ctx.onTurn(Math.round((-s * d.total * 60) / SIDEREAL_RATE), true);
  });
  svg.on('keydown', (event) => {
    const step = event.shiftKey ? 1440 : event.key === 'PageUp' || event.key === 'PageDown' ? 60 : 10;
    const dir = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[event.key];
    if (!dir) return;
    event.preventDefault();
    event.stopPropagation(); // the wheel owns these keys: keep the viewer's date shortcuts from also firing
    ctx.onTurn(dir * step, true);
  });
  // Hover: names for stars and holidays on the disc.
  svg.on('mousemove', (event) => {
    const datum = d3.select(event.target).datum();
    if (datum?.holiday) ctx.tip(event, `${datum.name} (on the date ring)`);
    else if (datum?.name && event.target.classList.contains('pl-star') && (datum.mag < 3 || !datum.name.startsWith('HIP'))) {
      ctx.tip(event, `${datum.name} (magnitude ${datum.mag.toFixed(1)})${datum.sep < 45 ? ` — ${datum.sep.toFixed(0)}° from the Sun, faded by its glare` : ''}`);
    } else ctx.tip(null);
  }).on('mouseleave', () => ctx.tip(null));
}
