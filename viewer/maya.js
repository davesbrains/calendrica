// The Mayan view: the long count written in bar-and-dot numerals, and the
// calendar round as two meshing wheels, the tzolkin (13 numbers × 20 day
// signs) and the haab (18 months of 20 days and the 5-day Uayeb). Each wheel
// turns so that the selected day sits where the wheels touch.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import {
  mayanLongCountFromFixed, mayanTzolkinFromFixed, mayanHaabFromFixed, mayanYearBearerFromFixed,
  mayanCalendarRoundDay, LONG_COUNT_UNITS, TZOLKIN_NAMES, HAAB_MONTHS, mayaNumeral,
} from '../src/index.js';

// Glyph images from the Maya glyph pack (scripts/import-glyphs.js; see credits.html).
// Day signs come in three styles: monumental inscriptions, codex forms, and
// generic day signs.
export const TZOLKIN_STYLES = Object.freeze([
  { id: 'monumental', label: 'Monumental' },
  { id: 'codex', label: 'Codex' },
  { id: 'generic', label: 'Generic' },
]);
let tzolkinStyle = 'monumental';
export const setTzolkinStyle = (style) => {
  tzolkinStyle = TZOLKIN_STYLES.some((s) => s.id === style) ? style : 'monumental';
  built = false; // rebuild so every sign picks up the new images
};
export const getTzolkinStyle = () => tzolkinStyle;
const pad = (n) => String(n).padStart(2, '0');
// Paths within img/maya/light/ (navy #002663 ink) and img/maya/dark/
// (blue #006FCF ink), both on transparent backgrounds.
export const tzolkinGlyph = (name) => `tzolkin-${tzolkinStyle}/${pad(name)}.png`;
export const haabGlyph = (month) => `haab/${pad(month)}.png`;

/**
 * Draw a bar-and-dot numeral (0–19) centred at (0, 0) in `g`, `size` wide.
 * Dots sit above bars, as in Maya inscriptions; zero is a shell.
 */
export function drawNumeral(g, n, size = 40) {
  g.selectAll('*').remove();
  const { zero, bars, dots } = mayaNumeral(n);
  if (zero) {
    g.append('ellipse').attr('class', 'maya-shell').attr('rx', size * 0.42).attr('ry', size * 0.22);
    for (const dx of [-0.2, 0, 0.2]) {
      g.append('path').attr('class', 'maya-shell-line')
        .attr('d', `M ${dx * size} ${-size * 0.18} Q ${dx * size + size * 0.06} 0 ${dx * size} ${size * 0.18}`);
    }
    return;
  }
  const barH = size * 0.16;
  const gap = size * 0.08;
  const dotR = size * 0.09;
  const rows = bars + (dots ? 1 : 0);
  const height = bars * barH + (bars ? (bars - 1) * gap : 0) + (dots ? dotR * 2 + (bars ? gap : 0) : 0);
  let y = -height / 2;
  if (dots) {
    const spacing = size * 0.24;
    for (let i = 0; i < dots; i += 1) {
      g.append('circle').attr('class', 'maya-dot').attr('r', dotR)
        .attr('cx', (i - (dots - 1) / 2) * spacing).attr('cy', y + dotR);
    }
    y += dotR * 2 + (bars ? gap : 0);
  }
  for (let i = 0; i < bars; i += 1) {
    g.append('rect').attr('class', 'maya-bar').attr('x', -size / 2).attr('y', y)
      .attr('width', size).attr('height', barH).attr('rx', barH / 2);
    y += barH + gap;
  }
  return rows;
}

/**
 * A glyph in both inks; CSS shows the one that suits the theme. Falls back to
 * a text label if the image files are missing.
 */
function glyph(g, path, label, size) {
  g.selectAll('*').remove();
  const text = g.append('text').attr('class', 'maya-glyph-fallback').attr('dy', '0.35em').text(label);
  for (const ink of ['light', 'dark']) {
    g.append('image')
      .attr('class', `glyph-ink-${ink}`)
      .attr('href', `img/maya/${ink}/${path}`)
      .attr('x', -size / 2).attr('y', -size / 2).attr('width', size).attr('height', size)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .on('load', () => text.attr('visibility', 'hidden'))
      .on('error', function () { d3.select(this).remove(); });
  }
}

