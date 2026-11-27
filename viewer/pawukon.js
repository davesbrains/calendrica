// The Balinese Pawukon as a circular tika: the 210 days of the cycle in 30
// named weeks (wuku), with rings for the 7-, 5- and 3-day cycles, the
// conjunctions marked — Kajeng-Keliwon (every 15 days) and Tumpek (every 35)
// — and Galungan and Kuningan. The centre gives the day's name on all ten
// cycles (Table 11.1). After Calendrical Calculations ch. 11.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { gregorianFromFixed, gregorian, baliDayFromFixed, baliPawukonFromFixed, pawukonNames, pawukonEvents, WUKU, TUMPEKS } from '../src/index.js';

const TAU = Math.PI * 2;
const R = { week: [292, 318], day: [236, 286], five: [216, 232], three: [200, 212], hub: 186 };
const fmt = (rd) => { const g = gregorianFromFixed(rd); return `${g.day} ${gregorian.monthName(g.month)} ${g.year}`; };

const CYCLES = [
  ['ekawara', 'Ekawara', 1], ['dwiwara', 'Dwiwara', 2], ['triwara', 'Triwara', 3], ['caturwara', 'Caturwara', 4], ['pancawara', 'Pancawara', 5],
  ['sadwara', 'Sadwara', 6], ['saptawara', 'Saptawara', 7], ['asatawara', 'Asatawara', 8], ['sangawara', 'Sangawara', 9], ['dasawara', 'Dasawara', 10],
];

export function renderPawukon(svg, rd, { tooltip, onSelect }) {
  const tip = (e, text) => tooltip?.(e, text);
  svg.selectAll('*').remove();
  svg.attr('viewBox', '-340 -340 680 680');
  const today = baliDayFromFixed(rd); // 0–209
  const start = rd - today;
  const step = TAU / 210;
  const arc = d3.arc();
  const ang = (i) => i * step;

  // Weeks: 30 wedges named.
  WUKU.forEach((name, w) => {
    const current = Math.floor(today / 7) === w;
    svg.append('path').attr('class', `paw-week${current ? ' current' : ''}${w % 2 ? ' odd' : ''}`)
      .attr('d', arc({ innerRadius: R.week[0], outerRadius: R.week[1], startAngle: ang(w * 7), endAngle: ang(w * 7 + 7) }))
      .on('mousemove', (e) => tip(e, `Week ${w + 1}: ${name} · ${fmt(start + w * 7)} – ${fmt(start + w * 7 + 6)}`)).on('mouseleave', () => tip(null));
    const mid = ang(w * 7 + 3.5);
    const rr = (R.week[0] + R.week[1]) / 2;
    const flip = mid > Math.PI / 2 && mid < (3 * Math.PI) / 2;
    svg.append('text').attr('class', 'paw-week-name').attr('dy', '0.35em')
      .attr('transform', `translate(${Math.sin(mid) * rr},${-Math.cos(mid) * rr}) rotate(${(mid * 180) / Math.PI + (flip ? 180 : 0)})`)
      .text(name);
  });

  // Days: shaded by weekday, ringed by the 5- and 3-day cycles.
  for (let i = 0; i < 210; i += 1) {
    const date = start + i;
    const p = baliPawukonFromFixed(date);
    const events = pawukonEvents(date);
    const kk = events.includes('Kajeng-Keliwon');
    const tumpek = events.some((e) => e.startsWith('Tumpek'));
    const big = events.includes('Galungan') || events.includes('Kuningan');
    const g = svg.append('g').attr('class', `paw-day wd-${p.saptawara}${i === today ? ' selected' : ''}${kk ? ' kajeng-keliwon' : ''}${tumpek ? ' tumpek' : ''}${big ? ' festival' : ''}`);
    g.append('path').attr('class', 'paw-cell').attr('d', arc({ innerRadius: R.day[0], outerRadius: i === today ? R.day[1] + 10 : R.day[1], startAngle: ang(i), endAngle: ang(i + 1) }));
    g.append('path').attr('class', `paw-five p5-${p.pancawara}`).attr('d', arc({ innerRadius: R.five[0], outerRadius: R.five[1], startAngle: ang(i), endAngle: ang(i + 1) }));
    g.append('path').attr('class', `paw-three p3-${p.triwara}`).attr('d', arc({ innerRadius: R.three[0], outerRadius: R.three[1], startAngle: ang(i), endAngle: ang(i + 1) }));
    if (kk || tumpek || big) {
      const r = big ? R.day[1] - 10 : R.day[1] - 7;
      g.append('circle').attr('class', 'paw-mark').attr('cx', Math.sin(ang(i + 0.5)) * r).attr('cy', -Math.cos(ang(i + 0.5)) * r).attr('r', big ? 5 : 3);
    }
    const n = pawukonNames(p);
    g.on('click', () => onSelect(date))
      .on('mousemove', (e) => tip(e, `${fmt(date)} · day ${i + 1} of 210 · ${n.saptawara} ${n.pancawara} ${n.triwara}${events.length ? ` · ${events.join(', ')}` : ''}`))
      .on('mouseleave', () => tip(null));
  }

  // Labels for Galungan and Kuningan.
  for (const [day, label] of [[74, 'Galungan'], [84, 'Kuningan']]) {
    const a = ang(day - 0.5);
    svg.append('text').attr('class', 'paw-festival-label').attr('x', Math.sin(a) * 332).attr('y', -Math.cos(a) * 332).attr('dy', '0.35em')
      .attr('text-anchor', Math.sin(a) >= 0 ? 'start' : 'end').text(label);
  }

  // Centre: the day on all ten cycles.
  svg.append('circle').attr('class', 'paw-hub').attr('r', R.hub);
  const p = baliPawukonFromFixed(rd);
  const names = pawukonNames(p);
  svg.append('text').attr('class', 'paw-center-main').attr('y', -122).attr('text-anchor', 'middle').text(`${names.saptawara} ${names.pancawara}`);
  svg.append('text').attr('class', 'paw-center-sub').attr('y', -98).attr('text-anchor', 'middle').text(`${WUKU[Math.floor(today / 7)]} · day ${today + 1} of 210`);
  CYCLES.forEach(([key, label, len], k) => {
    const y = -64 + k * 19;
    svg.append('text').attr('class', 'paw-cycle').attr('x', -10).attr('y', y).attr('text-anchor', 'end').text(`${len} · ${label}`);
    svg.append('text').attr('class', `paw-value${names[key] ? '' : ' none'}`).attr('x', 6).attr('y', y).text(names[key] ?? '—');
  });
  return { names, events: pawukonEvents(rd), day: today + 1, week: WUKU[Math.floor(today / 7)], tumpeks: TUMPEKS };
}
