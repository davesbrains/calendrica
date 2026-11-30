// Calendrica viewer: a D3 view over the calendrica package.
// State is one fixed day (R.D.) plus the selected calendar. Switching
// calendars keeps the day; the wheel redraws in the new calendar's structure.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import {
  CALENDARS, getCalendar, WEEKDAY_NAMES, dayOfWeekFromFixed, jdFromFixed,
  gregorian, julian, fixedFromGregorian, gregorianFromFixed, julianFromFixed, CYCLES, aztecXiuhmolpilliFromFixed,
  formatTonalpohualli, prehistoric, astronomy, holidaysForCalendar, TRADITIONS, vedicOfSolarMonth, vedicOfLunarMonth,
} from '../src/index.js';
import { yearModel, yearDays, monthGrid, shiftDate, todayFixed, supportsYearWheel } from './model.js';
import { renderMaya, TZOLKIN_STYLES, setTzolkinStyle, getTzolkinStyle } from './maya.js';
import { renderTithi, renderLunarYear, moonPath } from './tithi.js';
import { renderSky, seasonMarkers, getPlace, setPlaceFromLink } from './sky.js';
import { planetGrid, lensHeadline } from './planet-grids.js';
import { renderStarWheel, applyLink as applyStarWheelLink, linkParams as starWheelParams, sw as starWheel } from './star-wheel.js';
import { parseParams as parseStarWheelParams, hhmm as fmtHHMM } from './star-wheel-state.js';
import { renderMegalithic, renderTally } from './ancient.js';
import { renderQuadrats } from './egypt.js';
import { renderPlanetary } from './planets.js';
import { scriptLine } from './script.js';
import { setNativeScript } from './native-script.js';
import { renderMoonView, moonGrid, moonFacts } from './moons.js';
import { egyptianYearBCE, egyptianDating, egyptianRegnalDate, egyptianCalendarInUse, babylonianDating, babylonianRecordsBetween, isBabylonianLeapYear, babylonianLeapIsUlulu, babylonian as babylonianCal } from '../src/index.js';
import { moonPeopleGrid, moonPeopleLine } from './moon-peoples.js';
import { getLens } from './planet-lens.js';
import { renderAstrolabe } from './astrolabe.js';
import { renderPawukon } from './pawukon.js';
import { renderHowItWorks } from './how-it-works.js';
import { holidayNote } from './holiday-notes.js';
import { renderLessons, lessonById } from './lessons.js';
import { runeText, runeLine, runesReady } from './runes.js';
import {
  oldHinduLunarMonthModel, oldHinduSolar, jovianYear, SAMVATSARAS, hinduDayCount,
  hinduLunarMonthModel, hinduLunarYearMonths, hinduSolar, panchang, chineseView,
  chineseFromFixed, chineseYearName, chineseMonthName, chineseDayName, formatSexagesimal, MAJOR_SOLAR_TERMS, MINOR_SOLAR_TERMS,
  currentMajorSolarTerm, currentMinorSolarTerm, setWiccanObserver, planetary, tibetanView, tibetanFromFixed, tibetanYearName,
  baliPawukonFromFixed, pawukonNames, pawukonEvents, baliDayFromFixed, WUKU,
} from '../src/index.js';

// Day-sign style is a per-viewer preference; storage can be unavailable.
try { setTzolkinStyle(localStorage.getItem('tzolkinStyle')); } catch { /* use the default */ }

// ---------------------------------------------------------------------------
// State, mirrored in the URL hash (#cal=julian&rd=739580) so a view can be shared.

// Calendars with a view: a year wheel, or the Mayan long count's own view.
const isLongCount = (cal) => cal.kind === 'long-count';
// Calendars whose dates aren't { year, month, day } can supply a view that is.
const VIEWS = { chinese: chineseView, tibetan: tibetanView };
// The planetary calendars (markdowns/Planetary_Calendars_Transcription.md) as calendar-like objects for the selector and panel.
// Two rows: the English edition (id planet-…) and the native-script edition (id planet-…-sw), lettered in the planets' own scripts.
const planetEntry = (c, starWars) => Object.freeze({
  id: starWars ? `${c.id}-sw` : c.id,
  name: c.name,
  kind: 'planetary',
  edition: starWars ? 'star-wars' : 'english',
  planetary: Object.freeze(starWars ? { ...c, galactic: true } : { ...c, script: 'latin', galactic: false }),
  // Epoch and year rule come from the same definitions that compute the dates.
  get epoch() { return Math.floor(c.firstCountStart()); },
  dayStart: 'midnight',
  status: 'Calendrical hypothesis · real astronomy, invented peoples',
  fromFixed: (rd) => c.dateAt(rd + 0.5),
  format: c.format,
  get notes() {
    const { from, to, source } = planetary.PLANET_MODEL_RANGE;
    return `${c.design} Natural clocks: ${c.clocks}. A design proposal on real astronomy. ${c.yearRule()} Dates are for noon U.T. of the selected Earth day. Positions use the ${source}, fitted to ${from}–${to}; outside that range, including the early years of the count, they are extrapolated.`;
  },
  source: { book: 'markdowns/Planetary_Calendars_Transcription.md (design proposal)' },
});
const PLANET_CALENDARS = [
  ...planetary.PLANETARY_CALENDARS.map((c) => planetEntry(c, false)),
  ...planetary.PLANETARY_CALENDARS.map((c) => planetEntry(c, true)),
];
const isPlanetary = (cal) => cal.kind === 'planetary';
// The moon calendars (src/planetary/moons.js): each moon's day and its planet's year.
const MOON_CALENDARS = planetary.MOON_CALENDARS.map((c) => Object.freeze({
  id: c.id,
  name: c.name,
  kind: 'moon',
  moon: c,
  epoch: 730120,
  dayStart: 'midnight',
  status: 'Calendrical hypothesis · real orbits, invented peoples',
  fromFixed: (rd) => c.dateAt(rd + 0.5),
  format: c.format,
  notes: `${c.design} Natural clocks: ${c.clocks}. Dates are for noon U.T. of the selected Earth day.`,
  source: { book: 'JPL planetary satellite mean elements (ssd.jpl.nasa.gov/sats/elem)' },
}));
const isMoon = (cal) => cal.kind === 'moon';
/** Where each planet's moon positions, eclipses and moon-based events come from (separate from the planetary position model). */
const SATELLITE_MODEL = {
  mars: 'Phobos and Deimos from mean orbital elements: altitudes and the Deimos sky-names are approximate (a few degrees)',
  jupiter: 'Galilean moons after Meeus, Astronomical Algorithms ch. 44 (lower accuracy), referred to the Sun: eclipses and shadow transits are geometric, not as seen by a particular observer; checked against astronomy-engine',
  saturn: 'Titan counted at its mean period from the equinox (no ephemeris); the Moons row places Titan from JPL mean elements',
  uranus: 'Titania and Oberon at their mean periods (no ephemeris); the Moons row places Titania from JPL mean elements',
  neptune: 'Triton counted at its mean period from the equinox; its seasons from the IAU rotation model; Pluto from JPL small-body elements',
};
// Instruments: the astrolabe, with its astrology calendar.
const INSTRUMENTS = [Object.freeze({
  id: 'astrolabe',
  name: 'Astrolabe',
  kind: 'instrument',
  epoch: Math.floor(planetary.RD_J2000),
  dayStart: 'midnight',
  fromFixed: (rd) => ({ rd }),
  format: ({ rd }) => {
    const here = getPlace().location;
    const a = astronomy.astrologyAt(rd + 0.5, here);
    return `Sun in ${a.sun.sign.name} ${Math.floor(a.sun.degree)}°`;
  },
  notes: 'A planispheric astrolabe for the place chosen under “The sky that day”: the plate holds the local horizon, altitude circles, azimuths and twilight; the rete holds the ecliptic and bright stars, turned by sidereal time; the rule reads apparent solar time on the limb. Beneath it, traditional astrology as an astrolabe user practised it: signs, ascendant, midheaven and planetary hours, computed from the same astronomy.',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 13 },
}), Object.freeze({
  id: 'star-wheel',
  name: 'Star Wheel',
  kind: 'instrument',
  epoch: Math.floor(planetary.RD_J2000),
  dayStart: 'midnight',
  fromFixed: (rd) => ({ rd }),
  format: () => `The sky at ${fmtHHMM(starWheel.minutes)} local time`,
  notes: 'A planisphere, like the paper star wheels of Sky & Telescope and the Lawrence Hall of Science: a star disc turns under a holder whose window is cut to the horizon of your latitude; set the date on the disc’s rim against the time on the hour ring and the window shows the sky. The date ring is in the calendar you last viewed (Gregorian if that calendar has no year of months), with its holidays marked; the hour ring is local standard time. Stars near the Sun are faded with a glow around it, to show why they are out of sight at this season. The Sky view tab draws the same moment as an all-sky chart for the place chosen under “The sky that day”, at a local observing time (21:00 unless you choose another), in the style of a monthly evening sky map. Projection: azimuthal equidistant about the zenith, so the centre is straight overhead and the rim is the horizon; read it held overhead, with the direction you face at the bottom, so east is on the left when north is at the top. Stars: the d3-celestial catalog (Olaf Frohn, BSD-3-Clause; data from its stars.6, starnames and constellation files), J2000, to magnitude 5.0, precessed to the date with the IAU 1976 angles; nutation, aberration, proper motion and refraction are not applied. Constellation figures are clipped where they cross the horizon. Moon from the Calendrical Calculations lunar theory with parallax; planets from the JPL approximate elements (fitted 1800–2050). Local time follows the place’s time-zone rules, daylight saving included, where the place has them; a time skipped by a clock change moves forward, and a repeated time takes the earlier instant. The latitude slider changes this chart only; at the exact poles “N” follows the selected meridian.',
  source: { book: 'd3-celestial star and constellation data (BSD-3-Clause); Calendrical Calculations, 3rd ed.', chapter: 13 },
})];
const isInstrument = (cal) => cal.kind === 'instrument';
// The Balinese Pawukon: unnumbered cycles, with its own circular view.
const PAWUKON = Object.freeze({
  id: 'balinese',
  name: 'Balinese Pawukon',
  kind: 'pawukon',
  epoch: 0,
  dayStart: 'midnight',
  fromFixed: (rd) => ({ rd, p: baliPawukonFromFixed(rd) }),
  format: ({ rd, p }) => {
    const n = pawukonNames(p);
    return `${n.saptawara} ${n.pancawara}, ${WUKU[Math.floor(baliDayFromFixed(rd) / 7)]}`;
  },
  notes: 'The Pawukon calendar of Bali: ten concurrent cycles of 1 to 10 days, repeating every 210 days and never numbered. The 5-, 6- and 7-day cycles govern; the others are fitted to them by repetition and by the urip numbers of the palm-leaf scriptures. Holidays are conjunctions: Kajeng-Keliwon every 15 days, Tumpek every 35, and Galungan to Kuningan, the most important festival.',
  source: { book: 'Calendrical Calculations, 3rd ed.', chapter: 11, pages: '153–161' },
});
const isPawukon = (cal) => cal.kind === 'pawukon';
const viewCalendar = (id) => VIEWS[id] ?? (id === 'balinese' ? PAWUKON : null) ?? PLANET_CALENDARS.find((c) => c.id === id) ?? MOON_CALENDARS.find((c) => c.id === id) ?? INSTRUMENTS.find((c) => c.id === id) ?? getCalendar(id);
const isHinduSolar = (cal) => cal.id === 'old-hindu-solar' || cal.id === 'hindu-solar';
const isHindu = (cal) => cal.family === 'hindu' || cal.id.startsWith('old-hindu');
const isTithiDial = (cal) => cal.id === 'old-hindu-lunar' || cal.id === 'hindu-lunar';
const DIAL_MODELS = {
  'old-hindu-lunar': { month: oldHinduLunarMonthModel },
  'hindu-lunar': { month: hinduLunarMonthModel, year: hinduLunarYearMonths },
};
const isMegalithic = (cal) => cal.id === 'megalithic';
const isTally = (cal) => cal.id === 'lunar-tally';
const calendars = [
  ...Object.values(CALENDARS).map((c) => VIEWS[c.id] ?? c).filter((c) => supportsYearWheel(c) || isLongCount(c) || isTithiDial(c) || isTally(c)),
  PAWUKON,
  // The real calendars and instruments first; then the calendrical hypotheses of the planets and moons.
  ...INSTRUMENTS,
  ...PLANET_CALENDARS.filter((c) => c.edition === 'english'), // the native-script edition is hidden for now
  ...MOON_CALENDARS,
];
const state = { calId: 'gregorian', rd: todayFixed(), lastCalId: 'gregorian', lesson: null };
/** Whether the selector can open this calendar (the same list the main selector shows). */
const isNavigable = (id) => calendars.some((c) => c.id === id);
// The Star Wheel's date ring follows the last calendar viewed (not an instrument).
try { state.lastCalId = localStorage.getItem('lastCalendar') || 'gregorian'; } catch { /* default */ }

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  // Links to the hidden native-script edition open the English one.
  const cal = params.get('cal')?.replace(/^(planet-[a-z]+)-sw$/, '$1');
  const rd = Number(params.get('rd'));
  if (cal && (CALENDARS[cal] || cal.startsWith('planet-') || MOON_CALENDARS.some((c) => c.id === cal) || cal === 'astrolabe' || cal === 'star-wheel' || cal === 'balinese')) state.calId = cal;
  // The Star Wheel's link: observing time, place and latitude override.
  if (cal === 'star-wheel') {
    const parsed = parseStarWheelParams(params);
    setPlaceFromLink(parsed.place);
    applyStarWheelLink(parsed);
    if (parsed.ring && viewCalendar(parsed.ring)) state.lastCalId = parsed.ring;
  }
  if (params.has('rd') && Number.isSafeInteger(rd)) state.rd = rd;
  // A lesson stays open across calendar and date changes; a hash without one leaves it as it is.
  // The short form #lesson=leap opens the lesson at its first example.
  if (params.has('lesson')) {
    const lesson = lessonById(params.get('lesson'));
    state.lesson = lesson?.id ?? null;
    if (lesson && !cal) { state.calId = lesson.start.cal; state.rd = lesson.start.rd; }
  }
}

