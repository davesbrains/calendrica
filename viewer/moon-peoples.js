// The peoples of the moons: the Settlers and Indigenous tabs of the Moons row.
// Peoples who already had a home on a planet's tab move to their moon here
// (the Callistans, Tideborn, Titan settlers, Slow Ones, Generations, Migrants,
// Archivists and Fallen): their calendars, stories and science are read
// through their planet's calendar. New peoples are defined here from each
// moon's own physics: lunar colonists, a volcano watch on Io, two peoples of
// Ganymede, and the Ventkin of Enceladus. A made-up setting on real astronomy.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { planetary as P, astronomy as A, gregorianFromFixed, gregorian } from '../src/index.js';
import { getLens, setLens, lensNames } from './planet-lens.js';
import { moonPeopleCard } from './planet-grids.js';
import { drawStory, peopleCard, fmtDate, until } from './planet-stories.js';
import { drawPeopleScience, drawPeopleSection, chart, logBars } from './planet-peoples.js';

const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (h) => `${pad2(Math.floor(h))}:${pad2(Math.floor((h % 1) * 60))}`;
const fmtDay = (t) => { const g = gregorianFromFixed(Math.floor(t)); return `${g.day} ${gregorian.monthName(g.month).slice(0, 3)} ${g.year}`; };
const firstNoon = (t) => Math.floor(t - 0.5) + (t - 0.5 > Math.floor(t - 0.5) ? 1 : 0);
/** The planet's phase as an angle for moonPath: new (0°) at local noon, full (180°) at local midnight. */
const planetPhaseDeg = (localTime) => ((localTime * 15 + 180) % 360);
const eclipseBetween = (moon, t0, t1, n = 16) => d3.range(0, 1.0001, 1 / n).some((f) => P.moonSky(moon, t0 + f * (t1 - t0)).eclipsed);
/** The moment, at or before t, when the moon's local time (where its planet is overhead) was h. */
const lastLocal = (moon, t, h) => t - (((P.moonSky(moon, t).localTime - h + 48) % 24) / 24) * P.moonDayLength(moon);

