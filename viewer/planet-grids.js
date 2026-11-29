// The calendar card beside each planet's face: the planet's own "month" laid
// out in the days and weeks its people keep, the way the Earth calendars show
// a month grid. The Science lens shows plain counts; the Settlers and
// Indigenous lenses show each people's named days (WEEKS in planet-lens.js)
// and a glyph for what they actually notice — heat, the ground below, Deimos,
// tides, rain, light. Each provider returns a plain description (title,
// subtitle, key, column heads, rows of cells, note) that main.js draws, and
// faceWeek() gives the same reckoning for the face's centre.

import { planetary as P, gregorianFromFixed, fixedFromGregorian } from '../src/index.js';
import { getLens, lensNames, WEEKS } from './planet-lens.js';

const firstNoon = (moment) => Math.ceil(moment - 0.5); // the Earth date whose noon (U.T.) is the first at or after moment
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDay = (rd) => { const g = gregorianFromFixed(rd); return `${g.day} ${MONTHS[g.month - 1]} ${g.year}`; };
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const named = (days) => days.map((d, i) => ({ label: d, name: d, sub: `${i + 1}`, title: `${d}: day ${i + 1}` }));
const heatLevel = (temp) => Math.max(0, Math.min(1, (temp + 180) / 610));

// ---------------------------------------------------------------------------
// Mercury: one orbit of the two in a solar day.

function mercury(cal, d) {
  const lens = getLens();
  const N = lensNames('mercury', lens);
  const half = P.solarDayLength('mercury') / 2;
  const W = WEEKS.mercury[lens];
  const days = [];
  for (let k = 1; k <= Math.ceil(half); k += 1) {
    const rd = firstNoon(d.ringStart + k - 1);
    if (rd + 0.5 >= d.ringStart + half) break;
    // The Underfrost feel the surface heat about three weeks late, as it soaks down to the ice.
    const felt = lens === 'indigenous' ? P.mercurySurfaceTemperature(rd + 0.5 - (N.lag ?? 21), 0) : P.mercurySurfaceTemperature(rd + 0.5, 0);
    const dayName = W ? W.days[(k - 1) % W.days.length] : null;
    days.push({
      label: k,
      rd,
      current: k === d.day,
      title: lens === 'indigenous'
        ? `Day ${k} (${dayName}) · ${fmtDay(rd)} · the warmth reaching the ice: about ${Math.round(felt)} °C at the surface three weeks before`
        : `Day ${k}${dayName ? ` (${dayName})` : ''} · ${fmtDay(rd)} · about ${Math.round(felt)} °C at the reference meridian`,
      glyph: { type: 'heat', level: heatLevel(felt) },
    });
  }
  if (!W) {
    return {
      title: `${N.rings[d.ring - 1].en} · ${N.cycle.en} ${d.cycle}`,
      rowHead: 'Days',
      columns: Array.from({ length: 11 }, (_, i) => ({ label: String(i + 1) })),
      rows: chunk(days, 11).map((cells, i) => ({ label: `${i * 11 + 1}–${i * 11 + cells.length}`, cells })),
      key: 'Shade: the surface temperature at the reference meridian, navy predawn to silver perihelion noon.',
      note: 'One orbit of the two in Mercury’s 176-day solar day, in spans of eleven Earth days (the ticks on the ring).',
    };
  }
  const brine = lens === 'indigenous';
  return {
    title: `${N.rings[d.ring - 1].en} · ${N.cycle.en} ${d.cycle}`,
    subtitle: brine ? 'Beats of eight pulse-days, as the Underfrost feel them in the ice' : 'Marches of eight strides, as the Dawnwalkers count them',
    key: brine ? 'Shade: the warmth arriving in the crater ice, three weeks after the surface felt it.' : 'Shade: the heat back at the home meridian, where the mines are, as the habitats walk on ahead of it.',
    rowHead: W.unit,
    columns: named(W.days),
    rows: chunk(days, 8).map((cells, i) => ({ label: `${W.unit} ${i + 1}`, cells })),
    note: brine
      ? 'The Underfrost never see the sun. Their year is the heat pulse soaking down through the rock, and they count it in beats of eight: Still, Stir, Seep, Warm, Glow, Hold, Ebb, Sink. The pulse arrives weeks late and blurred, so their Glow can fall in the surface’s night.'
      : 'The Dawnwalkers’ rail habitats creep west at walking pace to stay in the twilight; an Earth day is a stride, and eight strides a march — Rise, Shoulder, Step, Stride, Haul, Ease, Rest, Camp. Eleven marches make an orbit, a Burn; two Burns make a Walk round the world.',
  };
}