function writeHash() {
  const hash = `#cal=${state.calId}&rd=${state.rd}${state.calId === 'star-wheel' ? `&${starWheelParams(ringCalendar().id)}` : ''}${state.lesson ? `&lesson=${state.lesson}` : ''}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
}

function setState(patch) {
  Object.assign(state, patch);
  writeHash();
  render();
}

// ---------------------------------------------------------------------------
// Formatting helpers

const yearLabel = (cal, year) => {
  if (cal.eraLabel) return cal.eraLabel(year);
  if (cal.yearNumbering === 'no-year-zero') return year > 0 ? `${year} C.E.` : `${-year} B.C.E.`;
  return String(year);
};

/**
 * Full names fit on 29–31-day arcs; the 5- or 6-day epagomenal sliver gets a
 * short label, and ISO's 52–53 weeks are labelled every fourth week.
 */
const monthLabel = (m, count) => {
  if (m.epagomenal) return 'Epag.';
  if (count > 20) return m.position % 4 === 0 ? (m.shortName ?? m.name) : '';
  const numbered = /^Month (\d+)$/.exec(m.name);
  return numbered ? numbered[1] : m.name;
};

/** The calendar's own name for a weekday, when it has one: “Peftoou”, “yom reviʿi”. */
const nativeWeekday = (cal, rd) => cal.weekdayNames?.[dayOfWeekFromFixed(rd)]?.name ?? null;

const unitWord = (model) => (model.unit === 'week' ? 'weeks' : 'months');

const dayNameOf = (cal, date) => (typeof cal.dayName === 'function' ? cal.dayName(date) : null);

/**
 * English and original-script renderings of a fixed date. format() already
 * includes the day name for some calendars; avoid repeating it.
 */
function describe(cal, rd) {
  const date = cal.fromFixed(rd);
  const text = cal.format(date);
  const name = dayNameOf(cal, date);
  const native = cal.native ? cal.native.format(date) : null;
  const repeated = text.includes(name) || (native && cal.native.includesDayName);
  return { date, text, extra: name && !repeated ? name : null, native };
}

/** Mark an element with a calendar's script language and direction (for fonts and bidi). */
function scriptAttrs(selection, cal) {
  return selection
    .attr('lang', cal.native?.lang ?? null)
    .attr('dir', cal.native?.dir ?? null);
}

/** Native weekday in its own script, when the calendar has one: יום רביעי, Ⲡⲉϥⲧⲟⲟⲩ. */
const nativeWeekdayScript = (cal, rd) => cal.weekdayNames?.[dayOfWeekFromFixed(rd)]?.native ?? null;

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The day-of-month number of rd on cal (week day on ISO). */
const dayNumber = (cal, rd) => String(cal.fromFixed(rd).day);

/** A holiday as tooltip HTML: name, its own script, tradition and note. */
function holidayHtml(h) {
  const t = TRADITIONS[h.tradition];
  const native = h.native ? ` · <span class="native" lang="${h.lang}">${escapeHtml(h.native)}</span>` : '';
  const eve = t.dayStart === 'sunset' ? ' · begins at sunset the evening before' : '';
  return `<strong>${escapeHtml(h.name)}</strong>${native}<br>${escapeHtml(t.name)}${h.note ? ` · ${escapeHtml(h.note)}` : ''}${eve}`;
}

/** Holidays the calendar's view shows across a range, grouped by fixed date. */
function holidayIndex(cal, start, end) {
  const byRd = new Map();
  for (const h of holidaysForCalendar(cal.id, start, end)) {
    if (!byRd.has(h.rd)) byRd.set(h.rd, []);
    byRd.get(h.rd).push(h);
  }
  return byRd;
}

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const isDark = () => matchMedia('(prefers-color-scheme: dark)').matches
  && document.documentElement.dataset.theme !== 'light';

function monthColor(position, count, epagomenal) {
  if (epagomenal) return cssVar('--silver');
  // Blues across the year (cyan-blue to indigo), alternating with blue-greys
  // so neighbouring months stay distinct; the silver highlight is kept for the
  // epagomenal days.
  const hue = 192 + (48 * position) / Math.max(1, count - 1);
  const grey = position % 2 === 1;
  const saturation = grey ? 0.16 : (isDark() ? 0.55 : 0.62);
  const lightness = isDark() ? (grey ? 0.42 : 0.40) : (grey ? 0.74 : 0.62);
  return d3.hsl(hue, saturation, lightness).formatHex();
}

// ---------------------------------------------------------------------------
// Calendar selector

const selector = d3.select('#selector');

function renderSelector() {
  selector.selectAll('button')
    .data(calendars, (c) => c.id)
    .join((enter) => enter.append('button')
      .attr('type', 'button')
      .attr('role', 'radio')
      .attr('class', (c) => (isPlanetary(c) ? (c.edition === 'star-wars' ? 'planet-sw' : 'planet') : isMoon(c) ? 'moon' : isInstrument(c) ? 'instrument' : null))
      .text((c) => c.name.replace(/ \(.*\)$/, ''))
      .attr('title', (c) => c.name)
      .on('click', (_, c) => setState({ calId: c.id })))
    .attr('aria-checked', (c) => String(c.id === state.calId));
  // Once, above the planet and moon rows: what these calendars are for.
  if (selector.select('.selector-note').empty()) {
    const first = selector.select('button.planet').node();
    if (first) {
      const note = selector.insert('p', () => first).attr('class', 'selector-note');
      note.append('strong').text('Calendrical hypotheses. ');
      note.append('span').text('The planet and moon calendars are thought experiments: each asks how people living there might naturally keep time, as a way to understand how that world moves, its day, its year, its seasons and its sky. Orbits, seasons and moon positions come from published models (approximate, and labelled where they appear); the peoples, names, holidays and civil rules are invented.');
    }
  }
  // A label before the planetary group.
  for (const [cls, label] of [['planet', 'Planets'], ['planet-sw', 'Planets · native scripts'], ['moon', 'Moons'], ['instrument', 'Instruments']]) {
    if (selector.select(`.selector-group.group-${cls}`).empty()) {
      const first = selector.select(`button.${cls}`).node();
      if (first) selector.insert('span', () => first).attr('class', `selector-group group-${cls}`).text(label);
    }
  }
}

// ---------------------------------------------------------------------------
// Year wheel

// The hand runs from the hub across the week ring to touch the selected day.
const R = { weekIn: 168, weekOut: 176, dayIn: 184, dayOut: 246, pop: 262, label: 288, hand: 182 };
const svg = d3.select('#wheel');
const gTicks = svg.append('g');
const gWeek = svg.append('g').attr('class', 'week-ring');
const gDays = svg.append('g');
const gLabels = svg.append('g');
const gMarks = svg.append('g').attr('class', 'day-marks');
const gSeasons = svg.append('g').attr('class', 'season-marks');
const gHolidays = svg.append('g').attr('class', 'holiday-marks');
// Drawn first, beneath the month labels, which can reach past the band.
const gSeasonBand = svg.insert('g', ':first-child').attr('class', 'season-band');
const gLabelGlyphs = svg.append('g').attr('class', 'label-glyphs');
const gHand = svg.append('g');
const gCenter = svg.append('g');

gHand.append('line').attr('class', 'hand').attr('x1', 0).attr('y1', -110).attr('x2', 0).attr('y2', -R.hand);
gHand.append('circle').attr('class', 'hand-tip').attr('cx', 0).attr('cy', -R.hand).attr('r', 4.5);
gCenter.append('circle').attr('class', 'hub').attr('r', 120);
const centerEra = gCenter.append('text').attr('class', 'center-era').attr('y', -42);
const centerYear = gCenter.append('text').attr('class', 'center-year').attr('y', 12);
const centerSub = gCenter.append('text').attr('class', 'center-sub').attr('y', 40);
const centerSub2 = gCenter.append('text').attr('class', 'center-sub').attr('y', 60);
const centerNative = gCenter.append('text').attr('class', 'center-native').attr('y', 88);

let handAngle = 0; // degrees, unwrapped so the hand takes the short way round

const tooltip = d3.select('#tooltip');
function showTooltip(event, html) {
  tooltip.html(html).attr('hidden', null)
    .style('left', `${Math.min(event.clientX + 14, innerWidth - 270)}px`)
    .style('top', `${event.clientY + 14}px`);
}
const hideTooltip = () => tooltip.attr('hidden', true);

function renderWheel(cal, model) {
  const days = yearDays(model);
  const n = model.length;
  const step = (2 * Math.PI) / n;
  const monthCount = model.months.length;

  const dayArc = d3.arc().innerRadius(R.dayIn).padAngle(0);
  const pathFor = (d) => dayArc({
    startAngle: d.index * step,
    endAngle: (d.index + 1) * step,
    outerRadius: d.index === model.selectedIndex ? R.pop : R.dayOut,
  });

  gDays.selectAll('path')
    .data(days, (d) => d.index)
    .join('path')
    .attr('class', (d) => `day${d.index === model.selectedIndex ? ' selected' : ''}`)
    .attr('d', pathFor)
    .on('click', (_, d) => setState({ rd: d.rd }))
    .on('mousemove', (event, d) => {
      const { text, extra, native } = describe(cal, d.rd);
      const g = cal.id === 'gregorian' ? '' : `<br>${escapeHtml(gregorian.format(gregorianFromFixed(d.rd)))} (Gregorian)`;
      const weekdayName = nativeWeekday(cal, d.rd);
      const weekday = `${WEEKDAY_NAMES[d.weekday]}${weekdayName ? ` · ${escapeHtml(weekdayName)}` : ''}`;
      const nativeLine = native
        ? `<br><span class="native" lang="${cal.native.lang}" dir="${cal.native.dir}">${escapeHtml(native)}</span>`
        : '';
      showTooltip(event, `<strong>${escapeHtml(text)}</strong>${nativeLine}${extra ? `<br>${escapeHtml(extra)}` : ''}<br>${weekday}${g}`);
    })
    .on('mouseleave', hideTooltip)
    .transition().duration(350)
    .attr('fill', (d) => monthColor(d.monthPosition, monthCount, d.epagomenal));

  // Named days (Kalends, Nones, Ides on the Julian calendar) marked outside the ring.
  const marks = cal.dayLabel
    ? days.map((d) => ({ d, label: cal.dayLabel({ year: model.year, [model.unit]: d.key, day: d.day }) })).filter((m) => m.label.event)
    : [];
  gMarks.selectAll('g')
    .data(marks, (m) => m.d.index)
    .join((enter) => {
      const g = enter.append('g');
      g.append('circle').attr('r', 7);
      g.append('text').attr('dy', '0.35em');
      return g;
    })
    .attr('transform', (m) => {
      const a = (m.d.index + 0.5) * step;
      return `translate(${Math.sin(a) * (R.dayOut + 10)}, ${-Math.cos(a) * (R.dayOut + 10)})`;
    })
    .call((g) => g.select('text').text((m) => m.label.mark ?? m.label.main[0]))
    .on('mousemove', (event, m) => showTooltip(event, escapeHtml(`${m.label.main} · ${cal.format({ year: model.year, [model.unit]: m.d.key, day: m.d.day })}`)))
    .on('mouseleave', hideTooltip);

  // Holidays of the calendar's tradition (all traditions' major ones on the
  // Gregorian and ISO wheels), as dots near the outer edge of their days.
  const holidays = [...holidayIndex(cal, model.firstRd, model.firstRd + n - 1)].map(([rd, list]) => ({ rd, list }));
  gHolidays.selectAll('g')
    .data(holidays, (h) => h.rd)
    .join((enter) => {
      const g = enter.append('g');
      g.append('circle').attr('r', 4.2);
      return g;
    })
    .attr('class', (h) => `holiday hol-${h.list[0].tradition}${h.list.length > 1 ? ' multi' : ''}`)
    .attr('transform', (h) => {
      const a = (h.rd - model.firstRd + 0.5) * step;
      const r = h.rd === state.rd ? R.pop - 9 : R.dayOut - 9;
      return `translate(${Math.sin(a) * r}, ${-Math.cos(a) * r})`;
    })
    .on('click', (_, h) => setState({ rd: h.rd }))
    .on('mousemove', (event, h) => showTooltip(event, `${h.list.map(holidayHtml).join('<hr>')}<br>${escapeHtml(cal.format(cal.fromFixed(h.rd)))}`))
    .on('mouseleave', hideTooltip);

  // Seasons, where the calendar names them: an outer band of arcs over their months.
  const SEASON = { inner: 312, outer: 326 };
  const seasonArcs = [];
  if (cal.seasonOfMonth) {
    for (const mo of model.months) {
      const se = cal.seasonOfMonth(mo.key, model.year);
      const last = seasonArcs[seasonArcs.length - 1];
      if (last && last.name === se.name) last.end = mo.startIndex + mo.days;
      else seasonArcs.push({ ...se, start: mo.startIndex, end: mo.startIndex + mo.days, months: [] });
      seasonArcs[seasonArcs.length - 1].months.push(mo.startIndex + mo.days);
    }
  }
  svg.attr('viewBox', seasonArcs.length ? '-345 -345 690 690' : '-320 -320 640 640');
  const bandArc = d3.arc().innerRadius(SEASON.inner).outerRadius(SEASON.outer).padAngle(0.004);
  const mid = (SEASON.inner + SEASON.outer) / 2;
  // Text runs along an arc; arcs in the lower half run the other way so it stays upright.
  const textArc = (a) => {
    const [s0, e0] = [a.start * step, a.end * step];
    const m0 = (s0 + e0) / 2;
    const flip = m0 > Math.PI / 2 && m0 < (3 * Math.PI) / 2;
    const p = (t) => [Math.sin(t) * mid, -Math.cos(t) * mid];
    const [a0, a1] = flip ? [e0, s0] : [s0, e0];
    const r = flip ? mid + 4 : mid - 4;
    const q = (t) => [Math.sin(t) * r, -Math.cos(t) * r];
    void p;
    return `M${q(a0).join(',')} A${r},${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${flip ? 0 : 1} ${q(a1).join(',')}`;
  };
  gSeasonBand.selectAll('g.season')
    .data(seasonArcs, (a) => `${a.name}-${a.start}`)
    .join((enter) => {
      const g = enter.append('g').attr('class', 'season');
      g.append('path').attr('class', 'season-arc');
      g.append('path').attr('class', 'season-text-path').attr('fill', 'none');
      g.append('text').append('textPath').attr('startOffset', '50%').attr('text-anchor', 'middle');
      return g;
    })
    .each(function (a, i) {
      const g = d3.select(this);
      const id = `season-path-${i}`;
      g.classed('odd', i % 2 === 1);
      g.select('path.season-arc').attr('d', bandArc({ startAngle: a.start * step, endAngle: a.end * step }));
      g.select('path.season-text-path').attr('id', id).attr('d', textArc(a));
      const arcLength = (a.end - a.start) * step * mid;
      const full = `${a.name}${a.english ? ` · ${a.english}` : ''}`;
      const label = full.length * 6.2 < arcLength ? full : a.name.length * 6.2 < arcLength ? a.name : '';
      const n = a.months?.length ?? 0;
      let offset = 0.5;
      if (n % 2 === 1 && n > 1) {
        const f = (a.months[(n - 3) / 2] - a.start) / (a.end - a.start);
        const m0 = ((a.start + a.end) / 2) * step;
        offset = m0 > Math.PI / 2 && m0 < (3 * Math.PI) / 2 ? 1 - f : f;
      }
      g.select('textPath').attr('href', `#${id}`).attr('startOffset', `${offset * 100}%`).text(label);
    })
    .on('mousemove', (event, a) => showTooltip(event, `<strong>${escapeHtml(a.name)}</strong>${a.native ? ` <span class="native" lang="sa">${escapeHtml(a.native)}</span>` : ''}${a.english ? ` · ${escapeHtml(a.english)}` : ''}<br>${a.end - a.start} days`))
    .on('mouseleave', hideTooltip);

  // Equinoxes and solstices (astronomical, at the sky panel's place).
  const seasons = seasonMarkers(model.firstRd, model.firstRd + n - 1);
  gSeasons.selectAll('g')
    .data(seasons, (sm) => sm.name)
    .join((enter) => {
      const sg = enter.append('g');
      sg.append('line');
      sg.append('text').attr('dy', '0.35em');
      return sg;
    })
    .each(function (sm) {
      const a = (sm.rd - model.firstRd + 0.5) * step;
      const [x1, y1] = [Math.sin(a) * (R.weekIn - 4), -Math.cos(a) * (R.weekIn - 4)];
      const [x2, y2] = [Math.sin(a) * (R.weekIn - 22), -Math.cos(a) * (R.weekIn - 22)];
      const sel = d3.select(this);
      sel.select('line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
      sel.select('text').attr('x', Math.sin(a) * (R.weekIn - 32)).attr('y', -Math.cos(a) * (R.weekIn - 32)).text(sm.symbol);
    })
    .on('mousemove', (event, sm) => showTooltip(event, escapeHtml(`${sm.name} · ${cal.format(cal.fromFixed(sm.rd))}`)))
    .on('mouseleave', hideTooltip);

  // Inner ring: the 7-day week, which runs straight through every calendar.
  const weekArc = d3.arc().innerRadius(R.weekIn).outerRadius(R.weekOut);
  gWeek.selectAll('path')
    .data(days, (d) => d.index)
    .join('path')
    .attr('d', (d) => weekArc({ startAngle: d.index * step, endAngle: (d.index + 1) * step }))
    .attr('fill', (d) => (d.weekday === 0 ? cssVar('--accent') : cssVar('--line')))
    .attr('opacity', (d) => (d.weekday === 0 ? 0.9 : 0.5));

  // Month boundaries and labels.
  const polar = (angle, r) => [Math.sin(angle) * r, -Math.cos(angle) * r];
  gTicks.selectAll('line')
    .data(model.months, (m) => m.position)
    .join('line')
    .attr('class', 'tick')
    .each(function (m) {
      const a = m.startIndex * step;
      const [x1, y1] = polar(a, R.weekIn - 6);
      const [x2, y2] = polar(a, R.label - 14);
      d3.select(this).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
    });

  // Labels: English name, with the original-script name on a second line.
  const nativeMonth = (m) => (cal.native && monthCount <= 20 ? cal.native.monthName(m.key, model.year) : null);
  gLabelGlyphs.selectAll('*').remove();
  gLabels.selectAll('text')
    .data(model.months, (m) => m.position)
    .join('text')
    .attr('class', (m) => `month-label${m === model.selectedMonth ? ' current' : ''}`)
    .each(function (m) {
      const [x, y] = polar((m.startIndex + m.days / 2) * step, R.label);
      const label = m === model.selectedMonth && monthCount > 20 ? (m.shortName ?? m.name) : monthLabel(m, monthCount);
      const nativeName = nativeMonth(m);
      const native = nativeName && nativeName !== label ? nativeName : null; // Latin “October” repeats the English
      const text = d3.select(this).attr('x', x).attr('y', native ? y - 7 : y);
      text.selectAll('tspan').remove();
      text.append('tspan').attr('x', x).text(label);
      if (native && cal.native.glyphs === 'runes') {
        runeText(gLabelGlyphs, native, { h: 12, x, y: y + 1 });
      } else if (native) {
        scriptAttrs(text.append('tspan'), cal)
          .attr('class', 'native-label native')
          .attr('x', x)
          .attr('dy', '1.25em')
          .text(native);
      }
    })
    .on('mousemove', (event, m) => {
      const native = cal.native?.monthName(m.key, model.year);
      const nativeHtml = native ? ` · <span class="native" lang="${cal.native.lang}" dir="${cal.native.dir}">${escapeHtml(native)}</span>` : '';
      const vedic = isHinduSolar(cal) ? vedicOfSolarMonth(m.key) : null;
      showTooltip(event, `${escapeHtml(m.name)}${nativeHtml} · ${m.days} days${vedic ? `<br>Vedic: ${escapeHtml(vedic.name)} <span class="native" lang="sa">${vedic.native}</span> · ${escapeHtml(vedic.ritu.name)}` : ''}`);
    })
    .on('mouseleave', hideTooltip);

  // Hand: rotate to the middle of the selected day, the short way round.
  const target = ((model.selectedIndex + 0.5) * 360) / n;
  const from = handAngle;
  const delta = ((((target - from) % 360) + 540) % 360) - 180;
  handAngle = from + delta;
  gHand.transition().duration(450).ease(d3.easeCubicOut)
    .attrTween('transform', () => (t) => `rotate(${from + delta * t})`);

  // Center.
  centerEra.text(cal.eraLabel ? cal.eraLabel(model.year).replace(/^\S+ /, '') : cal.yearNumbering === 'no-year-zero' ? (model.year > 0 ? 'C.E.' : 'B.C.E.') : cal.name.replace(/ \(.*\)$/, ''));
  centerYear.text(cal.displayYear ? cal.displayYear(model.year) : cal.yearNumbering === 'no-year-zero' ? Math.abs(model.year) : model.year);
  centerSub.text(`day ${model.selectedIndex + 1} of ${n}`);
  centerSub2.text(WEEKDAY_NAMES[dayOfWeekFromFixed(state.rd)]);
  scriptAttrs(centerNative, cal)
    .classed('native', Boolean(cal.native))
    .text(cal.native ? cal.native.monthName(model.selectedMonth.key, model.year) : '');

  const [commonWord, leapWord] = cal.yearKinds ?? ['common year', 'leap year'];
  const leap = typeof cal.isLeapYear === 'function' ? ` · ${cal.isLeapYear(model.year) ? leapWord : commonWord}` : '';
  const epag = model.months.find((m) => m.epagomenal);
  d3.select('#wheel-caption').text(epag
    ? `${n} days: ${monthCount - 1} months of ${model.months[0].days} days, then ${epag.days} epagomenal days${leap}. Sundays marked on the inner ring.`
    : `${n} days in ${monthCount} ${unitWord(model)}${leap}. Sundays marked on the inner ring.`);
  svg.select('title').text(`Year wheel for ${yearLabel(cal, model.year)} on the ${cal.name} calendar`);
}

