// The Settlers and Indigenous lenses' own science section, in place of the
// Science lens's "Why this calendar works": for each people, the real science
// of the place they live, a chart drawn from the package's models, why their
// calendar works the way it does, and what their ecosystem might be like.
// Written for a general reader (about fifteen and up). The peoples and
// ecosystems are invented; the places, cycles and numbers are real, and where
// a real hypothesis inspired an idea it is named.

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { planetary as P, astronomy as A } from '../src/index.js';

const W = 680;

/** A small line chart: series of { x, y } points, optional shaded bands and a "now" line. */
export function chart(section, { H = 240, x: xd, y: yd, xTicks, yTicks, xFmt = (v) => v, yFmt = (v) => v, xLabel, yLabel, series, bands = [], now, hlines = [], notes = [], aria }) {
  const svg = section.append('svg').attr('class', 'planet-extra people-chart').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', aria ?? yLabel);
  const x = d3.scaleLinear().domain(xd).range([64, W - 20]);
  const y = d3.scaleLinear().domain(yd).range([H - 44, 16]);
  for (const b of bands) {
    svg.append('rect').attr('class', `pc-band ${b.cls ?? ''}`).attr('x', x(b.x0)).attr('width', Math.max(0, x(b.x1) - x(b.x0))).attr('y', 16).attr('height', H - 60);
    if (b.label) svg.append('text').attr('class', 'pc-band-label').attr('x', (x(b.x0) + x(b.x1)) / 2).attr('y', 28).attr('text-anchor', 'middle').text(b.label);
  }
  for (const v of yTicks ?? y.ticks(5)) {
    svg.append('line').attr('class', 'pc-grid').attr('x1', 64).attr('x2', W - 20).attr('y1', y(v)).attr('y2', y(v));
    svg.append('text').attr('class', 'axis-label').attr('x', 58).attr('y', y(v) + 4).attr('text-anchor', 'end').text(yFmt(v));
  }
  for (const v of xTicks ?? x.ticks(6)) svg.append('text').attr('class', 'axis-label').attr('x', x(v)).attr('y', H - 28).attr('text-anchor', 'middle').text(xFmt(v));
  for (const h of hlines) {
    svg.append('line').attr('class', `pc-hline ${h.cls ?? ''}`).attr('x1', 64).attr('x2', W - 20).attr('y1', y(h.y)).attr('y2', y(h.y));
    svg.append('text').attr('class', 'pc-note').attr('x', W - 24).attr('y', y(h.y) - 5).attr('text-anchor', 'end').text(h.label);
  }
  for (const s of series) {
    svg.append('path').attr('class', `pc-line ${s.cls ?? ''}`).attr('d', d3.line().defined((p) => Number.isFinite(p.y)).x((p) => x(p.x)).y((p) => y(p.y))(s.pts));
  }
  if (now != null) {
    svg.append('line').attr('class', 'pc-now').attr('x1', x(now)).attr('x2', x(now)).attr('y1', 16).attr('y2', H - 44);
    svg.append('text').attr('class', 'pc-note').attr('x', x(now) + 4).attr('y', H - 48).text('now');
  }
  for (const n of notes) svg.append('text').attr('class', 'pc-note').attr('x', x(n.x)).attr('y', y(n.y)).attr('text-anchor', n.anchor ?? 'middle').text(n.text);
  svg.append('text').attr('class', 'axis-label').attr('x', (64 + W - 20) / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(xLabel);
  svg.append('text').attr('class', 'axis-label').attr('transform', `translate(14,${(H - 28) / 2}) rotate(-90)`).attr('text-anchor', 'middle').text(yLabel);
  if (series.length > 1) {
    series.filter((s) => s.label).forEach((s, i) => {
      svg.append('line').attr('class', `pc-line ${s.cls ?? ''}`).attr('x1', 80 + i * 210).attr('x2', 104 + i * 210).attr('y1', 8).attr('y2', 8);
      svg.append('text').attr('class', 'pc-note').attr('x', 110 + i * 210).attr('y', 12).text(s.label);
    });
  }
  return { svg, x, y };
}

/** Horizontal bars on a log scale: [{ label, value, note }]. */
export function logBars(section, { rows, unit, domain, aria }) {
  const H = 34 + rows.length * 30;
  const svg = section.append('svg').attr('class', 'planet-extra people-chart').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', aria);
  const x = d3.scaleLog().domain(domain).range([190, W - 170]);
  rows.forEach((r, i) => {
    const yy = 14 + i * 30;
    svg.append('text').attr('class', 'pc-bar-label').attr('x', 180).attr('y', yy + 14).attr('text-anchor', 'end').text(r.label);
    svg.append('rect').attr('class', `pc-bar${r.home ? ' home' : ''}`).attr('x', 190).attr('y', yy + 2).attr('height', 16).attr('width', Math.max(2, x(r.value) - 190));
    svg.append('text').attr('class', 'pc-note').attr('x', Math.max(x(r.value), 192) + 6).attr('y', yy + 14).text(r.note);
  });
  svg.append('text').attr('class', 'axis-label').attr('x', (190 + W - 170) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text(`${unit} (each step to the right is ten times more)`);
}

/** A vertical cross-section: layers from the top down, [{ from, to, label, cls, note }] in the section's units. */
function column(section, { layers, depth, unitLabel, aria, marks = [] }) {
  const H = 320;
  const svg = section.append('svg').attr('class', 'planet-extra people-chart').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', aria);
  const y = d3.scaleLinear().domain(depth).range([20, H - 30]);
  let last = -Infinity; // labels go beside their layer, pushed down so thin layers' labels don't overlap
  for (const l of layers) {
    svg.append('rect').attr('class', `pc-layer ${l.cls ?? ''}`).attr('x', 70).attr('width', 150).attr('y', y(l.from)).attr('height', Math.max(1, y(l.to) - y(l.from)));
    const ly = Math.max((y(l.from) + y(l.to)) / 2 - 2, last + 34);
    last = ly;
    svg.append('line').attr('class', 'pc-grid').attr('x1', 220).attr('x2', 232).attr('y1', (y(l.from) + y(l.to)) / 2).attr('y2', ly - 4);
    svg.append('text').attr('class', 'pc-bar-label').attr('x', 236).attr('y', ly).text(l.label);
    if (l.note) svg.append('text').attr('class', 'pc-note').attr('x', 236).attr('y', ly + 14).text(l.note);
  }
  for (const m of marks) {
    svg.append('line').attr('class', 'pc-hline').attr('x1', 62).attr('x2', 228).attr('y1', y(m.at)).attr('y2', y(m.at));
    svg.append('text').attr('class', 'pc-note').attr('x', 236).attr('y', y(m.at) + 4).text(m.label);
  }
  for (const v of y.ticks(5)) svg.append('text').attr('class', 'axis-label').attr('x', 62).attr('y', y(v) + 4).attr('text-anchor', 'end').text(v);
  svg.append('text').attr('class', 'axis-label').attr('transform', `translate(14,${H / 2}) rotate(-90)`).attr('text-anchor', 'middle').text(unitLabel);
}

const fmtYear = (rd) => P.fmtUT(rd).replace(/^.* (\d{3,4}).*$/, '$1');

// ---------------------------------------------------------------------------
// The sections, by planet and lens. Each: title, intro, chart(section, ctx),
// caption, why (paragraphs), life (the ecosystem: [role, name, text]).

const PEOPLES = {
  mercury: {
    settlers: {
      title: 'Riding the twilight: the science behind the Dawnwalkers',
      intro: 'Mercury’s day side reaches about 430 °C and its night side falls to about −180 °C. Between them runs the terminator, the line where the Sun is just rising or setting. Near it the ground is neither burning nor frozen, so the Dawnwalkers’ rail towns roll west to stay in it, at whatever speed it moves.',
      chart(section, { rd }) {
        const t0 = P.planetaryCalendar('planet-mercury').dateAt(rd + 0.5).ringStart - (P.planetaryCalendar('planet-mercury').dateAt(rd + 0.5).ring === 2 ? P.solarDayLength('mercury') / 2 : 0);
        const L = P.solarDayLength('mercury');
        const pts = d3.range(0, L, 0.5).map((k) => ({ x: k, y: P.mercuryTerminatorSpeedAt(t0 + k) }));
        chart(section, {
          x: [0, L], y: [-1.5, 7], xLabel: 'Earth days into this Mercury day (sunrise to sunrise at the reference meridian)', yLabel: 'km/h west',
          series: [{ pts, cls: 'pc-main' }], now: rd + 0.5 - t0,
          hlines: [{ y: 0, label: 'standing still' }, { y: 5.5, label: 'Hurry: 5.5 km/h and up', cls: 'soft' }],
          aria: 'How fast the twilight line moves through a Mercury day',
        });
      },
      caption: 'How fast the twilight line moves over the ground at the equator, through one 176-day Mercury day. Below zero it slips back east: the Halt.',
      why: [
        'The speed changes because Mercury’s orbit is very stretched. When Mercury is far from the Sun it moves slowly along its orbit, and its spin carries the twilight line round quickly. When it swings close to the Sun it races along its orbit so fast that, for a few days, this almost cancels the spin: the Sun hangs still in the sky, or even backs up. That is the Halt, and the Dawnwalkers’ festival of Hot Noon.',
        'So their weeks (marches) are named for the pace, and their towns stop at the same time every 88 days. A day is a journey all the way around the planet: 176 Earth days to walk the world once.',
      ],
      life: [
        ['Food', 'Greenhouse trains', 'Crops grow in sealed cars lit by sunlight piped in from the day side, which is seven times brighter than on Earth. Too much light is the problem here, not too little.'],
        ['Water', 'Polar ice', 'Every drop of water is mined from the ice in the dark polar craters, which brings the Dawnwalkers into conflict with the Underfrost, who live in that ice.'],
        ['Wild life', 'None on the surface', 'Nothing native survives the surface: it is too hot by day, too cold by night and has no air. The Dawnwalkers’ only neighbours are the Underfrost.'],
      ],
    },
    indigenous: {
      title: 'Ice in the shadows: the science behind the Underfrost',
      intro: 'Mercury is hardly tilted at all (0.03°), so at its poles the Sun always skims the horizon. The floors of deep polar craters never see sunlight and stay below about −170 °C. NASA’s MESSENGER spacecraft confirmed there is water ice in them, often under a dark layer that is probably made of organic (carbon-rich) material.',
      chart(section, { rd, lag }) {
        const cal = P.planetaryCalendar('planet-mercury');
        const t0 = cal.dateAt(rd + 0.5).ringStart - (cal.dateAt(rd + 0.5).ring === 2 ? P.solarDayLength('mercury') / 2 : 0);
        const L = P.solarDayLength('mercury');
        const surf = d3.range(-40, L + 1, 1).map((k) => ({ k, v: P.mercurySurfaceTemperature(t0 + k + 0.5, 0) }));
        const felt = (k) => { let s = 0; let n = 0; for (let j = lag - 9; j <= lag + 9; j += 1) { const p = surf.find((q) => q.k === k - j); if (p) { s += p.v; n += 1; } } return s / n; };
        chart(section, {
          x: [0, L], y: [-200, 450], yTicks: [-200, -100, 0, 100, 200, 300, 400], xLabel: 'Earth days into this Mercury day', yLabel: '°C',
          series: [
            { pts: surf.filter((p) => p.k >= 0 && p.k <= L).map((p) => ({ x: p.k, y: p.v })), cls: 'pc-soft', label: 'surface at the hot pole' },
            { pts: d3.range(0, L, 1).map((k) => ({ x: k, y: felt(k) })), cls: 'pc-main', label: 'the pulse the Underfrost feel (story model)' },
          ],
          now: rd + 0.5 - t0,
          aria: 'The surface temperature and the delayed heat pulse felt in the ice',
        });
      },
      caption: `The fierce heat of noon soaks down through the rock and reaches the ice weeks later, much softer: a slow pulse. (The pulse here is a story model, the surface temperature from about three weeks before, smoothed out.)`,
      look: 'An Underfrost is not one body but a colony: a web of glassy, hair-thin threads spreading through the ice like frost on a window or the roots of a fungus. A single “person” may cover a whole crater floor, hundreds of metres across. Its threads are pale grey-white, darkened in veins where they feed on the black carbon-rich crust. It has no eyes (there is no light) and does not move except by growing, a few centimetres in a warm season. It “speaks” by passing tiny pulses of warmth and chemicals along its threads.',
      why: [
        'The Underfrost cannot see the Sun, but they can feel heat travelling through rock. Each scorching Mercury noon sends a wave of warmth downward; it arrives weeks late and spread out, like the sound of distant thunder.',
        'So their year is the heat pulse, 176 Earth days long, and their weeks are beats of eight days named for where the pulse is: Deep cold, Stirring, Warming, Glow, Cooling. Their holy day, the Arrival, is when the heat finally reaches the ice.',
      ],
      life: [
        ['Makers', 'Frost-film', 'The base of the food chain: thin chemical films living on the dark carbon-rich crust over the ice, powered by the small difference in warmth between ice and rock. They grow only during the Glow.'],
        ['Grazers', 'Creepers', 'Slow threads that spread through cracks in the ice, eating frost-film. A creeper might take an Earth year to cross a hand’s width.'],
        ['Hunters', 'Lancers', 'Rare, needle-like colonies that pierce creepers, but only during the warm weeks, when everything moves a little faster.'],
        ['Rhythm', 'Everything waits', 'In the Deep cold the whole ecosystem freezes still, and it wakes together when the pulse arrives. Life here is a single shared heartbeat.'],
      ],
    },
  },
  venus: {
    settlers: {
      title: 'Life at 55 km: the science behind the Cloudborne',
      intro: 'Venus’s surface is a furnace: about 460 °C, with air pressure 92 times Earth’s. But about 50–55 km up, inside the clouds, the pressure is close to Earth’s at sea level and the temperature is between about 0 and 75 °C: the most Earth-like place in the solar system outside Earth.',
      chart(section) {
        const atm = [[0, 462, 92], [10, 385, 47], [20, 306, 22], [30, 222, 9.9], [40, 143, 3.5], [50, 75, 1.07], [55, 27, 0.53], [60, -10, 0.24], [65, -30, 0.1], [70, -43, 0.04]];
        const { svg, x, y } = chart(section, {
          H: 280, x: [-60, 480], y: [0, 72], yTicks: [0, 10, 20, 30, 40, 50, 60, 70], xLabel: 'temperature (°C)', yLabel: 'height above the surface (km)',
          series: [{ pts: atm.map(([h, T]) => ({ x: T, y: h })), cls: 'pc-main' }],
          aria: 'Temperature with height in Venus’s atmosphere',
        });
        svg.append('rect').attr('class', 'pc-band home').attr('x', 64).attr('width', W - 84).attr('y', y(55)).attr('height', y(50) - y(55));
        svg.append('text').attr('class', 'pc-note').attr('x', W - 24).attr('y', y(52.5) + 4).attr('text-anchor', 'end').text('the stations: about 1 bar, 0–75 °C');
        for (const [h, T, p] of atm) if (h % 20 === 0 || h === 50) svg.append('text').attr('class', 'pc-note').attr('x', h === 0 ? x(T) - 8 : x(T) + 8).attr('y', h === 0 ? y(h) - 8 : y(h) - 6).attr('text-anchor', h === 0 ? 'end' : 'start').text(`${p} bar`);
      },
      caption: 'Temperature and air pressure with height (after the Venus International Reference Atmosphere). The shaded band is where the stations float.',
      why: [
        'At that height the winds blow right round the planet in about four Earth days, much faster than Venus itself turns (once in 243 days, backwards). A floating station is carried along, so it sees a sunrise every four days or so: a drift-day, their week.',
        'Every 584 days Earth comes closest, and these visits always happen at the same five points on Venus’s orbit. Those five points split the year into the Cloudborne’s five Doors, their months; supply ships and visits from Earth come when a Door opens.',
      ],
      life: [
        ['Lift', 'Air is a lifting gas', 'Venus’s air is mostly heavy carbon dioxide, so ordinary breathable air floats in it, as helium does on Earth. A station full of air simply floats.'],
        ['Food', 'Envelope farms', 'Crops grow inside the floating envelopes, in strong sunlight with plenty of carbon dioxide. Water has to be pulled out of the sulfuric acid cloud droplets.'],
        ['Danger', 'Acid', 'The clouds are made of sulfuric acid droplets, so every outside surface needs acid-proof skin. Falling means death: below about 45 km the heat rises fast.'],
        ['Neighbours', 'The Veil', 'The vast living colonies of the Veil drift on the same winds. The Cloudborne first set their clocks by the Veil brightening at each sunrise.'],
      ],
    },
    indigenous: {
      title: 'Living in the clouds: the science behind the Veil',
      intro: 'Something in Venus’s upper clouds absorbs much of the Sun’s ultraviolet light, and scientists still do not know what it is (the “unknown UV absorber”). In 1967 Carl Sagan and Harold Morowitz suggested that life could live in the cloud droplets. The Veil are imagined as that life: colonies kilometres across, riding the four-day winds.',
      chart(section, { rd }) {
        const t = rd + 0.5;
        const dist = (x) => { const e = A.heliocentricPosition('earth', x); const v = A.heliocentricPosition('venus', x); return Math.hypot(e.x - v.x, e.y - v.y, e.z - v.z); };
        chart(section, {
          x: [-100, 900], y: [0, 1.8], yTicks: [0, 0.5, 1, 1.5], xLabel: 'Earth days from today', yLabel: 'distance to the Visitor (AU)',
          series: [{ pts: d3.range(-100, 901, 4).map((k) => ({ x: k, y: dist(t + k) })), cls: 'pc-main' }],
          now: 0, hlines: [{ y: 0.3, label: 'an embrace: the Visitor at its closest', cls: 'soft' }],
          aria: 'Distance between Earth and Venus over the coming years',
        });
      },
      caption: 'The Visitor (Earth) swings from about 0.27 AU to 1.7 AU away and back every 584 days (1 AU is the Earth–Sun distance). Close, it is the brightest light in the sky after the Sun.',
      look: 'A Veil colony looks like a faint coloured stain in the clouds: a loose, see-through sheet several kilometres wide, with feathery, trailing edges, rather like a vast jellyfish made of mist. It floats on tiny bubbles of gas and is held together by threads of living droplets. At each sunrise its pigments darken from pale yellow to deep amber and violet to soak up the ultraviolet light; that is the shimmer the Cloudborne first set their clocks by. It has no front or back, no eyes and no single brain; its thinking is spread across the whole sheet, and is very slow.',
      why: [
        'The Veil feel the sunlight on their pigments. The winds carry them round the world in about four days, so their week is a turn: they Open as the Sun returns, Bask, Fold at dusk and Dream through the dark.',
        'Their months are the Five Embraces, named for the five places on Venus’s orbit where the Visitor comes close. Each week is named the way the Maya named days: a number and a name, such as 9 Ilo.',
      ],
      life: [
        ['Makers', 'Bloom-droplets', 'Tiny cells living inside acid droplets, using sunlight and sulfur chemistry. Their pigment could be the mysterious ultraviolet absorber that astronomers see.'],
        ['The Veil', 'A living cloud', 'Each Veil colony is a huge, loose web of droplets and cells working together, a mind spread over kilometres, thinking very slowly.'],
        ['Grazers', 'Skimmers', 'Small drifting films that feed on bloom-droplets at the colonies’ edges.'],
        ['The cycle', 'Falling and rising', 'Droplets that sink too deep dry out in the heat. In a real hypothesis (Seager and others, 2021), life could survive as dried-out spores in the haze below the clouds until rising air lifts them back up. For the Veil, falling is a kind of sleep, not death.'],
      ],
    },
  },
  mars: {
    settlers: {
      title: 'Hours that stretch: the science behind the Gatekeepers',
      intro: 'Mars is tilted about as much as Earth, so it has real seasons, and its day (a sol) is only 40 minutes longer than ours. But its orbit is more stretched, so its seasons are unequal, and when it is closest to the Sun dust storms can cover the whole planet.',
      chart(section, { rd, cal }) {
        const d = cal.dateAt(rd + 0.5);
        const y0 = cal.months(d.year)[0].startSol;
        const pts = [];
        for (let s = 0; s < 669; s += 6) {
          const t = P.momentFromMarsSolDate(y0 + s + 0.5);
          pts.push({ x: P.marsSolarLongitude(t), y: P.marsTemporalHours(t).dayHour });
        }
        pts.sort((a, b) => a.x - b.x);
        const st = P.MARS_STATIONS;
        chart(section, {
          x: [0, 360], y: [52, 72], xTicks: st.map((s) => s.ls), xFmt: (v) => `${v}°`, xLabel: 'the year, by Lₛ (degrees round the Sun from northern spring), cut into the six stations', yLabel: 'minutes in a day hour',
          series: [{ pts, cls: 'pc-main' }],
          bands: st.map((s, i) => ({ x0: s.ls, x1: st[i + 1]?.ls ?? 360, label: s.name, cls: i % 2 ? 'alt' : '' })),
          now: d.ls,
          aria: 'The length of a daylight hour at Jezero through the Mars year',
        });
      },
      caption: 'The Gatekeepers cut daylight into twelve equal hours, as the Romans did, so a summer hour is long and a winter hour short. At Jezero Crater a day hour runs from about 56 to 68 minutes.',
      why: [
        'Twelve equal months would ignore what matters on Mars: the weather. So the Gatekeepers cut their year into six stations of very different lengths, from 56 sols (Settling) to 216 (Cloudbelt), matched to the real cycle of ice clouds and dust storms seen by orbiting spacecraft.',
        'Their week is five sols because the little moon Deimos comes back to the same place in their sky about every 5.3 sols. The 3 or 4 sols left at the end of the year are Gate Days, belonging to no week.',
      ],
      life: [
        ['Food', 'Dome farms', 'Crops grow in pressurised domes. Sunlight is about 43% of Earth’s, and the soil contains perchlorate salts, which are poisonous and must be washed out before anything can grow.'],
        ['Water', 'Ground ice', 'Water comes from ice buried in the northern plains, which spacecraft have mapped a few metres down.'],
        ['Danger', 'Dust seasons', 'A global dust storm can dim the Sun for months, so every dome keeps a seed vault and stored power, and the Storm station is a time of sealed doors.'],
        ['Neighbours', 'The Deep Brine', 'Kilometres below their feet, the Deep Brine live in salty underground water and feel the domes’ drills as distant tremors.'],
      ],
    },
    indigenous: {
      title: 'Water under Mars: the science behind the Deep Brine',
      intro: 'The surface of Mars is far too cold and dry for liquid water to last. But salty water (brine) stays liquid at much lower temperatures: water with perchlorate salts, which cover Mars, can stay liquid down to about −70 °C. And the deeper you go underground, the warmer the rock gets.',
      chart(section) {
        column(section, {
          depth: [0, 22], unitLabel: 'depth below the surface (km)', aria: 'A cross-section of Mars’s crust with places water might be',
          layers: [
            { from: 0, to: 0.4, label: 'Surface: average about −60 °C', note: 'thin air, dust, ground ice a few metres down', cls: 'surface' },
            { from: 0.4, to: 3, label: 'Frozen ground', note: 'ice-rich rock; under the south pole, radar (2018) hinted at a salty lake ~1.5 km down', cls: 'ice' },
            { from: 3, to: 11.5, label: 'Warming rock', note: 'the temperature rises with depth', cls: 'rock' },
            { from: 11.5, to: 20, label: 'Possible water-filled cracks', note: 'InSight’s marsquake data (2024) suggest water 11.5–20 km down', cls: 'water' },
            { from: 20, to: 22, label: 'Deeper crust', cls: 'rock' },
          ],
        });
      },
      caption: 'Where water might be under Mars. Both findings are real but still debated; the Deep Brine are imagined living in this deep water.',
      look: 'No one has ever seen a whole Deep Brine. Each is a many-bodied network of colourless, salt-crusted cells, linked into chains finer than a hair, threading through the water-filled cracks in the rock for kilometres. Under a microscope they would look like strings of glass beads. A colony has no shape of its own: it takes the shape of the cracks it fills. With no light underground they have no colour and no eyes; they sense pressure, the push and pull of each air tide carried down through the rock.',
      why: [
        'Underground, the Deep Brine can’t see the Sun, but they can feel the weight of the air above them pressing on the rock. Mars’s air gets about a quarter thicker and thinner through the year, as part of it freezes onto each pole in winter and thaws in spring. Those four turns of the “breath” make their four months.',
        'They feel smaller rhythms too. Every sol the Sun warms the air and its pressure rises and falls (the air tide, their day), and in northern autumn and winter weather fronts pass every few sols (their weeks). Both were measured by NASA’s Viking landers.',
      ],
      life: [
        ['Makers', 'Stone-eaters', 'With no sunlight, the base of the food chain eats chemical energy from rock: hydrogen made when water reacts with certain minerals, or when natural radioactivity splits water. On Earth, the bacterium Desulforudis audaxviator lives this way 2.8 km underground in a South African gold mine, alone, as a whole ecosystem of one species.'],
        ['Breathers', 'Salt-breathers', 'Some Earth microbes “breathe” perchlorate, the same salt that keeps Mars’s brine liquid. Here they would be common.'],
        ['Grazers and hunters', 'Pore-swimmers', 'Slow grazers that move through tiny channels in the rock, and rarer hunters that follow them. Everything is slow: deep-rock microbes on Earth may divide only once in hundreds of years.'],
        ['Rhythm', 'The tides of air', 'Each daily air tide pushes and pulls gas through the rock pores, carrying food. The ecosystem quickens a little with every swell.'],
      ],
    },
  },
  jupiter: {
    settlers: {
      title: 'Room temperature at 2.4 g: the science behind the Cloud Divers',
      intro: 'Jupiter is a ball of hydrogen and helium with no solid surface. Going down through its clouds, the air gets thicker and warmer. In 1995 the Galileo probe fell through it, measuring as it went: at about five times Earth’s air pressure the temperature is near freezing, and a little deeper it is like a warm room.',
      chart(section) {
        const data = [[0.1, 110], [0.5, 140], [1, 166], [2, 210], [5, 270], [10, 340], [22, 425]];
        const lg = (p) => -Math.log10(p);
        chart(section, {
          x: [-180, 170], y: [lg(30), lg(0.08)], yTicks: [lg(0.1), lg(1), lg(5), lg(22)], yFmt: (v) => `${(10 ** -v).toFixed(v > 0 ? 1 : 0)} bar`,
          xLabel: 'temperature (°C)', yLabel: 'air pressure (deeper is lower)',
          series: [{ pts: data.map(([p, k]) => ({ x: k - 273, y: lg(p) })), cls: 'pc-main' }],
          hlines: [{ y: lg(6), label: 'the stations: about 5–7 bar, near 0–30 °C', cls: 'soft' }],
          aria: 'Temperature with depth in Jupiter’s atmosphere',
        });
      },
      caption: 'Temperature with depth in Jupiter’s atmosphere, as the Galileo probe measured it in 1995 (rounded). Earth’s air at sea level is 1 bar.',
      why: [
        'Jupiter turns in 9 hours 56 minutes, the shortest day of any planet, too fast for human sleep. The Divers pair the turns: sleep through one, work the next, so their day, the double, is 19.9 hours.',
        'Their crews come and go from Callisto, so they keep Callisto’s Jovian calendar: the week is one orbit of Ganymede (8 or 9 doubles), and seven weeks make the great month. Jupiter itself has almost no seasons, so the year is only paperwork.',
      ],
      life: [
        ['Gravity', '2.4 times Earth’s', 'Bodies can’t take it for long: tours last a few months, with exercise and pressure suits, before crews go home to Callisto.'],
        ['Lift', 'Hot hydrogen', 'Jupiter’s air is mostly hydrogen, already the lightest gas, so only hot hydrogen can float in it. The stations are vast heated balloons.'],
        ['Water', 'From the clouds', 'The stations sit in the water-cloud layer and collect water straight out of the air.'],
        ['Neighbours', 'The Floaters', 'Far off, on the rim of the Great Red Spot, live the Floaters.'],
      ],
    },
    indigenous: {
      title: 'Living in a storm: the science behind the Floaters',
      intro: 'The Great Red Spot is a giant storm, a high-pressure swirl turning counterclockwise in Jupiter’s southern hemisphere. People have watched it since at least 1831. Its rim winds blow at over 400 km/h, but it has been shrinking: once three Earths wide, it is now about one.',
      chart(section) {
        logBars(section, {
          domain: [1000, 40000], unit: 'width in kilometres', aria: 'The Great Red Spot compared with Earth and a hurricane',
          rows: [
            { label: 'Great Red Spot (home)', value: 16000, note: 'about 16,000 km, and shrinking', home: true },
            { label: 'Earth', value: 12742, note: '12,742 km' },
            { label: 'Typhoon Tip (1979)', value: 2220, note: 'about 2,200 km, the largest storm measured on Earth' },
          ],
        });
      },
      caption: 'How big the Great Red Spot is, compared with Earth and the largest storm ever measured on Earth.',
      look: 'Floaters are thin-skinned gas bags, some a few metres across and the oldest perhaps a kilometre, held up by warming the hydrogen inside them, like living hot-air balloons. They are reddish-brown like the Spot’s clouds, and trail long feathery fringes that soak up sunlight and sweep up drifting food. They have light-sensing patches but no eyes.',
      why: [
        'The Floaters feel Jupiter’s quick turns as warmth and light: their day is the turn, under ten hours. Their week is one circuit of the Spot, about four and a half days, felt as the rim swinging north, west, south and east.',
        'They see the four big moons as lights. Their month runs from one passing of the Dim Light, Callisto, to the next, 16.75 days. When a moon’s shadow sweeps over the Spot, they keep the Passing Dark.',
      ],
      life: [
        ['Makers', 'Sky plankton', 'Tiny drifting cells that use sunlight and slowly sink: Sagan and Salpeter’s “sinkers”. They must breed fast, before they fall too deep and cook.'],
        ['Grazers', 'Floaters', 'The Floaters sweep plankton from the air with their fringes, rising and sinking to stay in the safe band.'],
        ['Hunters', 'Darters', 'Small, fast hunters, Sagan and Salpeter’s “hunters”, that chase down Floaters.'],
        ['Rhythm', 'The storm', 'Everything circles with the Spot. If it ever fades away, its whole world will scatter into the jets.'],
      ],
    },
  },
  saturn: {
    settlers: {
      title: 'One g under the rings: the science behind the ring stations',
      intro: 'Saturn is less dense than water, so although it is huge, the pull at its cloud tops is almost exactly the same as Earth’s. That makes it, oddly, the giant planet where a person would feel most at home, floating under the rings.',
      chart(section) {
        logBars(section, {
          domain: [1, 40], unit: 'gravity at the surface or cloud tops, m/s²', aria: 'Gravity at the cloud tops of each planet',
          rows: [
            { label: 'Jupiter', value: 24.8, note: '24.8 (2.5 times Earth’s)' },
            { label: 'Neptune', value: 11.2, note: '11.2' },
            { label: 'Saturn (home)', value: 10.4, note: '10.4: almost Earth’s', home: true },
            { label: 'Earth', value: 9.8, note: '9.8' },
            { label: 'Uranus', value: 8.9, note: '8.9' },
            { label: 'Mars', value: 3.7, note: '3.7' },
          ],
        });
      },
      caption: 'Gravity at the cloud tops of the giant planets, and at the surface of Earth and Mars (NASA fact sheets).',
      why: [
        'Saturn turns every 10 hours 40 minutes. The stations count those turns, nine to a week, but keep the Saturnian civil calendar shared with Titan: a month of one Titan orbit, 16 days, in four haze weeks. One calendar for the whole Saturn system makes trade simple.',
        'Their great clock is the rings. Over Saturn’s 29.5-year orbit the Sun lights the rings from above, then edge-on (the Thin Day, when they all but vanish), then from below.',
      ],
      life: [
        ['Lift', 'Hot hydrogen', 'Like the Cloud Divers, the stations float on heated hydrogen, Saturn’s own air.'],
        ['Light', 'One per cent', 'Sunlight is about 1% of Earth’s, and in winter the rings’ shadow dims it further. Farms grow under lamps.'],
        ['Water', 'Ring ice', 'The rings are almost pure water ice. Shuttles harvest it from the ring edge.'],
        ['Neighbours', 'The Hexagon Riders', 'Far to the north, the Hexagon Riders circle the pole.'],
      ],
    },
    indigenous: {
      title: 'The six-sided storm: the science behind the Hexagon Riders',
      intro: 'Around Saturn’s north pole a jet stream runs in a near-perfect hexagon, each side wider than Earth. Voyager first saw it in 1981 and Cassini watched it for years; its six sharp corners are thought to come from waves in the jet. Because Saturn is tilted 27°, the pole spends about fifteen years in darkness and fifteen in endless day.',
      chart(section, { cal, d, rd }) {
        const span = d.yearEnd - d.yearStart;
        const pts = d3.range(0, 1.0001, 0.005).map((f) => ({ x: (f * span) / 365.25, y: 12 + P.sunFromPlanet('saturn', d.yearStart + f * span).declination }));
        chart(section, {
          x: [0, span / 365.25], y: [-20, 42], yTicks: [-15, 0, 15, 30], yFmt: (v) => `${v}°`,
          xLabel: 'Earth years into this Saturn year', yLabel: 'the Sun’s highest over the Hexagon',
          series: [{ pts, cls: 'pc-main' }], now: (rd + 0.5 - d.yearStart) / 365.25,
          hlines: [{ y: 0, label: 'below: polar night', cls: 'soft' }],
          aria: 'How high the Sun gets over Saturn’s north polar Hexagon through the Saturn year',
        });
      },
      caption: 'The highest the Sun climbs over the Hexagon (78° N) through Saturn’s 29.5-year year. Below zero it never rises.',
      look: 'Hexagon Riders are long, flat ribbons, some hundreds of metres long, that undulate along the jet like eels in a current. Their upper sides are dark to soak up the weak polar sunlight in summer; underneath they are pale. They feel each corner of the Hexagon as a twist that runs down their whole length, and sense one another by radio-quiet pulses of static.',
      why: [
        'The Riders count each side of the Hexagon as a day (about 1.7 Earth days) and each lap as a week (about 10). They have no Sun for years at a time, so they live by the jet itself, and count laps in threes.',
        'Their year is the polar light: Pole Dawn after fifteen years of night, the long day, Pole Dusk, the long night. Their greatest festival is the Great White Storm, which has erupted about once a Saturn year.',
      ],
      life: [
        ['Makers', 'Summer haze', 'In the polar summer, sunlight makes a chemical haze over the pole (Cassini watched it form). Tiny cells feed on it, and the Riders on them.'],
        ['Grazers', 'Riders', 'The Riders comb the haze out of the jet as they circle.'],
        ['Hunters', 'Corner-lurkers', 'Predators that wait in the eddies at the Hexagon’s corners, where riders slow to turn.'],
        ['Rhythm', 'Sleep through the night', 'In the polar night food runs out, and the Riders go dormant for years. Great storms bring fresh water and ammonia up from below, a feast.'],
      ],
    },
  },
  uranus: {
    settlers: {
      title: 'Years of light and dark: the science behind the Driftholds',
      intro: 'Uranus is tipped on its side, tilted 98°. As it goes round the Sun every 84 years, the Sun climbs to nearly overhead at one pole, crosses the equator, then does the same at the other. At the Driftholds’ latitude, 30° north, that means long stretches when the Sun never sets, or never rises.',
      chart(section, { cal, d, rd }) {
        const span = d.yearEnd - d.yearStart;
        const lat = (30 * Math.PI) / 180;
        const frac = (dec) => { const c = -Math.tan(lat) * Math.tan((dec * Math.PI) / 180); return c >= 1 ? 0 : c <= -1 ? 1 : Math.acos(c) / Math.PI; };
        const pts = d3.range(0, 1.0001, 0.004).map((f) => ({ x: (f * span) / 365.25, y: frac(P.sunFromPlanet('uranus', d.yearStart + f * span).declination) }));
        chart(section, {
          x: [0, span / 365.25], y: [0, 1.05], yTicks: [0, 0.5, 1], yFmt: (v) => `${Math.round(v * 100)}%`,
          xLabel: 'Earth years into this Uranus year (from the 2007 equinox)', yLabel: 'of each turn in daylight',
          series: [{ pts, cls: 'pc-main' }], now: (rd + 0.5 - d.yearStart) / 365.25,
          aria: 'How much of each Uranus turn is daylight at 30° north through the Uranus year',
        });
      },
      caption: 'How much of each 17-hour turn is daylight at 30° north, through one 84-year Uranus year: 100% is endless day, 0% endless night.',
      why: [
        'Uranus turns every 17.2 hours, too short to live by and too long to sleep through twice. The Driftholds count turns in tens: a tenday is 7.2 Earth days, close to an Earth week, and four tendays make a month.',
        'Their seasons are named for the light, not the temperature: Lengthening, Endless Day, Shortening, Endless Night. A child can grow up never having seen a sunset.',
      ],
      life: [
        ['Gravity', '0.9 g', 'Uranus’s pull at the cloud tops is a little less than Earth’s: comfortable, once you can float.'],
        ['Cold', '−197 °C', 'The air is far colder than anywhere on Earth. Stations are heated and the balloons are hot hydrogen.'],
        ['Light', 'One four-hundredth', 'Sunlight is about 1/400 of Earth’s, and gone for decades in the endless night. Everything runs on reactors.'],
        ['Neighbours', 'The Storm Singers', 'Far below, in the warm dark clouds, the Storm Singers rumble. The Driftholds learned their tenday from them.'],
      ],
    },
    indigenous: {
      title: 'Thunder in the dark: the science behind the Storm Singers',
      intro: 'Uranus’s atmosphere is layered like a cake of clouds: methane ice at the top, hydrogen sulfide below it (the gas that smells of rotten eggs, detected in 2018), and, deeper still in models, ammonia compounds and finally clouds of liquid water, where it is warm. That deep water layer is where the Storm Singers are imagined to live.',
      chart(section) {
        const svg = section.append('svg').attr('class', 'planet-extra people-chart').attr('viewBox', '0 0 680 300').attr('role', 'img').attr('aria-label', 'The cloud layers of Uranus');
        const y = d3.scaleLinear().domain([0, 120]).range([20, 270]);
        const layers = [[0, 3, 'Methane clouds', 'the blue-green tint; about −200 °C', 'ice'], [3, 10, 'Hydrogen sulfide clouds', 'detected in 2018', 'surface'], [10, 45, 'Ammonium hydrosulfide clouds', 'modelled', 'rock'], [45, 120, 'Water clouds (home)', 'modelled: warm enough for liquid droplets', 'water']];
        let last = -Infinity;
        for (const [a, b, label, note, cls] of layers) {
          svg.append('rect').attr('class', `pc-layer ${cls}`).attr('x', 70).attr('width', 150).attr('y', y(a)).attr('height', y(b) - y(a));
          const ly = Math.max((y(a) + y(b)) / 2 - 2, last + 34);
          last = ly;
          svg.append('text').attr('class', 'pc-bar-label').attr('x', 236).attr('y', ly).text(label);
          svg.append('text').attr('class', 'pc-note').attr('x', 236).attr('y', ly + 14).text(note);
        }
        for (const v of [0, 30, 60, 90, 120]) svg.append('text').attr('class', 'axis-label').attr('x', 62).attr('y', y(v) + 4).attr('text-anchor', 'end').text(v);
        svg.append('text').attr('class', 'axis-label').attr('transform', 'translate(14,150) rotate(-90)').attr('text-anchor', 'middle').text('air pressure (bar), deeper downward');
      },
      caption: 'Uranus’s cloud layers. The top two have been observed; the deeper layers are from models of the atmosphere, not measurements.',
      look: 'Storm Singers are heavy, bell-shaped drifters tens of metres across, hanging in the thick warm air like jellyfish in deep water. Inside each bell are chambers that boom and hum, so a group of Singers sounds like distant thunder answering itself. They have no eyes and are a dull grey-blue; their whole bodies hear.',
      why: [
        'The Singers never see the Sun, but storms carry the planet’s rhythm down to them: they feel each 17-hour turn as a rise and fall in the rumble of the storms, and count their beats in tens, a verse to every ten turns.',
        'Their years are storm seasons. Uranus’s great storms seem to flare as the sunlight crosses the equator, around the equinoxes, every 42 years; in between come the long calms.',
      ],
      life: [
        ['Makers', 'Spark-feeders', 'Lightning in the water clouds splits molecules into reactive chemicals, as lightning does on Earth. Tiny cells live on that energy.'],
        ['Grazers', 'Singers', 'The Singers filter spark-feeders from the air, drifting toward the busiest storms.'],
        ['Hunters', 'Silent ones', 'Rare hunters that make no sound, so the Singers cannot hear them coming.'],
        ['Rhythm', 'Storm seasons', 'When the great storms rise, food surges and the Singers breed; in the long calm they sing slowly and wait.'],
      ],
    },
  },
  neptune: {
    settlers: {
      title: 'The fastest winds: the science behind the Windriders',
      intro: 'Neptune gets less than a thousandth of the sunlight Earth does, yet it has the fastest winds in the solar system: up to about 2,100 km/h, blowing backwards around the equator. Scientists are still not sure where the energy comes from; Neptune gives off more than twice the heat it receives from the Sun.',
      chart(section) {
        logBars(section, {
          domain: [100, 4000], unit: 'fastest winds, km/h', aria: 'The fastest winds on Neptune compared with other planets and Earth',
          rows: [
            { label: 'Neptune (home)', value: 2100, note: 'about 2,100 km/h', home: true },
            { label: 'Saturn', value: 1800, note: 'about 1,800 km/h at the equator' },
            { label: 'Jupiter', value: 540, note: 'about 540 km/h' },
            { label: 'Earth', value: 408, note: '408 km/h, the strongest gust measured (1996)' },
          ],
        });
      },
      caption: 'The fastest winds measured on each planet (rounded), and the strongest gust ever measured on Earth.',
      why: [
        'Neptune turns every 16.1 hours, but its equatorial wind blows the other way at about 1,400 km/h. A station riding it goes right round the planet backwards every 4.5 days, so the Sun takes longer to come round again: the station’s day stretches to about 18.9 hours, a length people can live by.',
        'The Windriders keep the Triton week and five-week quintet shared with the Archivists of Triton, and mark each lap of the planet as Lap Day.',
      ],
      life: [
        ['Gravity', '1.14 g', 'A little more than Earth’s at the cloud tops.'],
        ['Cold', '−200 °C', 'The air is bitterly cold; stations are heated, and float on hot hydrogen.'],
        ['Light', 'One nine-hundredth', 'The Sun is a dazzling star but gives little warmth: everything runs on reactors.'],
        ['Neighbours', 'The Dark Spot Folk', 'Every lap the Windriders pass the dark storms, and leave beacons for the Folk who live in them.'],
      ],
    },
    indigenous: {
      title: 'Storms that come and go: the science behind the Dark Spot Folk',
      intro: 'Neptune’s dark spots are giant storms, high-pressure swirls the size of a continent or more, often with bright white methane-ice clouds riding their edges. Unlike Jupiter’s Great Red Spot, they don’t last: they form, drift and fade within a few years.',
      chart(section) {
        chart(section, {
          H: 200, x: [1985, 2030], y: [0, 1], yTicks: [], xTicks: [1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025, 2030], xFmt: (v) => String(v),
          xLabel: 'year', yLabel: '', series: [],
          bands: [{ x0: 1989, x1: 1994, label: 'Great Dark Spot', cls: 'home' }, { x0: 2015, x1: 2017.5, label: 'southern spot', cls: 'alt' }, { x0: 2018, x1: 2023, label: 'spot of 2018 (home)', cls: 'home' }],
          now: 2026.9,
          aria: 'Neptune’s dark spots over time',
        });
      },
      caption: 'Dark spots seen on Neptune (approximate): by Voyager 2 in 1989 (gone by 1994), and by Hubble from 2015 and 2018. Telescopes can only check on them now and then.',
      look: 'The Folk are flat, dark, kite-shaped flyers a few metres across that circle with their storm’s winds, darker than the storm itself. Their edges are fringed with white crystals of methane ice, like the bright clouds that ride the real spots’ edges. They sense pressure and the pull of the winds, and fly in great slow rings.',
      why: [
        'The Folk feel Neptune turn every 16.1 hours as the storm’s light and shadow changes. A loop round their storm is their week (8 days in this story; the real spots’ winds are not well measured), and four loops a month.',
        'Their years are their storm’s life. They count from the storm’s birth, and when it fades they must find or seed another; then the count begins again.',
      ],
      life: [
        ['Makers', 'Haze-feeders', 'High in Neptune’s air, sunlight turns methane into other carbon compounds (as on Titan). Tiny cells feed on that haze as it drifts down into the storms.'],
        ['Grazers', 'The Folk', 'The Folk sieve haze-feeders from the storm’s spinning air.'],
        ['Hunters', 'Edge-runners', 'Hunters that live in the white clouds at the storm’s edge and dart in.'],
        ['Rhythm', 'A world that dies', 'Each storm is a world that lasts only a few years. The whole ecosystem must move on when it fades.'],
      ],
    },
  },
  // The moon peoples (on their moons' tabs), with their own science.
  callisto: {
    settlers: {
      title: 'Out of the radiation: the science behind the Callistans',
      intro: 'Jupiter is surrounded by belts of radiation far stronger than Earth’s. A person standing on Io would get a deadly dose within minutes. Callisto, the outermost of the four big moons, orbits outside the worst of it, which makes it the safest place in the Jupiter system for people.',
      chart(section) {
        logBars(section, {
          domain: [0.000005, 100], unit: 'radiation dose at the surface, sieverts a day', aria: 'Radiation at the surface of each of Jupiter’s big moons',
          rows: [
            { label: 'Io', value: 36, note: '36 Sv/day: deadly' },
            { label: 'Europa', value: 5.4, note: '5.4 Sv/day' },
            { label: 'Ganymede', value: 0.08, note: '0.08 Sv/day' },
            { label: 'Callisto (home)', value: 0.0001, note: 'about 0.0001 Sv/day', home: true },
            { label: 'Earth, for comparison', value: 0.00001, note: '0.00001 Sv/day' },
          ],
        });
      },
      caption: 'Approximate surface radiation on each big moon (from NASA studies for human missions). Each step to the right is ten times more.',
      why: [
        'Jupiter has almost no seasons, so its 12-year year is just bookkeeping. What the Callistans watch is the moons: Io, Europa and Ganymede are locked together, going round 4, 2 and 1 times in the same period, like meshing gears. Ganymede’s 7.15-day orbit is their week.',
        'Callisto keeps the same face toward Jupiter, so its day lasts 16.7 Earth days. Three Callisto days are almost exactly seven Ganymede weeks, so their “great month” of 50 days keeps both clocks in step.',
      ],
      life: [
        ['Water and air', 'Ice', 'Callisto is half ice. Melting it gives water, and splitting the water gives oxygen to breathe.'],
        ['Food', 'Lamp farms', 'Sunlight here is 1/27 of Earth’s, too weak for crops, so farms grow under lamps powered by reactors.'],
        ['Work', 'Almanac-keepers', 'The moons’ eclipses and crossings are watched and timed, as Rømer did from Earth in 1676 to measure the speed of light.'],
        ['Neighbours', 'The Tideborn', 'Under Europa’s ice live the Tideborn. The Callistans listen for them; contact is slow and mostly by sound through the ice.'],
      ],
    },
    indigenous: {
      title: 'The squeezed ocean: the science behind the Tideborn',
      intro: 'Under 15–25 km of ice, Europa hides a salty ocean perhaps 100 km deep, more water than all of Earth’s oceans. It stays liquid because Jupiter’s gravity squeezes and stretches Europa as it goes round on its slightly oval orbit, heating it like a ball squeezed in your hand.',
      chart(section, { rd }) {
        const EU = 3.551181;
        const t = rd + 0.5;
        const d = P.planetaryCalendar('planet-jupiter').dateAt(t);
        const phase0 = 0; // high water at the start of each slow pull, as the card counts it
        chart(section, {
          x: [0, 2 * EU], y: [-1.2, 1.4], xTicks: [0, EU / 2, EU, 1.5 * EU, 2 * EU], xFmt: (v) => `${v.toFixed(1)} d`, yTicks: [-1, 0, 1], yFmt: (v) => (v > 0 ? 'high' : v < 0 ? 'low' : ''),
          xLabel: 'Earth days through one slow pull (two of Europa’s orbits)', yLabel: 'tide',
          series: [{ pts: d3.range(0, 2 * EU + 0.01, 0.05).map((k) => ({ x: k, y: Math.cos((2 * Math.PI * (k - phase0)) / EU) })), cls: 'pc-main' }],
          now: Math.min(2 * EU, (((t - d.yearStart) % 7.15455) + 7.15455) % 7.15455),
          notes: [{ x: 0.05 * EU, y: 1.2, text: 'High', anchor: 'start' }, { x: 0.25 * EU, y: 0.2, text: 'Drain' }, { x: 0.5 * EU, y: -1.1, text: 'Low' }, { x: 0.75 * EU, y: 0.2, text: 'Fill' }],
          aria: 'The ocean tide through two squeezes',
        });
      },
      caption: 'Schematic: the ocean rises and falls twice in each slow pull. Europa’s surface flexes up and down by tens of metres with each squeeze.',
      look: 'The Tideborn are among the larger creatures of the outer solar system: soft-bodied swimmers a metre or two long, something like a cross between an octopus and a jellyfish, with a body you can almost see through. Rows of glowing spots run along their sides, as on many deep-sea animals on Earth, flashing patterns to each other in the dark. They have no eyes for distant things, but their skin feels the slightest change in pressure, the way a fish’s side-line does, so they “hear” the tides and each other’s songs through the water.',
      why: [
        'Europa goes round Jupiter every 3.55 days. Because its orbit is slightly oval (kept that way by Io and Ganymede pulling on it in rhythm), Jupiter squeezes it hardest once each orbit. The Tideborn feel this as their day: four quarter-tides, High, Drain, Low and Fill, each about 21 hours.',
        'Ganymede goes round exactly once for every two of Europa’s orbits, so two squeezes make a “slow pull”, their week. Their music is built on this beat, and their oldest story, the Three Who Never Meet, is the real rule that Io, Europa and Ganymede can never all line up.',
      ],
      life: [
        ['Makers', 'Vent mats', 'On the ocean floor, hot water from vents carries chemicals that microbes can live on, as at the black smokers in Earth’s deep oceans, where whole ecosystems live without sunlight.'],
        ['Filter-feeders', 'Tube-singers', 'Like Earth’s giant vent tubeworms, which carry bacteria inside them that make their food. Here they sway with the tides.'],
        ['Hunters', 'Drifters', 'Free-swimming hunters that ride the tidal currents between vent fields.'],
        ['Rhythm', 'Fed by the squeeze', 'Each squeeze pumps fresh vent water, so feeding peaks with the tide. Oxygen-rich chemicals made by radiation at the ice surface may also sink down through the ice, a second source of food.'],
      ],
    },
  },
  europa: {
    settlers: {
      title: 'Out of the radiation: the science behind the Callistans',
      intro: 'Jupiter is surrounded by belts of radiation far stronger than Earth’s. A person standing on Io would get a deadly dose within minutes. Callisto, the outermost of the four big moons, orbits outside the worst of it, which makes it the safest place in the Jupiter system for people.',
      chart(section) {
        logBars(section, {
          domain: [0.000005, 100], unit: 'radiation dose at the surface, sieverts a day', aria: 'Radiation at the surface of each of Jupiter’s big moons',
          rows: [
            { label: 'Io', value: 36, note: '36 Sv/day: deadly' },
            { label: 'Europa', value: 5.4, note: '5.4 Sv/day' },
            { label: 'Ganymede', value: 0.08, note: '0.08 Sv/day' },
            { label: 'Callisto (home)', value: 0.0001, note: 'about 0.0001 Sv/day', home: true },
            { label: 'Earth, for comparison', value: 0.00001, note: '0.00001 Sv/day' },
          ],
        });
      },
      caption: 'Approximate surface radiation on each big moon (from NASA studies for human missions). Each step to the right is ten times more.',
      why: [
        'Jupiter has almost no seasons, so its 12-year year is just bookkeeping. What the Callistans watch is the moons: Io, Europa and Ganymede are locked together, going round 4, 2 and 1 times in the same period, like meshing gears. Ganymede’s 7.15-day orbit is their week.',
        'Callisto keeps the same face toward Jupiter, so its day lasts 16.7 Earth days. Three Callisto days are almost exactly seven Ganymede weeks, so their “great month” of 50 days keeps both clocks in step.',
      ],
      life: [
        ['Water and air', 'Ice', 'Callisto is half ice. Melting it gives water, and splitting the water gives oxygen to breathe.'],
        ['Food', 'Lamp farms', 'Sunlight here is 1/27 of Earth’s, too weak for crops, so farms grow under lamps powered by reactors.'],
        ['Work', 'Almanac-keepers', 'The moons’ eclipses and crossings are watched and timed, as Rømer did from Earth in 1676 to measure the speed of light.'],
        ['Neighbours', 'The Tideborn', 'Under Europa’s ice live the Tideborn. The Callistans listen for them; contact is slow and mostly by sound through the ice.'],
      ],
    },
    indigenous: {
      title: 'The squeezed ocean: the science behind the Tideborn',
      intro: 'Under 15–25 km of ice, Europa hides a salty ocean perhaps 100 km deep, more water than all of Earth’s oceans. It stays liquid because Jupiter’s gravity squeezes and stretches Europa as it goes round on its slightly oval orbit, heating it like a ball squeezed in your hand.',
      chart(section, { rd }) {
        const EU = 3.551181;
        const t = rd + 0.5;
        const d = P.planetaryCalendar('planet-jupiter').dateAt(t);
        const phase0 = 0; // high water at the start of each slow pull, as the card counts it
        chart(section, {
          x: [0, 2 * EU], y: [-1.2, 1.4], xTicks: [0, EU / 2, EU, 1.5 * EU, 2 * EU], xFmt: (v) => `${v.toFixed(1)} d`, yTicks: [-1, 0, 1], yFmt: (v) => (v > 0 ? 'high' : v < 0 ? 'low' : ''),
          xLabel: 'Earth days through one slow pull (two of Europa’s orbits)', yLabel: 'tide',
          series: [{ pts: d3.range(0, 2 * EU + 0.01, 0.05).map((k) => ({ x: k, y: Math.cos((2 * Math.PI * (k - phase0)) / EU) })), cls: 'pc-main' }],
          now: Math.min(2 * EU, (((t - d.yearStart) % 7.15455) + 7.15455) % 7.15455),
          notes: [{ x: 0.05 * EU, y: 1.2, text: 'High', anchor: 'start' }, { x: 0.25 * EU, y: 0.2, text: 'Drain' }, { x: 0.5 * EU, y: -1.1, text: 'Low' }, { x: 0.75 * EU, y: 0.2, text: 'Fill' }],
          aria: 'The ocean tide through two squeezes',
        });
      },
      caption: 'Schematic: the ocean rises and falls twice in each slow pull. Europa’s surface flexes up and down by tens of metres with each squeeze.',
      look: 'The Tideborn are among the larger creatures of the outer solar system: soft-bodied swimmers a metre or two long, something like a cross between an octopus and a jellyfish, with a body you can almost see through. Rows of glowing spots run along their sides, as on many deep-sea animals on Earth, flashing patterns to each other in the dark. They have no eyes for distant things, but their skin feels the slightest change in pressure, the way a fish’s side-line does, so they “hear” the tides and each other’s songs through the water.',
      why: [
        'Europa goes round Jupiter every 3.55 days. Because its orbit is slightly oval (kept that way by Io and Ganymede pulling on it in rhythm), Jupiter squeezes it hardest once each orbit. The Tideborn feel this as their day: four quarter-tides, High, Drain, Low and Fill, each about 21 hours.',
        'Ganymede goes round exactly once for every two of Europa’s orbits, so two squeezes make a “slow pull”, their week. Their music is built on this beat, and their oldest story, the Three Who Never Meet, is the real rule that Io, Europa and Ganymede can never all line up.',
      ],
      life: [
        ['Makers', 'Vent mats', 'On the ocean floor, hot water from vents carries chemicals that microbes can live on, as at the black smokers in Earth’s deep oceans, where whole ecosystems live without sunlight.'],
        ['Filter-feeders', 'Tube-singers', 'Like Earth’s giant vent tubeworms, which carry bacteria inside them that make their food. Here they sway with the tides.'],
        ['Hunters', 'Drifters', 'Free-swimming hunters that ride the tidal currents between vent fields.'],
        ['Rhythm', 'Fed by the squeeze', 'Each squeeze pumps fresh vent water, so feeding peaks with the tide. Oxygen-rich chemicals made by radiation at the ice surface may also sink down through the ice, a second source of food.'],
      ],
    },
  },
  titan: {
    settlers: {
      title: 'Under the orange haze: the science behind the Titan settlers',
      intro: 'Titan is the only moon with a thick atmosphere: its air is mostly nitrogen, 1.5 times Earth’s pressure, and −179 °C. It has methane rain, rivers and lakes (seen by the Cassini spacecraft and the Huygens probe, which landed in 2005), and a thick orange haze that lets only a little sunlight through.',
      chart(section) {
        logBars(section, {
          domain: [0.1, 200000], unit: 'brightness at the ground, lux', aria: 'How bright it is at Titan’s surface compared with Earth',
          rows: [
            { label: 'Earth, sunny noon', value: 100000, note: 'about 100,000 lux' },
            { label: 'Earth, overcast day', value: 10000, note: 'about 10,000' },
            { label: 'Indoor room', value: 300, note: 'about 300' },
            { label: 'Titan, noon (home)', value: 100, note: 'roughly 100: dim and orange', home: true },
            { label: 'Earth, deep twilight', value: 1, note: 'about 1' },
          ],
        });
      },
      caption: 'Roughly how bright it is at the ground (estimates). Titan’s noon is dimmer than a room indoors, and orange.',
      why: [
        'Titan always keeps the same face toward Saturn, so its day lasts one trip around Saturn: 16 Earth days, about 8 of light and 8 of dark. The settlers make each of these long days a month, and split it into four weeks by how the light looks through the haze: Glimmer, Amber, Rust and Murk.',
        'A Saturn year is 674.57 long days, not a whole number, so they add a leap day (the Lantern Day) in four years out of every seven, as our calendar adds 29 February.',
      ],
      life: [
        ['Flight', 'Wings work', 'With thick air and weak gravity (1/7 of Earth’s), a person could fly by flapping strapped-on wings.'],
        ['Power and food', 'Reactors and domes', 'Sunlight is too weak for farming, so food is grown under lamps. Methane fuel is everywhere, but it needs oxygen to burn, which has to be made from ice.'],
        ['Cold', 'Insulation', 'At −179 °C the danger is cold, not lack of air pressure: a heated, insulated suit is enough outside.'],
        ['Neighbours', 'The Slow Ones', 'The Slow Ones live along the lakeshores, so slowly that the settlers’ whole lives pass between two of their meals.'],
      ],
    },
    indigenous: {
      title: 'Slow chemistry: the science behind the Slow Ones',
      intro: 'Chemistry slows down as it gets colder, and at −179 °C it is very slow indeed. In 2005 Chris McKay and Heather Smith suggested that life on Titan could use liquid methane instead of water, breathing hydrogen and eating acetylene that drifts down from the haze. Some later measurements of Titan’s hydrogen and acetylene fit this idea, although other explanations are possible.',
      chart(section, { rd, cal }) {
        const d = cal.dateAt(rd + 0.5);
        const span = d.yearEnd - d.yearStart;
        const pts = d3.range(0, 1.0001, 0.01).map((f) => ({ x: (f * span) / 365.25, y: P.sunFromPlanet('saturn', d.yearStart + f * span).declination }));
        chart(section, {
          x: [0, span / 365.25], y: [-30, 30], yTicks: [-26.7, 0, 26.7], yFmt: (v) => (v > 0 ? 'north' : v < 0 ? 'south' : 'equator'),
          xLabel: 'Earth years into this Saturn year', yLabel: 'where the Sun stands',
          series: [{ pts, cls: 'pc-main' }], now: (rd + 0.5 - d.yearStart) / 365.25,
          bands: [{ x0: 0, x1: span / 730.5, label: 'rain moves north', cls: '' }, { x0: span / 730.5, x1: span / 365.25, label: 'rain moves south', cls: 'alt' }],
          aria: 'How far north or south the Sun stands over Titan through a Saturn year',
        });
      },
      caption: 'Over one 29.5-year Saturn year, the Sun moves north over Titan and back south. The methane rain follows it, filling the lakes of one pole, then the other.',
      look: 'A Slow One looks like a low, waxy mound at the edge of a methane lake, orange-brown like the organic grains that fall from Titan’s haze, a few metres across and soft as cold butter. It moves only centimetres a year, spreading its edges across the shore to feed. In the dim orange light it is hard to tell from the ground. It has no eyes or limbs, and its whole surface is its mouth and skin. A Slow One that first met the settlers is still in the middle of its first sentence to them.',
      why: [
        'To a creature that lives this slowly, Titan’s 16-day day flickers past like a second, and one of Saturn’s 7.4-year seasons feels like a season does to us. So the Slow Ones count only the seasons, which they call Rains, and name each Earth year as a moment in one: Gathering, Falling, Pooling, Brimming, Settling, Drying, Waiting.',
        'Their great event is the Thin Day, when Saturn’s rings turn edge-on to the Sun and seem to vanish: “the ring closing its eye”, about twice in a Saturn year.',
      ],
      life: [
        ['Makers', 'Acetylene-eaters', 'Organic “snow” falls from the haze all the time. The base of the food chain combines it with hydrogen for energy, as McKay and Smith imagined.'],
        ['Grazers', 'Dune-browsers', 'Titan’s great dunes are made of organic grains, not sand. Slow browsers drift across them, feeding as they go.'],
        ['Builders', 'Membrane cells', 'Life in liquid methane would need different cell walls. Scientists have modelled tiny bubble-like structures (“azotosomes”) that might work, though later studies doubt they would form.'],
        ['Rhythm', 'Lifetimes of ages', 'A Slow One may live for thousands of Earth years, and a lake that fills and dries over a Saturn year is their harvest.'],
      ],
    },
  },
  titania: {
    settlers: {
      title: 'A year longer than a life: the science behind the Generations',
      intro: 'Uranus is tipped on its side, tilted 98°. As it goes round the Sun in 84 Earth years, first one pole and then the other points almost straight at the Sun. Its moons orbit around its middle, so they share the same strange seasons: about 42 years of light at each pole, then 42 years of darkness.',
      chart(section, { rd, cal }) {
        const d = cal.dateAt(rd + 0.5);
        const span = d.yearEnd - d.yearStart;
        const pts = d3.range(0, 1.0001, 0.005).map((f) => ({ x: (f * span) / 365.25, y: P.sunFromPlanet('uranus', d.yearStart + f * span).declination }));
        chart(section, {
          x: [0, span / 365.25], y: [-100, 100], yTicks: [-90, -45, 0, 45, 90], yFmt: (v) => `${Math.abs(v)}° ${v > 0 ? 'N' : v < 0 ? 'S' : ''}`,
          xLabel: 'Earth years into this Uranus year (from the 2007 equinox)', yLabel: 'where the Sun stands',
          series: [{ pts, cls: 'pc-main' }], now: (rd + 0.5 - d.yearStart) / 365.25,
          bands: [0, 1, 2, 3].map((q) => ({ x0: (q * span) / 4 / 365.25, x1: ((q + 1) * span) / 4 / 365.25, label: `panel ${q + 1}`, cls: q % 2 ? 'alt' : '' })),
          aria: 'Where the Sun stands over Uranus through its 84-year year',
        });
      },
      caption: 'Over one Uranus year the Sun climbs to almost overhead at the north pole, crosses the equator, and does the same in the south. Each quarter is a panel, about 21 Earth years: a generation.',
      why: [
        'A season of 21 years is about the length of a human generation, so the Generations name people by the panel they were born in, and write contracts, land and debts in panels instead of years.',
        'Day to day they live on Titania, which goes round Uranus every 8.7 Earth days: that is their week. Their month runs from one passing of Titania and Oberon to the next, every 24.6 days.',
      ],
      life: [
        ['Light', '1/400 of Earth’s', 'Sunlight at Uranus is about 400 times weaker than on Earth, so all light and heat come from reactors.'],
        ['Food', 'Sealed farms', 'Farms are completely artificial and sealed, and must keep running through a 42-year night.'],
        ['Society', 'Born into a season', 'Most people see only one long day and one long night in their lives. Whether you grew up in the light or the dark shapes who you are.'],
        ['Neighbours', 'The Migrants', 'Beneath the ice, the Migrants travel endlessly after the light. The Generations’ festival of the Turning is the day the Migrants turn around.'],
      ],
    },
    indigenous: {
      title: 'Following the light: the science behind the Migrants',
      intro: 'Some models (2023) suggest Uranus’s larger moons, including Titania, could hide thin oceans of salty water under their ice. Titania’s surface warms a little under the 42-year summer Sun. The Migrants are imagined living just under the ice, following that slow warmth from pole to pole.',
      chart(section, { rd, cal }) {
        const d = cal.dateAt(rd + 0.5);
        const span = d.yearEnd - d.yearStart;
        const step = 0.004;
        const pts = d3.range(0, 1 - step, step).map((f) => {
          const a = P.sunFromPlanet('uranus', d.yearStart + f * span).declination;
          const b = P.sunFromPlanet('uranus', d.yearStart + (f + step) * span).declination;
          return { x: ((f + step / 2) * span) / 365.25, y: Math.abs(b - a) / ((step * span) / 365.25) };
        });
        chart(section, {
          x: [0, span / 365.25], y: [0, 6], yTicks: [0, 2, 4, 6], xLabel: 'Earth years into this Uranus year', yLabel: 'degrees of latitude a year',
          series: [{ pts, cls: 'pc-main' }], now: (rd + 0.5 - d.yearStart) / 365.25,
          hlines: [{ y: 3.5, label: 'Sprint above 3.5°', cls: 'soft' }, { y: 2, label: 'March', cls: 'soft' }, { y: 1, label: 'Slow; Linger below 1°', cls: 'soft' }],
          aria: 'How fast the light moves between Uranus’s poles',
        });
      },
      caption: 'How fast the sunlight moves north or south. It races across the middle around the equinoxes and hangs over a pole at the solstices, so the march speeds up and slows down.',
      look: 'The Migrants are long, flat, many-legged crawlers about the length of an arm, pale blue-grey and see-through, built to slide along the underside of the ice. Their mouths are hard-edged scrapers for grazing films off the ice, and their bodies are segmented so they can bend through narrow channels. They are never seen alone: they travel in long trains, nose to tail, thousands strong, the old at the back and the young at the front, always heading toward the light.',
      why: [
        'A journey from pole to pole takes 42 years, longer than a Migrant’s life, so every generation is born on the march. Their calendar is a route, not a circle: legs named for the pace (Sprint, March, Slow, Linger).',
        'Only one moment is fixed: the equinox, when the light crosses the equator to the other hemisphere and the whole people turns around. They call it the Turning, and it comes once every 42 years.',
      ],
      life: [
        ['Makers', 'Thaw-films', 'Chemical films that grow where the ice above is warmest and thinnest, under the summer Sun.'],
        ['Grazers', 'The herds', 'Grazers follow the films as they spread toward the sunlit pole, like a slow migration of animals across a savanna.'],
        ['Hunters', 'Followers', 'Hunters follow the herds, so the whole ecosystem moves together, the way wildebeest, zebras and lions move across the Serengeti.'],
        ['Rhythm', 'A moving world', 'Nothing lives in one place for long. A place is good to live in for only a few years before the warmth moves on.'],
      ],
    },
  },
  triton: {
    settlers: {
      title: 'The long record: the science behind the Archivists',
      intro: 'Neptune takes 164.8 Earth years to go round the Sun: it was discovered in 1846 and finished its first orbit since then only in 2011. Pluto is locked in step with it, going round exactly twice for every three Neptune orbits, so the two never collide even though Pluto sometimes comes closer to the Sun than Neptune.',
      chart(section, { rd }) {
        const t0 = rd + 0.5;
        const yr = 365.25;
        const pts = d3.range(-250, 251, 2).map((k) => {
          const t = t0 + k * yr;
          const p = P.plutoPosition(t);
          const n = A.heliocentricPosition('neptune', t);
          return { k, pluto: Math.hypot(p.x, p.y, p.z), nep: Math.hypot(n.x, n.y, n.z) };
        });
        const y0 = Number(fmtYear(t0));
        chart(section, {
          x: [y0 - 250, y0 + 250], y: [28, 51], yTicks: [30, 35, 40, 45, 50], xFmt: (v) => String(Math.round(v)),
          xLabel: 'year (positions before 1800 and after 2050 are approximate)', yLabel: 'distance from the Sun (AU)',
          series: [
            { pts: pts.map((p) => ({ x: y0 + p.k, y: p.nep })), cls: 'pc-soft', label: 'Neptune' },
            { pts: pts.map((p) => ({ x: y0 + p.k, y: p.pluto })), cls: 'pc-main', label: 'Pluto, the Witness' },
          ],
          now: y0,
          aria: 'Distance of Neptune and Pluto from the Sun over five centuries',
        });
      },
      caption: 'Pluto dips inside Neptune’s orbit every 248 years (most recently 1979–1999). Three Neptune years make one full cycle of the dance, about 494 years: one shelf of the archive.',
      why: [
        'No one lives through a whole Neptune year, so the Archivists keep a record across generations. They call each Neptune year a volume, shelve them in threes (one Pluto cycle), and write dates in a long count, as the Maya did: shelf.volume.quintet.week.day.',
        'Their week is one orbit of Triton, 5.88 days, and because Triton goes round backwards they count the week down, to the Feast.',
      ],
      life: [
        ['Cold', 'The coldest surface', 'Triton’s surface is about −235 °C, the coldest natural surface yet measured in the solar system (by Voyager 2 in 1989).'],
        ['Power', 'Reactors', 'Sunlight is 1/900 of Earth’s, so every light and heater runs on nuclear power.'],
        ['Work', 'The archive', 'Records are kept in forms meant to last centuries, since the people who began a volume will never see it finished.'],
        ['Neighbours', 'The Fallen', 'Under Triton’s ice live the Fallen, whose record is far older than humanity. The Archivists’ motto, “until the ring”, is borrowed from them.'],
      ],
    },
    indigenous: {
      title: 'A captured world: the science behind the Fallen',
      intro: 'Triton goes round Neptune backwards, the only big moon in the solar system that does. That strongly suggests it was once a dwarf planet, like Pluto, captured by Neptune’s gravity. Tides from that capture may have melted its interior, and it may still hold an ocean. Triton is slowly spiralling inward and, in billions of years, will be torn apart, perhaps into rings.',
      chart(section, { rd }) {
        const t0 = rd + 0.5;
        const yr = 365.25;
        const pts = d3.range(-500, 501, 5).map((k) => ({ x: k, y: P.tritonSubsolarLatitude(t0 + k * yr) }));
        chart(section, {
          x: [-500, 500], y: [-55, 55], yTicks: [-50, -25, 0, 25, 50], yFmt: (v) => `${Math.abs(v)}° ${v > 0 ? 'N' : v < 0 ? 'S' : ''}`,
          xLabel: 'years from now', yLabel: 'where the Sun stands on Triton',
          series: [{ pts, cls: 'pc-main' }], now: 0,
          hlines: [{ y: -40, label: 'deep southern summer: the geysers wake', cls: 'soft' }],
          aria: 'Where the Sun stands on Triton over a thousand years',
        });
      },
      caption: 'Two slow cycles add up: Neptune’s 165-year orbit and a 688-year wobble of Triton’s tilted orbit. When the Sun stands far to the south, the southern ice cap warms; Voyager 2 saw nitrogen geysers there in 1989.',
      look: 'The Fallen are small, dark and armoured: lumps the size of a fist, as black as the dark streaks the geysers leave on Triton’s ice, with tough shells that keep them alive when a geyser throws them up to the surface. There they can freeze and wait, perhaps for centuries, until they are buried and melt back into the ocean. In the water they open into slow, branching shapes that drift and feed. Their records are layered into their shells, so each Fallen carries the story of its line.',
      why: [
        'Triton’s orbit is almost perfectly round, so Neptune’s pull on it hardly changes and there are no short tides to feel. The Fallen feel only the very long seasons, so their calendar is counted in seasons hundreds of years long, named by the geysers waking and sleeping.',
        'Their story has one ending, which is true: Triton is falling toward Neptune. Every record they keep ends with the words “until the ring”.',
      ],
      life: [
        ['Makers', 'Deep-warmth films', 'If an ocean survives, its life would live on chemical energy and the faint heat of radioactive rock, as deep life does on Earth.'],
        ['Carriers', 'Geyser riders', 'The geysers blast plumes about 8 km high and leave dark streaks on the ice. In the story, these plumes carry spores up to the surface, where they freeze-dry and wait, perhaps for centuries.'],
        ['Hunters', 'Few and slow', 'With so little energy, food chains are short: makers, a few grazers and very few hunters.'],
        ['Rhythm', 'Centuries', 'The ecosystem wakes in the geyser seasons and sleeps through the quiet ones, a pulse that lasts longer than human history.'],
      ],
    },
  },
};

/** The Settlers or Indigenous lens's science section for a planet. */
export function drawPeopleScience(extra, d, cal, rd, lens, key = cal.planet) {
  const p = PEOPLES[key]?.[lens];
  if (p) drawPeopleSection(extra, p, { rd, cal, d, lag: 21 }, lens);
}

/** A people's science section from its definition (title, intro, chart, caption, look, why, life). */
export function drawPeopleSection(extra, p, ctx, lens) {
  const section = extra.append('section').attr('class', 'planet-why people-why');
  section.append('h3').text(p.title);
  section.append('p').text(p.intro);
  try { p.chart(section, ctx); } catch (e) { console.warn('people chart', e); }
  section.append('p').attr('class', 'why-caption').text(p.caption);
  if (p.look) {
    section.append('h4').text('What they look like (imagined)');
    section.append('p').text(p.look);
  }
  section.append('h4').text('Why their calendar works this way');
  for (const para of p.why) section.append('p').text(para);
  section.append('h4').text(lens === 'settlers' ? 'How they live' : 'Their ecosystem (imagined, from real science)');
  const dl = section.append('dl').attr('class', 'people-life');
  for (const [role, name, text] of p.life) {
    const row = dl.append('div');
    row.append('dt').html(`<span class="life-role">${role}</span> ${name}`);
    row.append('dd').text(text);
  }
}
