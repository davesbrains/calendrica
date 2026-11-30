// View model for the calendar viewer: pure functions over the package's
// calendar adapters. No D3 and no DOM, so it can be tested under Jest.
//
// Supports calendars whose dates are { year, <unit>, day }, where <unit> is
// the middle field (month for most calendars, week for ISO), and which
// provide structure(year) listing the units in calendar order. Calendars
// with other shapes (cycles, the Mayan long count) need their own visual.

import { mod } from '../src/core/math.js';
import { dayOfWeekFromFixed } from '../src/core/cycles.js';
import { fixedFromGregorian } from '../src/calendars/gregorian.js';

/** The middle date field: 'month', or 'week' for ISO. */
export const unitField = (calendar) => calendar.fields[1];

export const supportsYearWheel = (calendar) =>
  calendar.fields.length === 3
  && calendar.fields[0] === 'year'
  && calendar.fields[2] === 'day'
  && typeof calendar.structure === 'function';

/** The fixed date of the host's local "today". Host-local time stays in the viewer, not the package. */
export function todayFixed(now = new Date()) {
  return fixedFromGregorian({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

/** Add n years, skipping year 0 for calendars that have none. */
export function addYears(calendar, year, n) {
  if (calendar.yearNumbering !== 'no-year-zero') return year + n;
  const astronomical = (year < 0 ? year + 1 : year) + n;
  return astronomical <= 0 ? astronomical - 1 : astronomical;
}

const dateOf = (calendar, year, key, day) => ({ year, [unitField(calendar)]: key, day });

/**
 * The year containing rd, laid out for drawing: each unit (month or week) in
 * calendar order with its first day's index within the year, plus the
 * selected day's index. Each block's `key` is its month or week number.
 */
export function yearModel(calendar, rd) {
  const unit = unitField(calendar);
  const date = calendar.fromFixed(rd);
  let index = 0;
  const months = calendar.structure(date.year).map((m, position) => {
    const key = m[unit];
    const block = {
      ...m,
      key,
      position,
      startIndex: index,
      startRd: calendar.toFixed(dateOf(calendar, date.year, key, 1)),
    };
    index += m.days;
    return block;
  });
  const firstRd = months[0].startRd;
  return {
    unit,
    date,
    year: date.year,
    months,
    length: index,
    firstRd,
    selectedIndex: rd - firstRd,
    selectedMonth: months.find((m) => m.key === date[unit]),
  };
}

/** One entry per day of the year, for the wheel's segments. */
export function yearDays(model) {
  return model.months.flatMap((m) =>
    Array.from({ length: m.days }, (_, i) => ({
      index: m.startIndex + i,
      rd: m.startRd + i,
      key: m.key,
      monthPosition: m.position,
      day: i + 1,
      weekday: dayOfWeekFromFixed(m.startRd + i),
      epagomenal: Boolean(m.epagomenal),
    })));
}

/**
 * The selected month (or week) as rows of seven cells. Columns start on the
 * calendar's `weekStart` (0 = Sunday, the default; ISO uses 1 = Monday).
 * Weekdays run independently of every calendar, so one grid fits all.
 * Empty cells are null.
 */
export function monthGrid(calendar, rd) {
  const model = yearModel(calendar, rd);
  const month = model.selectedMonth;
  const weekStart = calendar.weekStart ?? 0;
  // Calendars without a named week (the Babylonian) lay the month out in sevens from day 1, so the
  // 7th, 14th, 21st and 28th end the rows; columns are then positions, not weekdays.
  const sevens = calendar.monthLayout === 'sevens';
  const lead = sevens ? 0 : mod(dayOfWeekFromFixed(month.startRd) - weekStart, 7);
  const cells = [
    ...Array(lead).fill(null),
    ...Array.from({ length: month.days }, (_, i) => ({ day: i + 1, rd: month.startRd + i })),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const columns = sevens ? Array.from({ length: 7 }, (_, i) => ({ position: i + 1 })) : Array.from({ length: 7 }, (_, i) => mod(weekStart + i, 7));
  return { month, weeks, columns, sevens };
}

/**
 * Move rd by whole months (weeks, for ISO) and/or years in the calendar's own
 * terms, keeping the day where possible (January 31 + 1 month → February
 * 28/29). Units are matched by number, so the Hebrew year's Tishri-first
 * order works; a unit missing from the target year (Adar II in a common
 * year, ISO week 53) falls back to the nearest lower-numbered unit (Adar,
 * week 52), not to the last unit in calendar order (Elul).
 */
export function shiftDate(calendar, rd, { months = 0, years = 0 } = {}) {
  const unit = unitField(calendar);
  const date = calendar.fromFixed(rd);
  let y = addYears(calendar, date.year, years);
  const targetUnits = calendar.structure(y);
  let position = targetUnits.findIndex((m) => m[unit] === date[unit]);
  if (position < 0) {
    const lower = targetUnits.filter((m) => m[unit] < date[unit]);
    const nearest = lower.reduce((best, m) => (best === null || m[unit] > best[unit] ? m : best), null);
    position = nearest ? targetUnits.indexOf(nearest) : targetUnits.length - 1;
  }
  position += months;
  while (position < 0) {
    y = addYears(calendar, y, -1);
    position += calendar.structure(y).length;
  }
  while (position >= calendar.structure(y).length) {
    position -= calendar.structure(y).length;
    y = addYears(calendar, y, 1);
  }
  const target = calendar.structure(y)[position];
  return calendar.toFixed(dateOf(calendar, y, target[unit], Math.min(date.day, target.days)));
}
