// The calendar card beside each planet's face: the planet's own "month" laid
// out in the days and weeks its people keep, the way the Earth calendars show
// a month grid. The Science lens shows plain counts; the Settlers and
// Indigenous lenses show each people's named days (WEEKS in planet-lens.js)
// and a glyph for what they actually notice — heat, the ground below, Deimos,
// tides, rain, light. Each provider returns a plain description (title,
// subtitle, key, column heads, rows of cells, note) that main.js draws, and
// faceWeek() gives the same reckoning for the face's centre.

import { planetary as P, astronomy as A, gregorianFromFixed, fixedFromGregorian } from '../src/index.js';
import { getLens, lensNames, WEEKS, venusAlignments, doorOfVisit, EMBRACE_NAMES } from './planet-lens.js';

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
  if (lens === 'settlers') return mercurySettlers(cal, d);
  if (lens === 'indigenous') return mercuryIndigenous(cal, d);
  // Science: one orbit of the two in a solar day, each Earth day shaded by the temperature at the reference meridian.
  const N = lensNames('mercury', lens);
  const half = P.solarDayLength('mercury') / 2;
  const days = [];
  for (let k = 1; k <= Math.ceil(half); k += 1) {
    const rd = firstNoon(d.ringStart + k - 1);
    if (rd + 0.5 >= d.ringStart + half) break;
    const temp = P.mercurySurfaceTemperature(rd + 0.5, 0);
    days.push({ label: k, rd, current: k === d.day, title: `Day ${k} · ${fmtDay(rd)} · about ${Math.round(temp)} °C at the reference meridian`, glyph: { type: 'heat', level: heatLevel(temp) } });
  }
  return {
    title: `${N.rings[d.ring - 1].en} · ${N.cycle.en} ${d.cycle}`,
    rowHead: 'Days',
    columns: Array.from({ length: 11 }, (_, i) => ({ label: String(i + 1) })),
    rows: chunk(days, 11).map((cells, i) => ({ label: `${i * 11 + 1}–${i * 11 + cells.length}`, cells })),
    key: 'Shade: how hot the ground is at the reference meridian (a fixed spot on the equator), from navy just before dawn to silver at the hottest noon.',
    note: 'On Mercury one day, sunrise to sunrise, lasts 176 Earth days: exactly two of its years. This card shows one of those two orbits, in Earth days, in rows of eleven (the ticks on the ring).',
  };
}

/**
 * Mercury (the Dawnwalkers): each day named by the pace the terminator sets.
 * The rail habitats keep to the twilight, so their speed is the terminator's:
 * about 6 km/h near aphelion, where the Sun crosses Mercury's sky fastest,
 * falling to a standstill near perihelion, where the orbital motion outruns
 * the spin and the Sun stops and backs up. The halt days are their rest and
 * festival. Rows are eight-day marches, for reading.
 */
function mercurySettlers(cal, d) {
  const N = lensNames('mercury', 'settlers');
  const W = WEEKS.mercury.settlers;
  const half = P.solarDayLength('mercury') / 2;
  const paceOf = (v) => W.paces.find(([min]) => v >= min)[1];
  // Every day of this Burn with its pace; Standstill and Backstep together make the Halt.
  const days = [];
  for (let k = 1; k <= Math.ceil(half); k += 1) {
    const rd = firstNoon(d.ringStart + k - 1);
    if (rd + 0.5 >= d.ringStart + half) break;
    const v = P.mercuryTerminatorSpeedAt(rd + 0.5);
    const pace = paceOf(v);
    days.push({ k, rd, v, pace, leg: pace === 'Standstill' || pace === 'Backstep' ? 'Halt' : pace });
  }
  // Weeks: marches of eight days, eleven to a Burn; each day keeps its pace, and each march is named for the pace it is mostly in.
  const dominant = (list) => { const c = {}; for (const x of list) c[x] = (c[x] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
  const legs = [];
  for (const day of days) {
    if (!legs.length || legs[legs.length - 1].leg !== day.leg) legs.push({ leg: day.leg, days: [] });
    legs[legs.length - 1].days.push(day);
  }
  const rows = chunk(days, 8).map((week, w) => {
    const pace = dominant(week.map((x) => x.leg));
    return {
      label: `March ${w + 1}`,
      name: `March ${w + 1}`,
      title: `March ${w + 1}: mostly ${pace}`,
      paceLabel: pace,
      cells: week.map((day, i) => {
        const camp = i === 7;
        const halt = day.leg === 'Halt';
        return {
          label: i + 1,
          rd: day.rd,
          name: `day ${i + 1}${camp ? ' (Camp)' : ''} · ${halt ? day.pace : day.leg}`,
          sub: halt ? day.pace : `${day.v.toFixed(1)}`,
          current: day.k === d.day,
          title: `March ${w + 1}, day ${i + 1}${camp ? ', Camp (rest)' : ''} · ${fmtDay(day.rd)} · ${halt ? `the Halt (${day.pace}): the habitats stop` : `${day.leg}: the terminator moving west at ${day.v.toFixed(1)} km/h`}`,
          glyph: { type: 'pace', speed: day.v },
          rest: halt,
          half: camp && !halt,
        };
      }),
    };
  });
  for (const r of rows) r.label = `${r.label.replace('March ', '')} · ${r.paceLabel}`;
  return {
    title: `${N.rings[d.ring - 1].en} · ${N.cycle.en} ${d.cycle}`,
    subtitle: 'Marches of eight days, eleven to a Burn; each named for the pace it is mostly in',
    key: 'Each row is a march (their week), labelled with the pace it is mostly in. Bar and number: how fast the habitats roll west that day, in km/h (the bar points left when the sunset line slips back east). Light shading: Camp, the weekly rest day. Dark shading: the Halt, when the habitats stop.',
    rowHead: 'March',
    columns: [...Array.from({ length: 7 }, (_, i) => ({ label: String(i + 1) })), { label: 'Camp', name: 'Camp', sub: 'rest' }],
    rows,
    note: `The Dawnwalkers’ towns run on rails and keep to the twilight line between day and night (the terminator), so they travel exactly as fast as it moves, and that speed changes through Mercury’s year. When Mercury is farthest from the Sun the line moves fastest (Hurry, 5.5 km/h and up); then Press, Cruise and Ease. When Mercury is closest to the Sun, its trip around the Sun almost keeps pace with its spin, so the Sun stands still in the sky or even slips backwards: the towns stop (the Halt: Standstill, Backstep). Their week is a march of eight days, the eighth, Camp, a day of rest. The Halt is their long rest and their festival, Hot Noon. This Burn: ${legs.map((l) => `${l.leg} ${l.days.length}`).join(', ')} days.`,
  };
}

// ---------------------------------------------------------------------------
// Venus: the station's drift-days through the year.

function venus(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return venusSettlers(cal, d);
  if (lens === 'indigenous') return venusIndigenous(cal, d);
  // Science: the station cycles of the Venus year, each about four Earth days.
  const span = d.yearEnd - d.yearStart;
  const count = Math.round(span / d.habitat);
  const nextAlign = P.earthFromVenus(d.yearStart).nextConjunction;
  const cells = [];
  for (let c = 1; c <= count; c += 1) {
    const start = d.yearStart + (c - 1) * d.habitat;
    const ground = P.localSolarTime('venus', start + d.habitat / 2);
    const lit = ground >= 6 && ground < 18;
    const align = nextAlign >= start && nextAlign < start + d.habitat;
    cells.push({
      label: c,
      rd: firstNoon(start),
      current: c === d.cycle,
      title: `Station cycle ${c} · from ${fmtDay(Math.floor(start))} · ${lit ? 'the ground below in daylight' : 'the ground below in night, glowing dull red'}${align ? ' · Earth and Venus line up' : ''}`,
      glyph: { type: 'ground', lit, mark: align },
    });
  }
  return {
    title: `Station cycles · Year ${d.year}`,
    rowHead: '',
    columns: Array.from({ length: 10 }, (_, i) => ({ label: String(i + 1) })),
    rows: chunk(cells, 10).map((cs, i) => ({ label: `${i * 10 + 1}`, cells: cs })),
    key: 'Disc: the ground far below, full when it is in daylight, hollow in its night. ◆ Earth and Venus line up.',
    note: `The winds at the top of Venus’s clouds blow right round the planet in about four Earth days, much faster than the planet turns. A floating station riding them sees a sunrise every ${(d.habitat * 24).toFixed(0)} hours or so. This card shows the ${count} station cycles of Venus year ${d.year}.`,
  };
}

// ---------------------------------------------------------------------------
// Mars: the month in five-sol weeks.

function mars(cal, d) {
  const lens = getLens();
  if (lens === 'indigenous') return marsIndigenous(cal, d);
  if (lens === 'settlers') return marsSettlers(cal, d);
  // Science: the month (a 30° slice of the orbit) in plain five-sol weeks, with Deimos at midnight each sol.
  const month = cal.months(d.year)[d.month - 1];
  const cells = [];
  for (let sol = 1; sol <= month.sols; sol += 1) {
    const msd = month.startSol + sol - 1;
    const a = P.deimosAspect(msd);
    cells.push({
      label: sol,
      rd: firstNoon(P.momentFromMarsSolDate(msd)),
      current: sol === d.sol,
      title: `Sol ${sol} · Deimos at midnight over Jezero Crater: ${a.aspect === 'down' ? 'below the horizon' : `${a.altitude.toFixed(0)}° above the horizon, ${a.aspect}`}`,
      glyph: { type: 'deimos', altitude: a.altitude, climbing: a.climbing, down: a.aspect === 'down' },
    });
  }
  return {
    title: `Month ${d.month} · Year ${d.year}`,
    subtitle: 'Five-sol weeks',
    key: 'Arc: the sky over Jezero Crater at midnight, east on the left. ● Deimos is up · ○ Deimos has set.',
    rowHead: 'Week',
    columns: Array.from({ length: 5 }, (_, i) => ({ label: `Sol ${i + 1}` })),
    rows: chunk(cells, 5).map((cs, i) => ({ label: `Week ${i + 1}`, cells: cs })),
    note: 'A sol is a Mars day, 24 hours 40 minutes. Each row is five sols, and the bars in the date stamp count them. Each sol shows where the small moon Deimos is at midnight over Jezero Crater (where the Perseverance rover landed). Deimos comes back to the same spot in the sky every 5.3 sols, so it slips a little each week against a five-sol count. Deimos positions come from its average orbit.',
  };
}

/**
 * Mars (the Gatekeepers): the current climate station, in Deimos weeks that
 * run through the whole year (so a week can straddle two stations), with the
 * Gate Days — the three or four sols after the last full week — outside the
 * weeks. Each sol carries two names, like a Hindu civil day and its tithi: its
 * place in the civil Deimos week, and its Deimos sky-name, the fifth of Deimos's own 5.3-sol
 * cycle in force at midnight (so now and then one repeats). ◆ marks Twin Lamps,
 * nights with both moons up at midnight.
 */
const TRUE_DEIMOS = ['Rise', 'High', 'Set', 'Dark', 'Watch'];
function marsSettlers(cal, d) {
  const W = WEEKS.mars.settlers;
  const st = P.marsStationOf(cal.lastRd + 0.5);
  const l0 = st.station.ls;
  const l1 = P.MARS_STATIONS[st.index]?.ls ?? 360;
  const yearStart = cal.months(d.year)[0].startSol;
  const yearSols = cal.months(d.year + 1)[0].startSol - yearStart;
  // Every sol of the station, with its civil week (or Gate Day), Deimos at midnight and its sky-name (from the modelled position).
  const sols = [];
  let prevFifth = P.deimosAspect(st.startSol - 1).fifth;
  for (let s = 1; s <= st.sols; s += 1) {
    const msd = st.startSol + s - 1;
    const y = msd - yearStart + 1;
    const wk = P.marsYearWeek(y, yearSols);
    const a = P.deimosAspect(msd);
    const repeat = a.fifth === prevFifth;
    const skip = !repeat && a.fifth !== (prevFifth + 1) % 5;
    prevFifth = a.fifth;
    sols.push({ s, msd, y, wk, a, repeat, skip });
  }
  const now = sols.find((x) => x.s === st.sol);
  // The Settling Feast, a movable feast like Easter: the first Watchsol of the Settling with Deimos high at midnight.
  const feast = P.settlingFeast(d.year); // shared with the holiday table (src/planetary/feasts.js)
  const groups = [];
  for (const x of sols) {
    const key = x.wk.gate ? 'gate' : x.wk.week;
    if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, items: [] });
    groups[groups.length - 1].items.push(x);
  }
  const at = groups.findIndex((g) => g.items.includes(now));
  const shown = groups.slice(Math.max(0, Math.min(at - 4, groups.length - 10)), Math.max(0, Math.min(at - 4, groups.length - 10)) + 10);
  const rows = shown.map((g) => {
    const cells = Array(5).fill(null);
    for (const x of g.items) {
      const col = x.wk.gate ? x.wk.gate - 1 : x.wk.day - 1;
      const trueName = TRUE_DEIMOS[x.a.fifth];
      const named = x.wk.gate ? `Gate Day ${x.wk.gate} of ${x.wk.gates}` : W.days[col];
      cells[col] = {
        label: x.s,
        rd: firstNoon(P.momentFromMarsSolDate(x.msd)),
        name: x.wk.gate ? `Gate Day ${x.wk.gate}` : `${named} (sky-name ${trueName})`,
        sub: `${trueName}${x.repeat ? ' ²' : ''}`,
        current: x.s === st.sol,
        title: `${st.station.name}, sol ${x.s} · ${named} · Deimos sky-name (modelled, approximate): ${trueName}${x.repeat ? ' again (repeated)' : x.skip ? ' (one skipped before it)' : ''} · Deimos at midnight ${x.a.aspect === 'down' ? 'below the horizon' : `${x.a.altitude.toFixed(0)}° up`}${x.a.twinLamps ? ' · Twin Lamps: both moons up at midnight' : ''}${!x.wk.gate && col === 4 ? ' · rest' : ''}`,
        glyph: { type: 'deimos', altitude: x.a.altitude, climbing: x.a.climbing, down: x.a.aspect === 'down', twin: x.a.twinLamps },
        rest: Boolean(x.wk.gate) || col === 4,
        feast: feast?.msd === x.msd,
      };
      if (feast?.msd === x.msd) cells[col].title = `The Settling Feast: the first Watchsol of the Settling with Deimos high at midnight · ${cells[col].title}`;
    }
    return { label: g.key === 'gate' ? 'Gate Days' : `Week ${g.key}`, name: g.key === 'gate' ? 'Gate Days' : `Deimos week ${g.key}`, cells };
  });
  const gateNote = now.wk.gate ? ` Today is Gate Day ${now.wk.gate} of ${now.wk.gates}: outside the weeks.` : '';
  return {
    title: `${st.station.name} · Year ${d.year}`,
    subtitle: `Station ${st.index} of 6 · Lₛ ${l0}°–${l1}° · ${st.sols} sols: ${st.station.note}.${gateNote}${feast ? ` The Settling Feast this year: ${fmtDay(firstNoon(feast.start))}.` : ' No Settling Feast this year: Deimos is not high at midnight on any Watchsol of the Settling.'}`,
    key: 'Rows: the Deimos weeks of the year (a week can run across two stations). Small word: Deimos’s sky-name, from its modelled position at midnight (² when it repeats). Arc: Deimos at midnight; ◆ Twin Lamps, both moons up. Shaded: Watchsol, the rest day, and the Gate Days. Outlined in silver: the Settling Feast.',
    rowHead: 'Week',
    columns: W.days.map((n, i) => ({ label: n.replace(/sol$/, ''), name: n, sub: `sol ${i + 1}` })),
    rows,
    note: `The Gatekeepers split their year into six stations by the weather, not into equal months. They count sols (Mars days) in Deimos weeks of five, running on through the whole year: ${Math.floor(yearSols / 5)} weeks, then ${yearSols % 5 || 5} Gate Days that belong to no week, a pause before the New Year, like the five extra days at the end of the ancient Egyptian year or the Maya Wayeb. Each sol has two names, as each day does in the Hindu calendar: its place in the civil week, which is a fixed count of five, and its Deimos sky-name, which follows where Deimos is at midnight over Jezero in our model (Deimos’s mean orbit, so approximate to a few degrees). Deimos’s cycle is a little longer than five sols, so about one sol in sixteen repeats the sky-name before it. On Twin Lamps nights both moons, Phobos and Deimos, are up at midnight. Their great feast, the Settling Feast, moves like Easter: it is the first Watchsol of the Settling on which Deimos is high at midnight.`,
  };
}