const W = 900;
const LC_H = 150;
const TZ = { cx: 215, cy: LC_H + 250, r: 175 };
const HB = { r: 246 };
HB.cx = TZ.cx + TZ.r + HB.r + 6; // right edge at 888, inside the 900-wide view
HB.cy = TZ.cy;
const H = TZ.cy + HB.r + 20;

let built = false;
let showTip = null; // (event, text) shows the viewer's tooltip; (null) hides it

/** Hover a selection to show `text(d)` in the viewer's tooltip. */
const hover = (selection, text) => selection
  .on('mousemove', (event) => showTip?.(event, typeof text === 'function' ? text() : text))
  .on('mouseleave', () => showTip?.(null));

const describeTzolkin = (n) => `${n.name} (${n.modern}) · ${n.meaning} · tzolkin day sign`;
const describeHaab = (m, i) => `${m.name} (${m.modern}) · ${m.meaning} · haab ${i === 18 ? '5 unlucky days' : 'month of 20 days'}`;
let tzRotation = 0;
let numRotation = 0;
let hbRotation = 0;

function shortestTo(current, target) {
  const delta = ((((target - current) % 360) + 540) % 360) - 180;
  return current + delta;
}

function build(svg) {
  svg.selectAll('*').remove();
  svg.attr('viewBox', `0 0 ${W} ${H}`);
  // The Haab' signs are fine, half-transparent line drawings; thicken the
  // strokes a little and make the ink opaque so they read like the Tzolk'in signs.
  svg.append('defs').append('filter').attr('id', 'ink-boost')
    .attr('x', '-5%').attr('y', '-5%').attr('width', '110%').attr('height', '110%')
    .call((f) => {
      f.append('feMorphology').attr('operator', 'dilate').attr('radius', 0.6).attr('result', 'thick');
      f.append('feComponentTransfer').attr('in', 'thick')
        .append('feFuncA').attr('type', 'linear').attr('slope', 2.4);
    });
  // Long count stela across the top.
  const lc = svg.append('g').attr('class', 'maya-lc');
  LONG_COUNT_UNITS.forEach((u, i) => {
    const cell = lc.append('g').attr('class', `lc-cell lc-${u.field}`).attr('transform', `translate(${110 + i * 170}, 0)`)
      .call(hover, () => {
        const v = Number(cell.select('.lc-value').text());
        return `${v} ${u.name} × ${u.days.toLocaleString('en-US')} day${u.days > 1 ? 's' : ''} = ${(v * u.days).toLocaleString('en-US')} days`;
      });
    cell.append('rect').attr('class', 'lc-frame').attr('x', -70).attr('y', 8).attr('width', 140).attr('height', 120).attr('rx', 14);
    cell.append('g').attr('class', 'lc-numeral').attr('transform', 'translate(0, 58)');
    cell.append('text').attr('class', 'lc-value').attr('y', 104);
    cell.append('text').attr('class', 'lc-unit').attr('y', 122).text(u.name);
  });

  // Tzolkin wheel: 20 day signs outside, 13 numbers inside.
  const tz = svg.append('g').attr('class', 'maya-tzolkin').attr('transform', `translate(${TZ.cx}, ${TZ.cy})`);
  tz.append('circle').attr('class', 'wheel-rim').attr('r', TZ.r);
  tz.append('circle').attr('class', 'wheel-inner').attr('r', TZ.r - 62);
  const signs = tz.append('g').attr('class', 'tz-signs');
  TZOLKIN_NAMES.forEach((n, i) => {
    const a = (i * 360) / 20;
    const slot = signs.append('g').attr('class', 'tz-slot').attr('data-name', i + 1)
      .attr('transform', `rotate(${a}) translate(${TZ.r - 31}, 0) rotate(90)`);
    slot.attr('role', 'img').attr('aria-label', describeTzolkin(n)).call(hover, describeTzolkin(n));
    glyph(slot.append('g'), tzolkinGlyph(i + 1), n.name, 46);
  });
  const nums = tz.append('g').attr('class', 'tz-numbers');
  for (let k = 1; k <= 13; k += 1) {
    const a = ((k - 1) * 360) / 13;
    nums.append('g').attr('class', 'tz-num').attr('data-number', k)
      .attr('transform', `rotate(${a}) translate(${TZ.r - 92}, 0) rotate(90)`)
      .call(hover, `${k} · tzolkin number (1–13)`)
      .append('text').attr('dy', '0.35em').text(k);
  }
  const tzCenter = tz.append('g').attr('class', 'tz-center');
  tzCenter.append('circle').attr('class', 'center-disc').attr('r', 72);
  tzCenter.append('g').attr('class', 'tz-center-num').attr('transform', 'translate(-34, 0) rotate(-90)');
  tzCenter.append('g').attr('class', 'tz-center-glyph').attr('transform', 'translate(18, 0)');
  tzCenter.append('text').attr('class', 'tz-center-label').attr('y', 56);

  // Haab wheel: 365 day ticks, 19 month signs.
  const hb = svg.append('g').attr('class', 'maya-haab').attr('transform', `translate(${HB.cx}, ${HB.cy})`);
  hb.append('circle').attr('class', 'wheel-rim').attr('r', HB.r);
  hb.append('circle').attr('class', 'wheel-inner').attr('r', HB.r - 70);
  const months = hb.append('g').attr('class', 'hb-months');
  const arc = d3.arc().innerRadius(HB.r - 70).outerRadius(HB.r);
  HAAB_MONTHS.forEach((m, i) => {
    const days = i === 18 ? 5 : 20;
    const start = i * 20;
    months.append('path')
      .attr('class', `hb-seg${i === 18 ? ' uayeb' : ''}`)
      .attr('d', arc({ startAngle: ((start / 365) * 2 + 0.5) * Math.PI, endAngle: (((start + days) / 365) * 2 + 0.5) * Math.PI }));
    const mid = ((start + days / 2) * 360) / 365;
    const slot = months.append('g').attr('class', 'hb-slot').attr('data-month', i + 1)
      .attr('transform', `rotate(${mid}) translate(${HB.r - 35}, 0) rotate(90)`);
    slot.attr('role', 'img').attr('aria-label', describeHaab(m, i)).call(hover, describeHaab(m, i));
    glyph(slot.append('g'), haabGlyph(i + 1), m.name, i === 18 ? 34 : 54);
  });
  for (let d = 0; d < 365; d += 1) {
    const a = (d * 360) / 365;
    months.append('line').attr('class', d % 20 === 0 ? 'hb-tick major' : 'hb-tick')
      .attr('x1', HB.r - 70).attr('x2', HB.r - (d % 20 === 0 ? 58 : 64))
      .attr('transform', `rotate(${a})`);
  }
  const hbCenter = hb.append('g').attr('class', 'hb-center');
  hbCenter.append('circle').attr('class', 'center-disc').attr('r', 96);
  hbCenter.append('g').attr('class', 'hb-center-num').attr('transform', 'translate(-40, 0) rotate(-90)');
  hbCenter.append('g').attr('class', 'hb-center-glyph').attr('transform', 'translate(22, 0)');
  hbCenter.append('text').attr('class', 'hb-center-label').attr('y', 72);

  // Where the wheels meet: the selected day.
  svg.append('line').attr('class', 'mesh-marker')
    .attr('x1', TZ.cx + TZ.r - 75).attr('x2', HB.cx - HB.r + 85).attr('y1', TZ.cy).attr('y2', HB.cy);
  svg.append('circle').attr('class', 'mesh-dot').attr('cx', TZ.cx + TZ.r + 3).attr('cy', TZ.cy).attr('r', 6);
  built = true;
}