// ---------------------------------------------------------------------------
// Venus: the station's drift-days through the year.

function venus(cal, d) {
  const lens = getLens();
  const W = WEEKS.venus[lens];
  const span = d.yearEnd - d.yearStart;
  const count = Math.round(span / d.habitat);
  const nextAlign = P.earthFromVenus(d.yearStart).nextConjunction;
  const cells = [];
  for (let c = 1; c <= count; c += 1) {
    const start = d.yearStart + (c - 1) * d.habitat;
    const ground = P.localSolarTime('venus', start + d.habitat / 2);
    const lit = ground >= 6 && ground < 18;
    const align = nextAlign >= start && nextAlign < start + d.habitat;
    const dayName = W ? W.days[(c - 1) % W.days.length] : null;
    const below = lens === 'indigenous'
      ? (lit ? 'the hot lands lit beneath' : 'the deep glow beneath, in the long night')
      : (lit ? 'the ground below in daylight' : 'the ground below in night, glowing dull red');
    cells.push({
      label: c,
      rd: firstNoon(start),
      current: c === d.cycle,
      title: `${lens === 'settlers' ? 'Drift day' : lens === 'indigenous' ? 'Turn' : 'Station cycle'} ${c}${dayName ? ` (${dayName})` : ''} · from ${fmtDay(Math.floor(start))} · ${below}${align ? lens === 'indigenous' ? ' · the Visitor returns' : ' · Earth alignment' : ''}`,
      glyph: { type: 'ground', lit, mark: align },
    });
  }
  if (!W) {
    return {
      title: `Station cycles · Year ${d.year}`,
      rowHead: '',
      columns: Array.from({ length: 10 }, (_, i) => ({ label: String(i + 1) })),
      rows: chunk(cells, 10).map((cs, i) => ({ label: `${i * 10 + 1}`, cells: cs })),
      key: 'Disc: the ground below at mid-cycle, full in its daylight, hollow at night. ◆ Earth alignment.',
      note: `The ${count} station cycles (≈ ${(d.habitat * 24).toFixed(0)} hours each) of a cloud-top station drifting with the 4-day super-rotation, through Venus year ${d.year}.`,
    };
  }
  const veil = lens === 'indigenous';
  return {
    title: `${veil ? 'Turns of the Veil' : 'Drift days'} · Year ${d.year}`,
    subtitle: veil ? 'Swells of six turns, as the Veil breathe them' : 'Tacks of six drift-days, as the Cloudborne sail them',
    key: veil ? 'Disc: what lies beneath — the hot lands lit (full) or the deep glow of the long night (hollow). ◆ the Visitor (Earth) returns.' : 'Disc: the ground 50 km below — in its 117-day daylight (full) or glowing in its night (hollow). ◆ Earth alignment: launch and visiting season.',
    rowHead: W.unit,
    columns: named(W.days),
    rows: chunk(cells, 6).map((cs, i) => ({ label: `${W.unit} ${i + 1}`, cells: cs })),
    note: veil
      ? 'Each turn the colonies ride the wind once round the world: they open to the light, bask, drink the sunlit droplets, fold for the dark, dream, and wake for the next Westrise. Six turns make a swell, the Veil’s slow breath.'
      : 'A drift-day is one trip round the planet on the 4-day winds: Westrise, then light, then the long dark. The Cloudborne sail them in tacks of six — Westrise, Sail, Canopy, Gleam, Lantern, Ballast — and plan the year around the ground below and the next Earth alignment.',
  };
}