// ---------------------------------------------------------------------------
// Jupiter: Ganymede weeks around the date.

const GANYMEDE = 7.15455296;
const EUROPA = 3.551181041;
function jupiter(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return cloudDivers(cal, d);
  if (lens === 'indigenous') return floaters(cal, d);
  return jupiterMoons(cal, d, 'science');
}
/** Jupiter's Science card (Ganymede orbits), or the Tideborn's slow pulls (lens 'indigenous', on Europa's tab). */
function jupiterMoons(cal, d, lens) {
  const W = WEEKS.europa.indigenous;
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
      const moons = P.galileanMoons(rd + 0.5).moons;
      const dark = moons.filter((m) => m.behind && Math.abs(m.x) < 1).map((m) => m.name);
      cells.push({ label: k + 1, rd, current: false, title: `${fmtDay(rd)}${dark.length ? ` · in Jupiter’s shadow at noon U.T.: ${dark.join(', ')}` : ''}`, glyph: { type: 'moons', count: dark.length } });
    }
    rows.push({ label: String(w), cells });
  }
  const tide = lens === 'indigenous';
  return {
    title: `${tide ? 'Slow pulls' : 'Ganymede orbits'} · Jovian Year ${d.year}`,
    subtitle: tide ? 'Two squeezes to each slow pull, as the Tideborn feel them' : '',
    key: tide ? 'Wave: the height of the ocean tide. Each Tideborn day is a quarter of Europa’s 3.55-day squeeze, about 21 hours: High, Drain, Low, Fill.' : 'Dots: moons hidden in Jupiter’s shadow at noon U.T.',
    rowHead: tide ? 'Pull' : 'Week',
    columns: tide ? W.days.map((n, i) => ({ label: n, name: n, sub: `${i + 1}` })) : Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: tide
      ? 'The Tideborn live in the dark ocean under Europa’s ice. As Europa goes round Jupiter on its slightly stretched orbit, Jupiter squeezes it every 3.55 days, raising and lowering their ocean: High, Drain, Low, Fill. Europa goes round exactly twice for each trip of Ganymede, so two squeezes make one “slow pull”, their week. Their music keeps this beat.'
      : 'Each row is one orbit of Ganymede, Jupiter’s biggest moon (7.15 Earth days), counted from the start of the Jovian year; the cells are Earth days. A Jupiter day is under ten hours, too short to count. Dots: moons hidden in Jupiter’s shadow.',
  };
}

// ---------------------------------------------------------------------------
// Saturn: Titan's long days; for the Slow Ones, the year itself.

