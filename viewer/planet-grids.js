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
      : '',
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
    key: 'Each row a march (the week), with the pace it is mostly in. Bar and number: the terminator’s speed that day, km/h west (left when it backs east). Light shading: Camp, the weekly rest; dark: the Halt, when the habitats stop.',
    rowHead: 'March',
    columns: [...Array.from({ length: 7 }, (_, i) => ({ label: String(i + 1) })), { label: 'Camp', name: 'Camp', sub: 'rest' }],
    rows,
    note: `The rail habitats keep to the twilight, so the Dawnwalkers travel at the terminator’s pace, and it changes over the orbit. The paces run in stretches as long as the terminator holds them: Hurry (5.5 km/h and up) near aphelion, where the Sun crosses Mercury’s sky fastest; Press, Cruise and Ease either side; and near perihelion the Halt, when Mercury’s orbital motion catches its spin and the Sun stands still or slips back east (Standstill, Backstep). Their week is a march of eight days, Camp the eighth a day of rest; the Halt is their long rest and festival, Hot Noon. This Burn: ${legs.map((l) => `${l.leg} ${l.days.length}`).join(', ')} days.`,
  };
}

// ---------------------------------------------------------------------------
// Venus: the station's drift-days through the year.

function venus(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return venusSettlers(cal, d);
  if (lens === 'indigenous') return venusIndigenous(cal, d);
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
  if (lens === 'indigenous') return marsIndigenous(cal, d);
  if (lens === 'settlers') return marsSettlers(cal, d);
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
        rest: lens === 'settlers' && k === 4, // Watchsol: the Gatekeepers' rest day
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

/**
 * Mars (the Gatekeepers): the current climate station, in Deimos weeks that
 * run through the whole year (so a week can straddle two stations), with the
 * Gate Days — the three or four sols after the last full week — outside the
 * weeks. Each sol carries two names, like a Hindu civil day and its tithi: its
 * place in the week, and the true Deimos day, the fifth of Deimos's own 5.3-sol
 * cycle in force at midnight (so now and then one repeats). ◆ marks Twin Lamps,
 * nights with both moons up at midnight.
 */
const TRUE_DEIMOS = ['Rise', 'High', 'Set', 'Dark', 'Watch'];
const feastCache = new Map();
function settlingFeast(cal, year) {
  if (feastCache.has(year)) return feastCache.get(year);
  const yearStart = cal.months(year)[0].startSol;
  const yearSols = cal.months(year + 1)[0].startSol - yearStart;
  let found = null;
  for (let y = yearSols - 70; y <= yearSols && !found; y += 1) {
    const msd = yearStart + y - 1;
    if (P.marsStationOf(P.momentFromMarsSolDate(msd) + 0.5).station.name !== 'Settling') continue;
    const wk = P.marsYearWeek(y, yearSols);
    if (wk.day === 5 && P.deimosAspect(msd).aspect === 'high') found = { msd };
  }
  feastCache.set(year, found);
  return found;
}
function marsSettlers(cal, d) {
  const W = WEEKS.mars.settlers;
  const st = P.marsStationOf(cal.lastRd + 0.5);
  const l0 = st.station.ls;
  const l1 = P.MARS_STATIONS[st.index]?.ls ?? 360;
  const yearStart = cal.months(d.year)[0].startSol;
  const yearSols = cal.months(d.year + 1)[0].startSol - yearStart;
  // Every sol of the station, with its year week (or Gate Day), Deimos at midnight and its true Deimos day.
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
  const feast = settlingFeast(cal, d.year);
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
        name: x.wk.gate ? `Gate Day ${x.wk.gate}` : `${named}, true ${trueName}`,
        sub: `${trueName}${x.repeat ? ' ²' : ''}`,
        current: x.s === st.sol,
        title: `${st.station.name}, sol ${x.s} · ${named} · true Deimos day: ${trueName}${x.repeat ? ' again (a repeated Deimos day)' : x.skip ? ' (a Deimos day skipped before it)' : ''} · Deimos at midnight ${x.a.aspect === 'down' ? 'below the horizon' : `${x.a.altitude.toFixed(0)}° up`}${x.a.twinLamps ? ' · Twin Lamps: both moons up at midnight' : ''}${!x.wk.gate && col === 4 ? ' · rest' : ''}`,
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
    subtitle: `Station ${st.index} of 6 · Lₛ ${l0}°–${l1}° · ${st.sols} sols: ${st.station.note}.${gateNote}${feast ? ` The Settling Feast this year: ${fmtDay(firstNoon(P.momentFromMarsSolDate(feast.msd)))}.` : ''}`,
    key: 'Rows: Deimos weeks of the year (a week can straddle two stations). Small word: the true Deimos day at midnight (² when it repeats). Arc: Deimos at midnight; ◆ Twin Lamps, both moons up. Shaded: Watchsol and the Gate Days.',
    rowHead: 'Week',
    columns: W.days.map((n, i) => ({ label: n.replace(/sol$/, ''), name: n, sub: `sol ${i + 1}` })),
    rows,
    note: `The Gatekeepers divide the year by its weather into six stations, and count it in Deimos weeks of five sols that run on through the stations: ${Math.floor(yearSols / 5)} weeks, then ${yearSols % 5 || 5} Gate Days that belong to no week, kept as a held breath before First Light — as the Egyptians kept their five days upon the year and the Maya their Wayeb. Each sol has two names, like a Hindu day and its tithi: its place in the week, and the true Deimos day, the fifth of Deimos’s real 5.3-sol cycle in force at midnight. Because a Deimos fifth is a little longer than a sol, about one sol in sixteen repeats its true name. On Twin Lamps nights both Phobos and Deimos are up at midnight. Their movable feast, the Settling Feast, falls like Easter by rule: the first Watchsol of the Settling on which Deimos is high at midnight (outlined in silver).`,
  };
}