/**
 * Render the Mayan view for fixed date rd into the SVG selection.
 * `tooltip(event, text)` shows a tooltip; `tooltip(null)` hides it.
 */
export function renderMaya(svg, rd, { tooltip } = {}) {
  showTip = tooltip ?? null;
  if (!built) build(svg);
  const lc = mayanLongCountFromFixed(rd);
  const tz = mayanTzolkinFromFixed(rd);
  const haab = mayanHaabFromFixed(rd);

  // Long count numerals; baktun ≥ 20 is shown in digits only.
  LONG_COUNT_UNITS.forEach((u) => {
    const value = lc[u.field];
    const cell = svg.select(`.lc-${u.field}`);
    const numeral = cell.select('.lc-numeral');
    if (value >= 0 && value <= 19) drawNumeral(numeral, value, 56);
    else numeral.selectAll('*').remove();
    cell.select('.lc-value').text(value);
  });

  // Turn the tzolkin so its day sign is at 0° (toward the haab), and the
  // number ring so its number is there too.
  tzRotation = shortestTo(tzRotation, -((tz.name - 1) * 360) / 20);
  numRotation = shortestTo(numRotation, -((tz.number - 1) * 360) / 13);
  svg.select('.tz-signs').transition().duration(600).attr('transform', `rotate(${tzRotation})`);
  svg.select('.tz-numbers').transition().duration(600).attr('transform', `rotate(${numRotation})`);
  // Keep every sign and number upright, whatever the wheel's rotation.
  svg.selectAll('.tz-slot').attr('transform', function () {
    const a = ((Number(this.dataset.name) - 1) * 360) / 20;
    return `rotate(${a}) translate(${TZ.r - 31}, 0) rotate(${-a - tzRotation})`;
  });
  svg.selectAll('.tz-num').attr('transform', function () {
    const a = ((Number(this.dataset.number) - 1) * 360) / 13;
    return `rotate(${a}) translate(${TZ.r - 92}, 0) rotate(${-a - numRotation})`;
  });
  svg.selectAll('.tz-slot').classed('current', function () { return Number(this.dataset.name) === tz.name; });
  svg.selectAll('.tz-num').classed('current', function () { return Number(this.dataset.number) === tz.number; });

  // Turn the haab so the selected day is at 180° (toward the tzolkin).
  const dayOfHaab = (haab.month - 1) * 20 + haab.day;
  hbRotation = shortestTo(hbRotation, 180 - ((dayOfHaab + 0.5) * 360) / 365);
  svg.select('.hb-months').transition().duration(600).attr('transform', `rotate(${hbRotation})`);
  svg.selectAll('.hb-slot').attr('transform', function () {
    const i = Number(this.dataset.month) - 1;
    const mid = ((i * 20 + (i === 18 ? 2.5 : 10)) * 360) / 365;
    return `rotate(${mid}) translate(${HB.r - 35}, 0) rotate(${-mid - hbRotation})`;
  });
  svg.selectAll('.hb-slot').classed('current', function () { return Number(this.dataset.month) === haab.month; });

  // Centres: coefficient numeral beside the sign, as the Maya wrote them.
  drawNumeral(svg.select('.tz-center-num'), tz.number, 40);
  glyph(svg.select('.tz-center-glyph'), tzolkinGlyph(tz.name), TZOLKIN_NAMES[tz.name - 1].name, 58);
  const tzName = TZOLKIN_NAMES[tz.name - 1];
  svg.select('.tz-center').call(hover, `${tz.number} ${tzName.name} (${tzName.modern}) · ${tzName.meaning} · today's tzolkin date`);
  const hbMonth = HAAB_MONTHS[haab.month - 1];
  svg.select('.hb-center').call(hover, `${haab.day} ${hbMonth.name} (${hbMonth.modern}) · ${hbMonth.meaning} · day ${haab.day} of the month${haab.day === 0 ? ' (its “seating”)' : ''}`);
  svg.select('.tz-center-label').text(`${tz.number} ${TZOLKIN_NAMES[tz.name - 1].name}`);
  drawNumeral(svg.select('.hb-center-num'), haab.day, 46);
  glyph(svg.select('.hb-center-glyph'), haabGlyph(haab.month), HAAB_MONTHS[haab.month - 1].name, 66);
  svg.select('.hb-center-label').text(`${haab.day} ${HAAB_MONTHS[haab.month - 1].name}`);

  const bearer = mayanYearBearerFromFixed(rd);
  return {
    longCount: lc,
    tzolkin: tz,
    haab,
    yearBearer: bearer ? TZOLKIN_NAMES[bearer - 1].name : null,
    roundDay: mayanCalendarRoundDay(rd),
  };
}

export function resetMaya() {
  built = false;
}