// ---------------------------------------------------------------------------
// Mars: the month in five-sol weeks.

function mars(cal, d) {
  const lens = getLens();
  const brine = lens === 'indigenous';
  const W = WEEKS.mars[lens];
  const settlers = lensNames('mars', 'settlers');
  const month = cal.months(d.year)[d.month - 1];
  const cells = [];
  for (let sol = 1; sol <= month.sols; sol += 1) {
    const msd = month.startSol + sol - 1;
    const rd = firstNoon(P.momentFromMarsSolDate(msd));
    const k = (sol - 1) % 5;
    if (brine) {
      const ls = P.marsSolarLongitude(P.momentFromMarsSolDate(msd + 0.5));
      const level = P.marsPressureSchematic(ls);
      const rising = P.marsPressureSchematic(ls + 0.5) > level;
      cells.push({ label: sol, rd, current: sol === d.sol, title: `Sol ${sol} (${W.days[k]}) · Lₛ ${ls.toFixed(1)}° · the air ${Math.round(level * 100)}% of the way from its thinnest to its fullest, ${rising ? 'rising' : 'falling'}`, glyph: { type: 'pressure', level, rising } });
    } else {
      const a = P.deimosAspect(msd);
      cells.push({
        label: sol,
        rd,
        current: sol === d.sol,
        title: `Sol ${sol}${W ? ` (${W.days[k]})` : ''} · Deimos at midnight over Jezero: ${a.aspect === 'down' ? 'below the horizon' : `${a.altitude.toFixed(0)}° up, ${a.aspect}`}`,
        glyph: { type: 'deimos', altitude: a.altitude, climbing: a.climbing, down: a.aspect === 'down' },
      });
    }
  }
  let pressureLine = '';
  if (brine) {
    const levels = cells.map((c) => c.glyph.level);
    const [lo, hi] = [Math.min(...levels), Math.max(...levels)];
    for (const c of cells) c.glyph.scaled = hi - lo > 1e-6 ? (c.glyph.level - lo) / (hi - lo) : 0.5;
    pressureLine = ` · the air ${levels[levels.length - 1] > levels[0] ? 'thickening' : 'thinning'} this month, from ${Math.round(levels[0] * 100)}% to ${Math.round(levels[levels.length - 1] * 100)}% of the year’s range`;
  }
  const unit = brine ? 'Hand' : 'Week';
  return {
    title: `Month ${d.month}${lens === 'settlers' ? ` · ${settlers.months[d.month - 1].en}` : ''} · Year ${d.year}`,
    subtitle: brine ? `Hands of five sols, as the Deep Brine count them${pressureLine}` : W ? 'Deimos weeks of five sols, as the Gatekeepers count them' : 'Five-sol weeks',
    key: brine ? 'Bar: the air pressure that sol, scaled across this month (empty at its thinnest, full at its fullest); ▲ rising, ▼ falling.' : 'Arc: the sky over Jezero at local midnight, east on the left. ● Deimos up · ○ below the horizon.',
    rowHead: unit,
    columns: W ? W.days.map((n, i) => ({ label: n.replace(/sol$/, ''), name: n, sub: `sol ${i + 1}`, title: `${n}: sol ${i + 1} of the ${brine ? 'hand' : 'Deimos week'}` })) : Array.from({ length: 5 }, (_, i) => ({ label: `Sol ${i + 1}` })),
    rows: chunk(cells, 5).map((cs, i) => ({ label: `${unit} ${i + 1}`, cells: cs })),
    note: brine
      ? 'The Deep Brine never see the sky. They count sols in hands of five, named like a wave of the air felt through the rock — Hush, Swell, Crest, Ebb, Still — and keep the year by the planet’s breath: the air thickening and thinning by about a quarter as the polar caps freeze and thaw. The pressure is a schematic of the Viking record’s shape.'
      : `Rows are five-sol weeks; the date stamp’s bars count them. Each sol shows Deimos at local midnight over Jezero Crater. Deimos returns every ~5.3 sols, so it slips about a third of a sol a week against the five-sol week${W ? ' and its named sols' : ''}. Deimos positions from mean orbital elements.`,
  };
}