/** The face line for a grid: its current row and cell, as the planet faces show them. */
function lineFromGrid(g) {
  if (!g) return null;
  for (const r of g.rows) {
    const i = r.cells.findIndex((c) => c?.current);
    if (i < 0) continue;
    const row = r.name ?? r.label;
    const prefix = g.facePrefix && g.facePrefix !== row && g.facePrefix !== r.label ? `${g.facePrefix} · ` : '';
    return `${prefix}${row} · ${r.cells[i].name ?? g.columns[i]?.name ?? g.columns[i]?.label}`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// The Moon: lunar colonists.

const LUNAR_WEEKS = [
  ['Full Earth', 0, 'the long night; Earth full overhead, lighting the ground blue-white'],
  ['Sunrise', 6, 'the Sun comes up over the horizon; Earth half lit'],
  ['New Earth', 12, 'high noon; Earth a dark disc ringed with light'],
  ['Sunset', 18, 'the Sun goes down; Earth half lit again'],
];
const LUNAR = {
  card: {
    name: 'The Lunar Colonies',
    where: 'Domes in the near-side lava plains, under a sky where Earth never moves',
    basis: 'Plans for long-stay bases (NASA’s Artemis programme, China and Russia’s International Lunar Research Station). Water ice has been found in the Moon’s permanently shadowed polar craters (LCROSS, 2009; Chandrayaan-1).',
    story: 'The colonists keep Earth’s 24-hour days for sleep and for talking to home, but the Moon sets the real rhythm: about two weeks of glaring light, then two weeks of night. Work moves outside in the light and indoors in the dark. Earth hangs in one spot in their sky, nearly four times as wide as the Moon looks from Earth, and goes through phases opposite to the Moon’s.',
    time: 'Their month is the lunar day, 29.5 Earth days from one sunrise to the next, in four weeks named for how Earth looks: Full Earth (the middle of the night), Sunrise, New Earth (noon) and Sunset.',
    voice: 'At home they look up and watch the Moon change. Here we look up and watch Earth turn: Africa, then the Atlantic, then the Americas, every single day.',
    today: (c) => `Earth is ${Math.round(c.d.planetLit * 100)}% lit; it is ${c.d.localTime >= 6 && c.d.localTime < 18 ? 'lunar daytime' : 'the lunar night'} at the sub-Earth point.`,
  },
  holidays: [
    { name: 'Sunrise', when: 'each lunar day, when the Sun comes up after two weeks of night', next: (c) => c.t + (((6 - c.d.localTime + 24) % 24) / 24) * c.d.dayLength },
    { name: 'The Long Night', when: 'the middle of the lunar night, with Earth full overhead', next: (c) => c.t + (((24 - c.d.localTime) % 24) / 24) * c.d.dayLength },
    {
      name: 'The Red Earth', when: 'a lunar eclipse, seen from the Moon: the Sun hides behind Earth, and Earth’s edge glows red with every sunrise and sunset on Earth at once', approx: true,
      next: (c) => { let f = A.lunarPhaseAtOrAfter(180, c.t); for (let k = 0; k < 40; k += 1) { if (P.moonSky('moon', f).eclipsed) return f; f = A.lunarPhaseAtOrAfter(180, f + 20); } return null; },
    },
  ],
  deep: 'The Moon probably formed 4.5 billion years ago, when a Mars-sized world struck the young Earth and the debris gathered in orbit. It has been drifting away ever since, about 3.8 cm a year, measured with lasers bounced off mirrors the Apollo astronauts left behind.',
  grid(cal, d, rd) {
    const t = rd + 0.5;
    const S = d.dayLength;
    // The month runs from three local hours before midnight, so each week is centred on its moment.
    let m0 = lastLocal('moon', t, 21);
    const rows = LUNAR_WEEKS.map(([name, h, what], k) => {
      const w0 = m0 + (k * S) / 4;
      const w1 = w0 + S / 4;
      const cells = [];
      for (let r = firstNoon(w0); r + 0.5 < w1 && cells.length < 8; r += 1) {
        const sky = P.moonSky('moon', r + 0.5);
        const red = eclipseBetween('moon', r, r + 1, 24);
        cells.push({ label: gregorianFromFixed(r).day, rd: r, current: r === Math.floor(t), name: `${fmtDay(r)}`, title: `${name} week · ${fmtDay(r)} · Earth ${Math.round(sky.planetLit * 100)}% lit · ${sky.localTime >= 6 && sky.localTime < 18 ? 'lunar day' : 'lunar night'}${red ? ' · the Red Earth: a lunar eclipse' : ''}`, glyph: { type: 'planet', phase: planetPhaseDeg(sky.localTime), eclipse: red } });
      }
      return { label: name, name: `${name} week`, title: `${name} week: ${what}`, cells };
    });
    return {
      title: `Lunar day ${d.day} · ${d.year}`,
      facePrefix: `Lunar day ${d.day}`,
      subtitle: 'The lunar day, 29.5 Earth days, in four weeks named for how Earth looks',
      key: 'Each row a week, each cell an Earth day (U.T. date). Disc: Earth as it looks from the near side. Silver ring: the Red Earth, a lunar eclipse.',
      rowHead: 'Week',
      columns: Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1) })),
      rows,
      note: 'The colonists sleep and work by Earth’s 24-hour clock, but plan by the lunar day: outside work in the two weeks of light, indoor work through the two weeks of night. Their weeks are named for how Earth looks, because Earth is the one thing in their sky that never moves.',
    };
  },
  science: {
    title: 'Two weeks of light: the science behind the lunar colonies',
    intro: 'The Moon has no air to hold heat or spread it around. In the two weeks of sunlight the ground heats to over 100 °C; through the two weeks of night it cools to below −170 °C. Only a few metres down, the temperature hardly changes at all, which is one reason bases would be buried under soil.',
    chart(section, { d, rd }) {
      const S = d.dayLength;
      const t0 = lastLocal('moon', rd + 0.5, 0);
      const temp = (x) => {
        const lt = (x / S) * 24;
        if (lt > 6 && lt < 18) { const cz = Math.sin((Math.PI * (lt - 6)) / 12); return 390 * Math.max(cz, 0.05) ** 0.25 - 273; }
        const since = ((lt - 18 + 24) % 24) * (S / 24) * 24; // Earth hours since sunset
        return 95 + 60 * Math.exp(-since / 40) - 273;
      };
      chart(section, {
        x: [0, S], y: [-200, 140], yTicks: [-150, -100, -50, 0, 50, 100], xLabel: 'Earth days from local midnight, through one lunar day', yLabel: '°C at the surface',
        series: [{ pts: d3.range(0, S, 0.1).map((x) => ({ x, y: temp(x) })), cls: 'pc-main' }], now: rd + 0.5 - t0,
        bands: [{ x0: S / 4, x1: (3 * S) / 4, label: 'daylight', cls: '' }],
        aria: 'Surface temperature through a lunar day',
      });
    },
    caption: 'Surface temperature at the Moon’s equator through one lunar day (a simplified curve, after the measurements of NASA’s Lunar Reconnaissance Orbiter).',
    why: [
      'The Moon keeps one face toward Earth, so its day lasts a whole orbit: 29.5 Earth days. People can’t sleep on a two-week cycle, so the colonists keep Earth’s 24-hour days for living, and the lunar day for planning, like farmers keeping a clock and a calendar of seasons.',
      'Earth hangs in one fixed spot in the sky of the near side, so it is the colonists’ great clock: full in the middle of the night, dark at noon, and spinning once a day so different continents come round.',
    ],
    life: [
      ['Water', 'Polar ice', 'Ice in the dark polar craters can be mined for drinking water, air (oxygen) and rocket fuel (hydrogen).'],
      ['Power', 'Surviving the night', 'Solar panels go dark for two weeks at a time, so bases need big batteries, or small nuclear reactors.'],
      ['Danger', 'Dust and radiation', 'Moon dust is sharp and clingy, never smoothed by wind or water. With no air or magnetic field, radiation from the Sun and space reaches the ground, so homes are buried under metres of soil.'],
      ['Food', 'Greenhouses', 'Crops grow under lamps through the night and in filtered sunlight through the day.'],
    ],
  },
};

// ---------------------------------------------------------------------------
// Io: the Kiln Watch, a volcano observatory.

