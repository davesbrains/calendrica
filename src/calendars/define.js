// The calendar adapter contract. Every calendar in the package converts to
// and from integer Rata Die; conversion between two calendars composes
// through R.D. (p. 12): y-from-x(date) = y-from-fixed(fixed-from-x(date)).
//
// An adapter supplies:
//   id, name, epoch, fields, source, yearNumbering, supportedRange
//   toFixed(date)       fixed-from-x. Lenient like the book: an out-of-range
//                       field (December 39) still yields a number.
//   fromFixed(rd)       x-from-fixed. Always returns a valid date.
//   structure(year)     months of a year, for drawing grids: [{ month, name, days }]
//   monthName(month), dayName?(date), format?(date)
// defineCalendar adds isValid (the round-trip test of p. 40 plus integer
// checks) and freezes the result.

function assertInteger(value, label) {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`${label} must be a safe integer, got ${value}`);
  }
}

/**
 * Check a date's fields: safe integers, except fields listed in `booleans`
 * (the old Hindu lunisolar `leap` flag).
 */
export function assertFields(date, fields, calendarId, booleans = []) {
  if (date === null || typeof date !== 'object') {
    throw new TypeError(`${calendarId}: expected a date object with fields ${fields.join(', ')}`);
  }
  for (const field of fields) {
    if (booleans.includes(field)) {
      if (typeof date[field] !== 'boolean') throw new TypeError(`${calendarId}.${field} must be a boolean, got ${date[field]}`);
    } else {
      assertInteger(date[field], `${calendarId}.${field}`);
    }
  }
}

export function assertFixed(rd, calendarId) {
  assertInteger(rd, `${calendarId}: fixed date`);
}

const sameFields = (a, b, fields) => fields.every((f) => a[f] === b[f]);

export function defineCalendar(spec) {
  // structure(year) is optional: calendars without months and years (the
  // Mayan long count) omit it, and the viewer draws them differently.
  const required = ['id', 'name', 'epoch', 'fields', 'toFixed', 'fromFixed'];
  for (const key of required) {
    if (!(key in spec)) throw new Error(`defineCalendar: ${spec.id ?? 'calendar'} is missing "${key}"`);
  }
  const { id, fields } = spec;
  const booleans = spec.booleanFields ?? [];

  const toFixed = (date) => {
    assertFields(date, fields, id, booleans);
    return spec.toFixed(date);
  };
  const fromFixed = (rd) => {
    assertFixed(rd, id);
    return Object.freeze(spec.fromFixed(rd));
  };
  // valid-x-date (p. 40): x-date = x-from-fixed(fixed-from-x(x-date)).
  const isValid = (date) => {
    try {
      assertFields(date, fields, id, booleans);
    } catch {
      return false;
    }
    return sameFields(date, spec.fromFixed(spec.toFixed(date)), fields);
  };

  return Object.freeze({
    yearNumbering: 'astronomical',
    supportedRange: null,
    ...spec,
    toFixed,
    fromFixed,
    isValid,
  });
}