// ---------------------------------------------------------------------------
// Side panel

function renderPanel(cal, model, maya, tithi, ancient = {}) {
  const { date, text, extra, native } = describe(cal, state.rd);
  d3.select('#cal-name').text(`${cal.name} calendar`);
  d3.select('#cal-status').attr('hidden', cal.status ? null : true).text(cal.status ?? '');
  d3.select('#date-main').text(text);
  // In a people's view, the headline is their own date; the Science count moves to the facts.
  const peopleDate = ancient.planet ? lensHeadline(cal.planetary, ancient.planet, state.rd) : ancient.moon ? moonPeopleLine(cal.moon, ancient.moon, state.rd) : null;
  if (peopleDate) d3.select('#date-main').text(peopleDate);
  // Original script: the date, preceded by the weekday's own name where the book gives one.
  const nativeLine = native ? [nativeWeekdayScript(cal, state.rd), native].filter(Boolean).join(' · ') : '';
  scriptAttrs(d3.select('#date-native'), cal).attr('hidden', native ? null : true);
  if (native && cal.native.glyphs === 'runes') runeLine(d3.select('#date-native'), nativeLine.replace(/ · /g, ' '), 26);
  else d3.select('#date-native').selectAll('*').remove(), d3.select('#date-native').text(nativeLine);
  // Planetary calendars: the date stamp in the planet's own script.
  d3.select('#date-script').attr('hidden', ancient.planet ? null : true);
  if (ancient.planet) {
    const pc = cal.planetary;
    setNativeScript(pc.script === 'latin' ? null : pc.planet, getLens());
    scriptLine(d3.select('#date-script'), pc.short(ancient.planet), { script: pc.script, h: 30, style: pc.style });
  } else d3.select('#date-script').selectAll('*').remove();
  // The Egyptian date as a scribe wrote it, in hieroglyphs.
  const quads = cal.hieroglyphicQuadrats?.(date) ?? [];
  d3.select('#date-hiero').attr('hidden', quads.length ? null : true);
  if (quads.length) {
    renderQuadrats(d3.select('#date-hiero'), quads, {
      label: `${cal.scribalDate(date)}, in hieroglyphs, right to left`,
      tooltip: (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip()),
    });
  } else d3.select('#date-hiero').selectAll('*').remove();
  d3.select('#date-sub').text(
    [WEEKDAY_NAMES[dayOfWeekFromFixed(state.rd)], nativeWeekday(cal, state.rd), extra].filter(Boolean).join(' · '),
  );

  const facts = [
    ['R.D.', state.rd.toLocaleString('en-US')],
    ['Julian day', (jdFromFixed(state.rd) + 0.5).toLocaleString('en-US')],
  ];
  if (model) facts.push(['Day of year', `${model.selectedIndex + 1} of ${model.length}`]);
  if (cal.id === 'babylonian') facts.push(...babylonianFacts(date, state.rd));
  if (maya) {
    facts.push(
      ['Tzolkin', CYCLES['mayan-tzolkin'].format(maya.tzolkin)],
      ['Haab', CYCLES['mayan-haab'].format(maya.haab)],
      ['Year bearer', maya.yearBearer ?? 'none (Uayeb)'],
      ['Calendar round', `day ${maya.roundDay.toLocaleString('en-US')} of 18,980`],
      ['Days since 0.0.0.0.0', (state.rd - cal.epoch).toLocaleString('en-US')],
      ['Aztec', `${CYCLES['aztec-tonalpohualli'].format(CYCLES['aztec-tonalpohualli'].fromFixed(state.rd))} · ${CYCLES['aztec-xihuitl'].format(CYCLES['aztec-xihuitl'].fromFixed(state.rd))}`],
    );
    const year = aztecXiuhmolpilliFromFixed(state.rd);
    facts.push(['Aztec year', year ? formatTonalpohualli(year) : 'nemontemi']);
  }
  if (tithi) {
    const day = tithi.model.days.find((d) => d.rd === state.rd);
    const samvatsara = SAMVATSARAS[jovianYear(state.rd) - 1];
    facts.push(
      ['Lunar month', `${tithi.monthLabel}${tithi.model.leap ? ' (leap)' : ''}`],
      ['Tithi', `${day.tithi} of 30 · ${day.tithi <= 15 ? 'bright' : 'dark'} fortnight`],
      ['Moon lit', `${Math.round(tithi.illumination * 100)}% (${cal.id === 'hindu-lunar' ? 'true' : 'mean'} moon at sunrise)`],
      ['Lost tithis', tithi.lost.length ? tithi.lost.join(', ') : 'none this month'],
    );
    if (cal.id === 'hindu-lunar') {
      const p = panchang(state.rd);
      facts.push(
        ['Solar date', hinduSolar.format(hinduSolar.fromFixed(state.rd))],
        ['Nakṣatra', `${p.nakshatra.name} (${p.nakshatra.native})`],
        ['Yoga', `${p.yoga.name} (${p.yoga.native})`],
        ['Karaṇa', `${p.karana.name} (${p.karana.native})`],
      );
    } else {
      facts.push(
        ['Solar date', oldHinduSolar.format(oldHinduSolar.fromFixed(state.rd))],
        ['Samvatsara', `${samvatsara.name} (${samvatsara.native})`],
        ['Ahargaṇa', hinduDayCount(state.rd).toLocaleString('en-US')],
      );
    }
  }
  if (ancient.moon) facts.push(...(peopleDate ? [['Science count', text]] : []), ...moonFacts(cal.moon, ancient.moon, state.rd));
  if (ancient.planet) {
    const pd = ancient.planet;
    if (peopleDate) facts.push(['Science count', text]);
    const pc = cal.planetary;
    const sun = planetary.sunFromPlanet(pc.planet, state.rd + 0.5);
    const solar = planetary.solarDayLength(pc.planet);
    facts.push(
      ['Earth time', planetary.fmtUT(state.rd + 0.5)],
      ['Solar longitude', `Lₛ ${(pd.ls ?? sun.ls).toFixed(2)}° · sun ${sun.declination >= 0 ? '+' : ''}${sun.declination.toFixed(1)}° over the equator`],
      ['Distance from sun', `${sun.distance.toFixed(3)} AU`],
      ['Solar day', solar < 2 ? `${(solar * 24).toFixed(2)} Earth hours` : `${solar.toFixed(2)} Earth days`],
      ['Year', `${(planetary.PERIODS[pc.planet].orbit / 365.25).toFixed(pc.planet === 'mercury' || pc.planet === 'venus' ? 3 : 2)} Earth years`],
      ['Position model', `${planetary.PLANET_MODEL_RANGE.source}, fitted to ${planetary.PLANET_MODEL_RANGE.from}–${planetary.PLANET_MODEL_RANGE.to}${planetary.isExtrapolated(state.rd + 0.5) ? ' · extrapolated for this date (outside the fitted range)' : ''}`],
      ...(SATELLITE_MODEL[pc.planet] ? [['Moon model', SATELLITE_MODEL[pc.planet]]] : []),
    );
    if (pd.galactic && pc.galactic) {
      const G = pd.galactic;
      facts.push(['Galactic Standard', `${G.weekday}, ${G.segment.name} ${G.dayIn}${G.festivals.length ? ` · ${G.festivals.map((f) => f.name).join(', ')}` : ''}${G.next ? ` · next: ${G.next.name} in ${G.next.inDays.toLocaleString('en-US')} ${G.unit}s` : ''}`]);
    }
    if (pc.planet === 'mars') {
      facts.push(
        ['Civil year (proposed)', `${pd.year}, counted from 1 C.E.`],
        ['Mars Year (scientific)', `${pd.marsYear}, counted from 11 April 1955 (Clancy et al.; Piqueux et al.)`],
        ['Coordinated Mars Time', pc.time(pd)],
        ['Month began', `${planetary.fmtUT(pd.monthStart.crossing)} (Lₛ ${(pd.month - 1) * 30}°), sol ${pd.monthStart.sol} at Airy-0`],
        ['Mars Sol Date', pd.msd.toLocaleString('en-US')],
      );
    } else if (pc.planet !== 'earth') {
      const lst = planetary.localSolarTime(pc.planet, state.rd + 0.5);
      facts.push(['Local solar time', `${Math.floor(lst)}h ${String(Math.floor((lst % 1) * 60)).padStart(2, '0')}m at the prime meridian`]);
    }
  }
  if (ancient.pawukon) {
    const { names, events, day } = ancient.pawukon;
    facts.push(
      ['Day of the cycle', `${day} of 210`],
      ['Conjunctions', events.length ? events.join(', ') : 'none today'],
      ['Ten cycles', [names.ekawara, names.dwiwara, names.triwara, names.caturwara, names.pancawara, names.sadwara, names.saptawara, names.asatawara, names.sangawara, names.dasawara].filter(Boolean).join(' · ')],
    );
  }
  if (cal.id === 'tibetan') {
    const td = tibetanFromFixed(state.rd);
    const yn = tibetanYearName(td.year);
    facts.push(
      ['Year', `${yn.element.english} (${yn.element.name}, ${yn.element.color}) ${yn.gender} ${yn.animal.english} (${yn.animal.name}) · ${yn.element.native}་${yn.animal.native}`],
      ['Rabjung', `year ${yn.yearOfRabjung} of the ${yn.rabjung}th 60-year cycle (from 1027)`],
      ['Lunar day', `${td.day}${td.leapDay ? ' (repeated: leap day)' : ''}${td.leapMonth ? ' of a leap month' : ''}`],
    );
  }
  if (cal.id === 'chinese') {
    const c = chineseFromFixed(state.rd);
    const major = MAJOR_SOLAR_TERMS[currentMajorSolarTerm(state.rd) - 1];
    const minor = MINOR_SOLAR_TERMS[currentMinorSolarTerm(state.rd) - 1];
    facts.push(
      ['Sexagenary year', `${formatSexagesimal(chineseYearName(c.year), { animal: true })}, year ${c.year} of cycle ${c.cycle}`],
      ['Month', formatSexagesimal(chineseMonthName(c.month, c.year))],
      ['Day', formatSexagesimal(chineseDayName(state.rd))],
      ['Solar terms', `${major.name} ${major.native} (${major.english}) · ${minor.name} ${minor.native}`],
    );
  }
  if (cal.id === 'egyptian') {
    const d = egyptianDating(date.year);
    facts.push(['Regnal year', d ? (d.dynasty ? `under ${d.ruler} (${d.source})` : `${d.approx ? 'about ' : ''}year ${d.regnalYear} of ${d.ruler} (${d.source}${d.approx ? '; dates uncertain by years to decades, more before 2000 B.C.E.' : '; counted by civil year, so a monument may differ by one'})`) : 'no pharaoh listed for this year here']);
    facts.push(['Nabonassar year', date.year >= 1 ? `${date.year} (Ptolemy’s era, from 747 B.C.E.)` : `before the era (this year began on 1 Thoth ${egyptianYearBCE(date.year)} B.C.E.)`]);
    facts.push(['Sirius rises', siriusFact(cal, astronomy.MEMPHIS, 'Memphis')]);
    const inUse = egyptianCalendarInUse(date.year);
    if (inUse) facts.push(['Calendar', inUse]);
  }
  if (cal.id === 'zoroastrian') facts.push(['Tishtrya (Sirius) rises', siriusFact(cal, astronomy.YAZD, 'Yazd')]);
  if (cal.scribalDate) facts.push(['As written', cal.id === 'egyptian' ? egyptianRegnalDate(date) : cal.scribalDate(date)]);
  if (cal.decadeOf?.(date)) facts.push(['Decade', `${cal.decadeOf(date)} ten days of the month`]);
  if (cal.seasonOfMonth && !isHindu(cal)) {
    const season = cal.seasonOfMonth(date.month, date.year);
    facts.push(['Season', `${season.name}${season.translit && season.translit !== season.name ? ` (${season.translit})` : ''}${season.english ? `, ${season.english}` : ''}`]);
  }
  // Vedic month names (Table 9.2) and season on the Hindu calendars.
  if (isHindu(cal)) {
    const d = cal.fromFixed(state.rd);
    const v = isHinduSolar(cal) ? vedicOfSolarMonth(d.month) : vedicOfLunarMonth(d.month);
    facts.push(['Vedic month', `${v.name} (${v.native}) · ${v.ritu.name} (${v.ritu.native}), ${v.ritu.english}`]);
  }
  // Holidays: on the selected day, and the next one within a year.
  const ahead = holidaysForCalendar(cal.id, state.rd, state.rd + 366);
  const todays = ahead.filter((h) => h.rd === state.rd);
  if (todays.length) facts.push(['Holiday', todays.map((h) => `${h.name}${h.native ? ` (${h.native})` : ''}`).join('; ')]);
  const next = ahead.find((h) => h.rd > state.rd);
  if (next) facts.push(['Next holiday', `${next.name}, in ${next.rd - state.rd} day${next.rd - state.rd === 1 ? '' : 's'} (${cal.format(cal.fromFixed(next.rd))})`]);
  if (ancient.megalithic) {
    const { sun, moon, year } = ancient.megalithic;
    const deg = (x) => (x === null ? '—' : `${x.toFixed(1)}°`);
    const nearest = (az, body) => {
      const best = ancient.megalithic.rays.filter((r) => r.body === body)
        .map((r) => ({ r, gap: Math.abs(((az - r.azimuth + 540) % 360) - 180) }))
        .sort((a, b) => a.gap - b.gap)[0];
      return best && best.gap < 1.5 ? ` · on the ${best.r.name.toLowerCase()} line` : '';
    };
    const ng = prehistoric.newGrangeLit(state.rd);
    facts.push(
      ['Sunrise at Stonehenge', `${deg(sun.sunriseAzimuth)}${sun.sunriseAzimuth === null ? '' : nearest(sun.sunriseAzimuth, 'sun')}`],
      ['Sunset at Stonehenge', `${deg(sun.sunsetAzimuth)}${sun.sunsetAzimuth === null ? '' : nearest(sun.sunsetAzimuth, 'sun')}`],
      ['Moonrise', `${deg(moon.moonriseAzimuth)} (declination ${moon.declination.toFixed(1)}°)${moon.moonriseAzimuth === null ? '' : nearest(moon.moonriseAzimuth, 'moon')}`],
      ['Obliquity', `${prehistoric.eraDeclinations(year).obliquity.toFixed(3)}° in ${year > 0 ? `${year} CE` : `${1 - year} BCE`}`],
      ['New Grange', ng.lit ? 'sunrise lights the chamber (about 19–23 Dec)' : 'chamber dark at sunrise'],
    );
    const later = prehistoric.THOM_LATER_FEASTS[model.date.month];
    if (later) facts.push(['Later feast', later]);
  }
  if (ancient.tally) {
    const { lunation, day } = ancient.tally;
    facts.push(
      ['Lunation', `${lunation.lunation} (Brown) · ${lunation.length} days`],
      ['Full moon', `${lunation.moonName.name}${lunation.moonName.blue ? ' (blue moon)' : ''} · ${gregorian.format(gregorianFromFixed(Math.floor(lunation.fullMoment)))} · ${lunation.moonName.reason}`],
      ['Day', `${day.day} of ${lunation.length}`],
      ['Moon', `${day.visible ? 'visible' : 'invisible'}${day.firstCrescent ? ' · first crescent' : ''}${day.full ? ' · full' : ''}${day.lastCrescent ? ' · last crescent' : ''} · phase ${day.phase.toFixed(0)}°`],
    );
  }
  if (cal.id !== 'gregorian') facts.push(['Gregorian', gregorian.format(gregorianFromFixed(state.rd))]);
  if (cal.id !== 'julian') facts.push(['Julian', julian.format(julian.fromFixed(state.rd))]);
  d3.select('#facts').selectAll('div')
    .data(facts)
    .join((enter) => {
      const row = enter.append('div').style('display', 'contents');
      row.append('dt');
      row.append('dd');
      return row;
    })
    .call((row) => {
      row.select('dt').text((d) => d[0]);
      row.select('dd').text((d) => d[1]);
    });

  d3.select('#month-card').attr('hidden', model ? null : true);
  if (model) renderGrid(cal, model, date);
  else if (ancient.planet) renderPlanetGrid(cal, ancient.planet);
  else if (ancient.moon) renderPlanetGrid(cal, ancient.moon, moonPeopleGrid(cal.moon, ancient.moon, state.rd) ?? moonGrid(cal.moon, ancient.moon, state.rd));
  renderElsewhere(cal);

  const epoch = gregorian.format(gregorianFromFixed(cal.epoch));
  d3.select('#about').text(`${cal.notes ?? ''} Epoch: R.D. ${cal.epoch.toLocaleString('en-US')} (${epoch}, Gregorian). Source: ${cal.source?.book ?? ''}${cal.source?.chapter ? `, ch. ${cal.source.chapter}` : ''}${cal.source?.section ? `, §${cal.source.section}` : ''}.`);
}