const KILN = {
  card: {
    name: 'The Kiln Watch',
    where: 'A buried, shielded observatory on the plains near Loki Patera, Io’s largest lava lake',
    basis: 'Io has about 400 active volcanoes, the most of any world (Voyager, Galileo, Juno). Loki Patera, a lava lake about 200 km across, brightens and fades in a cycle of roughly 1.3 to 1.5 years.',
    story: 'Nobody would choose to live on Io: Jupiter’s radiation there would kill an unshielded person within a day. The Kiln Watch is a small crew of volcano scientists in a station buried under rock, running robots on the surface and watching the volcanoes that are reshaping Io faster than anywhere else in the solar system.',
    time: 'An Io day is 42.5 hours, too long to live by, so the Watch splits each “turn” in two: a night half and a day half, each about 21 hours, a good length for a sleep. Like the Hebrew day, a turn begins at sunset. Four turns are exactly one orbit of Ganymede, so their four-turn week keeps step with the Callistans’ week.',
    voice: 'Every turn the Sun goes out for two hours behind Jupiter, and the only light left is the lava. We call it the Blink, and nobody works through it.',
    today: (c) => `${c.d.localTime >= 6 && c.d.localTime < 18 ? 'The day half' : 'The night half'} of the turn; Jupiter ${Math.round(c.d.planetLit * 100)}% lit.`,
  },
  holidays: [
    { name: 'The Blink', when: 'every turn: around noon Jupiter hides the Sun for about two hours, all year round', next: (c) => c.t + (((12 - c.d.localTime + 24) % 24) / 24) * c.d.dayLength },
    { name: 'Loki’s Turn', when: 'when Loki Patera’s lava lake brightens, roughly every 1.3–1.5 years (irregular; watched, not calculated)' },
  ],
  deep: 'Io’s surface is the youngest in the solar system: its volcanoes repave it so fast that no impact craters survive. Every crater-free square kilometre is a reminder of how hard Jupiter squeezes it.',
  grid(cal, d, rd) {
    const t = rd + 0.5;
    const S = d.dayLength;
    const turnStart = lastLocal('io', t, 18);
    const firstDusk = lastLocal('io', d.yearStart + S, 18);
    const turnNo = Math.round((turnStart - firstDusk) / S) + 1;
    const week = Math.ceil(turnNo / 4);
    const rows = [];
    for (let w = week - 2; w <= week + 3; w += 1) {
      const cells = [];
      for (let k = 0; k < 4; k += 1) {
        const ts = firstDusk + ((w - 1) * 4 + k) * S;
        for (const [half, h0] of [['night', 0], ['day', 0.5]]) {
          const a = ts + h0 * S;
          const b = a + S / 2;
          const blink = half === 'day' && eclipseBetween('io', a, b, 24);
          cells.push({
            label: `${pad2(gregorianFromFixed(Math.floor(a)).day)}`,
            rd: Math.floor(a + S / 4),
            current: t >= a && t < b,
            name: `turn ${k + 1}, ${half} half`,
            title: `Week ${w}, turn ${k + 1}, ${half} half · from ${fmtDay(a)} ${hhmm(((a % 1) + 1) % 1 * 24)} U.T., about 21 hours${blink ? ' · the Blink: Jupiter hides the Sun' : ''}`,
            glyph: { type: 'planet', phase: planetPhaseDeg(half === 'day' ? 12 : 0), eclipse: blink },
            rest: blink,
          });
        }
      }
      rows.push({ label: `Week ${w}`, cells });
    }
    return {
      title: `Week ${week} · Jupiter Year ${d.year}`,
      facePrefix: `Week ${week}`,
      subtitle: 'Weeks of four turns, each turn a night half and a day half of about 21 hours',
      key: 'Disc: Jupiter as it looks from the station (full at midnight, dark at noon). Silver ring and shading: the Blink, when Jupiter hides the Sun. Numbers: the Earth date each half begins.',
      rowHead: 'Week',
      columns: [1, 2, 3, 4].flatMap((k) => [{ label: `${k} night`, name: `Turn ${k} night` }, { label: `${k} day`, name: `Turn ${k} day` }]),
      rows,
      note: 'Io’s day lasts 42.5 hours, one trip around Jupiter. The Watch halves it into a night half and a day half of about 21 hours, each a sleep, and begins each turn at sunset. Four turns are one orbit of Ganymede (Io, Europa and Ganymede go round 4, 2 and 1 times in the same time), so their week matches the Callistans’. The Blink comes every day half, all year, because Io orbits so close to Jupiter that it always passes through its shadow.',
    };
  },
  science: {
    title: 'The furnace: the science behind the Kiln Watch',
    intro: 'Io is squeezed by Jupiter on every orbit. Its orbit is kept slightly oval by Europa and Ganymede pulling on it in rhythm, so Jupiter’s grip tightens and loosens every 42.5 hours, flexing Io’s rock up and down by tens of metres. That flexing heats Io’s inside so much that it pours out of 400 volcanoes.',
    chart(section) {
      logBars(section, {
        domain: [0.01, 10], unit: 'heat flowing out of the ground, watts per square metre', aria: 'Heat flow out of the ground on Io, Earth and the Moon',
        rows: [
          { label: 'Io (home)', value: 2.5, note: 'about 2.5, mostly from tides', home: true },
          { label: 'Earth', value: 0.087, note: 'about 0.09, mostly from radioactivity' },
          { label: 'The Moon', value: 0.02, note: 'about 0.02' },
        ],
      });
    },
    caption: 'Average heat flowing out of the ground (approximate). Io loses heat about 30 times faster than Earth, all of it from being squeezed.',
    why: [
      'An Io day is one orbit, 42.5 hours. The Watch halves it into two sleeps, and starts each turn at sunset, as the Hebrew calendar starts each day at sunset.',
      'Because Io orbits close to Jupiter, right in its equator, it passes through Jupiter’s shadow every single day: the Blink. Four Io turns make exactly one Ganymede orbit, so the Watch’s weeks match the Callistans’, which makes radio schedules simple.',
    ],
    life: [
      ['Shelter', 'Buried and shielded', 'Radiation on Io’s surface is about 36 sieverts a day, deadly within hours. The station is buried under rock, and people go outside only through robots.'],
      ['Supplies', 'From Callisto', 'Io has no water at all, only sulfur and rock. Water, food and air come by ship from Callisto.'],
      ['Work', 'Watching the volcanoes', 'Lava lakes, plumes 300 km high and new lava flows: the Watch maps the changes every turn.'],
      ['Wild life', 'None', 'Io is too hot, too dry and too irradiated for life as we know it.'],
    ],
  },
};

// ---------------------------------------------------------------------------
// Ganymede: the Wardens (settlers) and the Layered (indigenous).