// ---------------------------------------------------------------------------
// Jupiter: Ganymede weeks around the date.

const GANYMEDE = 7.15455296;
const EUROPA = 3.551181041;
function jupiter(cal, d) {
  const lens = getLens();
  if (lens === 'settlers') return jupiterSettlers(cal, d);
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
  if (lens === 'settlers') return saturnSettlers(cal, d);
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
      note: 'The Slow Ones’ bodies run so slowly that a 7.4-year Saturn season feels like a season. Each Earth year is a moment of a Rain, named by where the Sun stands and which way it moves: Gathering as it leaves the equator, Falling, Pooling, Brimming at the solstice, then Settling, Drying, Waiting as it returns.',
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
  if (lens === 'settlers') return uranusSettlers(cal, d);
  if (lens === 'indigenous') return uranusIndigenous(cal, d);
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
  if (lens === 'settlers') return neptuneSettlers(cal, d);
  if (lens === 'indigenous') return neptuneIndigenous(cal, d);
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
    key: `${rows.length} drift-days, each a week of about four sleeps. Disc: the station in sunlight (full) or dark (hollow). Shaded: the rest sleep. An empty cell is a sleep the drift-day was too short to hold.`,
    rowHead: 'Drift day',
    columns: cols.map((c) => ({ label: c, name: c })),
    rows,
    note: `The Cloudborne’s months are the five Doors: the arcs of Venus’s orbit between the points where Earth passes, which the next five visits trace as a pentagram over eight years. Venus’s orbit is nearly round, so each door is about 45 days, holding 11 or 12 drift-days. A drift-day is one trip round the planet on the 4-day winds, about two sleeps in sunlight and two in the dark; they work three sleeps and rest the fourth. Doors are numbered in the order Earth visits them, one every 584 days (Door I in March 2025, I again in 2033), so Venus meets them through its year in the order of the pentagram. The next visit is at Door ${soonest.door} (${when(soonest.visit)}). Their great movable feast, the Feast of the Door, falls on the first drift-day after Earth’s closest pass, so, like Easter, its date must be worked out each time (outlined in silver).`,
  };
}

/** Jupiter (Callisto): Ganymede weeks, seven to a great month of three Callisto days. */
const CALLISTO = 16.6890184;
function jupiterSettlers(cal, d) {
  const W = WEEKS.jupiter.settlers;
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
    key: 'Disc: Callisto’s sky — daylight (full) or night (hollow) — at the settlements facing Jupiter. Shaded: Restday (and Leapday).',
    rowHead: 'Week',
    columns: W.days.map((n, i) => ({ label: n.replace(/day$/, ''), name: n, sub: `${i + 1}`, title: `${n}${i === 7 ? ': when the week runs to eight' : ''}` })),
    rows,
    note: 'Callisto keeps one face to Jupiter, so its day is its 16.7-day orbit: about eight days of light, eight of night. By a near-resonance, three Callisto days (50.07 Earth days) match seven Ganymede weeks (50.08), so the Callistans’ great month resets both. They work six days and rest on Restday; Leapday, when the 7.15-day week runs to eight, is a holiday.',
  };
}

/**
 * Saturn (Titan): each long day in four haze weeks of four days, the last a
 * rest day. Long days are counted in the settlers' reckoned year (674, or 675
 * in a leap year: four in seven), the 675th the Lantern Day.
 */
