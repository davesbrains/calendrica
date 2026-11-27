// Helpers for exhaustive sweeps. Calling Jest's `expect` on each of hundreds of
// thousands of days is slow, so sweeps collect mismatches and assert once.
// The assertion still reports the first few failing inputs.

import { isDeepStrictEqual } from 'node:util';

// ---------------------------------------------------------------------------
// Independent oracle: the ICU calendars built into Node's Intl. Dates are
// read at noon UTC of the fixed date, matching the book's noon convention.

const RD_OF_UNIX_EPOCH = 719163;
const formatters = new Map();

function formatter(calendar) {
  if (!formatters.has(calendar)) {
    formatters.set(calendar, new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
      timeZone: 'UTC', year: 'numeric', month: calendar === 'hebrew' ? 'long' : 'numeric', day: 'numeric',
    }));
  }
  return formatters.get(calendar);
}

// ICU names Hebrew months; the book numbers them from Nisan. ICU calls the
// common-year twelfth month "Adar" and the leap-year ones "Adar I"/"Adar II".
const ICU_HEBREW_MONTHS = {
  Nisan: 1, Iyar: 2, Sivan: 3, Tamuz: 4, Av: 5, Elul: 6, Tishri: 7, Heshvan: 8,
  Kislev: 9, Tevet: 10, Shevat: 11, Adar: 12, 'Adar I': 12, 'Adar II': 13,
};

/** { year, month, day } for fixed date rd on an ICU calendar ('hebrew', 'islamic-civil', 'coptic', 'ethiopic'). */
export function icuDate(calendar, rd) {
  const instant = new Date((rd - RD_OF_UNIX_EPOCH) * 86400000 + 43200000);
  const parts = Object.fromEntries(formatter(calendar).formatToParts(instant).map((p) => [p.type, p.value]));
  const month = calendar === 'hebrew' ? ICU_HEBREW_MONTHS[parts.month] : Number(parts.month);
  if (month === undefined || Number.isNaN(month)) throw new Error(`unmapped ICU month ${parts.month}`);
  return { year: Number(parts.year ?? parts.relatedYear), month, day: Number(parts.day) };
}

/**
 * Run `check(value)` for each value from `start` to `end` by `step`. `check`
 * returns [actual, expected]. Returns up to `limit` mismatches as
 * { input, actual, expected }.
 */
export function sweep(start, end, step, check, { limit = 5 } = {}) {
  const failures = [];
  for (let value = start; value <= end && failures.length < limit; value += step) {
    const [actual, expected] = check(value);
    if (!isDeepStrictEqual(actual, expected)) failures.push({ input: value, actual, expected });
  }
  return failures;
}