const SWEEP = 1 / (1 / (9.92496 / 24) - 1 / 7.15455296); // Jupiter's magnetic field sweeping past Ganymede: about 10.53 hours
const WARDENS = {
  card: {
    name: 'The Wardens of Ganymede',
    where: 'Towns under the bright grooved ice, sheltered by Ganymede’s own magnetic field',
    basis: 'Ganymede is the only moon with its own magnetic field (Galileo, 1996), which turns aside some of Jupiter’s radiation. Hubble watched Ganymede’s auroras rock back and forth with Jupiter’s spinning magnetic field, and showed that a salty ocean lies deep below (2015).',
    story: 'Ganymede’s little magnetic bubble makes it safer than Europa, though not as safe as Callisto, and its ice hides more water than all of Earth’s oceans. The Wardens settled it to study that ocean and to guard it: they are sworn not to drill into it, and they share Ganymede with the Layered, who live far below.',
    time: 'A Ganymede day lasts 7.15 Earth days, one orbit of Jupiter: about 3½ days of light, 3½ of dark. Their clock is the sweep: every 10.5 hours Jupiter’s tilted magnetic field sweeps past and rocks Ganymede’s auroras. Two sweeps make a sleep, eight sleeps a Ganymede day, and the three-and-a-half hours left over are the Slack, a short holiday.',
    voice: 'The instruments chirp at every sweep. After a year here you wake up just before they do.',
    today: (c) => `Jupiter ${Math.round(c.d.planetLit * 100)}% lit; ${c.d.localTime >= 6 && c.d.localTime < 18 ? 'daytime' : 'night'} on the Jupiter-facing side.`,
  },
  holidays: [
    { name: 'The Slack', when: 'the three and a half hours at the end of each Ganymede day, after the eighth sleep: a short holiday', next: (c) => c.d.dayStart + 8 * 2 * SWEEP + (c.d.dayStart + 16 * SWEEP < c.t ? c.d.dayLength : 0) },
    { name: 'The Dark Noon', when: 'in the eclipse seasons, Jupiter hides the Sun at noon on every Ganymede day', next: (c) => (P.eclipseSeason('ganymede', c.t) ? c.t + (((12 - c.d.localTime + 24) % 24) / 24) * c.d.dayLength : null) },
  ],
  deep: 'Ganymede is bigger than the planet Mercury. Its dark regions are about four billion years old, covered in craters; its bright regions are younger ice, torn into long grooves when the moon’s crust stretched.',
  grid(cal, d, rd) {
    const t = rd + 0.5;
    const S = d.dayLength;
    const rows = [];
    for (let k = -2; k <= 3; k += 1) {
      const start = d.dayStart + k * S;
      const cells = [];
      for (let j = 0; j < 9; j += 1) {
        const a = start + j * 2 * SWEEP;
        const b = j < 8 ? a + 2 * SWEEP : start + S;
        const mid = (a + b) / 2;
        const sky = P.moonSky('ganymede', mid);
        const ecl = eclipseBetween('ganymede', a, b, 24);
        cells.push({
          label: pad2(gregorianFromFixed(Math.floor(a)).day),
          rd: Math.floor(mid),
          current: t >= a && t < b,
          name: j < 8 ? `sleep ${j + 1}` : 'the Slack',
          title: `Day ${d.day + k}, ${j < 8 ? `sleep ${j + 1} (two sweeps, about 21 hours)` : 'the Slack (about 3.5 hours): a short holiday'} · from ${fmtDay(a)} ${hhmm(((a % 1) + 1) % 1 * 24)} U.T. · ${sky.localTime >= 6 && sky.localTime < 18 ? 'daylight' : 'night'}${ecl ? ' · the Dark Noon: Jupiter hides the Sun' : ''}`,
          glyph: { type: 'planet', phase: planetPhaseDeg(sky.localTime), eclipse: ecl },
          rest: j === 8,
        });
      }
      rows.push({ label: `Day ${d.day + k}`, cells });
    }
    return {
      title: `Ganymede day ${d.day} · Jupiter Year ${d.year}`,
      facePrefix: `Day ${d.day}`,
      subtitle: 'Each Ganymede day in eight sleeps of two sweeps, and the Slack',
      key: 'Disc: Jupiter as it looks from the near side. Silver ring: the Dark Noon, an eclipse. Shaded: the Slack. Numbers: the Earth date each sleep begins.',
      rowHead: 'Day',
      columns: [...Array.from({ length: 8 }, (_, i) => ({ label: `Sleep ${i + 1}`, name: `Sleep ${i + 1}` })), { label: 'Slack', name: 'Slack', sub: 'rest' }],
      rows,
      note: 'Jupiter spins every 9.9 hours, and its magnetic field is tilted, so as it spins the field sweeps past Ganymede every 10.5 hours, rocking Ganymede’s auroras. The Wardens time their shifts by these sweeps: two make a sleep, eight sleeps make a Ganymede day of 7.15 Earth days, and the Slack takes up the rest. Sweeps here are counted from the start of each day; their real timing depends on Jupiter’s magnetic longitude, which is not modelled.',
    };
  },
  science: {
    title: 'A moon with a shield: the science behind the Wardens',
    intro: 'Ganymede is the largest moon in the solar system and the only one that makes its own magnetic field. The field is weak, but it carves a small bubble out of Jupiter’s much bigger one, turning aside some of the radiation, especially near Ganymede’s equator.',
    chart(section, { d, rd }) {
      const S = d.dayLength;
      const t0 = d.dayStart;
      chart(section, {
        x: [0, S], y: [0, 1.05], yTicks: [0, 0.5, 1], yFmt: (v) => `${Math.round(v * 100)}%`, xLabel: 'Earth days through this Ganymede day', yLabel: 'Jupiter lit',
        series: [{ pts: d3.range(0, S, 0.02).map((x) => ({ x, y: P.moonSky('ganymede', t0 + x).planetLit })), cls: 'pc-main' }], now: rd + 0.5 - t0,
        bands: d3.range(0, 8).map((j) => ({ x0: j * 2 * SWEEP, x1: (j + 1) * 2 * SWEEP, label: `${j + 1}`, cls: j % 2 ? 'alt' : '' })),
        aria: 'How much of Jupiter is lit through a Ganymede day, with the eight sleeps',
      });
    },
    caption: 'Through one Ganymede day, Jupiter goes from full (local midnight) to dark (noon) and back. The bands are the Wardens’ eight sleeps; the last sliver is the Slack.',
    why: [
      'A Ganymede day is one orbit of Jupiter, 7.15 Earth days, almost exactly a week. The Wardens keep it as their week, and split it by the one clock they can feel in their instruments: Jupiter’s magnetic field sweeping past every 10.5 hours.',
      'Eight sleeps of two sweeps don’t quite fill a Ganymede day, so the few hours left become the Slack, a short holiday, the way the ancient Egyptians kept five extra days at the end of their year.',
    ],
    life: [
      ['Shelter', 'Under the shield', 'The magnetic field and a few metres of ice keep radiation low enough to live in the bright terrain near the equator.'],
      ['Water', 'Ice everywhere', 'Ganymede is about half ice, so water and oxygen are easy. The deep ocean is off limits: the Wardens are sworn not to drill.'],
      ['Food', 'Lamp farms', 'Sunlight is 1/27 of Earth’s, so crops grow under lamps.'],
      ['Neighbours', 'The Layered', 'Far below, in an ocean between two layers of ice, live the Layered. Contact is by slow electric signals sent down through the ice.'],
    ],
  },
};