// ---------------------------------------------------------------------------
// Jupiter: Ganymede weeks around the date.

const GANYMEDE = 7.15455296;
const EUROPA = 3.551181041;
function jupiter(cal, d) {
  const lens = getLens();
  const W = WEEKS.jupiter[lens];
  const week = Math.floor((cal.lastRd + 0.5 - d.yearStart) / GANYMEDE) + 1;
  const rows = [];
  for (let w = week - 3; w <= week + 4; w += 1) {
    if (w < 1) continue;
    const start = d.yearStart + (w - 1) * GANYMEDE;
    const cells = [];
    if (lens === 'indigenous') {
      // The Tideborn's days are quarter-tides: Europa squeezes the ocean every 3.55 days, twice in each slow pull (the 1 : 2 lock with Ganymede).
      for (let k = 0; k < 8; k += 1) {
        const q0 = start + (k * EUROPA) / 4;
        const tide = 0.5 + 0.5 * Math.cos((2 * Math.PI * (k + 0.5)) / 4);
        const rd = Math.floor(q0 + EUROPA / 8);
        const here = cal.lastRd + 0.5 >= q0 && cal.lastRd + 0.5 < q0 + EUROPA / 4;
        cells.push({ label: k + 1, rd, current: here, keep: true, title: `${W.days[k]} · from ${fmtDay(Math.floor(q0))} ${String(Math.floor((q0 % 1) * 24)).padStart(2, '0')}:00 U.T., about 21 hours · ${['the squeeze, high water', 'the ocean draining back', 'the slack, low water', 'the ocean filling again'][k % 4]}`, glyph: { type: 'tide', level: tide } });
      }
      rows.push({ label: `Pull ${w}`, cells });
      continue;
    }
    for (let rd = firstNoon(start); rd + 0.5 < start + GANYMEDE; rd += 1) {
      const k = cells.length;
      const dayName = W?.days[k];
      const moons = P.galileanMoons(rd + 0.5).moons;
      const dark = moons.filter((m) => m.behind && Math.abs(m.x) < 1).map((m) => m.name);
      cells.push({ label: k + 1, rd, current: false, title: `${dayName ? `${dayName} · ` : ''}${fmtDay(rd)}${dark.length ? ` · in Jupiter’s shadow at noon U.T.: ${dark.join(', ')}` : ''}`, glyph: { type: 'moons', count: dark.length } });
    }
    rows.push({ label: W ? `${lens === 'indigenous' ? 'Pull' : 'Week'} ${w}` : String(w), cells });
  }
  const tide = lens === 'indigenous';
  return {
    title: `${tide ? 'Slow pulls' : W ? 'Ganymede weeks' : 'Ganymede orbits'} · Jovian Year ${d.year}`,
    subtitle: tide ? 'Two squeezes to each slow pull, as the Tideborn feel them' : W ? 'Days named for the sky, as the Callistans keep them' : '',
    key: tide ? 'Wave: the tide in each quarter of Europa’s 3.55-day squeeze; the Tideborn’s days are these quarter-tides, about 21 hours each.' : 'Dots: moons eclipsed in Jupiter’s shadow at noon U.T.',
    rowHead: tide ? 'Pull' : 'Week',
    columns: W ? W.days.map((n, i) => ({ label: tide ? n : n.replace(/day$/, ''), name: n, sub: `${i + 1}`, title: `${n}: day ${i + 1}${i === 7 ? ', when the week runs to eight' : ''}` })) : Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: tide
      ? 'The Tideborn live in Europa’s dark ocean. Ganymede’s slow pull lasts a Callistan week, and Europa’s orbit squeezes their ocean twice within it — High, Drain, Low, Fill, and again — because of the 1 : 2 lock. Their music keeps this beat.'
      : W
        ? 'The Callistans named the days of the Ganymede week after their sky, as Earth once named its weekdays after the planets: Jovesday, Ioday, Europaday, Ganyday, Callistoday, Shadowday, Restday — and Leapday, when the 7.15-day week runs to eight. The dots show the eclipses the almanac-keepers watch for.'
        : 'Each row is one orbit of Ganymede (7.15 Earth days), counted from the start of the Jovian year; the cells are Earth days (a Jovian day is under ten hours). Dots: moons eclipsed in Jupiter’s shadow.',
  };
}

