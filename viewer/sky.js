// "The sky that day": sun, moon, seasons, planets and their cycles (Maya
// almanac periods on the Mayan calendar), for
// a chosen location, from the package's chapter 13 astronomy (planets from
// JPL approximate elements; see src/astronomy/planets.js).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { astronomy as A, gregorian, gregorianFromFixed, clockFromMoment } from '../src/index.js';
import { moonPath } from './tithi.js';
import { renderSkyChart } from './sky-chart.js';

const mod = (x, y) => x - y * Math.floor(x / y);

// Each place has a fixed standard offset (location.zone), used by the sky panel
// and the Astrolabe, and an IANA zone (tz) whose daylight-saving rules the
// Star Wheel applies to its observing time.
export const PLACES = Object.freeze([
  { id: 'urbana', name: 'Urbana, Illinois', location: A.URBANA, tz: 'America/Chicago' },
  // Arizona keeps Mountain Standard Time (UTC−7) all year: no daylight saving.
  { id: 'phoenix', name: 'Phoenix, Arizona', location: A.location(33.4484, -112.0740, 331, A.hr(-7)), tz: 'America/Phoenix' },
  { id: 'greenwich', name: 'Greenwich', location: A.GREENWICH, tz: 'Europe/London' },
  { id: 'jerusalem', name: 'Jerusalem', location: A.JERUSALEM, tz: 'Asia/Jerusalem' },
  // Southern hemisphere (Australian Eastern Standard Time; daylight saving not applied in the sky panel).
  { id: 'sydney', name: 'Sydney, Australia', location: A.location(-33.8688, 151.2093, 58, A.hr(10)), tz: 'Australia/Sydney' },
  { id: 'mecca', name: 'Mecca', location: A.MECCA, tz: 'Asia/Riyadh' },
]);
const browserZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } };
const herePlace = (latitude, longitude, zone, tz) => ({ id: 'here', name: `My location (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`, location: A.location(latitude, longitude, 0, zone), tz: tz || null });

let place = PLACES[0];
try {
  const saved = JSON.parse(localStorage.getItem('skyPlace') ?? 'null');
  if (saved?.custom) place = { ...herePlace(saved.latitude, saved.longitude, saved.zone, saved.tz), name: saved.name };
  else place = PLACES.find((p) => p.id === saved?.id) ?? PLACES[0];
} catch { /* default place */ }

export const getPlace = () => place;
/** A key that changes whenever the observing place does. */
export const placeKey = (p = place) => `${p.id}:${p.location.latitude}:${p.location.longitude}`;

function setPlace(next) {
  place = next;
  try {
    localStorage.setItem('skyPlace', JSON.stringify(next.id === 'here'
      ? { custom: true, name: next.name, latitude: next.location.latitude, longitude: next.location.longitude, zone: next.location.zone, tz: next.tz }
      : { id: next.id }));
  } catch { /* not persisted */ }
}

/** Set the shared place from a link: a place id, or { id: 'here', latitude, longitude, zone (days), tz }. Returns true if it changed. */
export function setPlaceFromLink(spec) {
  if (!spec) return false;
  const next = spec.id === 'here' ? herePlace(spec.latitude, spec.longitude, spec.zone, spec.tz) : PLACES.find((p) => p.id === spec.id);
  if (!next || placeKey(next) === placeKey()) return false;
  setPlace(next);
  return true;
}

const clock = (t) => {
  if (t === null) return '—';
  const { hour, minute } = clockFromMoment(t, { roundToSecond: true });
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};
const duration = (days) => `${Math.floor(days * 24)}h ${String(Math.round((days * 24 * 60) % 60)).padStart(2, '0')}m`;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateText = (t) => {
  const d = gregorianFromFixed(Math.floor(t));
  return `${d.day} ${MONTHS_SHORT[d.month - 1]} ${d.year}`;
};
const zoneText = (zone) => {
  const minutes = Math.round(zone * 1440);
  const sign = minutes < 0 ? '−' : '+';
  return `UTC${sign}${Math.floor(Math.abs(minutes) / 60)}${Math.abs(minutes) % 60 ? `:${String(Math.abs(minutes) % 60).padStart(2, '0')}` : ''}`;
};

const PHASE_NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export const phaseName = (phase) => PHASE_NAMES[Math.round(mod(phase, 360) / 45) % 8];