const PASSING = 1 / (1 / 3.551181041 - 1 / 7.15455296); // Europa overtaking Ganymede: about 7.05 days
const lastPassing = (t) => t - ((((P.moonMeanLongitude('europa', t) - P.moonMeanLongitude('ganymede', t)) % 360) + 360) % 360) / 360 * PASSING;
/** Europa's tidal pull on Ganymede at moment t, from 0 (Europa on the far side of Jupiter) to 1 (passing), by the inverse cube of their distance. */
function europaTug(t) {
  const aE = 671100;
  const aG = 1070400;
  const phi = ((P.moonMeanLongitude('europa', t) - P.moonMeanLongitude('ganymede', t)) * Math.PI) / 180;
  const dist = Math.sqrt(aE * aE + aG * aG - 2 * aE * aG * Math.cos(phi));
  const near = aG - aE;
  const far = aG + aE;
  return ((1 / dist ** 3) - (1 / far ** 3)) / ((1 / near ** 3) - (1 / far ** 3));
}
const LAYERED = {
  card: {
    name: 'The Layered',
    where: 'A salty ocean about 150 km down, sandwiched between the ice above and denser ice below',
    basis: 'Hubble’s 2015 measurements of Ganymede’s rocking auroras showed a salty ocean about 100 km deep under a crust about 150 km thick. Models suggest it may be layered, with water and different kinds of ice stacked like a club sandwich.',
    story: 'The Layered live in the dark between two kinds of ice: ordinary ice above, and below it ice squeezed so hard it is denser than the water. Their ocean is salty, so it carries electricity, and every time Jupiter’s magnetic field sweeps past it drives a pulse of electric current through their world. They feel each sweep as a shiver.',
    time: 'Their day is the sweep, 10.5 hours, felt as an electric shiver. Their week runs from one Passing to the next, every 7.05 days, when Europa overtakes Ganymede and its faint pull is strongest: about 16 sweeps.',
    humans: 'Loud, bright beings of the hard outside, whose machines buzz through the ice. Their word for the Wardens means “the ones who knock but do not enter”.',
    today: (c) => `Europa’s pull is at ${Math.round(europaTug(c.t) * 100)}% of its Passing peak.`,
  },
  holidays: [
    { name: 'The Passing', when: 'every 7.05 days, when Europa overtakes Ganymede and its pull is strongest', next: (c) => lastPassing(c.t) + PASSING },
    { name: 'The Long Shiver', when: 'each sweep: Jupiter’s magnetic field passing over, about every 10.5 hours' },
  ],
  meet: 'The Wardens came looking for the ocean and found it already speaking. The Layered answered the first radar pulses from the surface by shifting their own currents, the first conversation between the two, which took eleven Earth years to understand.',
  grid(cal, d, rd) {
    const t = rd + 0.5;
    const p0 = lastPassing(t);
    const week = Math.round((p0 - lastPassing(d.yearStart + PASSING)) / PASSING) + 1;
    const rows = [];
    for (let k = -2; k <= 3; k += 1) {
      const start = p0 + k * PASSING;
      const cells = [];
      for (let j = 0; j < 17 && start + j * SWEEP < start + PASSING; j += 1) {
        const a = start + j * SWEEP;
        const b = Math.min(a + SWEEP, start + PASSING);
        const tug = europaTug((a + b) / 2);
        cells.push({
          label: j + 1,
          rd: Math.floor((a + b) / 2),
          current: t >= a && t < b,
          name: `sweep ${j + 1}`,
          title: `Passing week ${week + k}, sweep ${j + 1} · from ${fmtDay(a)} ${hhmm(((a % 1) + 1) % 1 * 24)} U.T. · Europa’s pull ${Math.round(tug * 100)}% of its peak`,
          glyph: { type: 'tide', level: tug },
        });
      }
      rows.push({ label: `Passing ${week + k}`, cells });
    }
    return {
      title: `Passing ${week} · Jupiter Year ${d.year}`,
      facePrefix: `Passing ${week}`,
      subtitle: 'Weeks from one Passing of Europa to the next, in sweeps of Jupiter’s magnetic field',
      key: 'Each row a week, from one Passing (Europa overtaking Ganymede) to the next; each cell a sweep of about 10.5 hours. Wave: Europa’s pull, strongest at the Passing.',
      rowHead: 'Week',
      columns: Array.from({ length: 17 }, (_, i) => ({ label: String(i + 1) })),
      rows,
      note: 'The Layered feel two things: the electric shiver of each sweep of Jupiter’s magnetic field (their day), and the faint pull of Europa, which peaks every 7.05 days as Europa overtakes Ganymede (their week). Europa’s pull is calculated from the two moons’ distance; sweeps are counted from each Passing, since their real timing depends on Jupiter’s magnetic longitude, which is not modelled.',
    };
  },
  science: {
    title: 'An ocean between the ice: the science behind the Layered',
    intro: 'Ganymede’s ocean is buried deeper than any other we know of. Above it lies a crust of ordinary ice; below it, the pressure is so great that water freezes into denser kinds of ice that sink. The ocean may be stacked in layers between them.',
    chart(section) {
      const svg = section.append('svg').attr('class', 'planet-extra people-chart').attr('viewBox', '0 0 680 300').attr('role', 'img').attr('aria-label', 'A cross-section of Ganymede’s outer layers');
      const y = d3.scaleLinear().domain([0, 800]).range([20, 270]);
      const layers = [[0, 150, 'Ice crust', 'about 150 km of ordinary ice', 'ice'], [150, 250, 'The ocean (home)', 'salty water about 100 km deep', 'water'], [250, 800, 'High-pressure ice', 'denser kinds of ice, squeezed by the weight above', 'rock']];
      let last = -Infinity;
      for (const [a, b, label, note, cls] of layers) {
        svg.append('rect').attr('class', `pc-layer ${cls}`).attr('x', 70).attr('width', 150).attr('y', y(a)).attr('height', y(b) - y(a));
        const ly = Math.max((y(a) + y(b)) / 2 - 2, last + 34);
        last = ly;
        svg.append('text').attr('class', 'pc-bar-label').attr('x', 236).attr('y', ly).text(label);
        svg.append('text').attr('class', 'pc-note').attr('x', 236).attr('y', ly + 14).text(note);
      }
      for (const v of [0, 200, 400, 600, 800]) svg.append('text').attr('class', 'axis-label').attr('x', 62).attr('y', y(v) + 4).attr('text-anchor', 'end').text(v);
      svg.append('text').attr('class', 'axis-label').attr('transform', 'translate(14,150) rotate(-90)').attr('text-anchor', 'middle').text('depth (km)');
    },
    caption: 'Ganymede’s outer layers, from the 2015 Hubble result (crust and ocean depths approximate; the deeper layering is modelled, not measured).',
    look: 'The Layered are flat, broad drifters like living rafts, up to a few metres across, that cling to the underside of the ice ceiling or the top of the dense ice floor. Their bodies are threaded with fine, salty channels that carry electric currents, so each sweep of Jupiter’s field lights them with a faint, crawling shimmer only instruments can see. They have no eyes; they sense electric fields, as sharks and platypuses do on Earth.',
    why: [
      'In the deep ocean there is no light and almost no tide: Ganymede’s orbit is nearly a perfect circle. What does reach them is electricity. Salty water conducts, so each time Jupiter’s tilted magnetic field sweeps past, every 10.5 hours, it drives currents through their whole ocean. That shiver is their day.',
      'Once a week Europa overtakes Ganymede, and its gravity tugs a little harder. The Layered count their weeks from Passing to Passing, about 16 shivers.',
    ],
    life: [
      ['Makers', 'Floor-films', 'Where the ocean touches the dense ice floor, salts and chemicals from deeper rock seep up. Films living on them are the base of the food chain.'],
      ['Grazers', 'Rafts', 'The Layered themselves graze the films, drifting between floor and ceiling.'],
      ['Hunters', 'Sparkers', 'Small hunters that find prey by its electric field, the way sharks do.'],
      ['Rhythm', 'Electric days', 'Each sweep stirs the currents, and the whole ecosystem feeds a little faster with every shiver.'],
    ],
  },
};

