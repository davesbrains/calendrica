// The Star Wheel's time and link state, kept free of the DOM so it can be
// tested: local observing time ↔ U.T. under a place's time-zone rules, and the
// shareable hash parameters.
//
// Time zones. A place with an IANA zone (tz) uses its rules, daylight saving
// included, through the browser's Intl data. A place with only a fixed offset
// uses that offset all year, and the wheel says so. Local times that a
// daylight-saving change makes ambiguous (clocks back: the hour happens twice)
// resolve to the EARLIER instant; local times it skips (clocks forward) move
// forward by the length of the gap, so 02:30 on a spring-forward night reads as
// 03:30 daylight time. This matches the 'compatible' rule of Temporal.

import { fixedFromGregorian, gregorianFromFixed } from '../src/index.js';

const RD_UNIX = 719163; // R.D. of 1 January 1970
const MS_DAY = 86400000;
export const momentFromMs = (ms) => ms / MS_DAY + RD_UNIX;
export const msFromMoment = (t) => (t - RD_UNIX) * MS_DAY;

const formatters = new Map();
/** Offset of a time zone from U.T., in minutes, at instant ms. */
export function zoneOffsetMinutes(tz, ms) {
  if (!formatters.has(tz)) formatters.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }));
  const name = formatters.get(tz).formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = name.match(/GMT([+-−])(\d{1,2})(?::(\d{2}))?/);
  if (!m) return 0;
  const sign = m[1] === '+' ? 1 : -1;
  return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** The zone rule of a place: { tz } when it has an IANA zone, else { fixed: minutes }. */
export const zoneOf = (place) => (place.tz ? { tz: place.tz } : { fixed: Math.round(place.location.zone * 1440) });
const offsetAt = (zone, ms) => (zone.tz ? zoneOffsetMinutes(zone.tz, ms) : zone.fixed);

/**
 * Local date (R.D.) and minutes after local midnight → the U.T. moment (R.D.
 * days), with the offset used and whether the local time was 'ok',
 * 'ambiguous' (earlier instant chosen) or 'nonexistent' (moved forward).
 */
export function localToMoment(rd, minutes, zone) {
  const g = gregorianFromFixed(rd);
  // The wall-clock time read as if it were U.T. (setUTCFullYear, because Date.UTC maps years 0–99 to 1900–1999).
  const d = new Date(Date.UTC(2000, 0, 1, 0, minutes));
  d.setUTCFullYear(g.year, g.month - 1, g.day);
  const wallMs = d.getTime();
  if (!zone.tz) {
    return { moment: momentFromMs(wallMs - zone.fixed * 60000), offset: zone.fixed, status: 'ok' };
  }
  const before = offsetAt(zone, wallMs - MS_DAY);
  const after = offsetAt(zone, wallMs + MS_DAY);
  const valid = [...new Set([before, after])].filter((o) => offsetAt(zone, wallMs - o * 60000) === o);
  if (valid.length === 2) {
    const o = Math.max(...valid); // the larger offset gives the earlier instant
    return { moment: momentFromMs(wallMs - o * 60000), offset: o, status: 'ambiguous' };
  }
  if (valid.length === 1) return { moment: momentFromMs(wallMs - valid[0] * 60000), offset: valid[0], status: 'ok' };
  // Skipped by a spring-forward change: read with the offset in force before it, which lands after the gap.
  const ms = wallMs - before * 60000;
  return { moment: momentFromMs(ms), offset: offsetAt(zone, ms), status: 'nonexistent' };
}

/** U.T. moment → local { rd, minutes, offset } under a zone rule. */
export function momentToLocal(t, zone) {
  const ms = Math.round(msFromMoment(t) / 1000) * 1000; // to the second: absorbs float error in the R.D. moment
  const offset = offsetAt(zone, ms);
  const local = new Date(ms + offset * 60000);
  const rd = fixedFromGregorian({ year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate() });
  return { rd, minutes: local.getUTCHours() * 60 + local.getUTCMinutes(), offset };
}

/** "UTC−5" or "UTC+5:30". */
export function offsetText(minutes) {
  const sign = minutes < 0 ? '−' : '+';
  const a = Math.abs(minutes);
  return `UTC${sign}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`;
}

/** How the zone is described: its rules, or a fixed offset. */
export function zoneDescription(zone, offset, standardOffset) {
  if (!zone.tz) return `${offsetText(offset)}, fixed offset (no daylight-saving rules for this place)`;
  const dst = standardOffset !== undefined && offset !== standardOffset;
  return `${offsetText(offset)} (${zone.tz}${dst ? ', daylight saving' : ''})`;
}

/** The smaller of a zone's January and July offsets in year of moment t: its standard time. */
export function standardOffset(zone, t) {
  if (!zone.tz) return zone.fixed;
  const y = new Date(msFromMoment(t)).getUTCFullYear();
  const jan = zoneOffsetMinutes(zone.tz, Date.UTC(y, 0, 15));
  const jul = zoneOffsetMinutes(zone.tz, Date.UTC(y, 6, 15));
  return Math.min(jan, jul);
}

export const hhmm = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export const DEFAULT_MINUTES = 21 * 60;

/**
 * Read the Star Wheel's hash parameters: t (local time HHMM), lat (latitude
 * override, degrees), place (a place id, or 'here' with plat, plon, pzone in
 * hours and an optional ptz IANA zone), view ('sky' for the sky view; the
 * planisphere otherwise) and ring (the date ring's calendar id).
 */
export function parseParams(params) {
  const out = { minutes: null, latitude: null, place: null, view: null, ring: null };
  const t = params.get('t');
  if (t && /^\d{4}$/.test(t)) {
    const h = Number(t.slice(0, 2));
    const m = Number(t.slice(2));
    if (h < 24 && m < 60) out.minutes = h * 60 + m;
  }
  const lat = Number(params.get('lat'));
  if (params.has('lat') && Number.isFinite(lat) && lat >= -90 && lat <= 90) out.latitude = lat;
  const place = params.get('place');
  if (place === 'here') {
    const [plat, plon, pzone] = ['plat', 'plon', 'pzone'].map((k) => Number(params.get(k)));
    if ([plat, plon, pzone].every(Number.isFinite) && Math.abs(plat) <= 90 && Math.abs(plon) <= 180) {
      out.place = { id: 'here', latitude: plat, longitude: plon, zone: pzone / 24, tz: params.get('ptz') || null };
    }
  } else if (place && /^[a-z-]+$/.test(place)) out.place = { id: place };
  if (params.get('view') === 'sky') out.view = 'sky';
  const ring = params.get('ring');
  if (ring && /^[a-z0-9-]+$/.test(ring)) out.ring = ring;
  return out;
}

/** The Star Wheel's hash parameters, after cal and rd. */
export function serializeParams({ minutes, latitude, place, view, ring }) {
  const parts = [`t=${hhmm(minutes).replace(':', '')}`];
  if (place.id === 'here') {
    const l = place.location;
    parts.push(`place=here&plat=${l.latitude.toFixed(4)}&plon=${l.longitude.toFixed(4)}&pzone=${+(l.zone * 24).toFixed(4)}${place.tz ? `&ptz=${encodeURIComponent(place.tz)}` : ''}`);
  } else parts.push(`place=${place.id}`);
  if (latitude !== null) parts.push(`lat=${+latitude.toFixed(2)}`);
  if (view === 'sky') parts.push('view=sky');
  if (ring) parts.push(`ring=${ring}`);
  return parts.join('&');
}
