// A planispheric astrolabe for the sky panel's place, and a traditional
// astrology calendar beneath it.
//
// Stereographic projection from the south celestial pole onto the plane of the
// equator, as on northern astrolabes since antiquity: a point at declination δ
// lies at radius R·tan((90° − δ)/2). The plate (fixed) carries the local horizon,
// altitude circles (almucantars), azimuth arcs, the twilight line and the tropics;
// the rete (turning) carries the ecliptic and pointers to bright stars and is
// set by local sidereal time; the rule lies across the Sun and reads apparent
// solar time on the limb. In the southern hemisphere the projection is from
// the north pole and the sky turns the other way.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { astronomy as A, gregorianFromFixed, gregorian } from '../src/index.js';
import { renderSkyReading } from './sky-reading.js';

const DEG = Math.PI / 180;
const LIMIT_DEC = -30; // the rete reaches 30° south
const R_LIMIT = 250;
const R_EQ = R_LIMIT / Math.tan(((90 - LIMIT_DEC) / 2) * DEG);
const radius = (dec) => R_EQ * Math.tan(((90 - dec) / 2) * DEG);
/** Plate coordinates for declination dec and hour angle H (degrees), south meridian up, west to the right. */
const proj = (dec, H) => [radius(dec) * Math.sin(H * DEG), -radius(dec) * Math.cos(H * DEG)];

let hour = 21; // local standard time shown; kept across dates

/** The almucantar (circle of equal altitude a) at latitude φ, as { cy, r } on the meridian line. */
function almucantar(a, phi) {
  const south = phi - 90 + a; // declination where it crosses the meridian to the south (H = 0)
  const north = phi + 90 - a; // … and to the north
  const y1 = -radius(south);
  const y2 = north <= 90 ? -radius(north) : radius(180 - north);
  return { cy: (y1 + y2) / 2, r: Math.abs(y1 - y2) / 2 };
}

function drawPlate(g, phi) {
  const plate = g.append('g').attr('class', 'astro-plate');
  plate.append('circle').attr('class', 'astro-limit').attr('r', R_LIMIT);
  const clip = plate.append('clipPath').attr('id', 'astro-limit-clip');
  clip.append('circle').attr('r', R_LIMIT);
  const inside = plate.append('g').attr('clip-path', 'url(#astro-limit-clip)');
  const eps = 23.44;
  for (const [dec, cls] of [[eps, 'tropic'], [0, 'equator'], [-eps, 'tropic']]) inside.append('circle').attr('class', `astro-${cls}`).attr('r', radius(dec));
  // Altitude circles every 10°, the horizon bold, the twilight line dashed.
  const horizon = almucantar(0, phi);
  const hclip = plate.append('clipPath').attr('id', 'astro-horizon-clip');
  hclip.append('circle').attr('cy', horizon.cy).attr('r', horizon.r);
  for (let a = 10; a < 90; a += 10) {
    const c = almucantar(a, phi);
    inside.append('circle').attr('class', 'astro-almucantar').attr('cy', c.cy).attr('r', c.r);
  }
  const tw = almucantar(-18, phi);
  inside.append('circle').attr('class', 'astro-twilight').attr('cy', tw.cy).attr('r', tw.r);
  inside.append('circle').attr('class', 'astro-horizon').attr('cy', horizon.cy).attr('r', horizon.r);
  // Azimuth arcs: circles through the zenith and nadir, every 30°.
  const yZ = -radius(phi);
  const yN = radius(-phi) * 1; // nadir: declination −φ on the lower meridian
  const ym = (yZ + yN) / 2;
  const h = (yN - yZ) / 2;
  const az = inside.append('g').attr('clip-path', 'url(#astro-horizon-clip)');
  for (const A0 of [30, 60, 90, 120, 150]) {
    const xc = h / Math.tan(A0 * DEG);
    for (const sign of [-1, 1]) az.append('circle').attr('class', 'astro-azimuth').attr('cx', sign * xc).attr('cy', ym).attr('r', Math.hypot(xc, h));
  }
  inside.append('line').attr('class', 'astro-meridian').attr('x1', 0).attr('x2', 0).attr('y1', -R_LIMIT).attr('y2', R_LIMIT);
  inside.append('line').attr('class', 'astro-meridian').attr('x1', -R_LIMIT).attr('x2', R_LIMIT).attr('y1', 0).attr('y2', 0);
  inside.append('circle').attr('class', 'astro-zenith').attr('cy', yZ).attr('r', 3);
  // Cardinal points in Latin, as on medieval instruments.
  const label = (text, en, x, y) => {
    plate.append('text').attr('class', 'astro-latin').attr('x', x).attr('y', y).attr('text-anchor', 'middle').text(text);
    plate.append('text').attr('class', 'astro-en').attr('x', x).attr('y', y + 11).attr('text-anchor', 'middle').text(en);
  };
  // The horizon's east and west points lie on the equator (δ = 0, hour angle ±90°).
  label('MERIDIES', 'south', 0, Math.max(horizon.cy - horizon.r + 18, -R_LIMIT + 28));
  label('ORIENS', 'east · rising', -R_EQ + 34, -10);
  label('OCCIDENS', 'west · setting', R_EQ - 34, -10);
  label('SEPTENTRIO', 'north', 0, R_LIMIT - 26);
  for (const sx of [-1, 1]) plate.append('circle').attr('class', 'astro-zenith').attr('cx', sx * R_EQ).attr('cy', 0).attr('r', 3);
}