// ---------------------------------------------------------------------------
// Enceladus: the Ventkin.

const ENC_P = 1.370218;
const plume = (M) => (1 - Math.cos((M * Math.PI) / 180)) / 2; // weakest closest to Saturn, strongest farthest (Hedman et al. 2013)
const DRAW_PARTS = ['Slack', 'Rising', 'Full draw', 'Falling'];
const VENTKIN = {
  card: {
    name: 'The Ventkin',
    where: 'The ocean under Enceladus’s south pole, beneath the “tiger stripe” cracks',
    basis: 'Cassini flew through Enceladus’s geysers and found salty water, organic molecules, hydrogen (2017) and phosphorus (2023): an ocean with chemical energy that life could use. Tiny silica grains show hot water meeting rock on the sea floor. The geysers spray hardest when Enceladus is farthest from Saturn (Hedman and others, 2013).',
    story: 'The Ventkin live where hot water rises from vents on the ocean floor, 30–40 km below the ice. Above them, the four tiger stripes crack open and squeeze shut as Saturn stretches and squeezes Enceladus on every orbit. When the cracks open, the ocean is drawn upward and sprays out into space. The Ventkin feel the whole ocean pulled upward, once every 33 hours.',
    time: 'Their day is one draw, one orbit of Saturn: 33 hours from slack to full draw and back. Their week is the Twin: two draws, because Enceladus goes round exactly twice for every orbit of the moon Dione, and that rhythm keeps the tides going.',
    humans: 'No human has visited. The Ventkin know humans only as the strange machine that flew through their breath again and again, then fell silent.',
    today: (c) => `The draw is at ${Math.round(plume(P.moonMeanAnomaly('enceladus', c.t)) * 100)}% of its strength.`,
  },
  holidays: [
    { name: 'Full Draw', when: 'every orbit, when Enceladus is farthest from Saturn and the geysers spray hardest', next: (c) => c.t + ((((180 - P.moonMeanAnomaly('enceladus', c.t)) % 360) + 360) % 360) / 360 * ENC_P },
    { name: 'The Pairing', when: 'the start of each Twin, every two draws, in step with Dione' },
  ],
  meet: 'No one has met the Ventkin. They are known only from what Cassini tasted in their spray: salt, sand and the chemicals of life. Some of the Wardens on Ganymede want to send a probe; the Ventkin, if they know, have not said.',
  grid(cal, d, rd) {
    const t = rd + 0.5;
    const M = P.moonMeanAnomaly('enceladus', t);
    // A draw runs from 45° before closest approach (Slack) round to the next.
    const drawStart = t - ((((M + 45) % 360) + 360) % 360) / 360 * ENC_P;
    const first = d.yearStart + ((((315 - P.moonMeanAnomaly('enceladus', d.yearStart)) % 360) + 360) % 360) / 360 * ENC_P;
    const drawNo = Math.round((drawStart - first) / ENC_P) + 1;
    const twin = Math.ceil(drawNo / 2);
    const rows = [];
    for (let w = twin - 2; w <= twin + 3; w += 1) {
      const cells = [];
      for (let k = 0; k < 2; k += 1) {
        const ds = first + ((w - 1) * 2 + k) * ENC_P;
        DRAW_PARTS.forEach((part, q) => {
          const a = ds + (q * ENC_P) / 4;
          const b = a + ENC_P / 4;
          const level = plume(P.moonMeanAnomaly('enceladus', (a + b) / 2));
          cells.push({
            label: `${pad2(gregorianFromFixed(Math.floor(a)).day)}`,
            rd: Math.floor((a + b) / 2),
            current: t >= a && t < b,
            name: `draw ${k + 1}, ${part.toLowerCase()}`,
            title: `Twin ${w}, draw ${k + 1}, ${part} · from ${fmtDay(a)} ${hhmm(((a % 1) + 1) % 1 * 24)} U.T., about 8 hours · the spray at ${Math.round(level * 100)}% of its strength`,
            glyph: { type: 'tide', level },
          });
        });
      }
      rows.push({ label: `Twin ${w}`, cells });
    }
    return {
      title: `Twin ${twin} · Saturn Year ${d.year}`,
      facePrefix: `Twin ${twin}`,
      subtitle: 'Weeks of two draws, each draw in four parts by the strength of the spray',
      key: 'Each row a Twin (two draws); each cell a quarter of a draw, about 8 hours. Wave: how hard the ocean is being drawn up (the geysers’ strength). Numbers: the Earth date each part begins.',
      rowHead: 'Twin',
      columns: [1, 2].flatMap((k) => DRAW_PARTS.map((p) => ({ label: p, name: p, sub: `draw ${k}` }))),
      rows,
      note: 'Saturn squeezes Enceladus hardest when it is closest, which presses the tiger-stripe cracks shut; when Enceladus is farthest, the cracks open and the geysers spray hardest. The Ventkin feel this as a draw on their ocean once every 33-hour orbit. Two orbits make a Twin, because Enceladus goes round twice for each orbit of Dione. The spray strength follows Cassini’s finding in shape (a simplified curve), from the moon’s distance from Saturn.',
    };
  },
  science: {
    title: 'An ocean that sprays into space: the science behind the Ventkin',
    intro: 'Enceladus is only 500 km across, small enough to fit inside the United Kingdom, yet it hides a global ocean under its ice. At its south pole, water sprays out of four long cracks into space, feeding one of Saturn’s rings. The spacecraft Cassini flew through the spray and tasted it.',
    chart(section, { rd }) {
      const t = rd + 0.5;
      const span = 2 * ENC_P;
      const t0 = t - (((P.moonMeanAnomaly('enceladus', t) % 360) + 360) % 360) / 360 * ENC_P;
      chart(section, {
        x: [0, span * 24], y: [0, 1.1], yTicks: [0, 0.5, 1], yFmt: (v) => `${Math.round(v * 100)}%`, xLabel: 'hours from the last closest approach to Saturn', yLabel: 'geyser strength',
        series: [{ pts: d3.range(0, span, 0.01).map((x) => ({ x: x * 24, y: plume(P.moonMeanAnomaly('enceladus', t0 + x)) })), cls: 'pc-main' }], now: (t - t0) * 24,
        notes: [{ x: ENC_P * 12, y: 1.04, text: 'farthest from Saturn: full draw' }],
        aria: 'How hard the geysers spray through two orbits',
      });
    },
    caption: 'The geysers’ strength through two orbits (a simplified curve following Cassini’s measurements: brightest near the farthest point, faint near the closest).',
    look: 'The Ventkin are clusters of soft, pale stalks rooted around the vents, each a few centimetres to a metre tall, swaying with every draw like sea anemones in a current. Their tips are crusted with the fine silica sand that forms where hot vent water meets cold ocean. They have no eyes: in the dark they sense warmth, chemicals and the pull of each draw.',
    why: [
      'The Ventkin cannot see Saturn or the Sun, but every 33 hours the whole ocean above them is drawn upward as the cracks open, and then settles back. That draw is their day.',
      'Enceladus goes round Saturn exactly twice for every orbit of Dione, a larger moon. Dione’s regular tug keeps Enceladus’s orbit slightly oval, which is what keeps the squeezing and the ocean going. The Ventkin count their weeks in Twins, two draws, without knowing Dione exists.',
    ],
    life: [
      ['Makers', 'Hydrogen-eaters', 'Cassini found hydrogen in the spray, made where hot water reacts with rock. On Earth, microbes called methanogens live on hydrogen at deep-sea vents; similar life could be the base of the food chain here.'],
      ['Grazers', 'Stalk-gardens', 'The Ventkin themselves, filtering food from the vent water as each draw sweeps it past.'],
      ['Hunters', 'Drifters', 'Small swimmers that ride the draw up toward the cracks and back, feeding as they go.'],
      ['Rhythm', 'Breathing with Saturn', 'Feeding rises and falls with every draw. Some life is carried up and out through the cracks into space, where Cassini may have tasted it.'],
    ],
  },
};

