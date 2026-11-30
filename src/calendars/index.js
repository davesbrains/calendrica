// Calendar registry. Add each new calendar adapter to CALENDARS.

import { egyptian, armenian, zoroastrian } from './egyptian.js';
import { gregorian } from './gregorian.js';
import { julian } from './julian.js';
import { coptic, ethiopic } from './coptic.js';
import { iso } from './iso.js';
import { islamic } from './islamic.js';
import { hebrew } from './hebrew.js';
import { mayan } from './mayan.js';
import { oldHinduSolar, oldHinduLunar } from './old-hindu.js';
import { pagan } from './wiccan.js';
import { chinese } from './chinese.js';
import { persian } from './persian.js';
import { tibetan } from './tibetan.js';
import { hinduSolar, hinduLunar } from './modern-hindu.js';
import { babylonian } from './babylonian.js';
import { megalithic } from '../prehistoric/megalithic.js';
import { lunarTally } from '../prehistoric/lunar-tally.js';

export { defineCalendar } from './define.js';
export * from './egyptian.js';
export * from './gregorian.js';
export * from './julian.js';
export * from './coptic.js';
export * from './iso.js';
export * from './islamic.js';
export * from './hebrew.js';
export * from './mayan.js';
export * from './old-hindu.js';
export * from './wiccan.js';
export * from './chinese.js';
export * from './persian.js';
export * from './tibetan.js';
export * from './balinese.js';
export * from './modern-hindu.js';
export * from './babylonian.js';

export const CALENDARS = Object.freeze({
  gregorian, julian, iso, babylonian, hebrew, islamic, persian, chinese, tibetan, coptic, ethiopic, mayan, 'hindu-solar': hinduSolar, 'hindu-lunar': hinduLunar, 'old-hindu-solar': oldHinduSolar,
  'old-hindu-lunar': oldHinduLunar, egyptian, armenian, zoroastrian, pagan, megalithic, 'lunar-tally': lunarTally,
});

export function listCalendars() {
  return Object.values(CALENDARS).map(({ id, name, family, kind, epoch, yearNumbering, source }) => ({
    id, name, family, kind, epoch, yearNumbering, source,
  }));
}

export function getCalendar(id) {
  const calendar = CALENDARS[id];
  if (!calendar) throw new RangeError(`Unknown calendar "${id}". Known: ${Object.keys(CALENDARS).join(', ')}`);
  return calendar;
}

/** y-from-x (p. 12): compose x → R.D. → y. */
export function convert(date, fromId, toId) {
  return getCalendar(toId).fromFixed(getCalendar(fromId).toFixed(date));
}

/** One fixed day expressed in every registered calendar, for a viewer that switches calendars. */
export function allFromFixed(rd) {
  return Object.fromEntries(Object.entries(CALENDARS).map(([id, cal]) => [id, cal.fromFixed(rd)]));
}