/**
 * This year's dawn rising of Sirius, in the calendar's own date and the
 * Julian, so the wandering 365-day year shows against the star.
 */
function siriusFact(cal, locale, place) {
  const year = gregorianFromFixed(state.rd).year;
  const rd = astronomy.siriusRising(year, locale);
  if (rd === null) return 'not computed for this year';
  const d = cal.fromFixed(rd);
  const j = julianFromFixed(rd);
  const days = rd - state.rd;
  const when = days === 0 ? 'today' : days > 0 ? `in ${days} day${days === 1 ? '' : 's'}` : `${-days} day${days === -1 ? '' : 's'} ago`;
  const own = cal.id === 'egyptian' ? `${cal.scribalDate(d)} (${cal.monthName(d.month)} ${d.day})` : `${d.day} ${cal.monthName(d.month)}`;
  return `${own}, ${j.day} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][j.month - 1]} Julian, ${when}; first seen at dawn from ${place}, after about 70 days hidden in the Sun’s glare (computed; real sightings varied by a day or more with haze and place)`;
}

/** The Babylonian calendar's dating (king and regnal year, or Seleucid and Arsacid Era) and any record on this day. */
function babylonianFacts(date, rd) {
  const b = babylonianDating(date.year);
  const out = [];
  if (b.era === 'regnal') out.push(['Regnal year', `${b.regnalYear === 0 ? 'accession year' : `year ${b.regnalYear}`} of ${b.king} (Babylonian reckoning, after Parker and Dubberstein)`]);
  else if (b.era === 'seleucid') out.push(['Era', `Seleucid Era ${b.se}${b.ae ? ` · Arsacid Era ${b.ae}` : ''}`]);
  else if (b.era === 'canon') out.push(['Regnal year', b.king ? `year ${b.regnalYear} of ${b.king} · Era of Nabonassar ${b.nabonassar} (Ptolemy’s Canon of Kings; Canon years are Egyptian years, so a tablet may count one differently)` : `${b.note} · Era of Nabonassar ${date.year + 436}`]);
  else if (b.era === 'approximate') out.push(['Regnal year', `about year ${b.regnalYear} of ${b.king}, reigned ${b.span} (${b.chronology}; these dates are disputed by decades or more)`]);
  else out.push(['Regnal year', 'no king listed for this year here (dates before 747 B.C.E. are known only approximately)']);
  if (312 - date.year > 1894) out.push(['Calendar', 'before Babylon’s First Dynasty (c. 1894 B.C.E.): projected back. The cities of Sumer and Akkad kept their own lunar calendars then; this shows how Babylon’s rule would have run']);
  out.push(['Leap year', `${isBabylonianLeapYear(date.year) ? `yes: ${babylonianLeapIsUlulu(date.year) ? 'Ululu II' : 'Addaru II'}` : 'no'}${date.year < -187 ? ' (modelled: before about 499 B.C.E. leap months were proclaimed as needed, not cycled)' : ' (19-year cycle)'}`]);
  if ([7, 14, 21, 28].includes(date.day)) out.push(['Day', `the ${date.day}th: one of the four days counted in sevens from the new moon, kept with offerings`]);
  for (const r of babylonianRecordsBetween(rd, rd)) out.push(['Record today', `${r.title}: ${r.text} (${r.source})`]);
  // Records elsewhere in this Babylonian year, to jump to.
  const y0 = babylonianCal.toFixed({ year: date.year, month: 1, day: 1 });
  const y1 = babylonianCal.toFixed({ year: date.year + 1, month: 1, day: 1 }) - 1;
  for (const r of babylonianRecordsBetween(y0, y1)) {
    if (r.rd <= rd && rd <= r.rdEnd) continue;
    const d = babylonianCal.fromFixed(r.rd);
    out.push(['Record this year', `${d.day} ${babylonianCal.monthName(d.month, d.year)}: ${r.title} (R.D. ${r.rd.toLocaleString('en-US')})`]);
  }
  out.push(['Month start', `computed from crescent visibility at Babylon (Calendrical Calculations rule)${date.year < -314 ? '; before 626 B.C.E. no month table survives, so this is a model' : ': matches Parker and Dubberstein’s month starts to the day in about two months of three, within a day in 99%'}`]);
  return out;
}