// ---------------------------------------------------------------------------

/** The peoples moved from a planet's tab: [moon][lens] → the planet whose lens content they use. */
const MOVED = {
  callisto: { settlers: 'jupiter' },
  europa: { indigenous: 'jupiter' },
  titan: { settlers: 'saturn', indigenous: 'saturn' },
  titania: { settlers: 'uranus', indigenous: 'uranus' },
  triton: { settlers: 'neptune', indigenous: 'neptune' },
};
const NEW = { moon: { settlers: LUNAR }, io: { settlers: KILN }, ganymede: { settlers: WARDENS, indigenous: LAYERED }, enceladus: { indigenous: VENTKIN } };

const LENS_LABEL = { science: 'Science', settlers: 'Settlers', indigenous: 'Indigenous' };
/** The name of a moon's people for a lens: a new people's own, or the moved people's from their planet's lens names. */
const peopleName = (moon, lens) => {
  if (NEW[moon]?.[lens]) return NEW[moon][lens].card.name;
  const planet = MOVED[moon]?.[lens];
  if (moon === 'titan' && lens === 'settlers') return 'The Titan settlers';
  const people = planet ? lensNames(moon, lens).people : null;
  return people ? people.replace(/^the /, 'The ') : null;
};

/** The lenses a moon has: Science, and its peoples. */
export const moonLenses = (moon) => ['science', ...['settlers', 'indigenous'].filter((l) => MOVED[moon]?.[l] || NEW[moon]?.[l])];
/** The lens to show: the chosen one if this moon has it, else Science. */
export const effectiveLens = (moon) => (moonLenses(moon).includes(getLens()) ? getLens() : 'science');