function saturnSettlers(cal, d) {
  const W = WEEKS.saturn.settlers;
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
    key: 'Shaded: the rest day closing each week (all of the Lantern Day). An empty cell: a week the long day was too short to fill (Titan’s day is 15.95 days, so now and then a week has three).',
    rowHead: 'Week',
    columns: ['First', 'Second', 'Third', 'Rest'].map((c) => ({ label: c, name: c })),
    rows,
    note: 'Titan keeps one face to Saturn, so its day is its 16-day orbit. The settlers make each long day a month and split it by the light under the orange haze into four weeks — Glimmer, Amber, Rust, Murk — of three working days and a rest. A Saturn year is 674.57 long days, so, as the Hebrew calendar adds seven leap months in nineteen years, the settlers add a 675th long day, the Lantern Day, in four years of every seven: a whole Titan day of holiday that keeps their count within half a long day of the true equinox.',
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
    title: `Meeting ${meetingNo} · ${lensNames('uranus', 'settlers').panels[d.panel - 1].en}`,
    facePrefix: `Meeting ${meetingNo}`,
    subtitle: 'Titania weeks of nine sleeps; months from one meeting of Titania and Oberon to the next',
    key: 'Shaded: Rest and Hearth, the two rest days. ◆ a Meeting, the start of a month. An empty cell: a week one sleep short (Titania’s orbit is 8.7 days).',
    rowHead: 'Week',
    columns: names.map((n, i) => ({ label: n, name: n, sub: `${i + 1}` })),
    rows,
    note: 'The Generations live on Titania, which keeps one face to Uranus and goes round it in 8.7 days: their week, nine sleeps with Rest and Hearth off (eight sleeps about one week in three). Their month runs from one meeting of Titania and Oberon to the next, every 24.6 days. Weeks and meetings are counted from the start of the panel, at mean rates.',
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
  const quintet = Math.floor((d.tritonCycle - 1) / 5) + 1;
  const week = ((d.tritonCycle - 1) % 5) + 1;
  const day = Math.min(d.stationDay, 6);
  return { shelf, volume, quintet, week, day, text: `${shelf}.${volume}.${quintet}.${week}.${day}` };
}

/** Neptune (Triton): backward weeks of six sleeps, five to a quintet. */
function neptuneSettlers(cal, d) {
  const W = WEEKS.neptune.settlers;
  const quintet = Math.floor((d.tritonCycle - 1) / 5) + 1;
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
    key: 'Dial: Triton on its backward orbit. Shaded: the feast, the day of rest. An empty cell: a week one sleep short (Triton’s day is 5.88 days).',
    rowHead: 'Week',
    columns: W.days.map((n, i) => ({ label: n, name: n, sub: `${6 - i}` })),
    rows,
    note: `Triton keeps one face to Neptune, so its day is its 5.88-day backward orbit: the Archivists’ week, counted down from Ledger to the Feast, their rest day; about one week in eight is a sleep short. Five weeks make a quintet, about 29 days, close enough to an Earth month for keeping in touch with Earth. In their records a day is written as a long count, as the Maya wrote theirs, largest place first: shelf, volume, quintet, week, day — today ${lc.text}: shelf ${lc.shelf}, volume ${lc.volume} of it, quintet ${lc.quintet} of the volume, week ${lc.week} of the quintet, day ${lc.day} of the week.`,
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
    key: 'Each row a beat (the week), with the stretch it is mostly in. Shade and number: the warmth reaching the ice that day (°C, blurred and about three weeks late).',
    rowHead: 'Beat',
    columns: Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: `The Underfrost never see the sun. The heat of each Mercury noon soaks down through the rock and reaches the crater ice weeks late and blurred, and they live by its stretches — Deep cold, Stirring, Warming, Glow, Cooling — counted in beats of eight pulse-days. The felt warmth here is a story model — the surface temperature about ${lag} days before, averaged over nineteen days — not a calculation of heat flow. This orbit: ${runs.map((r) => `${r.state} ${r.items.length}`).join(', ')} days.`,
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
    key: `Each row a turn, the Veil’s week, named Maya-fashion by its number and the Embrace (${rows.length > 1 ? `1 ${name} … ${rows.length} ${name}` : `1 ${name}`}), with the Visitor’s distance that turn (AU). Its four phases: Open and Bask in the sunlight (full disc), Fold and Dream in the dark (hollow).`,
    rowHead: 'Turn',
    columns: PHASES.map(([name], k) => ({ label: name, name, sub: k < 2 ? 'light' : 'dark' })),
    rows,
    note: `The Veil keep the same divisions as the Cloudborne, in their own words. A turn is their week: the winds carry them once round the world in about four Earth days, and they Open to the returning light, Bask, Fold at dusk and Dream through the dark. Their months are the Five Embraces, the arcs of the orbit where the Visitor comes closest — Aru the Ember, Ilo the Pearl, Sela the Hush, Vey the Spark, Nima the Drift, in the order it embraces them, one every 584 days; the next is ${nextName} (${when(soonest.visit)}). Each week is a word, Maya-fashion: its turn number and its Embrace, from 1 ${name} to ${rows.length} ${name}. Between embraces the Visitor shrinks to a faint spark and swells again: the distance beside each turn shows it.`,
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
    key: 'Rows: fronts, the weeks of passing weather (2–7 sols), or calm ten-sols when no fronts pass. Through a front each sol is Swell, Crest, Ebb or Still (the rest day, shaded), its bar the front’s swell; in the calm, ten-sols, each sol named in the header from Seep to Still (the rest), each bar the season’s air (0–100%).',
    rowHead: 'Week',
    columns: CALM.map(([n, what], i) => ({ label: n, name: n, sub: `${i + 1}`, title: `${n}, sol ${i + 1} of a calm ten-sol: ${what}` })),
    rows: rows.slice(from, from + 10),
    note: `The Deep Brine never see the sky; they feel the air through the rock. Their day is the sol as the air tide: the pressure swells in the morning (the Great Swell), falls through the day to its lowest in the afternoon (the Long Ebb), swells a little into the night (the Lesser Swell) and ebbs before dawn (the Lesser Ebb), pumping air in and out of the ground. Their week is the front: in northern autumn and winter weather systems roll past every few sols, as Viking Lander 2 recorded (periods near 2–3, 4–5 and 6–7 sols), each felt as a swell; Still, its last sol, is a rest. Around the northern winter solstice and through spring and summer the fronts stop, and they count the calm in ten-sols named for the brine’s slow round in the pores: Seep, Bead, Gather, Pool, Brim, Spill, Sink, Settle, Salt, and Still, a rest. Their months are the four breaths of the year. The tides and the year’s breath are schematics of the Viking and Curiosity records; real fronts cannot be foretold sol by sol, so the fronts here are a typical sequence for the season.`,
  };
}