/** The planet's own calendar card: its natural days and weeks (planet-grids.js), drawn as a grid. */
function renderPlanetGrid(cal, d, given) {
  const g = given ?? planetGrid(cal.planetary, d, state.rd);
  d3.select('#month-card').attr('hidden', g ? null : true);
  if (!g) return;
  d3.select('#month-title').text(g.title);
  d3.select('#month-title-native').text('');
  d3.select('#month-holidays').selectAll('li').remove();
  const grid = d3.select('#month-grid');
  grid.selectAll('*').remove();
  if (g.subtitle) grid.append('p').attr('class', 'planet-grid-sub').text(g.subtitle);
  if (g.key) grid.append('p').attr('class', 'planet-grid-key').text(g.key);
  const table = grid.append('table').attr('class', `mars-grid planet-grid cols-${g.columns.length}`);
  const thead = table.append('thead');
  if (g.columnGroups) {
    const gr = thead.append('tr').attr('class', 'col-groups');
    gr.append('th');
    for (const cg of g.columnGroups) gr.append('th').attr('scope', 'colgroup').attr('colspan', cg.span).text(cg.label);
  }
  const head = thead.append('tr');
  head.append('th').attr('scope', 'col').text(g.rowHead);
  for (const c of g.columns) {
    const th = head.append('th').attr('scope', 'col').attr('title', c.title ?? null).text(c.label);
    if (c.sub) th.append('span').attr('class', 'col-sub').text(c.sub);
  }
  const body = table.append('tbody');
  for (const row of g.rows) {
    const tr = body.append('tr');
    tr.append('th').attr('scope', 'row').attr('title', row.title ?? null).text(row.label);
    g.columns.forEach((_, i) => {
      const td = tr.append('td');
      const cell = row.cells[i];
      if (!cell) return;
      const btn = td.append('button').attr('type', 'button').attr('aria-current', cell.current ? 'date' : null).attr('title', cell.title)
        .classed('rest', Boolean(cell.rest)).classed('half-rest', Boolean(cell.half)).classed('feast', Boolean(cell.feast)).classed('holiday', Boolean(cell.holiday))
        .on('click', () => setState({ rd: cell.rd }));
      btn.append('span').attr('class', 'mars-sol-num').text(cell.label);
      if (cell.glyph) drawGridGlyph(btn, cell.glyph);
      if (cell.sub) btn.append('span').attr('class', 'cell-pace').text(cell.sub);
    });
  }
  grid.append('p').attr('class', 'mars-grid-note').text(g.note);
  // This month's holidays, under the grid, as on the Earth calendars.
  d3.select('#month-holidays').selectAll('li').data(g.holidays ?? []).join((enter) => { const li = enter.append('li'); li.append('button').attr('type', 'button'); return li; })
    .attr('class', 'hol-planet')
    .call((li) => li.select('button').on('click', (_, h) => setState({ rd: h.rd }))
      .html((h) => `<span class="hol-dot"></span><span class="hol-day">${escapeHtml(String(h.day))}</span> ${escapeHtml(h.name)}${h.note ? ` <span class="hol-trad">${escapeHtml(h.note)}</span>` : ''}`));
}