/** The lens bar for a moon, with its people's names. */
export function moonLensBar(wrap, moon, onChange) {
  wrap.selectAll('.lens-bar').remove();
  const lenses = moonLenses(moon);
  if (lenses.length < 2) return;
  const bar = wrap.insert('div', ':first-child').attr('class', 'lens-bar').attr('role', 'group').attr('aria-label', 'Whose calendar');
  bar.append('span').attr('class', 'lens-label').text('Names:');
  const now = effectiveLens(moon);
  for (const id of lenses) {
    const people = id === 'science' ? null : peopleName(moon, id);
    bar.append('button').attr('type', 'button').attr('class', 'lens-btn').attr('aria-pressed', String(id === now))
      .text(people ? `${LENS_LABEL[id]} · ${people.replace(/^The /, '')}` : LENS_LABEL[id])
      .on('click', () => { if (id !== now) { setLens(id); onChange(); } });
  }
}

/** The people's name for a moon and lens. */
export const moonPeopleName = peopleName;

const planetCal = (planet) => P.planetaryCalendar(`planet-${planet}`);

/** The people's calendar card for the current lens, or null for Science. */
export function moonPeopleGrid(cal, d, rd) {
  const lens = effectiveLens(cal.moon);
  if (lens === 'science') return null;
  if (NEW[cal.moon]?.[lens]) return NEW[cal.moon][lens].grid(cal, d, rd);
  const planet = MOVED[cal.moon]?.[lens];
  if (!planet) return null;
  const pc = planetCal(planet);
  return moonPeopleCard(cal.moon, lens, pc, pc.dateAt(rd + 0.5), rd);
}

/** The people's date line for the face, or null. */
export function moonPeopleLine(cal, d, rd) {
  const lens = effectiveLens(cal.moon);
  if (lens === 'science') return null;
  if (NEW[cal.moon]?.[lens]) return lineFromGrid(NEW[cal.moon][lens].grid(cal, d, rd));
  const planet = MOVED[cal.moon]?.[lens];
  const pc = planetCal(planet);
  return lineFromGrid(moonPeopleCard(cal.moon, lens, pc, pc.dateAt(rd + 0.5), rd));
}

/** The people's sections below the face: who they are, their holidays, and the science of their world. */
export function drawMoonPeople(extra, cal, d, rd) {
  const lens = effectiveLens(cal.moon);
  if (lens === 'science') return;
  const planet = MOVED[cal.moon]?.[lens];
  if (planet) {
    const pc = planetCal(planet);
    drawStory(extra, pc, rd, lens, cal.moon);
    drawPeopleScience(extra, pc.dateAt(rd + 0.5), pc, rd, lens, cal.moon);
    return;
  }
  const p = NEW[cal.moon][lens];
  const c = { t: rd + 0.5, d };
  const section = extra.append('section').attr('class', 'planet-story');
  section.append('p').attr('class', 'story-note').text('A made-up setting built on real astronomy. Computed from published models (approximate): orbits, the moon’s day, eclipses and the dates of events that follow from them. Invented: the peoples, their names, holidays and civil rules.');
  peopleCard(section.append('div').attr('class', 'story-pair one'), p.card, lens, c);
  if (lens === 'indigenous' && p.meet) {
    section.append('h4').attr('class', 'story-sub').text('Meeting the settlers');
    section.append('p').text(p.meet);
  }
  section.append('h4').attr('class', 'story-sub').text('Their holidays');
  const table = section.append('table').attr('class', 'why-table story-holidays');
  table.append('thead').append('tr').selectAll('th').data(['Holiday', 'When', 'Next']).join('th').text((x) => x);
  table.append('tbody').selectAll('tr').data(p.holidays).join('tr').each(function row(h) {
    const tr = d3.select(this);
    const next = h.next ? h.next(c) : null;
    tr.append('td').text(h.name);
    tr.append('td').text(h.when);
    tr.append('td').text(next ? `${h.approx ? 'about ' : ''}${fmtDate(next)} (${until(next, c.t)})` : '—');
  });
  if (lens === 'settlers' && p.deep) {
    section.append('h4').attr('class', 'story-sub').text('Deep time');
    section.append('p').text(p.deep);
  }
  drawPeopleSection(extra, { ...p.science }, { rd, cal, d }, lens);
}