const TITAN = 15.945421;
function saturn(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return ringStations(cal, d);
  if (lens === 'indigenous') return hexagonRiders(cal, d);
  return saturnTitan(cal, d, 'science');
}
/** Saturn's Science card (Titan days), or the Slow Ones' rains (lens 'indigenous', on Titan's tab). */
function saturnTitan(cal, d, lens) {
  const W = WEEKS.titan.indigenous;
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
      // The moment of the Rain, from where the Sun stands and which way it moves: the rain follows it between the poles.
      const near = (yy) => Math.abs(P.sunFromPlanet('saturn', fixedFromGregorian({ year: yy, month: 7, day: 1 })).declination);
      const a = Math.abs(sun.declination);
      const trend = near(y + 1) - near(y - 1);
      const moment = a >= 22 && Math.abs(trend) < 2 ? 'Brimming' : trend >= 0 ? (a < 6 ? 'Gathering' : a < 16 ? 'Falling' : 'Pooling') : (a >= 16 ? 'Settling' : a >= 6 ? 'Drying' : 'Waiting');
      row.cells.push({ label: y, rd, name: moment, sub: moment, current: y === sel.year, title: `${y}: ${moment} · the rain over the ${sun.declination >= 0 ? 'northern' : 'southern'} lakes; the Sun ${a.toFixed(0)}° ${sun.declination >= 0 ? 'north' : 'south'}, ${trend >= 0 ? 'climbing' : 'sinking'}`, glyph: { type: 'dec', dec: sun.declination, max: 27 } });
    }
    return {
      title: `Saturn Year ${d.year} · Rains ${(d.year - 1) * 4 + 1}–${(d.year - 1) * 4 + 4}`,
      subtitle: 'A Saturn year as the Slow Ones live it: four Rains, an Earth year a moment of each',
      key: 'Bar: where the rain falls — up for the northern lakes, down for the southern. Each year is named for the moment of its Rain, from where the Sun stands and which way it is moving.',
      rowHead: 'Rain',
      columns: Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1) })),
      rows,
      note: 'The Slow Ones live so slowly that one of Saturn’s 7.4-year seasons feels to them the way a season feels to us, and one Earth year passes like a moment. Methane rain moves between Titan’s poles with the seasons, filling the lakes on one side, then the other. Each of their Rains is a Saturn season, and each Earth year in it is named for its moment: Gathering as the Sun leaves the equator, Falling, Pooling, Brimming when the Sun is furthest north or south, then Settling, Drying and Waiting as it returns.',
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
      cells.push({ label: k, rd, current: false, title: `Titan cycle ${c}, day ${k} · ${fmtDay(rd)}`, glyph: { type: 'phase', phase } });
    }
    rows.push({ label: String(c), cells });
  }
  return {
    title: `Titan days · Saturn Year ${d.year} (${d.season})`,
    key: 'Dial: how far Titan is through its 16-day orbit, which is also its day.',
    rowHead: 'Cycle',
    columns: Array.from({ length: 16 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: 'Titan, Saturn’s biggest moon, always keeps the same face toward Saturn, the way our Moon does toward Earth. So one Titan day, sunrise to sunrise, lasts as long as one trip around Saturn: 15.95 Earth days. Each row is a Titan day; the cells are Earth days.',
  };
}

// ---------------------------------------------------------------------------
// Uranus: the Earth years of the current panel.

function uranus(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return driftholds(cal, d);
  if (lens === 'indigenous') return stormSingers(cal, d);
  // Science: the Earth years of this panel, each with where the Sun stands over Uranus.
  const N = lensNames('uranus', lens);
  const g0 = gregorianFromFixed(Math.floor(d.panelStart)).year;
  const end = d.yearStart + ((d.yearEnd - d.yearStart) * d.panel) / 4;
  const g1 = gregorianFromFixed(Math.floor(end)).year;
  const sel = gregorianFromFixed(cal.lastRd);
  const cells = [];
  for (let y = g0; y <= g1; y += 1) {
    const rd = fixedFromGregorian({ year: y, month: sel.month, day: Math.min(sel.day, 28) });
    const dec = P.sunFromPlanet('uranus', fixedFromGregorian({ year: y, month: 7, day: 1 })).declination;
    cells.push({ label: y, rd, current: y === sel.year, title: `${y}: the Sun ${Math.abs(dec).toFixed(0)}° ${dec >= 0 ? 'north' : 'south'} of Uranus’s equator`, glyph: { type: 'dec', dec } });
  }
  return {
    title: `${N.panels[d.panel - 1].en} · ${N.year.en} ${d.year}`,
    rowHead: '',
    columns: Array.from({ length: 6 }, () => ({ label: '' })),
    rows: chunk(cells, 6).map((cs) => ({ label: '', cells: cs })),
    key: 'Bar: how far north (up) or south the Sun stands over Uranus that year.',
    note: `Uranus takes 84 Earth years to go round the Sun, so each of its four seasons (the panels) lasts about 21 Earth years. These are the Earth years of this panel. Day to day, the stations count Uranus’s own days of 17.2 hours: today is day ${d.habitatDay.toLocaleString('en-US')} of the panel.`,
  };
}

// ---------------------------------------------------------------------------
// Neptune: Triton's backward weeks around the date.

const TRITON = 5.876854;
function neptune(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return windriders(cal, d);
  if (lens === 'indigenous') return darkSpotFolk(cal, d);
  // Science: Triton's orbits around the current one, in Earth days.
  const rows = [];
  for (let c = d.tritonCycle - 4; c <= d.tritonCycle + 4; c += 1) {
    if (c < 1) continue;
    const start = d.yearStart + (c - 1) * TRITON;
    const cells = [];
    for (let rd = firstNoon(start); rd + 0.5 < start + TRITON; rd += 1) {
      const k = cells.length + 1;
      cells.push({ label: k, rd, current: false, title: `Triton cycle ${c}, day ${k} · ${fmtDay(rd)}`, glyph: { type: 'orbit', phase: (rd + 0.5 - start) / TRITON, retrograde: true } });
    }
    rows.push({ label: String(c), cells });
  }
  return {
    title: `Triton cycles · Neptune Year ${d.year}`,
    rowHead: 'Cycle',
    columns: Array.from({ length: 6 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    key: 'Dial: Triton on its orbit, moving clockwise, because it goes round Neptune backwards.',
    note: 'Triton, Neptune’s big moon, goes round it every 5.88 Earth days, in the opposite direction to Neptune’s spin. Each row is one of those orbits; the cells are Earth days.',
  };
}

// ---------------------------------------------------------------------------
// The settlers' working calendars. People keep a day of about 24 hours (their
// bodies need it; Mars's sol is close enough to use as it is), take the week
// and the month from something they can see where they live, and absorb the
// remainder as the Hindu lunar calendars do: a week that does not divide into
// whole days now and then has one day fewer (or more), and the cell for the
// skipped day stays empty. Rest days are shaded.

/** Earth days (sleeps) whose noon falls in [start, start + length), placed in n columns by how far through the span they fall. */
function sleepsIn(start, length, n, label) {
  const cells = Array(n).fill(null);
  for (let rd = firstNoon(start); rd + 0.5 < start + length; rd += 1) {
    const col = Math.min(n - 1, Math.floor(((rd + 0.5 - start) / length) * n));
    if (!cells[col]) cells[col] = { ...label(rd, col), rd };
  }
  return cells;
}

/**
 * Venus (the Cloudborne): the month is a Door — the fifth of the orbit
 * between two of the five points where Earth passes (the pentagram), about
 * 45 days, numbered by the order of Earth's coming visits. The week is a
 * drift-day of about four sleeps; a door holds 11 or 12 of them.
 */
/**
 * The door of Venus's orbit containing moment t: the five arcs between the
 * points where Earth passes (the pentagram), numbered I–V in the order Earth
 * visits them (Door I that of March 2025; doorOfVisit). Venus therefore
 * passes them through its year in the pentagram's order. Shared by the
 * Cloudborne (Doors) and the Veil (Embraces).
 */
function venusDoorAt(t) {
  const doors = venusAlignments(t).map((ta) => ({ visit: ta, ls: P.sunFromPlanet('venus', ta).ls, door: doorOfVisit(ta) })).sort((a, b) => a.ls - b.ls);
  const soonest = doors.reduce((a, b) => (b.visit < a.visit ? b : a));
  const ls = P.sunFromPlanet('venus', t).ls;
  const k = doors.findIndex((p, i) => { const next = doors[(i + 1) % 5].ls; return next > p.ls ? ls >= p.ls && ls < next : ls >= p.ls || ls < next; });
  const orbit = P.PERIODS.venus.orbit;
  const start = P.nextSeason('venus', doors[k].ls, t - 60, orbit);
  const end = P.nextSeason('venus', doors[(k + 1) % 5].ls, start + 1, orbit);
  return { doors, door: doors[k], soonest, start, end };
}

function venusSettlers(cal, d) {
  const t = cal.lastRd + 0.5;
  const { doors, door, soonest, start, end } = venusDoorAt(t);
  void doors;
  const when = (x) => P.fmtUT(x).replace(/^\d+ /, '').replace(/,.*$/, '');
  const cols = ['First light', 'Second light', 'First dark', 'Rest dark'];
  // Drift-days (station cycles from the start of the Venus year) whose middle falls in this door.
  const rows = [];
  // The Feast of the Door, a movable feast: the first drift-day to begin after Earth's closest pass, if a pass falls in this door.
  const pass = [soonest.visit - 583.924, soonest.visit].find((ta) => ta >= start - d.habitat && ta < end);
  let feastAt = null;
  const c0 = Math.ceil((start - d.yearStart) / d.habitat - 0.5) + 1;
  for (let c = c0, n = 1; d.yearStart + (c - 0.5) * d.habitat < end; c += 1, n += 1) {
    const s0 = d.yearStart + (c - 1) * d.habitat;
    const feast = pass != null && feastAt == null && s0 >= pass;
    if (feast) feastAt = s0;
    const ground = P.localSolarTime('venus', s0 + d.habitat / 2);
    const lit = ground >= 6 && ground < 18;
    const cells = sleepsIn(s0, d.habitat, 4, (rd, col) => ({
      label: col + 1,
      title: `Door ${door.door}, drift-day ${n}, ${cols[col].toLowerCase()} sleep · ${fmtDay(rd)} · ${col < 2 ? 'the station in sunlight' : 'the station in the dark'}; the ground below ${lit ? 'in daylight' : 'in night, glowing dull red'}`,
      glyph: { type: 'ground', lit: col < 2 },
      rest: col === 3,
      ...(feast && col === 0 ? { feast: true, title: `The Feast of the Door: the first drift-day after Earth’s closest pass (${fmtDay(Math.floor(pass))}) · ${fmtDay(rd)}` } : {}),
    }));
    rows.push({ label: `Drift day ${n}`, title: `Drift-day ${n} of Door ${door.door}: one trip round Venus on the 4-day winds`, cells });
  }
  return {
    title: `Door ${door.door} · Year ${d.year}`,
    facePrefix: `Door ${door.door}`,
    subtitle: `A month of the orbit, ${Math.round(end - start)} days, between the doors where Earth passes; Earth’s next visit at this door: ${when(door.visit)}${feastAt ? ` · the Feast of the Door: ${fmtDay(firstNoon(feastAt))}` : ''}`,
    key: `${rows.length} drift-days, each a week of about four sleeps. Disc: the station in sunlight (full) or in the dark (hollow). Shaded: the rest sleep. An empty cell is a sleep the drift-day was too short to hold. Outlined in silver: the Feast of the Door.`,
    rowHead: 'Drift day',
    columns: cols.map((c) => ({ label: c, name: c })),
    rows,
    note: `Every 584 days Earth passes closest to Venus, and it always happens at one of five points around Venus’s orbit; joined up over eight years, the five points draw a five-pointed star. The Cloudborne’s months are the five Doors, the stretches of orbit between those points, each about 45 days long. Their week is a drift-day: one trip round the planet on the four-day winds, with about two sleeps in sunlight and two in the dark; they work three sleeps and rest the fourth. The Doors are numbered in the order Earth visits them (Door I in March 2025, Door II in October 2026, and so on, back to Door I in 2033), so as Venus goes round its year it reaches them in a star pattern, not in number order. The next visit is at Door ${soonest.door} (${when(soonest.visit)}). Their great feast, the Feast of the Door, falls on the first drift-day after Earth’s closest pass, so, like Easter, its date has to be worked out each time.`,
  };
}

/** Jupiter (Callisto): Ganymede weeks, seven to a great month of three Callisto days. */
const CALLISTO = 16.6890184;
function jupiterSettlers(cal, d) {
  const W = WEEKS.callisto.settlers;
  const week = Math.floor((cal.lastRd + 0.5 - d.yearStart) / GANYMEDE) + 1;
  const great = Math.floor((week - 1) / 7) + 1;
  const rows = [];
  for (let w = (great - 1) * 7 + 1; w <= great * 7; w += 1) {
    const start = d.yearStart + (w - 1) * GANYMEDE;
    const cells = [];
    for (let rd = firstNoon(start); rd + 0.5 < start + GANYMEDE; rd += 1) {
      const k = cells.length;
      // Callisto's day at the Jupiter-facing hemisphere: noon when Callisto is behind Jupiter (θ near 0), midnight when it is between Jupiter and the Sun.
      // θ is measured from the Earth direction, within about 11° of the Sun's as seen from Jupiter: close enough for day and night.
      const cal4 = P.galileanMoons(rd + 0.5).moons.find((m) => m.id === 'callisto');
      const lit = Math.cos((cal4.theta * Math.PI) / 180) > 0;
      cells.push({ label: k + 1, rd, title: `${W.days[k]} · ${fmtDay(rd)} · ${lit ? 'Callisto daylight' : 'Callisto night'} at the Jupiter-facing settlements${k === 6 || k === 7 ? ' · rest' : ''}`, glyph: { type: 'ground', lit }, rest: k >= 6 });
    }
    rows.push({ label: `Week ${w}`, cells });
  }
  return {
    title: `Great month ${great} · Jovian Year ${d.year}`,
    facePrefix: `Great month ${great}`,
    subtitle: 'Seven Ganymede weeks, three Callisto days: the great month of about 50 days',
    key: 'Disc: daylight (full) or night (hollow) at the settlements on Callisto’s Jupiter-facing side. Shaded: Restday (and Leapday).',
    rowHead: 'Week',
    columns: W.days.map((n, i) => ({ label: n.replace(/day$/, ''), name: n, sub: `${i + 1}`, title: `${n}${i === 7 ? ': when the week runs to eight' : ''}` })),
    rows,
    note: 'Callisto always keeps the same face toward Jupiter, so one Callisto day lasts as long as one trip around Jupiter: 16.7 Earth days, about eight days of light and eight of night. Their week is one orbit of Ganymede, 7.15 Earth days. By a lucky near-match, three Callisto days (50.07 Earth days) are almost exactly seven Ganymede weeks (50.08), so the Callistans’ “great month” keeps both in step. They work six days and rest on Restday; Leapday, when the 7.15-day week stretches to eight days, is a holiday.',
  };
}

/**
 * Saturn (Titan): each long day in four haze weeks of four days, the last a
 * rest day. Long days are counted in the settlers' reckoned year (674, or 675
 * in a leap year: four in seven), the 675th the Lantern Day.
 */
function saturnSettlers(cal, d) {
  const W = WEEKS.titan.settlers;
  const r = P.titanReckoning(cal.lastRd + 0.5);
  const rows = [];
  const dayLabel = (yr, ld) => (ld === 675 ? 'the Lantern Day' : `long day ${ld}`);
  for (let k = 0; k < 2; k += 1) {
    const start = r.start + k * TITAN;
    const nxt = k === 0 ? r : P.titanReckoning(start + TITAN / 2);
    for (let q = 0; q < 4; q += 1) {
      const qs = start + (q * TITAN) / 4;
      const cells = sleepsIn(qs, TITAN / 4, 4, (rd, col) => ({
        label: col + 1,
        title: `${W.quarters[q]} week of ${dayLabel(nxt.year, nxt.longDay)}${nxt.longDay === 1 && k ? ` of Year ${nxt.year}` : ''}, day ${col + 1}${col === 3 ? ' · rest' : ''}${nxt.lantern ? ' · the Lantern Day: a holiday' : ''} · ${fmtDay(rd)}`,
        glyph: { type: 'haze', q },
        rest: col === 3 || nxt.lantern,
      }));
      const tag = k === 0 ? '' : nxt.lantern ? ' (Lantern)' : ` (${nxt.longDay})`;
      rows.push({ label: `${W.quarters[q]}${tag}`, title: `The ${W.quarters[q]} week of ${dayLabel(nxt.year, nxt.longDay)}`, cells });
    }
  }
  const which = r.lantern ? 'The Lantern Day' : `Long day ${r.longDay}`;
  return {
    title: `${which} · Saturn Year ${r.year}`,
    facePrefix: which,
    subtitle: `A month of one Titan day: four haze weeks of four days · Year ${r.year} is a ${r.leap ? 'leap year of 675 long days, ending in the Lantern Day' : 'common year of 674 long days'}`,
    key: 'Shaded: the rest day at the end of each week (and all of the Lantern Day). An empty cell: a week the long day was too short to fill (a Titan day is 15.95 Earth days, so now and then a week has only three).',
    rowHead: 'Week',
    columns: ['First', 'Second', 'Third', 'Rest'].map((c) => ({ label: c, name: c })),
    rows,
    note: 'Titan always keeps the same face toward Saturn, so its day lasts one 16-day trip around Saturn. The settlers make each of these long days a month, and split it by the changing light under Titan’s orange haze into four weeks, Glimmer, Amber, Rust and Murk, each with three working days and a rest. A Saturn year is 674.57 long days, not a whole number. Just as our calendar adds a leap day every four years (and the Hebrew calendar adds a leap month seven times in nineteen years), the settlers add a 675th long day, the Lantern Day, in four years out of every seven. It is a whole Titan day of holiday, and it keeps their calendar in step with Saturn’s seasons.',
  };
}

/** Uranus (Titania): Titania weeks of about nine sleeps; months of the Titania–Oberon meeting. */
const TITANIA = 8.706234;
const OBERON = 13.463234;
const MEETING = 1 / (1 / TITANIA - 1 / OBERON); // ≈ 24.64 days
function uranusSettlers(cal, d) {
  const t = cal.lastRd + 0.5;
  const week = Math.floor((t - d.panelStart) / TITANIA) + 1;
  const names = ['Rise', 'Haul', 'Rig', 'Mend', 'Tend', 'Drill', 'Ship', 'Rest', 'Hearth'];
  const rows = [];
  for (let w = week - 2; w <= week + 3; w += 1) {
    if (w < 1) continue;
    const start = d.panelStart + (w - 1) * TITANIA;
    const cells = sleepsIn(start, TITANIA, 9, (rd, col) => {
      const x = rd + 0.5 - d.panelStart;
      const meeting = Math.floor(x / MEETING) !== Math.floor((x - 1) / MEETING); // a meeting fell in the day before this noon
      return { label: col + 1, title: `${names[col]} · Titania week ${w} · ${fmtDay(rd)}${col >= 7 ? ' · rest' : ''}${meeting ? ' · a Meeting begins: Titania passes Oberon' : ''}`, glyph: meeting ? { type: 'meeting' } : null, rest: col >= 7 };
    });
    rows.push({ label: `Week ${w}`, cells });
  }
  const meetingNo = Math.floor((t - d.panelStart) / MEETING) + 1;
  return {
    title: `Meeting ${meetingNo} · ${lensNames('titania', 'settlers').panels[d.panel - 1].en}`,
    facePrefix: `Meeting ${meetingNo}`,
    subtitle: 'Titania weeks of nine sleeps; months from one meeting of Titania and Oberon to the next',
    key: 'Shaded: Rest and Hearth, the two rest days. ◆ a Meeting, the start of a month. An empty cell: a week one sleep short (Titania’s orbit is 8.7 days).',
    rowHead: 'Week',
    columns: names.map((n, i) => ({ label: n, name: n, sub: `${i + 1}` })),
    rows,
    note: 'The Generations live on Titania, a moon of Uranus that goes round it every 8.7 Earth days. That orbit is their week: nine sleeps, with Rest and Hearth off (about one week in three has only eight sleeps). Their month runs from one meeting of Titania and Oberon (when Titania overtakes the next moon out) to the next, every 24.6 days. Weeks and meetings are counted from the start of the panel, using average orbit times.',
  };
}

/**
 * The Archivists' long count, Maya-fashion: shelf . volume . quintet . week .
 * day — three volumes (Neptune years) to a shelf, the quintets of the volume,
 * five Triton weeks to a quintet, six sleeps to a week.
 */
export function archivistLongCount(d) {
  const shelf = Math.ceil(d.year / 3);
  const volume = ((d.year - 1) % 3) + 1;
  const { quintet, week } = P.tritonQuintet(d.tritonCycle);
  const day = Math.min(d.stationDay, 6);
  return { shelf, volume, quintet, week, day, text: `${shelf}.${volume}.${quintet}.${week}.${day}` };
}

/** Neptune (Triton): backward weeks of six sleeps, five to a quintet. */
function neptuneSettlers(cal, d) {
  const W = WEEKS.triton.settlers;
  const { quintet } = P.tritonQuintet(d.tritonCycle);
  const rows = [];
  for (let c = (quintet - 1) * 5 + 1; c <= quintet * 5; c += 1) {
    const start = d.yearStart + (c - 1) * TRITON;
    const cells = sleepsIn(start, TRITON, 6, (rd, col) => ({
      label: 6 - col,
      title: `${W.days[col]} · ${6 - col} to the feast · Triton week ${c} · ${fmtDay(rd)}${col === 5 ? ' · the feast: rest' : ''}`,
      glyph: { type: 'orbit', phase: (rd + 0.5 - start) / TRITON, retrograde: true },
      rest: col === 5,
    }));
    rows.push({ label: `Week ${c}`, cells });
  }
  const lc = archivistLongCount(d);
  return {
    title: `Quintet ${quintet} · Volume ${d.year}`,
    facePrefix: `Quintet ${quintet}`,
    subtitle: `Backward weeks of six sleeps, five to a quintet of about 29 days · long count ${lc.text}`,
    key: 'Dial: Triton on its backward orbit. Shaded: the Feast, the day of rest. An empty cell: a week one sleep short (a Triton day is 5.88 Earth days).',
    rowHead: 'Week',
    columns: W.days.map((n, i) => ({ label: n, name: n, sub: `${6 - i}` })),
    rows,
    note: `Triton keeps the same face toward Neptune, so its day lasts one 5.88-day trip around Neptune, and it goes round backwards. That is the Archivists’ week, and they count it down, from Ledger to the Feast, their rest day; about one week in eight is a sleep short. Five weeks make a quintet of about 29 days, close to an Earth month, handy for keeping in touch with Earth. In their records a date is written as a long count, the way the Maya wrote theirs, biggest unit first: shelf.volume.quintet.week.day. A volume is one Neptune year of 164.8 Earth years, and a shelf is three volumes. Today is ${lc.text}: shelf ${lc.shelf}, volume ${lc.volume}, quintet ${lc.quintet}, week ${lc.week}, day ${lc.day}.`,
  };
}

// ---------------------------------------------------------------------------
// The indigenous calendars. None of these peoples sees the sky the settlers
// see; each keeps time by something it senses. Their "weeks" are stretches
// in which that sense holds steady, of whatever length the planet gives,
// numbered within each stretch.

/** Rows of stretches: consecutive items sharing a state, wrapped at maxCols, each cell numbered within its stretch. */
function stretchRows(items, maxCols, cellOf, labelOf = (state, n) => `${state} · ${n}`) {
  const runs = [];
  for (const it of items) {
    if (!runs.length || runs[runs.length - 1].state !== it.state) runs.push({ state: it.state, items: [] });
    runs[runs.length - 1].items.push(it);
  }
  const rows = [];
  for (const run of runs) {
    const n = run.items.length;
    const cells = run.items.map((it, i) => cellOf(it, i, n));
    chunk(cells, maxCols).forEach((cs, j) => rows.push({ label: j === 0 ? labelOf(run.state, n) : '', name: run.state, title: `${run.state}: ${n}`, cells: cs }));
  }
  return { rows, runs };
}

/** Mercury: the Underfrost feel the heat pulse in the crater ice, weeks late and blurred, as stretches of cold, stirring, warming, glow and cooling. */
function mercuryIndigenous(cal, d) {
  const N = lensNames('mercury', 'indigenous');
  const lag = N.lag ?? 21;
  const half = P.solarDayLength('mercury') / 2;
  const base = Math.floor(d.ringStart) - 40;
  const surface = Array.from({ length: 140 }, (_, i) => P.mercurySurfaceTemperature(base + i + 0.5, 0));
  // The warmth felt in the ice: the surface temperature about three weeks before, blurred over nineteen days.
  const felt = (rd) => { const c = rd - base; let sum = 0; let n = 0; for (let j = lag - 9; j <= lag + 9; j += 1) { const i = c - j; if (i >= 0 && i < surface.length) { sum += surface[i]; n += 1; } } return sum / n; };
  const items = [];
  for (let k = 1; k <= Math.ceil(half); k += 1) {
    const rd = firstNoon(d.ringStart + k - 1);
    if (rd + 0.5 >= d.ringStart + half) break;
    const f = felt(rd);
    const trend = (felt(rd + 1) - felt(rd - 1)) / 2;
    const level = heatLevel(f);
    const state = level >= 0.62 && Math.abs(trend) < 4 ? 'Glow' : trend > 1.5 ? (level < 0.35 ? 'Stirring' : 'Warming') : trend < -1.5 ? 'Cooling' : level < 0.3 ? 'Deep cold' : 'Glow';
    items.push({ k, rd, f, level, trend, state });
  }
  // Weeks: beats of eight pulse-days, each named for the stretch of the pulse it is mostly in.
  const runs = [];
  for (const it of items) { if (!runs.length || runs[runs.length - 1].state !== it.state) runs.push({ state: it.state, items: [] }); runs[runs.length - 1].items.push(it); }
  const dominant = (list) => { const c = {}; for (const x of list) c[x] = (c[x] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
  const rows = chunk(items, 8).map((week, w) => {
    const state = dominant(week.map((x) => x.state));
    return {
      label: `${w + 1} · ${state}`,
      name: `Beat ${w + 1}`,
      title: `Beat ${w + 1}: mostly ${state}`,
      cells: week.map((it, i) => ({
        label: i + 1, rd: it.rd, name: `day ${i + 1} · ${it.state}`, sub: `${Math.round(it.f)}°`, current: it.k === d.day,
        title: `Beat ${w + 1}, pulse-day ${i + 1} · ${it.state} · ${fmtDay(it.rd)} · the warmth reaching the ice ≈ ${Math.round(it.f)} °C (${it.trend >= 0 ? 'rising' : 'falling'})`,
        glyph: { type: 'heat', level: it.level },
      })),
    };
  });
  return {
    title: `${N.rings[d.ring - 1].en} · ${N.cycle.en} ${d.cycle}`,
    subtitle: 'Beats of eight pulse-days, each named for the stretch of the pulse it is mostly in',
    key: 'Each row is a beat (their week), labelled with the part of the heat pulse it is mostly in. Shade and number: the warmth reaching the ice that day, in °C, about three weeks after the surface felt it.',
    rowHead: 'Beat',
    columns: Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: `The Underfrost live in ice at the bottom of polar craters and never see the Sun. The heat of each scorching Mercury noon soaks slowly down through the rock and reaches them weeks later, softened, as a pulse of warmth. They live by its stages, Deep cold, Stirring, Warming, Glow and Cooling, and count days in beats of eight. The warmth shown here is a story model (the surface temperature ${lag} days earlier, averaged over nineteen days), not a real calculation of heat moving through rock. This orbit: ${runs.map((r) => `${r.state} ${r.items.length}`).join(', ')} days.`,
  };
}

/**
 * Venus: the Veil keep the same divisions as the Cloudborne, in their own
 * words. Their months are the Five Embraces — the arcs of the orbit in which
 * the Visitor (Earth) comes closest — and their weeks are turns, one ride
 * round the world on the 4-day winds (the settlers' drift-days). Each turn
 * shows how near the Visitor is.
 */
function venusIndigenous(cal, d) {
  const t = cal.lastRd + 0.5;
  const { door, soonest, start, end } = venusDoorAt(t);
  const [name, gloss] = EMBRACE_NAMES[door.door];
  const nextName = EMBRACE_NAMES[soonest.door][0];
  const when = (x) => P.fmtUT(x).replace(/^\d+ /, '').replace(/,.*$/, '');
  const dist = (x) => { const e = A.heliocentricPosition('earth', x); const v = A.heliocentricPosition('venus', x); return Math.hypot(e.x - v.x, e.y - v.y, e.z - v.z); };
  // A turn is the Veil's week: one ride round the world on the winds, in four phases of about 23½ hours —
  // Open and Bask in the sunlight, Fold and Dream in the dark.
  const PHASES = [
    ['Open', 'the light returns and the colony spreads to catch it'],
    ['Bask', 'full sunlight, taken in'],
    ['Fold', 'dusk: the colony closes'],
    ['Dream', 'deep dark, at rest until the next Open'],
  ];
  const rows = [];
  const moods = [];
  const c0 = Math.ceil((start - d.yearStart) / d.habitat - 0.5) + 1;
  for (let c = c0, n = 1; d.yearStart + (c - 0.5) * d.habitat < end; c += 1, n += 1) {
    const s0 = d.yearStart + (c - 1) * d.habitat;
    const r = dist(s0 + d.habitat / 2);
    const trend = dist(s0 + d.habitat / 2 + 5) - dist(s0 + d.habitat / 2 - 5);
    moods.push(r < 0.6 ? 'near' : r > 1.5 ? 'far' : trend < 0 ? 'approaching' : 'leaving');
    const q = d.habitat / 4;
    const cells = PHASES.map(([name, what], k) => {
      const q0 = s0 + k * q;
      return {
        label: k + 1,
        rd: Math.floor(q0 + q / 2),
        name,
        current: t >= q0 && t < q0 + q,
        keep: true,
        title: `${n} ${EMBRACE_NAMES[door.door][0]}: ${name} — ${what} · from ${fmtDay(Math.floor(q0))} ${String(Math.floor((q0 % 1) * 24)).padStart(2, '0')}:00 U.T. · the Visitor ${r.toFixed(2)} AU`,
        glyph: { type: 'ground', lit: k < 2 },
      };
    });
    // Maya-fashion, each week is a word: its turn number and the Embrace's name.
    rows.push({ label: `${n} ${name} · ${r.toFixed(2)} AU`, name: `${n} ${name}`, title: `${n} ${name}: turn ${n} of ${gloss}, the Visitor ${r.toFixed(2)} AU away`, cells });
  }
  const runs = moods.filter((m, i) => m !== moods[i - 1]);
  const moodLine = runs.length === 1 ? `the Visitor ${runs[0]} throughout` : `the Visitor ${runs.join(', then ')}`;
  return {
    title: `${name}, ${gloss} · Year ${d.year}`,
    subtitle: `Embrace ${door.door}, a month of ${rows.length} turns, ${Math.round(end - start)} days: ${moodLine}. The Visitor’s next embrace here: ${when(door.visit)}`,
    key: `Each row is a turn, the Veil’s week, named the Maya way with a number and the Embrace (${rows.length > 1 ? `1 ${name} … ${rows.length} ${name}` : `1 ${name}`}), and how far away the Visitor (Earth) is that turn, in AU (1 AU is the Earth–Sun distance). Its four parts: Open and Bask in the sunlight (full disc), Fold and Dream in the dark (hollow).`,
    rowHead: 'Turn',
    columns: PHASES.map(([name], k) => ({ label: name, name, sub: k < 2 ? 'light' : 'dark' })),
    rows,
    note: `The Veil divide the year the same way as the Cloudborne, in their own words. A turn is their week: the winds carry them once round the world in about four Earth days, and they Open to the returning light, Bask, Fold at dusk and Dream through the dark. Their months are the Five Embraces, the five stretches of orbit marked by where the Visitor (Earth) comes closest: Aru the Ember, Ilo the Pearl, Sela the Hush, Vey the Spark and Nima the Drift, numbered in the order the Visitor comes, one every 584 days. The next embrace is ${nextName} (${when(soonest.visit)}). Each week has its own name, the Maya way: its number and its Embrace, from 1 ${name} to ${rows.length} ${name}. Between embraces the Visitor shrinks to a faint spark and grows bright again: the distance beside each turn shows it.`,
  };
}

/** Mars: the Deep Brine live by the planet's breath — the air thickening and thinning — in stretches of the year, ten sols to a cell. */
function marsIndigenous(cal, d) {
  // The Deep Brine's month is the breath; their week the front, a swell of passing weather (2–7 sols), or in the
  // calm half of the year a ten-sol; their day the sol, felt as the air tide's four phases.
  const t = cal.lastRd + 0.5;
  const br = P.marsBreathOf(t);
  const first = br.startSol;
  const last = br.startSol + br.sols;
  const tide = P.marsTidePhase(t);
  const SOL_NAMES = ['Swell', 'Crest', 'Ebb']; // and Still, the last sol of a front
  // The calm's ten sols follow the brine through the pores: filling, overflowing, draining, settling, resting.
  const CALM = [
    ['Seep', 'brine creeping in through the pores'], ['Bead', 'it gathers into drops'], ['Gather', 'the drops join'],
    ['Pool', 'a pocket fills'], ['Brim', 'full to the edge'], ['Spill', 'it overflows into the next pocket'],
    ['Sink', 'it drains deeper'], ['Settle', 'the silt drops out'], ['Salt', 'crystals form as it thins'], ['Still', 'rest'],
  ];
  const weeks = [];
  let fronts = 0;
  let tens = 0;
  for (const f of P.marsFronts(first, last)) {
    const s0 = Math.max(first, f.start);
    const s1 = Math.min(last, f.start + f.sols);
    if (f.calm) {
      for (let a = s0; a < s1; a += 10) { tens += 1; weeks.push({ calm: true, n: tens, start: a, sols: Math.min(10, s1 - a) }); }
    } else { fronts += 1; weeks.push({ n: fronts, start: s0, sols: s1 - s0, full: f.sols, offset: s0 - f.start }); }
  }
  const rows = weeks.map((w) => {
    const cells = [];
    for (let k = 0; k < w.sols; k += 1) {
      const msd = w.start + k;
      const ls = P.marsSolarLongitude(P.momentFromMarsSolDate(msd + 0.5));
      const level = P.marsPressureSchematic(ls);
      // Through a front the air swells, crests, ebbs and stills; in the calm, every sol is a hush.
      const x = (k + 0.5) / w.sols;
      const kk = k + (w.offset ?? 0); // the sol of the whole front, when it began in the breath before
      const name = w.calm ? CALM[k][0] : kk === w.full - 1 ? 'Still' : SOL_NAMES[Math.min(2, Math.floor((kk * 3) / Math.max(1, w.full - 1)))];
      const current = msd === d.msd;
      cells.push({
        label: msd - first + 1,
        rd: firstNoon(P.momentFromMarsSolDate(msd)),
        name: current ? `${name} · ${tide.phase.name} tide` : name,
        sub: w.calm ? null : name,
        current,
        title: `${br.breath.name}, sol ${msd - first + 1} of ${br.sols} · ${w.calm ? `calm, ten-sol ${w.n}, sol ${k + 1}, ${name}: ${CALM[k][1]}; the tides unbroken` : `front ${w.n}, sol ${k + 1} of ${w.sols}: ${name.toLowerCase()}`} · the season’s air ${Math.round(level * 100)}% full · four tides a sol: Great Swell, Long Ebb, Lesser Swell, Lesser Ebb${current ? ` (now ${tide.phase.name}: ${tide.phase.note})` : ''}`,
        glyph: w.calm ? { type: 'pressure', level, rising: P.marsPressureSchematic(ls + 2) > level } : { type: 'pressure', level: Math.sin(Math.PI * x), rising: x < 0.5 },
        rest: name === 'Still',
      });
    }
    return {
      label: w.calm ? `Calm ${w.n}` : `Front ${w.n} · ${w.sols}`,
      name: w.calm ? `calm ten-sol ${w.n}` : `front ${w.n} of ${w.sols} sols`,
      title: w.calm ? `Calm, ten-sol ${w.n}: no fronts pass; the Deep Brine count the unbroken tides in tens` : `Front ${w.n}: a swell of passing weather, ${w.sols} sols${w.full !== w.sols ? ` (of ${w.full}, running over the turn of the breath)` : ''}`,
      cells,
    };
  });
  const at = rows.findIndex((r) => r.cells.some((c) => c.current));
  const from = Math.max(0, Math.min(at - 4, rows.length - 10));
  return {
    title: `${br.breath.name} · Year ${d.year}`,
    facePrefix: br.breath.name.replace(/^The /, ''),
    subtitle: `Breath ${br.index} of 4 · ${br.sols} sols: ${fronts ? `${fronts} fronts` : 'no fronts'}${tens ? `${fronts ? ', and ' : ''}${tens} calm ten-sols` : ''} · now the ${tide.phase.name} tide`,
    key: 'Rows: fronts, the weeks of passing weather (2–7 sols), or calm ten-sols when no fronts pass. In a front each sol is Swell, Crest, Ebb or Still (the rest day, shaded), and its bar shows the front’s rise and fall. In a calm the sols are named in the header, Seep to Still, and the bar shows how full the air is that season (0–100%).',
    rowHead: 'Week',
    columns: CALM.map(([n, what], i) => ({ label: n, name: n, sub: `${i + 1}`, title: `${n}, sol ${i + 1} of a calm ten-sol: ${what}` })),
    rows: rows.slice(from, from + 10),
    note: `The Deep Brine live in salty water deep underground and never see the sky; they feel the air pressing on the rock above them. Their day is the sol, felt as the air tide: every sol the Sun warms the air and the pressure rises in the morning (the Great Swell), falls to its lowest in the afternoon (the Long Ebb), rises a little in the night (the Lesser Swell) and dips before dawn (the Lesser Ebb), breathing air in and out of the ground. Their week is the front: in northern autumn and winter, weather systems roll past every few sols, as NASA’s Viking 2 lander measured, and each one is felt as a swell; Still, its last sol, is a rest. In the middle of northern winter and through spring and summer the fronts stop, and they count the calm in ten-sols named for the brine’s slow movement through the rock: Seep, Bead, Gather, Pool, Brim, Spill, Sink, Settle, Salt, and Still, a rest. Their months are the four breaths of the year. The tides and the year’s breath follow the shape of the Viking and Curiosity measurements; real fronts can’t be predicted day by day, so the fronts here are a typical pattern for the season.`,
  };
}

/** Uranus: the Migrants follow the light under the ice, in stretches of how fast it moves between the poles. */
function uranusIndigenous(cal, d) {
  const N = lensNames('titania', 'indigenous');
  const g0 = gregorianFromFixed(Math.floor(d.panelStart)).year;
  const end = d.yearStart + ((d.yearEnd - d.yearStart) * d.panel) / 4;
  const g1 = gregorianFromFixed(Math.floor(end)).year;
  const sel = gregorianFromFixed(cal.lastRd);
  const dec = (y) => P.sunFromPlanet('uranus', fixedFromGregorian({ year: y, month: 7, day: 1 })).declination;
  const items = [];
  for (let y = g0; y <= g1; y += 1) {
    const rate = (dec(y + 1) - dec(y - 1)) / 2;
    const a = Math.abs(rate);
    // The light moves at most about 4.6° of latitude a year (round the equinoxes), and stops at the solstices.
    const pace = a >= 3.5 ? 'Sprint' : a >= 2 ? 'March' : a >= 1 ? 'Slow' : 'Linger';
    const way = pace === 'Linger' ? (dec(y) >= 0 ? 'in the north' : 'in the south') : rate >= 0 ? 'north' : 'south';
    items.push({ y, d0: dec(y), rate, state: `${pace} ${way}` });
  }
  const { rows, runs } = stretchRows(items, 7, (it, i, n) => ({
    label: it.y, rd: fixedFromGregorian({ year: it.y, month: sel.month, day: Math.min(sel.day, 28) }), name: `year ${i + 1} of ${n}`,
    sub: `${it.rate >= 0 ? '↑' : '↓'}${Math.abs(it.rate).toFixed(1)}°`, current: it.y === sel.year,
    title: `${it.state}, year ${i + 1} of ${n} · ${it.y}: the light ${Math.abs(it.d0).toFixed(0)}° ${it.d0 >= 0 ? 'north' : 'south'}, moving ${Math.abs(it.rate).toFixed(1)}° a year ${it.rate >= 0 ? 'north' : 'south'}`,
    glyph: { type: 'dec', dec: it.d0 },
  }));
  return {
    title: `${N.panels[d.panel - 1].en} · ${N.year.en} ${d.year}`,
    subtitle: 'Legs of the march, as fast as the light moves, as the Migrants travel them',
    key: 'Each row is a leg of the march, with its length in years. Bar: where the light is (up means north). Number: how fast it is moving, in degrees of latitude a year.',
    rowHead: 'Leg',
    columns: Array.from({ length: 7 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: `Uranus is tipped on its side, so over its 84-year orbit the sunlight moves from one pole to the other and back. The Migrants live under Titania’s ice and follow the warmth of that light, so its speed sets theirs: a Sprint around the equinoxes, when the light crosses the middle latitudes fastest; a March and a Slow in between; and a Linger at the solstices, when it hangs over a pole. This panel: ${runs.map((r) => `${r.state} ${r.items.length}`).join(', ')} years.`,
  };
}

/** Neptune: the Fallen live by Triton's own seasons — the Sun's slow swing between its poles, which wakes the southern geysers. */
function neptuneIndigenous(cal, d) {
  const y0 = gregorianFromFixed(Math.floor(d.yearStart)).year;
  const y1 = gregorianFromFixed(Math.floor(d.yearEnd)).year;
  const sel = gregorianFromFixed(cal.lastRd);
  const lat = (y) => P.tritonSubsolarLatitude(fixedFromGregorian({ year: y, month: 7, day: 1 }));
  const items = [];
  for (let y = y0 - (y0 % 5); y <= y1; y += 5) {
    const l = lat(y + 2);
    const trend = lat(y + 4) - lat(y);
    const state = l <= -30 ? 'Geysers' : l < -8 ? (trend < 0 ? 'Waking vents' : 'Waning vents') : l <= 8 ? 'Quiet' : l < 30 ? 'North light' : 'Deep north light';
    items.push({ y, l, state });
  }
  const { rows, runs } = stretchRows(items, 6, (it, i, n) => ({
    label: it.y, rd: fixedFromGregorian({ year: it.y, month: sel.month, day: Math.min(sel.day, 28) }), name: `${it.y}–${it.y + 4}`,
    sub: `${it.l >= 0 ? '+' : '−'}${Math.abs(it.l).toFixed(0)}°`, current: sel.year >= it.y && sel.year < it.y + 5,
    title: `${it.state} · ${it.y}–${it.y + 4}: the Sun about ${Math.abs(it.l).toFixed(0)}° ${it.l >= 0 ? 'north' : 'south'} on Triton`,
    glyph: { type: 'dec', dec: it.l, max: 52 },
  }), (state, n) => `${state} · ${n * 5} yr`);
  return {
    title: `${lensNames('triton', 'indigenous').year.en} ${d.year} · Triton’s seasons`,
    subtitle: 'Seasons of Triton, as the Fallen feel the geysers wake and sleep',
    key: 'Each row is a season, with its length in years; each cell is five years. Bar and number: how far north (up) or south the Sun stands over Triton, up to 52°.',
    rowHead: 'Season',
    columns: Array.from({ length: 6 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: `Triton’s orbit is almost a perfect circle, so Neptune’s pull on it hardly changes and the Fallen feel no short tides. What they feel is Triton’s very long seasons. These come from two slow cycles together: Neptune’s 165-year trip around the Sun, and a 688-year wobble of Triton’s tilted, backward orbit. When the Sun stands far to the south, the southern ice cap warms and nitrogen geysers erupt, as the Voyager 2 spacecraft saw in 1989. Triton’s tilt comes from the official astronomers’ (IAU) model. This Neptune year: ${runs.map((r) => `${r.state} ${r.items.length * 5}`).join(', ')} years.`,
  };
}

// ---------------------------------------------------------------------------
// The peoples of the giant planets themselves. Their cards are drawn like an
// Earth month: a named month, its weeks as rows, named days across the top,
// the days numbered through the month, today highlighted, and holidays marked
// with a dot and listed underneath.

const hhmmOf = (t) => `${String(Math.floor((((t % 1) + 1) % 1) * 24)).padStart(2, '0')}:${String(Math.floor((((t * 24) % 1) + 1) % 1 * 60)).padStart(2, '0')}`;

/**
 * An Earth-style month card. `weeks`: [{ label, name, title, cells: [{ t0, t1, name, title, glyph, rest, holiday }] }],
 * cells in order through the month; days are numbered 1… through it.
 */
function monthCard({ t, title, facePrefix, subtitle, key, rowHead, columns, columnGroups, weeks, note }) {
  let day = 0;
  const holidays = [];
  const rows = weeks.map((w) => ({
    label: w.label,
    name: w.name,
    title: w.title,
    cells: w.cells.map((c) => {
      if (!c) return null;
      day += 1;
      const rd = Math.floor((c.t0 + c.t1) / 2);
      if (c.holiday) holidays.push({ day, name: c.holiday, rd, note: c.holidayNote });
      return {
        label: day,
        rd,
        keep: true,
        current: t >= c.t0 && t < c.t1,
        name: `${c.name}, day ${day}`,
        title: `Day ${day} · ${c.name} · from ${fmtDay(Math.floor(c.t0))} ${hhmmOf(c.t0)} U.T.${c.title ? ` · ${c.title}` : ''}${c.holiday ? ` · ${c.holiday}` : ''}${c.rest ? ' · rest' : ''}`,
        glyph: c.glyph ?? null,
        rest: c.rest,
        holiday: Boolean(c.holiday),
      };
    }),
  }));
  return { title, facePrefix, subtitle, key, rowHead, columns, columnGroups, rows, note, holidays };
}

/** Slices [a, b) into consecutive spans of length len: [[t0, t1], …]. */
const spans = (a, b, len) => { const out = []; for (let x = a; x < b - len * 0.05; x += len) out.push([x, Math.min(b, x + len)]); return out; };

/** A moon's shadow on Jupiter's clouds at moment t (a shadow transit): the moons casting one. */
const shadowsOnJupiter = (t) => P.galileanMoons(t).moons.filter((m) => !m.behind && Math.abs(m.x) < 1).map((m) => m.name);
const shadowIn = (a, b) => { for (let x = a; x < b; x += 0.04) { const s = shadowsOnJupiter(x); if (s.length) return s; } return null; };
/** Two moons' shadows on Jupiter at once (a double shadow transit), the rarer sight kept as a holiday. */
const doubleShadowIn = (a, b) => { for (let x = a; x < b; x += 0.02) { const s = shadowsOnJupiter(x); if (s.length >= 2) return s; } return null; };

/** Jupiter (the Cloud Divers): the shared Jovian great month, its Ganymede weeks, in doubles of two Jupiter turns. */
const DIVER_DAYS = ['Lift', 'Drift', 'Sound', 'Trim', 'Haul', 'Rig', 'Watch', 'Dive', 'Port'];
function cloudDivers(cal, d) {
  const t = cal.lastRd + 0.5;
  const dbl = 2 * P.solarDayLength('jupiter');
  const great = Math.floor((t - d.yearStart) / (7 * GANYMEDE)) + 1;
  const m0 = d.yearStart + (great - 1) * 7 * GANYMEDE;
  const weeks = d3range(7).map((w) => {
    const w0 = m0 + w * GANYMEDE;
    return {
      label: `Week ${w + 1}`, name: `Ganymede week ${w + 1}`,
      cells: spans(w0, w0 + GANYMEDE, dbl).map(([a, b], k) => {
        const shadow = shadowIn(a, b);
        const two = doubleShadowIn(a, b);
        return { t0: a, t1: b, name: DIVER_DAYS[k] ?? 'Port', title: shadow ? `${shadow.join(' and ')}’s shadow crosses the clouds` : '', glyph: { type: 'moons', count: shadow ? shadow.length : 0 }, rest: k >= 8, holiday: two ? `Shadow Day: ${two.join(' and ')} together` : null };
      }),
    };
  });
  return monthCard({
    t, title: `Great month ${great} · Jovian Year ${d.year}`, facePrefix: `Great month ${great}`,
    subtitle: 'The Jovian great month, seven Ganymede weeks, in doubles of two Jupiter turns (19.9 hours)',
    key: 'Each row a Ganymede week; each cell a double, numbered through the month. Dots: moons whose shadows cross the clouds that double. Holiday dot: Shadow Day, two shadows at once. Shaded: Port, the rest double (when the week runs to nine).',
    rowHead: 'Week', columns: DIVER_DAYS.map((n) => ({ label: n, name: n })), weeks,
    note: 'Jupiter turns every 9 hours 56 minutes, too fast to live by, so the Cloud Divers sleep through one turn and work the next: two turns make their day, the double. They keep the Jovian civil calendar shared with Callisto, where crews come from: the Ganymede week (8 or 9 doubles) and the great month of seven weeks. Shadow Days, when two moons’ shadows cross Jupiter at once, are double shadow transits computed from the moons’ modelled positions (Meeus, lower accuracy); whether a particular station is under the shadow is not modelled.',
  });
}

/** Jupiter (the Floaters): circuits of the Great Red Spot, in turns, through the month of the Dim Light (Callisto). */
const SPOT = 4.5; // days for the Spot's rim winds to go round (roughly 4–5 days; a story value)
function floaters(cal, d) {
  const t = cal.lastRd + 0.5;
  const turn = P.solarDayLength('jupiter');
  // The month: from one passing of the Dim Light (Callisto between Jupiter and the Sun) to the next.
  const S = P.moonDayLength('callisto');
  const m0 = t - (((P.moonSky('callisto', t).localTime % 24) + 24) % 24) / 24 * S;
  const rims = WEEKS.jupiter.indigenous.rims;
  const weeks = [];
  for (let k = 0; m0 + k * SPOT < m0 + S; k += 1) {
    const w0 = m0 + k * SPOT;
    weeks.push({
      label: `Circuit ${k + 1}`, name: `Spot circuit ${k + 1}`,
      cells: spans(w0, Math.min(w0 + SPOT, m0 + S), turn).map(([a, b], j) => {
        const shadow = shadowIn(a, b);
        const rim = rims[Math.min(3, Math.floor((((a - w0) / SPOT) * 4)))];
        const two = doubleShadowIn(a, b);
        return { t0: a, t1: b, name: `${rim}, turn ${j + 1}`, title: shadow ? `${shadow.join(' and ')}’s shadow passing` : '', glyph: shadow ? { type: 'moons', count: shadow.length } : null, holiday: two ? 'The Great Passing Dark' : null, holidayNote: two ? `${two.join(' and ')}’s shadows together` : null };
      }),
    });
  }
  return monthCard({
    t, title: `The Dim Light’s month · Long warmth ${d.year}`, facePrefix: 'Dim Light’s month',
    subtitle: 'A month from one passing of the Dim Light (Callisto) to the next, in circuits of the Great Red Spot, counted in turns',
    key: 'Each row a circuit of the Spot (about 4.5 days); each cell a turn of Jupiter (9.9 hours), numbered through the month, in its quarter of the rim. Dots: a moon’s shadow passing (the Passing Dark); holiday dot: the Great Passing Dark, two shadows at once.',
    rowHead: 'Circuit', columns: d3range(11).map((i) => ({ label: String(i + 1) })),
    columnGroups: [{ label: 'North rim', span: 3 }, { label: 'West rim', span: 3 }, { label: 'South rim', span: 3 }, { label: 'East rim', span: 2 }],
    weeks,
    note: 'The Floaters ride the rim of the Great Red Spot, a storm wider than Earth that has turned for centuries. Its rim winds carry them round in roughly four to five days (4.5 here): their week, felt as the rim swinging north, west, south and east. Their day is Jupiter’s turn of light and dark. Their month runs from one passing of the Dim Light, Callisto, to the next, 16.75 days. Shadows are shadow transits from the moons’ modelled positions (whether they cross the Spot itself is not modelled); the circuit time is a story value.',
  });
}

/** Saturn (the ring stations): the Saturnian civil month (a Titan long day) in its four haze weeks, counted in Saturn turns. */
const RING_DAYS = ['Ringrise', 'Spoke', 'Gap', 'Arc', 'Shadow', 'Keeler', 'Cassini', 'Encke', 'Rest'];
function ringStations(cal, d) {
  const t = cal.lastRd + 0.5;
  const turn = P.solarDayLength('saturn');
  const r = P.titanReckoning(t);
  const W = WEEKS.saturn.settlers;
  const B = P.sunFromPlanet('saturn', t).declination;
  const weeks = W.quarters.map((q, k) => {
    const w0 = r.start + (k * TITAN) / 4;
    return {
      label: q, name: `${q} week`,
      cells: spans(w0, w0 + TITAN / 4, turn).map(([a, b], j) => {
        const thin = Math.abs(P.sunFromPlanet('saturn', a).declination) < 0.5;
        return { t0: a, t1: b, name: RING_DAYS[Math.min(j, 8)], glyph: { type: 'phase', phase: ((((a + b) / 2 - r.start) / TITAN) % 1) }, rest: j >= 8, holiday: thin ? 'The Thin Day: the rings edge-on' : (r.lantern ? 'The Lantern Day' : null) };
      }),
    };
  });
  return monthCard({
    t, title: `${r.lantern ? 'The Lantern Day' : `Long day ${r.longDay}`} · Saturn Year ${r.year}`, facePrefix: r.lantern ? 'Lantern Day' : `Long day ${r.longDay}`,
    subtitle: `The Saturnian civil month (one Titan orbit), in its four haze weeks, counted in Saturn turns of 10.7 hours · the rings ${Math.abs(B) < 5 ? 'nearly edge-on' : `open ${Math.abs(B).toFixed(0)}°`}`,
    key: 'Each row a week, each cell a Saturn turn, numbered through the month. Dial: Titan on its orbit, the month’s clock. Shaded: Rest, the ninth turn.',
    rowHead: 'Week', columns: RING_DAYS.map((n) => ({ label: n, name: n })), weeks,
    note: 'Saturn’s gravity at the cloud tops is almost exactly Earth’s, so the ring stations float there on hot-hydrogen balloons, under the rings. Saturn turns every 10 hours 40 minutes; the stations count those turns, but share the civil calendar of the Titan settlers: a month of one Titan orbit (16 days) in four haze weeks, so the whole Saturn system keeps one calendar. The turns are named for the rings: Cassini, Encke and Keeler are real gaps in them.',
  });
}

/** Saturn (the Hexagon Riders): laps of the north polar Hexagon, six sides each, three laps to a span. */
const HEX_LAP = 10;
function hexagonRiders(cal, d) {
  const t = cal.lastRd + 0.5;
  const lap = Math.floor((t - d.yearStart) / HEX_LAP) + 1;
  const span0 = d.yearStart + Math.floor((lap - 1) / 3) * 3 * HEX_LAP;
  const spanNo = Math.floor((lap - 1) / 3) + 1;
  const sides = WEEKS.saturn.indigenous.days;
  const weeks = d3range(3).map((k) => {
    const w0 = span0 + k * HEX_LAP;
    return {
      label: `Lap ${(spanNo - 1) * 3 + k + 1}`, name: `Lap ${(spanNo - 1) * 3 + k + 1}`,
      cells: sides.map((side, j) => {
        const a = w0 + (j * HEX_LAP) / 6;
        const b = a + HEX_LAP / 6;
        const dec = P.sunFromPlanet('saturn', (a + b) / 2).declination;
        const light = 12 + dec; // the Sun's highest at 78° N
        return { t0: a, t1: b, name: side, title: light < 0 ? 'polar night: the Sun never rises' : light > 24 ? 'the Sun never sets' : `the Sun up to ${light.toFixed(0)}° above the horizon`, glyph: { type: 'ground', lit: light > 0 } };
      }),
    };
  });
  return monthCard({
    t, title: `Span ${spanNo} · Pole year ${d.year}`, facePrefix: `Span ${spanNo}`,
    subtitle: 'A span of three laps of the Hexagon; each lap six sides, each side about 1.7 days',
    key: 'Each row a lap of the north polar Hexagon (about 10 days); each cell a side, numbered through the span. Disc: whether the Sun rises over the Hexagon (78° N) that side; hollow in the polar night.',
    rowHead: 'Lap', columns: sides.map((n) => ({ label: n.replace(' side', ''), name: n, sub: 'side' })), weeks,
    note: 'The Hexagon is a real six-sided jet stream around Saturn’s north pole, each side wider than Earth. Its winds carry the Riders round in roughly ten days (a story value): their week, a side a day. They count laps in threes, as many Earth peoples counted in threes or tens. At 78° north the Sun is gone for years in the northern winter and never sets in summer.',
  });
}

/** Uranus (the Driftholds, at 30° N): tendays of ten turns, four to a month, with Titania’s place each turn. */
function driftholds(cal, d) {
  const t = cal.lastRd + 0.5;
  const turn = P.solarDayLength('uranus');
  const ten = 10 * turn;
  const tenday = Math.floor((t - d.yearStart) / ten) + 1;
  const month = Math.floor((tenday - 1) / 4) + 1;
  const m0 = d.yearStart + (month - 1) * 4 * ten;
  const days = WEEKS.uranus.settlers.days;
  const dec = P.sunFromPlanet('uranus', t).declination;
  const lat = 30;
  const cosH = -Math.tan((lat * Math.PI) / 180) * Math.tan((dec * Math.PI) / 180);
  const daylight = cosH >= 1 ? 0 : cosH <= -1 ? 1 : Math.acos(cosH) / Math.PI;
  const weeks = d3range(4).map((k) => {
    const w0 = m0 + k * ten;
    return {
      label: `Tenday ${(month - 1) * 4 + k + 1}`, name: `Tenday ${(month - 1) * 4 + k + 1}`,
      cells: days.map((nm, j) => {
        const a = w0 + j * turn;
        const tita = P.moonMeanLongitude('titania', a + turn / 2);
        return { t0: a, t1: a + turn, name: nm, glyph: { type: 'phase', phase: (tita / 360) % 1 }, rest: j === 9 };
      }),
    };
  });
  return monthCard({
    t, title: `Month ${month} · Uranus Year ${d.year}`, facePrefix: `Month ${month}`,
    subtitle: `Four tendays of ten Uranus turns (17.2 hours) · at 30° N the Sun is up ${daylight >= 0.999 ? 'all the time' : daylight <= 0.001 ? 'not at all' : `${Math.round(daylight * 24 * 0.718)} of each turn’s 17 hours`}`,
    key: 'Each row a tenday; each cell a turn of Uranus, numbered through the month. Dial: Titania on its orbit. Shaded: Restturn.',
    rowHead: 'Tenday', columns: days.map((n, i) => ({ label: i < 9 ? String(i + 1) : 'Rest', name: n })), weeks,
    note: 'Uranus turns once every 17.2 hours, backwards. The Driftholds float at 30° north at nine-tenths of Earth’s gravity, and count turns in tens: a tenday is 7.2 Earth days, close to an Earth week, handy for keeping in touch with home. Their real seasons are the light: at 30° north the Sun stays up for years in summer and is gone for years in winter. Each turn is one habitat day (the Science view’s everyday date): in the first panel of the year, tenday n holds habitat days 10n − 9 to 10n; habitat days restart at each panel, while tendays run on through the year.',
  });
}

/** Uranus (the Storm Singers): verses of ten beats (turns), four to a song-month, with the storm season. */
const STORM_BEATS = ['Low', 'Swell', 'Rise', 'Crash', 'Roll', 'Hush', 'Murmur', 'Gather', 'Peak', 'Still'];
function stormSingers(cal, d) {
  const t = cal.lastRd + 0.5;
  const turn = P.solarDayLength('uranus');
  const ten = 10 * turn;
  const verse = Math.floor((t - d.yearStart) / ten) + 1;
  const song = Math.floor((verse - 1) / 4) + 1;
  const m0 = d.yearStart + (song - 1) * 4 * ten;
  const ls = d.ls;
  const storminess = (1 + Math.cos((2 * ls * Math.PI) / 180)) / 2; // highest near the equinoxes (a simple model)
  const weeks = d3range(4).map((k) => {
    const w0 = m0 + k * ten;
    return {
      label: `Verse ${(song - 1) * 4 + k + 1}`, name: `Verse ${(song - 1) * 4 + k + 1}`,
      cells: STORM_BEATS.map((nm, j) => ({ t0: w0 + j * turn, t1: w0 + (j + 1) * turn, name: nm, rest: j === 9 })),
    };
  });
  return monthCard({
    t, title: `Song ${song} · Long song ${d.year}`, facePrefix: `Song ${song}`,
    subtitle: `Four verses of ten beats (each a Uranus turn of 17.2 hours) · storm season: ${storminess > 0.75 ? 'the great storms' : storminess > 0.35 ? 'rising and falling' : 'the deep calm'}`,
    key: 'Each row a verse, each cell a beat (one turn of Uranus), numbered through the song. Shaded: Still, the rest beat.',
    rowHead: 'Verse', columns: STORM_BEATS.map((n) => ({ label: n, name: n })), weeks,
    note: 'Deep in the warm water clouds, the Storm Singers never see light. They feel the planet turn through the rumble of distant storms, and count their beats in tens, a verse to every ten turns (the Driftholds learned the tenday from them). Their years are storm seasons: Uranus’s big storms flared around the 2007 equinox and in 2014. The season shown is a simple model, highest near the equinoxes, not a forecast.',
  });
}

/** Neptune (the Windriders): station days stretched by the backward wind, Triton weeks, five to a quintet. */
const WIND_DAYS = ['Gale', 'Gust', 'Drift', 'Shear', 'Lull', 'Squall', 'Calm', 'Leap'];
const LAP = 155600 / (400 * 3.6) / 24; // a lap of Neptune on the 400 m/s equatorial wind, in days (about 4.5)
function windriders(cal, d) {
  const t = cal.lastRd + 0.5;
  const sday = 1 / (1 / P.solarDayLength('neptune') - 1 / LAP); // the station's day, riding against the spin (about 18.9 hours)
  const { quintet } = P.tritonQuintet(d.tritonCycle);
  const q0 = d.yearStart + (quintet - 1) * 5 * TRITON;
  const lapNo = (x) => Math.floor((x - d.yearStart) / LAP);
  const weeks = d3range(5).map((k) => {
    const w0 = q0 + k * TRITON;
    return {
      label: `Week ${(quintet - 1) * 5 + k + 1}`, name: `Triton week ${(quintet - 1) * 5 + k + 1}`,
      cells: spans(w0, w0 + TRITON, sday).map(([a, b], j) => {
        const lapped = lapNo(b) > lapNo(a);
        return { t0: a, t1: b, name: WIND_DAYS[Math.min(j, 7)], glyph: lapped ? { type: 'meeting' } : null, rest: j === 7, holiday: lapped ? 'Lap Day' : null, holidayNote: lapped ? `lap ${lapNo(b)} of the planet` : null };
      }),
    };
  });
  return monthCard({
    t, title: `Quintet ${quintet} · Long orbit ${d.year}`, facePrefix: `Quintet ${quintet}`,
    subtitle: `Five Triton weeks, in station days of about ${(sday * 24).toFixed(1)} hours`,
    key: 'Each row a Triton week; each cell a station day, numbered through the quintet. ◆ Lap Day: the wind has carried the station right round Neptune. Shaded: Leap, the eighth day when a week runs long.',
    rowHead: 'Week', columns: WIND_DAYS.map((n) => ({ label: n, name: n })), weeks,
    note: `Neptune turns every 16.1 hours, but its equatorial winds blow about 1,400 km/h the other way, the fastest in the solar system. A station riding them goes round the planet backwards every ${(LAP).toFixed(1)} days, which stretches its day to about ${(sday * 24).toFixed(1)} hours, a length people can live by. The Windriders keep the Triton week and five-week quintet shared with the Archivists, so they can trade records.`,
  });
}

/** Neptune (the Dark Spot Folk): loops of their dark storm, in turns, four loops to a month. */
const LOOP = 8; // days for a loop round a dark spot (not measured; a story value)
const SPOT_BORN = fixedFromGregorian({ year: 2018, month: 9, day: 1 }); // Hubble found a new northern dark spot in 2018
function darkSpotFolk(cal, d) {
  const t = cal.lastRd + 0.5;
  const turn = P.solarDayLength('neptune');
  const loop = Math.floor((t - SPOT_BORN) / LOOP) + 1;
  const month = Math.floor((loop - 1) / 4) + 1;
  const m0 = SPOT_BORN + (month - 1) * 4 * LOOP;
  const weeks = d3range(4).map((k) => {
    const w0 = m0 + k * LOOP;
    return {
      label: `Loop ${(month - 1) * 4 + k + 1}`, name: `Loop ${(month - 1) * 4 + k + 1}`,
      cells: spans(w0, w0 + LOOP, turn).map(([a, b], j) => ({ t0: a, t1: b, name: `turn ${j + 1}` })),
    };
  });
  const age = (t - SPOT_BORN) / 365.25;
  return monthCard({
    t, title: `Month ${month} of the Spot of 2018`, facePrefix: `Spot month ${month}`,
    subtitle: `Four loops of their storm, in Neptune turns (16.1 hours) · the Spot is ${age.toFixed(1)} years old`,
    key: 'Each row a loop round the dark spot; each cell a turn of Neptune, numbered through the month.',
    rowHead: 'Loop', columns: d3range(12).map((i) => ({ label: String(i + 1) })), weeks,
    note: 'Neptune’s great dark spots are storms the size of continents that form and fade within a few years: Voyager 2 saw one in 1989 that was gone by 1994, and Hubble found a new one in 2018. The Dark Spot Folk live in one and count time from its birth. A loop round the storm is a story value (8 days); real spot winds are not well measured. When their storm dies, the people must find another, and the count begins again.',
  });
}

const d3range = (n) => Array.from({ length: n }, (_, i) => i);

/** The moon peoples' cards (on the Moons row), by moon and lens, read through their planet's calendar. */
const MOON_PEOPLE_CARDS = {
  callisto: { settlers: (c, d) => jupiterSettlers(c, d) },
  europa: { indigenous: (c, d) => jupiterMoons(c, d, 'indigenous') },
  titan: { settlers: (c, d) => saturnSettlers(c, d), indigenous: (c, d) => saturnTitan(c, d, 'indigenous') },
  titania: { settlers: (c, d) => uranusSettlers(c, d), indigenous: (c, d) => uranusIndigenous(c, d) },
  triton: { settlers: (c, d) => neptuneSettlers(c, d), indigenous: (c, d) => neptuneIndigenous(c, d) },
};
/** A moon people's card, given their planet's calendar and date. */
export function moonPeopleCard(moon, lens, cal, d, rd) {
  const make = MOON_PEOPLE_CARDS[moon]?.[lens];
  return make ? finishGrid(make({ ...cal, lastRd: rd }, d), rd) : null;
}

const PROVIDERS = { mercury, venus, mars, jupiter, saturn, uranus, neptune };

/** The calendar card for a planetary calendar at date d (selected Earth date rd). */
export function planetGrid(cal, d, rd) {
  return finishGrid(PROVIDERS[cal.planet]?.({ ...cal, lastRd: rd }, d), rd);
}
/**
 * The headline date in a people's view: the card's title, the current row and
 * the current cell, so the headline names the convention the view shows. Null
 * in the Science view (its headline is the Science count).
 */
export function lensHeadline(cal, d, rd) {
  if (getLens() === 'science') return null;
  const g = planetGrid(cal, d, rd);
  if (!g) return null;
  for (const r of g.rows) {
    const i = r.cells.findIndex((c) => c?.current);
    if (i < 0) continue;
    const cell = r.cells[i];
    const day = cell.name ?? g.columns[i]?.name ?? g.columns[i]?.label;
    const row = r.name ?? r.label;
    return [g.title, row && !g.title.includes(row) ? row : null, day].filter(Boolean).join(' · ');
  }
  return g.title;
}

/** Mark today's cell and tidy repeated row labels. */
function finishGrid(g, rd) {
  if (!g) return null;
  for (const row of g.rows) for (const c of row.cells) if (c && !c.keep && c.rd === rd) c.current = true;
  // A row label that repeats the row heading ("Week 282" under "Week") shows just its number; the full name stays for the face.
  for (const row of g.rows) {
    if (g.rowHead && row.label.startsWith(`${g.rowHead} `)) { row.name = row.label; row.label = row.label.slice(g.rowHead.length + 1); }
  }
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
  if (lens === 'science' || (cal.planet === 'mars' && lens !== 'indigenous')) return null;
  const g = planetGrid(cal, d, rd);
  if (!g) return null;
  let row = null;
  let col = -1;
  for (const r of g.rows) { const i = r.cells.findIndex((c) => c?.current); if (i >= 0) { row = r; col = i; break; } }
  if (!row) return null;
  const quarter = g.columnGroups ? g.columnGroups[Math.floor(col / 4)]?.label : null; // (Titan's long day in sixteen columns)
  const dayName = row.cells[col]?.name ?? quarter ?? g.columns[col]?.name ?? g.columns[col]?.label ?? '';
  const core = `${row.name ?? row.label}${dayName && !/^Year \d/.test(dayName) ? ` · ${dayName}` : dayName ? ` · ${dayName.toLowerCase()}` : ''}`;
  const rest = row.cells[col]?.rest && !/rest|feast|hearth/i.test(dayName) ? ' (rest)' : '';
  const en = `${g.facePrefix ? `${g.facePrefix} · ` : ''}${core}${rest}`;
  const script = (x) => x.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
  return { text: script(en), short: script(core), shortEn: core, en, tip: `${en}. ${g.subtitle ? `${g.subtitle}. ` : ''}${g.note}` };
}