/** Small glyphs for the planet calendars' cells. */
function drawGridGlyph(btn, glyph) {
  const svg = btn.append('svg').attr('class', `grid-glyph ${glyph.type}`).attr('viewBox', '-12 -11 24 14').attr('aria-hidden', 'true');
  if (glyph.type === 'deimos') {
    svg.append('line').attr('class', 'dg-horizon').attr('x1', -11).attr('x2', 11).attr('y1', 0).attr('y2', 0);
    svg.append('path').attr('class', 'dg-arc').attr('d', 'M-9,0 A9,9 0 0 1 9,0');
    // East on the left, west on the right; a climbing Deimos on the east side, a sinking one on the west.
    const along = Math.max(0, Math.min(90, glyph.altitude)) / 90;
    const ang = Math.PI * (glyph.climbing ? along / 2 : 1 - along / 2);
    const [x, y] = glyph.down ? [0, 3.5] : [-9 * Math.cos(ang), -9 * Math.sin(ang)];
    svg.append('circle').attr('class', `dg-moon${glyph.down ? ' down' : ''}`).attr('cx', x).attr('cy', y).attr('r', 2.4);
    if (glyph.twin) svg.append('path').attr('class', 'gg-mark').attr('d', 'M9,-11 L12,-7.5 L9,-4 L6,-7.5 Z'); // Twin Lamps
  } else if (glyph.type === 'pressure') {
    // The air pressure that sol (schematic), as a bar, with its trend.
    const f = glyph.scaled ?? glyph.level;
    svg.attr('viewBox', '-13 -10 26 12');
    svg.append('rect').attr('class', 'gg-track').attr('x', -12).attr('y', -8).attr('width', 17).attr('height', 7).attr('rx', 2);
    svg.append('rect').attr('class', 'gg-level').attr('x', -12).attr('y', -8).attr('width', Math.max(1.5, 17 * f)).attr('height', 7).attr('rx', 2);
    svg.append('path').attr('class', 'gg-dot').attr('d', glyph.rising ? 'M7.5,-1 L12.5,-1 L10,-8 Z' : 'M7.5,-8 L12.5,-8 L10,-1 Z');
  } else if (glyph.type === 'visitor') {
    // Earth in the Veil's sky: larger as it nears.
    svg.append('circle').attr('class', 'gg-dot').attr('cx', 0).attr('cy', -4).attr('r', 1.2 + 4 * glyph.size);
  } else if (glyph.type === 'pace') {
    // The terminator's speed: a bar to the right (west) up to 6 km/h, or to the left when it backs east.
    svg.append('line').attr('class', 'dg-horizon').attr('x1', -11).attr('x2', 11).attr('y1', -1).attr('y2', -1);
    svg.append('line').attr('class', 'dg-horizon').attr('x1', -4).attr('x2', -4).attr('y1', -8).attr('y2', 0);
    const w = (Math.max(-1, Math.min(6, glyph.speed)) / 6) * 14;
    svg.append('rect').attr('class', `gg-pace${glyph.speed < 0 ? ' back' : ''}`).attr('x', w >= 0 ? -4 : -4 + w).attr('y', -7).attr('width', Math.max(0.8, Math.abs(w))).attr('height', 5).attr('rx', 1.5);
  } else if (glyph.type === 'meeting') {
    svg.append('path').attr('class', 'gg-mark').attr('d', 'M0,-9 L4,-4.5 L0,0 L-4,-4.5 Z');
  } else if (glyph.type === 'haze') {
    // Titan's light under the haze, from the pale Glimmer to the dark Murk.
    svg.append('rect').attr('class', `gg-haze q${glyph.q}`).attr('x', -9).attr('y', -7).attr('width', 18).attr('height', 6).attr('rx', 2);
  } else if (glyph.type === 'tide') {
    // A wave whose height is the tide.
    const amp = 1 + 4 * glyph.level;
    svg.append('path').attr('class', 'gg-wave').attr('d', `M-10,-3 Q-5,${-3 - amp} 0,-3 T10,-3`);
  } else if (glyph.type === 'heat') {
    svg.append('rect').attr('class', 'gg-heat').attr('x', -9).attr('y', -7).attr('width', 18).attr('height', 7).attr('rx', 2)
      .style('fill', glyph.level < 0.25 ? `color-mix(in srgb, var(--merc-cool) ${Math.round((glyph.level / 0.25) * 100)}%, var(--merc-night))` : `color-mix(in srgb, var(--merc-hot) ${Math.round(((glyph.level - 0.25) / 0.75) * 100)}%, var(--merc-cool))`);
  } else if (glyph.type === 'ground') {
    svg.append('circle').attr('class', `gg-ground${glyph.lit ? ' lit' : ''}`).attr('cx', 0).attr('cy', -4).attr('r', 3.4);
    if (glyph.mark) svg.append('path').attr('class', 'gg-mark').attr('d', 'M7,-8 L10,-4.5 L7,-1 L4,-4.5 Z');
  } else if (glyph.type === 'moons') {
    for (let k = 0; k < glyph.count; k += 1) svg.append('circle').attr('class', 'gg-dot').attr('cx', (k - (glyph.count - 1) / 2) * 6).attr('cy', -4).attr('r', 2.4);
  } else if (glyph.type === 'dec') {
    // The Sun's latitude on Uranus: a bar up (north) or down (south) from the equator line.
    svg.attr('viewBox', '-12 -12 24 24').style('height', '20px');
    svg.append('line').attr('class', 'dg-horizon').attr('x1', -7).attr('x2', 7).attr('y1', 0).attr('y2', 0);
    const h = (glyph.dec / (glyph.max ?? 90)) * 10; // scaled to the planet's own tilt when given
    svg.append('rect').attr('class', 'gg-dec').attr('x', -2.5).attr('y', h >= 0 ? -h : 0).attr('width', 5).attr('height', Math.max(0.8, Math.abs(h)));
  } else if (glyph.type === 'planet') {
    // A moon's planet as it looks from the near side: a disc lit to its phase; a silver ring in an eclipse.
    svg.attr('viewBox', '-12 -12 24 24').style('height', '20px');
    svg.append('circle').attr('class', 'moon-dark').attr('r', 7);
    svg.append('path').attr('class', 'moon-lit').attr('d', moonPath(7, glyph.phase));
    if (glyph.eclipse) svg.append('circle').attr('class', 'gg-eclipse').attr('r', 9.5);
  } else if (glyph.type === 'phase' || glyph.type === 'orbit') {
    svg.append('circle').attr('class', 'gg-orbit').attr('cx', 0).attr('cy', -4).attr('r', 4.5);
    const a = 2 * Math.PI * glyph.phase * (glyph.retrograde ? -1 : 1) - Math.PI / 2;
    svg.append('circle').attr('class', 'gg-dot').attr('cx', 4.5 * Math.cos(a)).attr('cy', -4 + 4.5 * Math.sin(a)).attr('r', 1.6);
  }
}