// U+FE0E asks for the text (not emoji) form of the zodiac signs.
const SEASONS = [
  { lambda: A.SPRING, name: 'March equinox', symbol: '♈\uFE0E' },
  { lambda: A.SUMMER, name: 'June solstice', symbol: '♋\uFE0E' },
  { lambda: A.AUTUMN, name: 'September equinox', symbol: '♎\uFE0E' },
  { lambda: A.WINTER, name: 'December solstice', symbol: '♑\uFE0E' },
];
const ZODIAC = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

const seasonCache = new Map();
/** Equinoxes and solstices of a Gregorian year, as U.T. moments (cached). */
export function seasonsOfYear(gYear) {
  if (!seasonCache.has(gYear)) {
    seasonCache.set(gYear, SEASONS.map((s) => ({ ...s, moment: A.seasonInGregorian(s.lambda, gYear) })));
  }
  return seasonCache.get(gYear);
}

/** Season markers (equinoxes, solstices) falling on fixed dates in [first, last], at the chosen place. */
export function seasonMarkers(first, last) {
  const years = new Set([gregorianFromFixed(first).year, gregorianFromFixed(last).year]);
  return [...years].flatMap((y) => seasonsOfYear(y))
    .map((s) => ({ ...s, rd: Math.floor(A.standardFromUniversal(s.moment, place.location)) }))
    .filter((s) => s.rd >= first && s.rd <= last);
}

/**
 * Render the sky card for fixed date rd. `dayStart` is the selected
 * calendar's day boundary ('sunset', 'sunrise', 'midnight'); `onChange`
 * re-renders after the place changes; `tooltip(event, text)` shows a tooltip.
 */
