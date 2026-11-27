// Checks every Gregorian and Julian equivalent printed in Table 1.2 (p. 15).

import { describe, test, expect } from '@jest/globals';
import { EPOCHS } from '../src/core/epochs.js';
import { MONTH_NAMES, gregorianFromFixed } from '../src/calendars/gregorian.js';
import { julianFromFixed } from '../src/calendars/julian.js';

/** Parse "Noon, November 24, −4713" or "October 7, 3761 B.C.E." into a date record. */
function parse(text) {
  const match = /^(?:Noon, )?(\w+) (\d+), ([−-]?\d+)(?: (B\.C\.E\.|C\.E\.))?$/.exec(text);
  if (!match) throw new Error(`unparsed: ${text}`);
  const [, monthName, day, yearText, era] = match;
  const year = Number(yearText.replace('−', '-'));
  return { year: era === 'B.C.E.' ? -year : year, month: MONTH_NAMES.indexOf(monthName) + 1, day: Number(day) };
}

// Printed values that are inconsistent with the rest of the table. Table 1.2
// gives the Tibetan epoch as December 7, −127 (Gregorian) = December 10,
// 127 B.C.E. (Julian), but Gregorian year −127 is 128 B.C.E.; every other row
// keeps that one-year offset. R.D. −46,410 is December 10, 128 B.C.E. (Julian).
const PRINTED_ERRORS = {
  tibetan: { julian: 'December 10, 128 B.C.E.' },
};

// JD 0 is noon of a day; its fixed date is the floor of the moment.
const rows = Object.entries(EPOCHS).map(([id, e]) => [
  id,
  Math.floor(e.rd),
  PRINTED_ERRORS[id]?.gregorian ?? e.gregorian,
  PRINTED_ERRORS[id]?.julian ?? e.julian,
]);

test('the printed Tibetan Julian year differs from the computed one by exactly one year', () => {
  expect(EPOCHS.tibetan.julian).toBe('December 10, 127 B.C.E.');
  expect(julianFromFixed(EPOCHS.tibetan.rd)).toEqual({ year: -128, month: 12, day: 10 });
});

describe.each(rows)('%s (R.D. %d)', (_, rd, gregorianText, julianText) => {
  test(`Gregorian: ${gregorianText}`, () => {
    expect(gregorianFromFixed(rd)).toEqual(parse(gregorianText));
  });

  test(`Julian: ${julianText}`, () => {
    expect(julianFromFixed(rd)).toEqual(parse(julianText));
  });
});
