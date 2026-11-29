// A palaeolithic-style lunar tally (Richards, Mapping Time, ch. 9, pp. 130–134):
// a count of days in each lunation, as Marshack reads the Blanchard plaque and
// as the Winnebago calendar stick records. Here the lunations are real: they
// run from one astronomical new moon (Calendrical Calculations 13.44) to the
// next, and each day's mark shows the moon's phase at noon.
//
// Lunations are numbered by the Brown lunation number (lunation 1 began with
// the new moon of 17 January 1923) — a modern convention, not Marshack's.

import { defineCalendar } from '../calendars/define.js';
import { fixedFromGregorian } from '../calendars/gregorian.js';
import { nthNewMoon, lunarPhase, MEAN_SYNODIC_MONTH, lunarPhaseAtOrAfter, FULL } from '../astronomy/moon.js';
import { fullMoonName } from './moon-names.js';

/** Civil (U.T.) day of the nth new moon. */
const newMoonDay = (n) => Math.floor(nthNewMoon(n));

const N_1923 = Math.round((fixedFromGregorian({ year: 1923, month: 1, day: 17 }) - nthNewMoon(0)) / MEAN_SYNODIC_MONTH);
/** Offset from Brown lunation numbers to nth-new-moon indices. */
const toIndex = (lunation) => lunation - 1 + N_1923;
const toLunation = (n) => n - N_1923 + 1;

/** Index n of the lunation containing fixed date: newMoonDay(n) ≤ date < newMoonDay(n + 1). */
function lunationIndex(date) {
  let n = Math.round((date - nthNewMoon(0)) / MEAN_SYNODIC_MONTH);
  while (newMoonDay(n) > date) n -= 1;
  while (newMoonDay(n + 1) <= date) n += 1;
  return n;
}

export function lunarTallyFromFixed(date) {
  const n = lunationIndex(date);
  return { lunation: toLunation(n), day: date - newMoonDay(n) + 1 };
}

export const fixedFromLunarTally = ({ lunation, day }) => newMoonDay(toIndex(lunation)) + day - 1;

/** Length in days (29 or 30) of a Brown lunation. */
export const lunationLength = (lunation) => newMoonDay(toIndex(lunation) + 1) - newMoonDay(toIndex(lunation));

/**
 * The days of a lunation as a tally would record them: the moon's phase at
 * noon, and what an observer would see. The new crescent is taken as first
 * visible once the moon is about 12° from the sun at evening; the old
 * crescent last visible at about 12° at dawn — rules of thumb, varying with
 * season and latitude.
 */
export function lunationDays(lunation) {
  const n = toIndex(lunation);
  const start = newMoonDay(n);
  const length = newMoonDay(n + 1) - start;
  const days = Array.from({ length }, (_, i) => {
    const rd = start + i;
    const phase = lunarPhase(rd + 0.5);
    const evening = lunarPhase(rd + 0.75);
    const dawn = lunarPhase(rd + 0.25);
    const visible = evening >= 12 && dawn <= 348;
    return { rd, day: i + 1, phase, visible };
  });
  // Full: the day whose noon phase is nearest 180°.
  let full = 0;
  days.forEach((d, i) => { if (Math.abs(d.phase - 180) < Math.abs(days[full].phase - 180)) full = i; });
  days[full].full = true;
  const first = days.findIndex((d) => d.visible);
  if (first >= 0) days[first].firstCrescent = true;
  let last = -1;
  days.forEach((d, i) => { if (d.visible) last = i; });
  if (last >= 0) days[last].lastCrescent = true;
  // The traditional name of this lunation's full moon (moon-names.js).
  const fullMoment = lunarPhaseAtOrAfter(FULL, start);
  return { lunation, start, length, days, fullIndex: full, fullMoment, moonName: fullMoonName(fullMoment) };
}

export const lunarTally = defineCalendar({
  id: 'lunar-tally',
  name: 'Lunar tally (palaeolithic)',
  status: 'Modern tally inspired by historical evidence',
  epoch: newMoonDay(toIndex(1)),
  fields: ['lunation', 'day'],
  family: 'prehistoric',
  kind: 'tally',
  dayStart: 'midnight',
  yearNumbering: 'none',
  source: { book: 'E. G. Richards, Mapping Time (1998)', chapter: 9, pages: '130–134' },
  notes: 'A count of days in each lunation, after Marshack’s reading of palaeolithic bone plaques (some 30,000 years old) and the Winnebago calendar stick of 1825. Lunations run between real new moons; lunation 1 is that of 17 January 1923 (the Brown lunation number). Marshack’s interpretation is contentious (p. 134).',
  supportedRange: { minFixed: -1e6, maxFixed: 1e6 },
  toFixed: fixedFromLunarTally,
  fromFixed: lunarTallyFromFixed,
  format: ({ lunation, day }) => `Day ${day} of lunation ${lunation}`,
});