export function renderSky(container, rd, { calendarName, dayStart, onChange, tooltip, maya = false }) {
  const loc = place.location;
  const noonUT = A.universalFromStandard(rd + 0.5, loc);

  // Place picker.
  const picker = container.selectAll('.sky-place').data([0]).join((e) => {
    const div = e.append('div').attr('class', 'sky-place');
    div.append('label').attr('for', 'sky-place-select').text('Place');
    div.append('select').attr('id', 'sky-place-select');
    div.append('button').attr('type', 'button').attr('class', 'sky-here').text('Use my location');
    div.append('span').attr('class', 'sky-zone');
    return div;
  });
  const options = place.id === 'here' ? [...PLACES, place] : PLACES;
  picker.select('select').selectAll('option').data(options, (p) => p.id).join('option')
    .attr('value', (p) => p.id).text((p) => p.name)
    .property('selected', (p) => p.id === place.id);
  picker.select('select').on('change', function () {
    setPlace(options.find((p) => p.id === this.value));
    onChange();
  });
  picker.select('.sky-here').on('click', () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const zone = -new Date().getTimezoneOffset() / 1440;
      const { latitude, longitude } = pos.coords;
      setPlace(herePlace(latitude, longitude, zone, browserZone()));
      onChange();
    });
  });
  picker.select('.sky-zone').text(`${loc.latitude.toFixed(2)}°, ${loc.longitude.toFixed(2)}° · times in ${zoneText(loc.zone)}`);

  // Diagrams of the solar system and the ecliptic (sky-chart.js).
  const chartSlot = container.selectAll('.sky-chart-slot').data([0]).join('div').attr('class', 'sky-chart-slot');
  renderSkyChart(chartSlot, noonUT, { tooltip });

  // Sun.
  const rise = A.sunrise(rd, loc);
  const set = A.sunset(rd, loc);
  const lambda = A.solarLongitude(noonUT);
  const next = [...seasonsOfYear(gregorianFromFixed(rd).year), ...seasonsOfYear(gregorianFromFixed(rd).year + 1)]
    .find((s) => s.moment >= noonUT);
  const sunRows = [
    ['Sunrise', clock(rise)],
    ['Sunset', clock(set)],
    ['Daylight', rise !== null && set !== null ? duration(set - rise) : 'polar day or night'],
    ['Sun’s longitude', `${lambda.toFixed(2)}° · in ${ZODIAC[Math.floor(lambda / 30)]} (tropical)`],
    [`Next ${next.symbol}`, `${next.name}, ${dateText(A.standardFromUniversal(next.moment, loc))} ${clock(A.standardFromUniversal(next.moment, loc))}`],
  ];
  if (dayStart === 'sunset') {
    const before = A.sunset(rd - 1, loc);
    sunRows.unshift([`${calendarName} day began`, before === null ? '—' : `sunset ${clock(before)}, the evening before`]);
  }

  // Moon.
  const phase = A.lunarPhase(noonUT);
  const lastNew = A.newMoonBefore(noonUT);
  const nextFull = A.lunarPhaseAtOrAfter(A.FULL, noonUT);
  const moonRows = [
    ['Phase', `${phaseName(phase)} · ${phase.toFixed(1)}°`],
    ['Lit', `${Math.round(A.lunarIllumination(phase) * 100)}%`],
    ['Age', `${(noonUT - lastNew).toFixed(1)} days`],
    ['New moon', `${dateText(A.standardFromUniversal(lastNew, loc))} ${clock(A.standardFromUniversal(lastNew, loc))}`],
    ['Full moon', `${dateText(A.standardFromUniversal(nextFull, loc))} ${clock(A.standardFromUniversal(nextFull, loc))}`],
    ['Distance', `${Math.round(A.lunarDistance(noonUT) / 1000).toLocaleString('en-US')} km`],
  ];

  const sections = container.selectAll('.sky-grid').data([0]).join((e) => {
    const grid = e.append('div').attr('class', 'sky-grid');
    const sun = grid.append('div').attr('class', 'sky-block sky-sun');
    sun.append('h4').text('Sun');
    sun.append('dl').attr('class', 'facts');
    const moon = grid.append('div').attr('class', 'sky-block sky-moon');
    const head = moon.append('h4');
    head.append('span').text('Moon ');
    const svg = head.append('svg').attr('class', 'sky-moon-disc').attr('viewBox', '-12 -12 24 24').attr('width', 22).attr('height', 22);
    svg.append('circle').attr('class', 'moon-dark').attr('r', 10);
    svg.append('path').attr('class', 'moon-lit');
    moon.append('dl').attr('class', 'facts');
    return grid;
  });
  const fill = (sel, rows) => sel.selectAll('div').data(rows).join((e) => {
    const row = e.append('div').style('display', 'contents');
    row.append('dt');
    row.append('dd');
    return row;
  }).call((row) => {
    row.select('dt').text((d) => d[0]);
    row.select('dd').text((d) => d[1]);
  });
  fill(sections.select('.sky-sun dl'), sunRows);
  fill(sections.select('.sky-moon dl'), moonRows);
  sections.select('.sky-moon .moon-lit').attr('d', moonPath(10, phase));

  // Where each body is in its synodic cycle (after the reference page's
  // cycle bars): 0 at conjunction with the sun (new moon for the moon;
  // inferior conjunction for Mercury and Venus). On the Mayan calendar the
  // cycle is measured against the Maya almanac period, with its status.
  const planets = A.PLANETS.map((p) => A.planetView(p, noonUT));
  const lunarPhaseFraction = phase / 360;
  const EVENTS = {
    moon: [[0, 'new moon'], [0.25, 'first quarter'], [0.5, 'full moon'], [0.75, 'last quarter']],
    inferior: [[0, 'inferior conjunction'], [0.5, 'superior conjunction']],
    superior: [[0, 'conjunction with the sun'], [0.5, 'opposition']],
  };
  const lit = Math.round(A.lunarIllumination(phase) * 100);
  const rows = [
    { id: 'moon', name: 'Moon', phase: lunarPhaseFraction, events: EVENTS.moon, state: `${phaseName(phase)}, ${lit}% lit`, ...A.MAYA_CYCLES.moon },
    ...planets.map((v) => ({
      id: v.planet,
      name: v.planet[0].toUpperCase() + v.planet.slice(1),
      phase: v.synodicPhase,
      events: v.planet === 'mercury' || v.planet === 'venus' ? EVENTS.inferior : EVENTS.superior,
      state: `${v.sky}${v.retrograde ? ', retrograde' : ''}; ${v.elongation.toFixed(0)}° from the sun · longitude ${v.longitude.toFixed(1)}°`,
      ...A.MAYA_CYCLES[v.planet],
    })),
  ].map((r) => {
    const period = maya ? r.maya : r.mean;
    const day = r.phase * period;
    const next = [...r.events, [1, r.events[0][1]]].find(([f]) => f > r.phase + 1e-9);
    // Planets: the event found on the real orbits (as on the planet pages); the Moon: from the mean month.
    if (r.id !== 'moon') {
      const at = A.nextSynodicEvent(r.id, noonUT, next[0] % 1);
      return { ...r, period, day, next: { name: next[1], days: at - noonUT, exact: true, at } };
    }
    return { ...r, period, day, next: { name: next[1], days: (next[0] - r.phase) * r.mean } };
  });

  const box = container.selectAll('.sky-cycles').data([0]).join((e) => {
    const sec = e.append('section').attr('class', 'sky-cycles');
    sec.append('h4').text('Where each body is in its cycle');
    sec.append('div').attr('class', 'cycle-rows');
    sec.append('p').attr('class', 'cycle-note');
    return sec;
  });
  box.select('.cycle-note').text(maya
    ? 'Bar = fraction of the synodic cycle since conjunction (new moon for the Moon), against the cycle length in the Maya almanacs. Venus 584 and Mars 780 days are attested in the Dresden Codex, as is the lunar count of 405 lunations in 11,960 days; the Mercury, Jupiter and Saturn periods are debated. Step by 584 days to watch Venus return to the same place.'
    : `Bar = fraction of the synodic cycle (from one conjunction with the sun to the next; new moon to new moon for the Moon). Ticks mark the quarter moons, superior conjunction (Mercury, Venus) and opposition (outer planets). Planet event dates are found on the real orbits; the Moon’s from the mean month. ${A.isExtrapolated(noonUT) ? `Extrapolated: planet positions use the ${A.PLANET_MODEL_RANGE.source}, fitted to ${A.PLANET_MODEL_RANGE.from}–${A.PLANET_MODEL_RANGE.to}; this date is outside that range.` : `Planet positions: ${A.PLANET_MODEL_RANGE.source}, fitted to ${A.PLANET_MODEL_RANGE.from}–${A.PLANET_MODEL_RANGE.to}.`}`);
  const fmt = (x, period) => (period < 100 ? x.toFixed(1) : Math.round(x).toLocaleString('en-US'));
  box.select('.cycle-rows').selectAll('div.cycle-row').data(rows, (r) => r.id)
    .join((e) => {
      const row = e.append('div').attr('class', (r) => `cycle-row body-${r.id}`);
      const head = row.append('div').attr('class', 'cycle-head');
      head.append('span').attr('class', 'dot');
      head.append('strong');
      head.append('span').attr('class', 'badge');
      head.append('span').attr('class', 'cycle-day');
      const track = row.append('div').attr('class', 'cycle-track');
      track.append('div').attr('class', 'cycle-fill');
      row.append('div').attr('class', 'cycle-state');
      return row;
    })
    .call((row) => {
      row.select('strong').text((r) => r.name);
      row.select('.badge').attr('hidden', maya ? null : true).attr('class', (r) => `badge ${r.status}`).text((r) => r.status);
      row.select('.cycle-day').text((r) => `day ${fmt(r.day, r.period)} of ${r.period < 100 ? r.period.toFixed(2) : Number.isInteger(r.period) ? r.period : r.period.toFixed(1)}`);
      row.select('.cycle-fill').style('width', (r) => `${(r.phase * 100).toFixed(1)}%`);
      row.select('.cycle-track').selectAll('span.tick').data((r) => r.events.filter(([f]) => f > 0))
        .join('span').attr('class', 'tick').style('left', ([f]) => `${f * 100}%`).attr('title', null);
      row.select('.cycle-state').text((r) => `${r.state} · ${r.next.name} ${r.next.exact ? `in ${Math.max(1, Math.round(r.next.days))} days (${dateText(Math.floor(r.next.at))})` : `in about ${Math.max(1, Math.round(r.next.days))} days`}${maya ? ` · real mean cycle ${r.mean} d` : ''}`);
    })
    .on('mousemove', (event, r) => tooltip?.(event, `${r.name}: ${(r.phase * 100).toFixed(0)}% through its ${maya ? `Maya ${r.period < 100 ? r.period.toFixed(2) : r.period}-day` : `${r.mean}-day synodic`} cycle${maya && r.note ? ` · ${r.note}` : ''}`))
    .on('mouseleave', () => tooltip?.(null));
  container.selectAll('.sky-planets').remove();

  container.selectAll('.sky-note').data([0]).join('p').attr('class', 'sky-note')
    .text('Sun and moon after Calendrical Calculations ch. 13; planets from JPL approximate orbital elements (best 1800–2050).');

  return { rise, set, phase };
}

export { d3 };
