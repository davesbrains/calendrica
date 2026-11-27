// The Galilean moons for the Jovian station almanac: positions after Meeus,
// Astronomical Algorithms (2nd ed.), ch. 44, lower-accuracy method, but
// referred to the Sun rather than the Earth (no light time, no phase angle):
// θ is each moon's angle around Jupiter from the anti-solar direction, so θ = 0
// is behind Jupiter as seen from the Sun. From these come eclipses (the moon
// in Jupiter's shadow), shadow transits (the moon's shadow on Jupiter's disk),
// and conjunctions of pairs of moons as seen from Jupiter. Checked against
// astronomy-engine's JupiterMoons.

import { mod } from '../core/math.js';
import { daysTT } from './bodies.js';

const D = Math.PI / 180;
const sin = (x) => Math.sin(x * D);
const cos = (x) => Math.cos(x * D);

export const GALILEAN_MOONS = Object.freeze([
  { id: 'io', name: 'Io', period: 1.769137786 },
  { id: 'europa', name: 'Europa', period: 3.551181041 },
  { id: 'ganymede', name: 'Ganymede', period: 7.15455296 },
  { id: 'callisto', name: 'Callisto', period: 16.6890184 },
].map(Object.freeze));

/** Jupiter's polar/equatorial radius ratio, for the shape of its shadow. */
const OBLATENESS = 0.93513;

/**
 * Positions at moment t (U.T.): for each moon, θ (degrees from the
 * anti-solar direction, increasing with orbital motion), r (Jupiter radii),
 * and shadow coordinates x, y (Jupiter radii, in the plane perpendicular to the
 * sunlight); plus Ds, the Sun's declination over Jupiter's equator.
 */
export function galileanMoons(t) {
  const d = daysTT(t);
  const V = 172.74 + 0.00111588 * d;
  const N = 20.020 + 0.0830853 * d + 0.329 * sin(V);
  const B = 5.555 * sin(N) + 0.168 * sin(2 * N);
  const lambda = 34.35 + 0.083091 * d + 0.329 * sin(V) + B; // Jupiter's heliocentric longitude
  const Ds = 3.12 * sin(lambda + 42.8);
  let u1 = 163.8069 + 203.4058646 * d - B;
  let u2 = 358.4140 + 101.2916335 * d - B;
  let u3 = 5.7176 + 50.2345180 * d - B;
  let u4 = 224.8092 + 21.4879800 * d - B;
  const G = 331.18 + 50.310482 * d;
  const H = 87.45 + 21.569231 * d;
  const c1 = 0.473 * sin(2 * (u1 - u2));
  const c2 = 1.065 * sin(2 * (u2 - u3));
  const c3 = 0.165 * sin(G);
  const c4 = 0.843 * sin(H);
  const r = [
    5.9057 - 0.0244 * cos(2 * (u1 - u2)),
    9.3966 - 0.0882 * cos(2 * (u2 - u3)),
    14.9883 - 0.0216 * cos(G),
    26.3627 - 0.1939 * cos(H),
  ];
  u1 += c1; u2 += c2; u3 += c3; u4 += c4;
  const moons = [u1, u2, u3, u4].map((u, i) => {
    // Meeus's u is 0 with the moon between Jupiter and the Sun; θ counts from the far side.
    const theta = mod(u + 180, 360);
    return { ...GALILEAN_MOONS[i], theta, r: r[i], x: r[i] * sin(theta), y: -r[i] * cos(theta) * sin(Ds), behind: cos(theta) > 0 };
  });
  return { moons, Ds, jupiterLongitude: mod(lambda, 360) };
}

/** Is a moon within Jupiter's disk outline as seen from the Sun? */
const overDisk = (m) => m.x * m.x + (m.y / OBLATENESS) ** 2 < 1;

/** States at moment t: for each moon, eclipsed (in shadow) or transiting (shadow on Jupiter). */
export function galileanStates(t) {
  return galileanMoons(t).moons.map((m) => ({ ...m, eclipsed: m.behind && overDisk(m), shadowTransit: !m.behind && overDisk(m) }));
}

function refine(f, a, b) {
  const fa = f(a);
  let lo = a;
  let hi = b;
  while (hi - lo > 1 / 86400) {
    const mid = (lo + hi) / 2;
    if (f(mid) === fa) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Events in [start, end] (moments, U.T.): eclipses and shadow transits
 * (begin and end), and conjunctions of pairs of moons as seen from Jupiter.
 * Each event: { type, moons, start, end? , moment? }.
 */
export function jovianEvents(start, end) {
  const step = 5 / 1440;
  const events = [];
  const open = new Map();
  let prev = galileanStates(start - step);
  for (let t = start - step; t <= end + step; t += step) {
    const cur = galileanStates(t + step);
    cur.forEach((m, i) => {
      for (const kind of ['eclipsed', 'shadowTransit']) {
        if (m[kind] !== prev[i][kind]) {
          const at = refine((x) => galileanStates(x)[i][kind], t, t + step);
          const key = `${kind}-${i}`;
          if (m[kind]) open.set(key, at);
          else {
            events.push({ type: kind === 'eclipsed' ? 'eclipse' : 'transit', moons: [m.id], start: open.get(key) ?? null, end: at });
            open.delete(key);
          }
        }
      }
    });
    // Conjunctions: the difference of θ passes through 0.
    for (let i = 0; i < 4; i += 1) {
      for (let j = i + 1; j < 4; j += 1) {
        const before = mod(prev[i].theta - prev[j].theta + 180, 360) - 180;
        const after = mod(cur[i].theta - cur[j].theta + 180, 360) - 180;
        if (before < 0 && after >= 0 && after - before < 90) {
          const at = refine((x) => { const s = galileanMoons(x).moons; return mod(s[i].theta - s[j].theta + 180, 360) - 180 >= 0; }, t, t + step);
          events.push({ type: 'conjunction', moons: [GALILEAN_MOONS[i].id, GALILEAN_MOONS[j].id], moment: at });
        }
      }
    }
    prev = cur;
  }
  for (const [key, at] of open) {
    const [kind, i] = key.split('-');
    events.push({ type: kind === 'eclipsed' ? 'eclipse' : 'transit', moons: [GALILEAN_MOONS[Number(i)].id], start: at, end: null });
  }
  const when = (e) => e.start ?? e.moment ?? e.end;
  return events.filter((e) => { const w = when(e); return w >= start - 1 && w <= end; }).sort((a, b) => when(a) - when(b));
}