function drawLimb(g) {
  const limb = g.append('g').attr('class', 'astro-limb');
  const arc = d3.arc().innerRadius(R_LIMIT + 4).outerRadius(R_LIMIT + 44);
  limb.append('path').attr('d', arc({ startAngle: 0, endAngle: 2 * Math.PI }));
  for (let deg = 0; deg < 360; deg += 2.5) {
    const long = deg % 15 === 0;
    const [x1, y1] = [Math.sin(deg * DEG) * (R_LIMIT + 4), -Math.cos(deg * DEG) * (R_LIMIT + 4)];
    const [x2, y2] = [Math.sin(deg * DEG) * (R_LIMIT + (long ? 18 : 10)), -Math.cos(deg * DEG) * (R_LIMIT + (long ? 18 : 10))];
    limb.append('line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  }
  // Hours of apparent solar time: noon at the top (the Sun on the meridian).
  for (let h = 0; h < 24; h += 1) {
    const ang = (h - 12) * 15;
    const [x, y] = [Math.sin(ang * DEG) * (R_LIMIT + 31), -Math.cos(ang * DEG) * (R_LIMIT + 31)];
    limb.append('text').attr('class', 'astro-hour').attr('x', x).attr('y', y).attr('dy', '0.35em').attr('text-anchor', 'middle').text(h === 0 ? '24' : h);
  }
}

function drawRete(g, t, tip, hemisphere = 1) {
  // Built in right-ascension space, then turned by local sidereal time. In the
  // south (s = −1) declinations flip: the projection is from the north pole.
  const rete = g.append('g').attr('class', 'astro-rete');
  const at = (ra, dec) => proj(hemisphere * dec, -ra);
  // The ecliptic, with signs.
  const pts = d3.range(0, 361, 2).map((l) => at(A.rightAscension(t, 0, l), A.declination(t, 0, l)));
  rete.append('path').attr('class', 'astro-ecliptic').attr('d', d3.line()(pts));
  for (let k = 0; k < 360; k += 10) {
    const p = at(A.rightAscension(t, 0, k), A.declination(t, 0, k));
    rete.append('circle').attr('class', k % 30 ? 'astro-ecl-tick' : 'astro-ecl-sign').attr('cx', p[0]).attr('cy', p[1]).attr('r', k % 30 ? 1.6 : 3);
  }
  A.ZODIAC.forEach((s, i) => {
    const l = i * 30 + 15;
    const p = at(A.rightAscension(t, 0, l), A.declination(t, 0, l) - 4);
    rete.append('text').attr('class', 'astro-sign').attr('x', p[0]).attr('y', p[1]).attr('dy', '0.35em').attr('text-anchor', 'middle').text(s.symbol)
      .on('mousemove', (e) => tip(e, `${s.name} · ecliptic ${i * 30}°–${i * 30 + 30}° · ruled by ${s.ruler}`)).on('mouseleave', () => tip(null));
  });
  // Star pointers.
  for (const star of A.BRIGHT_STARS) {
    const pos = A.starOfDate(star, t);
    if (hemisphere * pos.dec < LIMIT_DEC) continue; // beyond the rete's edge
    const [x, y] = at(pos.ra, pos.dec);
    const ang = Math.atan2(y, x);
    const tail = [x - Math.cos(ang) * 12, y - Math.sin(ang) * 12];
    const pg = rete.append('g').attr('class', 'astro-star');
    pg.append('path').attr('d', `M${tail[0] + Math.sin(ang) * 4},${tail[1] - Math.cos(ang) * 4} L${x},${y} L${tail[0] - Math.sin(ang) * 4},${tail[1] + Math.cos(ang) * 4} Z`);
    pg.append('circle').attr('cx', x).attr('cy', y).attr('r', 1.8);
    pg.append('text').attr('class', 'astro-star-name').attr('x', tail[0]).attr('y', tail[1] - 6).attr('text-anchor', 'middle').text(star.name);
    pg.on('mousemove', (e) => tip(e, `${star.name} — ${star.arabic} (${star.gloss}) · RA ${(pos.ra / 15).toFixed(2)} h, dec ${pos.dec.toFixed(1)}°`)).on('mouseleave', () => tip(null));
  }
  return { rete, at };
}

/** Render the astrolabe and astrology calendar for fixed date rd at a locale. */
export function renderAstrolabe(container, rd, { locale, placeName, tooltip }) {
  const tip = (e, text) => tooltip?.(e, text);
  container.selectAll('*').remove();
  const south = locale.latitude < 0;
  const phi = Math.abs(locale.latitude);
  const t = A.universalFromStandard(rd + hour / 24, locale);
  const lst = A.siderealFromMoment(t) + locale.longitude;

  const controls = container.append('div').attr('class', 'astro-controls');
  controls.append('label').attr('for', 'astro-hour').text('Time');
  const out = controls.append('output').attr('class', 'astro-time');
  controls.append('input').attr('id', 'astro-hour').attr('type', 'range').attr('min', 0).attr('max', 23.75).attr('step', 0.25).property('value', hour)
    .on('input', function () { hour = Number(this.value); renderAstrolabe(container, rd, { locale, placeName, tooltip }); });
  const hh = Math.floor(hour);
  out.text(`${String(hh).padStart(2, '0')}:${String(Math.round((hour - hh) * 60)).padStart(2, '0')} local standard time · ${placeName}`);

  const svg = container.append('svg').attr('class', 'astrolabe').attr('viewBox', '-310 -310 620 620').attr('role', 'img')
    .attr('aria-label', `Astrolabe for ${placeName}`);
  const g = svg.append('g').attr('transform', south ? 'scale(-1,1)' : null);
  drawLimb(g);
  drawPlate(g, phi);
  const { rete, at } = drawRete(g, t, tip, south ? -1 : 1);
  rete.attr('transform', `rotate(${lst})`);
  // The Sun and Moon on the rete, and the rule across the Sun.
  const sunL = A.solarLongitude(t);
  const moonL = A.lunarLongitude(t);
  const sunPos = at(A.rightAscension(t, 0, sunL), A.declination(t, 0, sunL));
  const moonPos = at(A.rightAscension(t, A.lunarLatitude(t), moonL), A.declination(t, A.lunarLatitude(t), moonL));
  rete.append('circle').attr('class', 'astro-moon').attr('cx', moonPos[0]).attr('cy', moonPos[1]).attr('r', 6)
    .on('mousemove', (e) => tip(e, `Moon in ${A.signOf(moonL).name} ${A.degreeInSign(moonL).toFixed(0)}°`)).on('mouseleave', () => tip(null));
  rete.append('circle').attr('class', 'astro-sun').attr('cx', sunPos[0]).attr('cy', sunPos[1]).attr('r', 8)
    .on('mousemove', (e) => tip(e, `Sun in ${A.signOf(sunL).name} ${A.degreeInSign(sunL).toFixed(0)}°`)).on('mouseleave', () => tip(null));
  const sunAngle = Math.atan2(sunPos[0], -sunPos[1]) / DEG + lst; // hour angle, as drawn
  g.append('line').attr('class', 'astro-rule').attr('x1', 0).attr('y1', 0)
    .attr('x2', Math.sin(sunAngle * DEG) * (R_LIMIT + 44)).attr('y2', -Math.cos(sunAngle * DEG) * (R_LIMIT + 44));
  g.append('circle').attr('class', 'astro-pin').attr('r', 5);
  svg.append('text').attr('class', 'astro-en').attr('x', 0).attr('y', 304).attr('text-anchor', 'middle')
    .text(`Plate for latitude ${locale.latitude.toFixed(1)}°: horizon, altitudes every 10°, twilight (dashed), tropics and equator. The rule reads apparent solar time.`);

  drawAstrology(container, rd, t, locale, tip);
  renderSkyReading(container.append('div'), rd, { locale, placeName, hour });
  return { t, lst };
}

/** The astrology calendar: the Sun's sign entries this year, and the picture for the chosen moment. */
function drawAstrology(container, rd, t, locale, tip) {
  const astro = A.astrologyAt(rd + hour / 24, locale);
  const wrap = container.append('section').attr('class', 'astrology');
  wrap.append('h3').text('Astrology');
  wrap.append('p').attr('class', 'astrology-note').text('Traditional (Hellenistic and medieval) astrology as an astrolabe user practised it — read here as history of a practice, computed from the astronomy, not as prediction. Signs are tropical.');
  const fmtDeg = (x) => `${Math.floor(x.degree)}° ${x.sign.name} ${x.sign.symbol}`;
  const hr = astro.hour;
  const clock = (m) => { const s = Math.round(((m % 1) + 1) % 1 * 1440); return `${String(Math.floor(s / 60) % 24).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const rows = [
    ['Sun', fmtDeg(astro.sun)],
    ['Moon', fmtDeg(astro.moon)],
    ['Ascendant', `${fmtDeg(astro.ascendant)} — the sign rising in the east`],
    ['Midheaven', `${fmtDeg(astro.midheaven)} — the sign on the meridian`],
    ['Day ruler', hr ? `${A.PLANET_SYMBOLS[hr.dayRuler]}︎ ${hr.dayRuler} (the weekday’s planet)` : '—'],
    ['Planetary hour', hr ? `${A.PLANET_SYMBOLS[hr.ruler]}︎ ${hr.ruler} · ${hr.daytime ? 'day' : 'night'} hour ${hr.hour} of 12 (${clock(hr.start)}–${clock(hr.end)})` : 'no sunrise or sunset today'],
  ];
  const dl = wrap.append('dl').attr('class', 'facts astrology-facts');
  for (const [k, v] of rows) { dl.append('dt').text(k); dl.append('dd').text(v); }

  // The Sun's entries into the twelve signs this year: the astrological calendar.
  const g = gregorianFromFixed(rd);
  const jan1 = gregorian.toFixed({ year: g.year, month: 1, day: 1 });
  // Each sign's ingress falls once in any calendar year.
  const ingresses = A.ZODIAC.map((sign, i) => ({ sign, t: A.solarLongitudeAfter(i * 30, jan1) })).sort((a, b) => a.t - b.t);
  const nowT = rd + 0.5;
  const currentIndex = ingresses.reduce((best, x, i) => (x.t <= nowT ? i : best), ingresses.length - 1);
  const strip = wrap.append('ol').attr('class', 'sign-strip');
  ingresses.forEach((x, i) => {
    const current = i === currentIndex;
    const d = gregorianFromFixed(Math.floor(A.standardFromUniversal(x.t, locale)));
    strip.append('li').attr('class', current ? 'current' : null)
      .html(`<span class="sym">${x.sign.symbol}</span><span class="nm">${x.sign.name}</span><span class="dt">${d.day} ${gregorian.monthName(d.month).slice(0, 3)}</span>`)
      .on('mousemove', (e) => tip(e, `The Sun enters ${x.sign.name} (${x.sign.element}, ruled by ${x.sign.ruler}) on ${d.day} ${gregorian.monthName(d.month)} ${d.year}`))
      .on('mouseleave', () => tip(null));
  });
}

export const astrolabeHour = () => hour;