// ---------------------------------------------------------------------------
// Saturn: Titan's long days; for the Slow Ones, the year itself.

const TITAN = 15.945421;
function saturn(cal, d) {
  const lens = getLens();
  const W = WEEKS.saturn[lens];
  if (lens === 'indigenous') {
    // The Slow Ones: a Saturn season is a season; an Earth year is a moment of it.
    const rainNames = ['The rain moving north', 'The northern rains', 'The rain moving south', 'The southern rains'];
    const rows = Array.from({ length: 4 }, (_, q) => ({ label: `Rain ${(d.year - 1) * 4 + q + 1}`, title: rainNames[q], cells: [] }));
    const sel = gregorianFromFixed(cal.lastRd);
    // Each Earth year belongs to the Rain (Saturn season) that holds its 1 July.
    const y0 = gregorianFromFixed(Math.floor(d.yearStart)).year;
    const y1 = gregorianFromFixed(Math.floor(d.yearEnd)).year;
    for (let y = y0; y <= y1; y += 1) {
      const mid = fixedFromGregorian({ year: y, month: 7, day: 1 });
      if (mid < d.yearStart || mid >= d.yearEnd) continue;
      const sun = P.sunFromPlanet('saturn', mid);
      const q = Math.floor(sun.ls / 90);
      const row = rows[q];
      if (row.cells.length >= W.days.length) continue;
      const rd = fixedFromGregorian({ year: y, month: sel.month, day: Math.min(sel.day, 28) });
      row.cells.push({ label: y, rd, current: y === sel.year, title: `${y} (${W.days[row.cells.length]}) · the rain over the ${sun.declination >= 0 ? 'northern' : 'southern'} lakes; the Sun ${Math.abs(sun.declination).toFixed(0)}° ${sun.declination >= 0 ? 'north' : 'south'}`, glyph: { type: 'dec', dec: sun.declination, max: 27 } });
    }
    return {
      title: `Saturn Year ${d.year} · Rains ${(d.year - 1) * 4 + 1}–${(d.year - 1) * 4 + 4}`,
      subtitle: 'A Saturn year as the Slow Ones live it: four Rains, an Earth year a moment of each',
      key: 'Bar: where the rain falls — up for the northern lakes, down for the southern — as the Sun moves between the poles.',
      rowHead: 'Rain',
      columns: named(W.days),
      rows,
      note: 'The Slow Ones’ bodies run so slowly that a 7.4-year Saturn season feels like a season. Each Earth year is a moment of a Rain — Gathering, Falling, Pooling, Brimming, Settling, Drying, Waiting, and sometimes Lingering — as the methane rain crosses from pole to pole.',
    };
  }
  const rows = [];
  for (let c = d.titanCycle - 3; c <= d.titanCycle + 4; c += 1) {
    if (c < 1) continue;
    const start = d.yearStart + (c - 1) * TITAN;
    const cells = [];
    for (let rd = firstNoon(start); rd + 0.5 < start + TITAN; rd += 1) {
      const k = cells.length + 1;
      const phase = (rd + 0.5 - start) / TITAN;
      const quarter = W ? ` (${W.quarters[Math.min(3, Math.floor((k - 1) / 4))]})` : '';
      cells.push({ label: k, rd, current: false, title: `${W ? 'Long day' : 'Titan cycle'} ${c}, day ${k}${quarter} · ${fmtDay(rd)}`, glyph: { type: 'phase', phase } });
    }
    rows.push({ label: String(c), cells });
  }
  return {
    title: `${W ? 'Long days' : 'Titan days'} · Saturn Year ${d.year} (${d.season})`,
    subtitle: W ? 'Each long day in four hazes, as the Titan settlers keep it' : '',
    key: 'Dial: how far through its 16-day orbit (and day) Titan is.',
    columnGroups: W ? W.quarters.map((q) => ({ label: q, span: 4 })) : null,
    rowHead: W ? 'Long day' : 'Cycle',
    columns: Array.from({ length: 16 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: W
      ? 'Titan keeps one face to Saturn, so its day is its 16-day orbit. Under the orange haze the settlers split each long day in four by the light: Glimmer, Amber, Rust, Murk — four Earth days each.'
      : 'Titan keeps one face to Saturn, so its day is its 15.95-day orbit: rows are Titan days, the cells Earth days.',
  };
}

// ---------------------------------------------------------------------------
// Uranus: the Earth years of the current panel.

function uranus(cal, d) {
  const lens = getLens();
  const N = lensNames('uranus', lens);
  const W = WEEKS.uranus[lens];
  const g0 = gregorianFromFixed(Math.floor(d.panelStart)).year;
  const end = d.yearStart + ((d.yearEnd - d.yearStart) * d.panel) / 4;
  const g1 = gregorianFromFixed(Math.floor(end)).year;
  const sel = gregorianFromFixed(cal.lastRd);
  const cells = [];
  for (let y = g0; y <= g1; y += 1) {
    const rd = fixedFromGregorian({ year: y, month: sel.month, day: Math.min(sel.day, 28) });
    const dec = P.sunFromPlanet('uranus', fixedFromGregorian({ year: y, month: 7, day: 1 })).declination;
    const k = y - g0;
    const name = W?.days ? ` (${W.days[k % 7]})` : W?.rows ? ` (${W.rows[Math.min(3, Math.floor(k / 7))]}, year ${(k % 7) + 1})` : '';
    cells.push({ label: y, rd, current: y === sel.year, title: `${y}${name}: the Sun ${Math.abs(dec).toFixed(0)}° ${dec >= 0 ? 'north' : 'south'} of Uranus’s equator`, glyph: { type: 'dec', dec } });
  }
  if (!W) {
    return {
      title: `${N.panels[d.panel - 1].en} · ${N.year.en} ${d.year}`,
      rowHead: '',
      columns: Array.from({ length: 6 }, () => ({ label: '' })),
      rows: chunk(cells, 6).map((cs) => ({ label: '', cells: cs })),
      key: 'Bar: how far north (up) or south the Sun stands over Uranus that year.',
      note: `The Earth years of this panel, about 21 of Uranus’s 84. Habitat day ${d.habitatDay.toLocaleString('en-US')} of the panel (Uranian days of 17.2 hours).`,
    };
  }
  const march = lens === 'indigenous';
  return {
    title: `${N.panels[d.panel - 1].en} · ${N.year.en} ${d.year}`,
    subtitle: march ? 'Legs of the march, a year a stretch, as the Migrants travel them' : 'A generation in ages of seven years, as the Generations count a life',
    key: march ? 'Bar: where the light is — the way the march heads, north (up) or south.' : 'Bar: how far north (up) or south the Sun stands over Uranus that year.',
    rowHead: march ? 'Leg' : 'Age',
    columns: march ? named(W.days) : Array.from({ length: 7 }, (_, i) => ({ label: `Year ${i + 1}` })),
    rows: chunk(cells, 7).map((cs, i) => ({ label: march ? `Leg ${i + 1}` : W.rows[Math.min(3, i)], cells: cs })),
    note: march
      ? 'The Migrants follow the warmth under Titania’s ice toward the sunlit pole. Each Earth year is a stretch of the march — Waking, Pressing, Reaching, Leaning, Resting, Following, Gathering — and three legs make a panel, until the Turning sends the whole people back the other way.'
      : `A panel is a generation, about 21 Earth years: its Cradle, Kindling and Keeping ages of seven years each, then the handing-on to the next panel’s children. Habitat day ${d.habitatDay.toLocaleString('en-US')} of the panel.`,
  };
}

// ---------------------------------------------------------------------------
// Neptune: Triton's backward weeks around the date.

const TRITON = 5.876854;
function neptune(cal, d) {
  const lens = getLens();
  const W = WEEKS.neptune[lens];
  const backward = Boolean(W);
  const rows = [];
  for (let c = d.tritonCycle - 4; c <= d.tritonCycle + 4; c += 1) {
    if (c < 1) continue;
    const start = d.yearStart + (c - 1) * TRITON;
    const cells = [];
    for (let rd = firstNoon(start); rd + 0.5 < start + TRITON; rd += 1) {
      const k = cells.length + 1;
      const phase = (rd + 0.5 - start) / TRITON;
      const dayName = W ? W.days[k - 1] : null;
      cells.push({ label: backward ? 7 - k : k, rd, current: false, title: `${backward ? `${dayName} · ` : ''}Triton cycle ${c}, day ${k}${lens === 'settlers' ? ` (${7 - k} to the feast)` : ''} · ${fmtDay(rd)}`, glyph: { type: 'orbit', phase, retrograde: true } });
    }
    rows.push({ label: backward ? `${lens === 'indigenous' ? 'Tide' : 'Week'} ${c}` : String(c), cells });
  }
  const fallen = lens === 'indigenous';
  return {
    title: `${fallen ? 'Tides of the Fallen' : backward ? 'Backward weeks' : 'Triton cycles'} · ${lens === 'science' ? 'Neptune Year' : lensNames('neptune', lens).year.en} ${d.year}`,
    subtitle: fallen ? 'Tides counted down, as the Fallen feel Triton’s backward orbit' : backward ? 'Days counted down to the feast, as the Archivists keep them' : '',
    key: 'Dial: Triton on its orbit, moving clockwise — it goes round Neptune backwards.',
    rowHead: fallen ? 'Tide' : backward ? 'Week' : 'Cycle',
    columns: W ? W.days.map((n, i) => ({ label: n, name: n, sub: `${6 - i}`, title: `${n}: ${6 - i} ${lens === 'settlers' ? 'to the feast' : 'of the tide'}` })) : Array.from({ length: 6 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: fallen
      ? 'The Fallen feel Triton’s backward orbit as a tide in their buried ocean, and count it down — Drift, Draw, Fall, Deep, Turn, Lift — because their story only counts one way: toward the ring.'
      : backward
        ? 'The Archivists keep a week that runs backwards like Triton’s orbit, counted down to its feast: Ledger, Index, Folio, Margin, Seal, Feast.'
        : 'Rows are Triton’s 5.88-day orbits; the cells Earth days.',
  };
}

const PROVIDERS = { mercury, venus, mars, jupiter, saturn, uranus, neptune };

/** The calendar card for a planetary calendar at date d (selected Earth date rd). */
export function planetGrid(cal, d, rd) {
  const g = PROVIDERS[cal.planet]?.({ ...cal, lastRd: rd }, d);
  if (!g) return null;
  for (const row of g.rows) for (const c of row.cells) if (!c.keep && c.rd === rd) c.current = true;
  return g;
}

/**
 * The week and day on the face, in the current story lens: { text (for the
 * script), en, tip }, or null in the Science lens (and on Mars, whose face
 * draws its own). Uses the same reckoning as the card: the current cell's
 * row and column.
 */
export function faceWeek(cal, d, rd) {
  const lens = getLens();
  if (lens === 'science' || cal.planet === 'mars') return null;
  const g = planetGrid(cal, d, rd);
  if (!g) return null;
  let row = null;
  let col = -1;
  for (const r of g.rows) { const i = r.cells.findIndex((c) => c.current); if (i >= 0) { row = r; col = i; break; } }
  if (!row) return null;
  const quarter = g.columnGroups ? g.columnGroups[Math.floor(col / 4)]?.label : null;
  const dayName = quarter ?? g.columns[col]?.name ?? g.columns[col]?.label ?? '';
  const en = `${row.label}${dayName && !/^Year \d/.test(dayName) ? ` · ${dayName}` : dayName ? ` · ${dayName.toLowerCase()}` : ''}`;
  return { text: en.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/ +/g, ' ').trim(), en, tip: `${en}. ${g.subtitle ? `${g.subtitle}. ` : ''}${g.note}` };
}