/** The selected month (a single week row for ISO), in the calendar's own day naming. */
function renderGrid(cal, model, date) {
  // Clear everything a planet or moon card left behind (its grid, description lines and note) before drawing an Earth month.
  d3.select('#month-grid').selectAll('table.mars-grid, .mars-grid-note, .planet-grid-sub, .planet-grid-key').remove();
  d3.select('#month-holidays').selectAll('li.hol-planet').remove();
  const { month, weeks, columns, sevens } = monthGrid(cal, state.rd);
  const cells = weeks.flat().filter(Boolean);
  const gridHolidays = cells.length ? holidayIndex(cal, cells[0].rd, cells[cells.length - 1].rd) : new Map();
  const today = todayFixed();
  d3.select('#month-title').text(cal.monthTitle ? cal.monthTitle(month.name, date.year) : `${month.name} ${yearLabel(cal, date.year)}`);
  scriptAttrs(d3.select('#month-title-native'), cal)
    .text(cal.native && model.unit === 'month'
      ? [cal.native.monthName(month.key, date.year), isHinduSolar(cal) ? `${vedicOfSolarMonth(month.key).native} (Vedic ${vedicOfSolarMonth(month.key).name})` : null].filter(Boolean).join(' · ')
      : '');
  // This month's holidays, under the grid.
  d3.select('#month-holidays').selectAll('li')
    .data([...gridHolidays].flatMap(([, list]) => list).filter((h) => cells.some((c) => c.rd === h.rd && c.inMonth !== false)), (h) => `${h.rd}-${h.name}`)
    .join((enter) => {
      const li = enter.append('li');
      li.append('button').attr('type', 'button');
      return li;
    })
    .attr('class', (h) => `hol-${h.tradition}`)
    .call((li) => li.select('button')
      .on('click', (_, h) => setState({ rd: h.rd }))
      .html((h) => `<span class="hol-dot"></span><span class="hol-day">${escapeHtml(dayNumber(cal, h.rd))}</span> ${escapeHtml(h.name)}${h.native ? ` <span class="native" lang="${h.lang}">${escapeHtml(h.native)}</span>` : ''}${cal.id === 'gregorian' || cal.id === 'iso' ? ` <span class="hol-trad">${escapeHtml(TRADITIONS[h.tradition].name)}</span>` : ''}`));
  const grid = d3.select('#month-grid');
  let table = grid.select('table');
  if (table.empty()) {
    table = grid.append('table');
    table.append('thead').append('tr');
    table.append('tbody');
  }
  table.select('thead tr').selectAll('th')
    .data(columns)
    .join('th')
    .attr('scope', 'col')
    .attr('abbr', (d) => (sevens ? null : WEEKDAY_NAMES[d]))
    // Traditional weekday names, where the calendar has them: the script form
    // under the English abbreviation, romanized name and meaning on hover.
    .attr('title', (d) => {
      if (sevens) return d.position === 7 ? 'The 7th, 14th, 21st and 28th, counted in sevens from the new moon, were kept with offerings (no named weekdays)' : null;
      const w = cal.weekdayNames?.[d];
      return w ? `${WEEKDAY_NAMES[d]} · ${w.name}${w.meaning ? ` (${w.meaning})` : ''}${w.alt ? ` · also ${w.alt}` : ''}` : null;
    })
    .each(function (d) {
      const th = d3.select(this);
      th.selectAll('*').remove();
      if (sevens) { th.text(d.position === 7 ? '7th' : ''); return; }
      th.text(WEEKDAY_NAMES[d].slice(0, 2));
      const w = cal.weekdayNames?.[d];
      if (!w) return;
      th.append('span').attr('class', 'wd-roman').text(w.name.replace(/^(yom|yaum|dies) /, ''));
      if (w.native !== w.name && cal.native?.glyphs === 'runes') runeLine(th.append('span').attr('class', 'wd-native'), w.native, 11);
      else if (w.native !== w.name) scriptAttrs(th.append('span'), cal).attr('class', 'wd-native native').text(w.native);
    });
  table.select('tbody').selectAll('tr')
    .data(weeks)
    .join('tr')
    .selectAll('td')
    .data((week) => week)
    .join('td')
    .each(function (cell) {
      const td = d3.select(this);
      td.selectAll('*').remove();
      if (!cell) return;
      const name = dayNameOf(cal, { year: date.year, [model.unit]: month.key, day: cell.day });
      const hols = gridHolidays.get(cell.rd);
      td.append('button')
        .attr('type', 'button')
        .attr('class', [(sevens ? cell.day % 7 === 0 && cell.day <= 28 : dayOfWeekFromFixed(cell.rd) === 0) ? 'sunday' : '', cell.rd === today ? 'today' : ''].join(' ').trim() || null)
        .attr('aria-current', cell.rd === state.rd ? 'date' : null)
        .attr('title', [name, ...(hols ?? []).map((h) => h.name)].filter(Boolean).join(' · ') || null)
        .classed('holiday', Boolean(hols))
        .attr('data-tradition', hols ? hols[0].tradition : null)
        .on('click', () => setState({ rd: cell.rd }))
        .call((button) => {
          // Calendars with their own day naming (Roman countdown, Zoroastrian
          // day names) show it; the ordinal day number stays in the corner.
          const label = cal.dayLabel?.({ year: date.year, [model.unit]: month.key, day: cell.day });
          if (label) {
            button.classed('event', Boolean(label.event)).classed('labelled', true);
            button.append('span').attr('class', 'cell-main').text(label.main);
            if (label.sub) button.append('span').attr('class', 'cell-sub').text(label.sub);
            // Runic calendars: the day letter, and on new moons the Golden Number rune.
            if (label.runes) runeLine(button.append('span').attr('class', 'cell-runes'), label.runes.join(' '), 13);
            if (label.main !== String(cell.day)) button.append('span').attr('class', 'cell-ordinal').text(cell.day);
            return;
          }
          button.append('span').text(cell.day);
          if (cal.native?.numeral) {
            scriptAttrs(button.append('span'), cal).attr('class', 'cell-native native').text(cal.native.numeral(cell.day));
          }
        });
    });
}

/** The same day on every other calendar, plus the Aztec cycles. */
function renderElsewhere(cal) {

  d3.select('#elsewhere').selectAll('li')
    .data([...Object.values(CALENDARS), ...PLANET_CALENDARS.filter((c) => c.edition === 'english')].filter((c) => c.id !== cal.id && c.id !== cal.id.replace(/-sw$/, '')), (c) => c.id)
    .join((enter) => {
      const li = enter.append('li');
      const button = li.append('button').attr('type', 'button');
      button.append('span').attr('class', 'name');
      const value = button.append('span').attr('class', 'value');
      value.append('span').attr('class', 'text');
      value.append('span').attr('class', 'native-line native');
      value.append('span').attr('class', 'extra');
      return li;
    })
    .each(function (other) {
      const { text: t, extra: x, native: nativeText } = describe(other, state.rd);
      scriptAttrs(d3.select(this).select('.native-line'), other).text(nativeText ?? '');
      const li = d3.select(this);
      // Navigable if the selector offers it. Match by id: the selector holds view wrappers for some
      // calendars (Chinese, Tibetan), so comparing objects would wrongly disable them.
      const selectable = isNavigable(other.id);
      li.select('button').attr('disabled', selectable ? null : true)
        .attr('title', selectable ? null : 'No view for this calendar yet')
        .on('click', selectable ? () => setState({ calId: other.id }) : null);
      li.select('.name').text(other.name.replace(/ \(.*\)$/, ''));
      li.select('.text').text(t);
      li.select('.extra').text(x ?? '');
    });
}

// ---------------------------------------------------------------------------
// Controls

function syncJumpInputs() {
  const g = gregorianFromFixed(state.rd);
  const input = document.getElementById('jump-date');
  input.value = g.year >= 1 && g.year <= 9999
    ? `${String(g.year).padStart(4, '0')}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`
    : '';
  document.getElementById('jump-rd').value = state.rd;
}

/** Same place in the next or previous lunar month (by civil-day position). */
function stepLunarMonth(rd, amount, monthModel = oldHinduLunarMonthModel) {
  let target = rd;
  for (let i = 0; i < Math.abs(amount); i += 1) {
    const here = monthModel(target);
    const index = here.days.findIndex((d) => d.rd === target);
    const edge = amount > 0 ? here.days[here.days.length - 1].rd + 1 : here.days[0].rd - 1;
    const there = monthModel(edge);
    target = there.days[Math.min(index, there.days.length - 1)].rd;
  }
  return target;
}

function step(unit, amount) {
  const cal = viewCalendar(state.calId);
  if (unit === 'day') setState({ rd: state.rd + amount });
  // Planetary calendars: months step 30 Earth days; years a planetary year for the inner planets, else an Earth year.
  else if (isPawukon(cal)) setState({ rd: state.rd + amount * (unit === 'month' ? 35 : 210) });
  else if (isInstrument(cal)) setState({ rd: state.rd + amount * (unit === 'month' ? 30 : 365) });
  else if (isMoon(cal)) {
    // A month steps one of the moon's days; a year its planet's year (an Earth year for the giants).
    const S = planetary.moonDayLength(cal.moon.moon);
    const orbit = planetary.PERIODS[cal.moon.planet].orbit;
    setState({ rd: state.rd + amount * (unit === 'month' ? Math.max(1, Math.round(S)) : Math.round(orbit < 1000 ? orbit : 365)) });
  } else if (isPlanetary(cal)) {
    const orbit = planetary.PERIODS[cal.planetary.planet].orbit;
    setState({ rd: state.rd + amount * (unit === 'month' ? 30 : Math.round(orbit < 1000 ? orbit : 365)) });
  } else if (isTithiDial(cal)) setState({ rd: unit === 'month' ? stepLunarMonth(state.rd, amount, DIAL_MODELS[cal.id].month) : state.rd + amount * 365 });
  // The long count has no months or years: step a uinal (20 days) or a haab year (365).
  else if (isLongCount(cal)) setState({ rd: state.rd + amount * (unit === 'month' ? 20 : 365) });
  // A tally has only lunations: a month steps one lunation, a year twelve.
  else if (isTally(cal)) {
    const here = cal.fromFixed(state.rd);
    const lunation = here.lunation + amount * (unit === 'month' ? 1 : 12);
    const day = Math.min(here.day, prehistoric.lunationLength(lunation));
    setState({ rd: cal.toFixed({ lunation, day }) });
  }
  else setState({ rd: shiftDate(cal, state.rd, { [`${unit}s`]: amount }) });
}

d3.selectAll('[data-step]').on('click', function () {
  const [unit, amount] = this.dataset.step.split(':');
  step(unit, Number(amount));
});

d3.select('#today').on('click', () => setState({ rd: todayFixed() }));

d3.select('#jump').on('submit', (event) => {
  event.preventDefault();
  const dateValue = document.getElementById('jump-date').value;
  const rdValue = Number(document.getElementById('jump-rd').value);
  if (Number.isSafeInteger(rdValue) && rdValue !== state.rd && document.activeElement?.id !== 'jump-date') {
    setState({ rd: rdValue });
    return;
  }
  if (dateValue) {
    const [year, month, day] = dateValue.split('-').map(Number);
    setState({ rd: fixedFromGregorian({ year, month, day }) });
  } else if (Number.isSafeInteger(rdValue)) {
    setState({ rd: rdValue });
  }
});

d3.select('#jump-date').on('change', function () {
  if (!this.value) return;
  const [year, month, day] = this.value.split('-').map(Number);
  setState({ rd: fixedFromGregorian({ year, month, day }) });
});