/** Uranus: the Migrants follow the light under the ice, in stretches of how fast it moves between the poles. */
function uranusIndigenous(cal, d) {
  const N = lensNames('uranus', 'indigenous');
  const g0 = gregorianFromFixed(Math.floor(d.panelStart)).year;
  const end = d.yearStart + ((d.yearEnd - d.yearStart) * d.panel) / 4;
  const g1 = gregorianFromFixed(Math.floor(end)).year;
  const sel = gregorianFromFixed(cal.lastRd);
  const dec = (y) => P.sunFromPlanet('uranus', fixedFromGregorian({ year: y, month: 7, day: 1 })).declination;
  const items = [];
  for (let y = g0; y <= g1; y += 1) {
    const rate = (dec(y + 1) - dec(y - 1)) / 2;
    const a = Math.abs(rate);
    const pace = a >= 6 ? 'Sprint' : a >= 3 ? 'March' : a >= 1 ? 'Slow' : 'Linger';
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
    key: 'Each row a leg, with its length in years. Bar: where the light stands (up north); number: how fast it moves, degrees of latitude a year.',
    rowHead: 'Leg',
    columns: Array.from({ length: 7 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: `The Migrants follow the warmth under Titania’s ice as the light moves between Uranus’s poles, and its pace sets theirs: a Sprint near the equinoxes, when the light crosses latitudes fastest, a March and a Slow between, and a Linger at the solstices, when it stands over a pole. This panel: ${runs.map((r) => `${r.state} ${r.items.length}`).join(', ')} years.`,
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
    title: `${lensNames('neptune', 'indigenous').year.en} ${d.year} · Triton’s seasons`,
    subtitle: 'Seasons of Triton, as the Fallen feel the geysers wake and sleep',
    key: 'Each row a season, with its length in years; each cell five years. Bar and number: where the Sun stands on Triton, up for north, to ±52°.',
    rowHead: 'Season',
    columns: Array.from({ length: 6 }, (_, i) => ({ label: String(i + 1) })),
    rows,
    note: `Triton’s orbit is almost perfectly round, so Neptune’s pull on it hardly changes: the Fallen feel no short tide. What they feel is Triton’s long seasons, from Neptune’s 165-year orbit and the 688-year swing of Triton’s tilted, backward orbit: when the Sun stands deep in the south, the southern cap warms and the nitrogen geysers erupt, as Voyager 2 saw in 1989. Triton’s pole from the IAU rotation model. This Neptune year: ${runs.map((r) => `${r.state} ${r.items.length * 5}`).join(', ')} years.`,
  };
}

const PROVIDERS = { mercury, venus, mars, jupiter, saturn, uranus, neptune };

/** The calendar card for a planetary calendar at date d (selected Earth date rd). */
export function planetGrid(cal, d, rd) {
  const g = PROVIDERS[cal.planet]?.({ ...cal, lastRd: rd }, d);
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