addEventListener('keydown', (event) => {
  if (event.target.closest?.('input, textarea, select') || event.metaKey || event.ctrlKey || event.altKey) return;
  const keys = {
    ArrowLeft: () => step(event.shiftKey ? 'year' : 'day', -1),
    ArrowRight: () => step(event.shiftKey ? 'year' : 'day', 1),
    ArrowUp: () => step('month', -1),
    ArrowDown: () => step('month', 1),
    t: () => setState({ rd: todayFixed() }),
  };
  const action = keys[event.key];
  if (action) {
    event.preventDefault();
    action();
  }
});

addEventListener('hashchange', () => {
  readHash();
  // Expand a short lesson link (#lesson=leap) into the full calendar, date and lesson.
  if (!new URLSearchParams(location.hash.slice(1)).has('cal')) writeHash();
  render();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

// ---------------------------------------------------------------------------

/** The calendar for the Star Wheel's date ring: the last one viewed, if it has a year of months; else Gregorian. */
function ringCalendar() {
  const last = viewCalendar(state.lastCalId);
  return last?.fields && supportsYearWheel(last) ? last : viewCalendar('gregorian'); // planets and the Pawukon have no year of months
}

/** The Star Wheel's date ring: the ring calendar's year containing the selected date, its months and holidays. */
function starWheelRing() {
  const c = ringCalendar();
  const last = viewCalendar(state.lastCalId);
  const model = yearModel(c, state.rd);
  const count = model.months.length;
  const holidays = [];
  for (const [rd, list] of holidayIndex(c, model.firstRd, model.firstRd + model.length - 1)) for (const h of list) holidays.push({ rd, name: h.name });
  const fallback = last && last.id !== c.id ? ` (${last.name} has no year of months)` : '';
  return {
    id: c.id,
    title: `Date ring: ${c.name.replace(/ \(.*\)$/, '')}, ${yearLabel(c, model.year)}${fallback}`,
    months: model.months.map((m) => ({ label: monthLabel(m, count) || '', startRd: m.startRd, days: m.days })),
    firstRd: model.firstRd,
    length: model.length,
    today: state.rd,
    holidays,
  };
}

/**
 * The holidays of this calendar's view for the “How this calendar works” card:
 * each one once, at its next occurrence from the selected day, with its
 * explanation. Planets, moons and instruments have none.
 */
function howHolidays(cal) {
  if (isPlanetary(cal) || isMoon(cal) || isInstrument(cal)) return [];
  const seen = new Set();
  const out = [];
  for (const h of holidaysForCalendar(cal.id, state.rd, state.rd + 400)) {
    const note = holidayNote(h);
    const key = `${h.tradition}|${h.name.split(' · ')[0]}`;
    if (!note || seen.has(key)) continue;
    seen.add(key);
    let own = null;
    if (cal.id !== 'gregorian' && cal.id !== 'iso') { try { own = describe(cal, h.rd).text; } catch { own = null; } }
    out.push({
      name: h.name.split(' · ')[0], native: h.native, lang: h.lang, href: `#cal=${cal.id}&rd=${h.rd}`,
      gregorian: gregorian.format(gregorianFromFixed(h.rd)), own, rule: note.rule, about: note.about,
    });
  }
  return out;
}

// Lessons: close, open a calendar's “How this calendar works”, and return to the lesson from anywhere.
const focusSoon = (id) => requestAnimationFrame(() => {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
});
const LESSON_OPTS = {
  calName: (id) => viewCalendar(id).name.replace(/ \(.*\)$/, ''),
  onClose: () => setState({ lesson: null }),
  onBackground: (id) => { setState({ calId: id }); focusSoon('how-title'); },
};
d3.select('#lesson-back').on('click', () => focusSoon('lesson-title'));

function render() {
  // The Wiccan wheel dates solstices in the sky panel's time zone and turns for the southern hemisphere.
  const here = getPlace().location;
  setWiccanObserver({ zone: here.zone, hemisphere: here.latitude < 0 ? 'south' : 'north' });
  const cal = viewCalendar(state.calId);
  if (!isInstrument(cal) && state.lastCalId !== cal.id) {
    state.lastCalId = cal.id;
    try { localStorage.setItem('lastCalendar', cal.id); } catch { /* not persisted */ }
  }
  renderSelector();
  // Earth calendars only: entries are keyed by calendar id, so planets, moons and instruments get none.
  renderHowItWorks(d3.select('#how-works'), cal, d3.select('#how-jump'), howHolidays(cal));
  renderLessons(d3.select('#lessons'), d3.select('#lesson-panel'), d3.select('#lesson-back'), state.lesson,
    !isPlanetary(cal) && !isMoon(cal) && !isInstrument(cal), LESSON_OPTS);
  const maya = isLongCount(cal);
  const tithiDial = isTithiDial(cal);
  const ancient = isMegalithic(cal) || isTally(cal);
  const moon = isMoon(cal);
  const planet = isPlanetary(cal) || moon;
  // Leaving a planet or moon: clear its card (grid, description lines, note, holidays) so nothing is left on an Earth calendar's page.
  if (!planet) {
    d3.select('#month-grid').selectAll('table.planet-grid, .planet-grid-sub, .planet-grid-key, .mars-grid-note').remove();
    d3.select('#month-holidays').selectAll('li.hol-planet').remove();
  }
  const instrument = isInstrument(cal);
  const pawukon = isPawukon(cal);
  d3.select('#wheel').attr('hidden', maya || tithiDial || ancient || planet || instrument || pawukon ? true : null);
  d3.select('#pawukon').attr('hidden', pawukon ? null : true);
  d3.select('#planetary').attr('hidden', planet ? null : true);
  const wheel = instrument && cal.id === 'star-wheel';
  d3.select('#instrument').attr('hidden', instrument && !wheel ? null : true);
  d3.select('#star-wheel').attr('hidden', wheel ? null : true);
  d3.select('#ancient').attr('hidden', ancient ? null : true);
  if (!ancient) d3.select('#ancient').selectChildren().remove();
  d3.select('#maya').attr('hidden', maya ? null : true);
  d3.select('#tithi').attr('hidden', tithiDial ? null : true);
  d3.select('#lunar-year').attr('hidden', tithiDial ? null : true);
  d3.select('#maya-style').attr('hidden', maya ? null : true)
    .selectAll('button')
    .data(TZOLKIN_STYLES, (s) => s.id)
    .join((enter) => enter.append('button').attr('type', 'button').attr('role', 'radio').text((s) => s.label)
      .on('click', (_, s) => {
        setTzolkinStyle(s.id);
        try { localStorage.setItem('tzolkinStyle', s.id); } catch { /* not persisted */ }
        render();
      }))
    .attr('aria-checked', (s) => String(s.id === getTzolkinStyle()));
  if (maya) {
    const info = renderMaya(d3.select('#maya'), state.rd, {
      tooltip: (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip()),
    });
    d3.select('#wheel-caption').text('The calendar round: the 260-day tzolkin meshes with the 365-day haab, repeating every 18,980 days (about 52 years). Each wheel turns so the selected day is where they meet.');
    renderPanel(cal, null, info, null);
  } else if (tithiDial) {
    const info = renderTithi(d3.select('#tithi'), state.rd, {
      monthModel: DIAL_MODELS[cal.id].month,
      dark: isDark(),
      onSelect: (rd) => setState({ rd }),
      tooltip: (event, html) => (event ? showTooltip(event, escapeHtml(html)) : hideTooltip()),
    });
    renderLunarYear(d3.select('#lunar-year'), state.rd, info.model.year, (rd) => setState({ rd }), DIAL_MODELS[cal.id].year);
    d3.select('#wheel-caption').text('One lunar month, new moon (top) to new moon. Each civil day takes the tithi in force at its sunrise (markers outside the ring); a tithi with no sunrise is lost (kṣaya, hatched). The silver tick is the saṃkrānti, where a solar month begins; a month without one is leap (adhika).');
    renderPanel(cal, null, null, info);
  } else if (pawukon) {
    const info = renderPawukon(d3.select('#pawukon'), state.rd, {
      tooltip: (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip()),
      onSelect: (rd) => setState({ rd }),
    });
    d3.select('#wheel-caption').text('The 210 days of the Pawukon in its 30 weeks: the outer cells are the days (shaded by the 7-day week), the inner rings the 5-day and 3-day cycles. Dots mark Kajeng-Keliwon (the last days of the 3- and 5-day cycles together) and Tumpek (Saturday and Keliwon); large dots Galungan and Kuningan.');
    renderPanel(cal, null, null, null, { pawukon: info });
  } else if (wheel) {
    d3.select('#wheel-caption').text('');
    const tooltip = (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip());
    renderStarWheel(d3.select('#star-wheel'), state.rd, {
      tooltip,
      ring: starWheelRing(),
      onChange: () => { writeHash(); renderPanel(cal, null, null, null, {}); },
      onDate: (rd) => setState({ rd }),
    }).then(() => { writeHash(); renderPanel(cal, null, null, null, {}); });
    renderPanel(cal, null, null, null, {});
  } else if (instrument) {
    d3.select('#wheel-caption').text('');
    const tooltip = (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip());
    const place = getPlace();
    renderAstrolabe(d3.select('#instrument'), state.rd, { locale: place.location, placeName: place.name, tooltip });
    renderPanel(cal, null, null, null, {});
  } else if (moon) {
    d3.select('#wheel-caption').text('');
    const tooltip = (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip());
    const d = renderMoonView(d3.select('#planetary'), state.rd, cal.moon, { tooltip, onLensChange: () => render() });
    renderPanel(cal, null, null, null, { moon: d });
  } else if (planet) {
    d3.select('#wheel-caption').text('');
    const tooltip = (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip());
    const panel = () => renderPanel(cal, null, null, null, { planet: cal.planetary.dateAt(state.rd + 0.5) });
    renderPlanetary(d3.select('#planetary'), state.rd, cal.planetary, { tooltip, onLensChange: panel }).then((d) => renderPanel(cal, null, null, null, { planet: d }));
    renderPanel(cal, null, null, null, { planet: cal.planetary.dateAt(state.rd + 0.5) });
  } else if (ancient) {
    d3.select('#ancient').selectChildren(isMegalithic(cal) ? '.tally' : '.megalithic').remove();
    const opts = {
      tooltip: (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip()),
      onSelect: (rd) => setState({ rd }),
    };
    d3.select('#wheel-caption').text('');
    if (isMegalithic(cal)) {
      const info = renderMegalithic(d3.select('#ancient'), state.rd, opts);
      renderPanel(cal, yearModel(cal, state.rd), null, null, { megalithic: info });
    } else {
      renderPanel(cal, null, null, null, { tally: renderTally(d3.select('#ancient'), state.rd, opts) });
    }
  } else {
    const model = yearModel(cal, state.rd);
    renderWheel(cal, model);
    renderPanel(cal, model, null, null);
  }
  // "The sky that day" is Earth's sky: hidden on the planet and moon tabs.
  d3.select('#sky-card').attr('hidden', planet ? true : null);
  if (!planet) renderSky(d3.select('#sky'), state.rd, {
    calendarName: cal.name.replace(/ \(.*\)$/, ''),
    dayStart: cal.dayStart,
    maya: isLongCount(cal),
    onChange: () => { render(); writeHash(); },
    tooltip: (event, text) => (event ? showTooltip(event, escapeHtml(text)) : hideTooltip()),
  });
  syncJumpInputs();
}

readHash();
writeHash();
render();
// Re-render once the rune images' manifest has loaded.
runesReady.then(render);
