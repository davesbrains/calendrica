import { describe, test, expect } from '@jest/globals';
import {
  JD_EPOCH, MJD_EPOCH, momentFromJd, jdFromMoment, fixedFromMoment, fixedFromJd, jdFromFixed,
  fixedFromMjd, mjdFromFixed, timeFromMoment, timeFromClock, clockFromMoment,
  daysFromDuration, degreesFromAngle, angleFromDegrees,
} from '../src/core/time.js';
import { EPOCHS } from '../src/core/epochs.js';

describe('julian day numbers (1.2)–(1.5), (1.10)', () => {
  test('JD epoch matches Table 1.2', () => {
    expect(JD_EPOCH).toBe(EPOCHS.jd.rd);
  });

  test('midnight starting R.D. 0 is JD 1,721,424.5', () => {
    expect(jdFromFixed(0)).toBe(1721424.5);
  });

  test('noon of R.D. 0 is JD 1,721,425 (p. 16)', () => {
    expect(momentFromJd(1721425)).toBe(0.5);
  });

  test('round trip', () => {
    expect(jdFromMoment(momentFromJd(2451545))).toBe(2451545);
  });

  test('fixed-from-jd floors the moment', () => {
    expect(fixedFromJd(1448638)).toBe(-272787); // Egyptian epoch (1.38)
    expect(fixedFromJd(0)).toBe(-1721425);
    expect(fixedFromMoment(-0.25)).toBe(-1);
  });
});

describe('modified julian day numbers (1.6)–(1.8)', () => {
  test('MJD epoch matches Table 1.2', () => {
    expect(MJD_EPOCH).toBe(EPOCHS.mjd.rd);
  });

  test('conversions', () => {
    expect(fixedFromMjd(0)).toBe(678576);
    expect(mjdFromFixed(678576)).toBe(0);
  });

  test('MJD is JD − 2,400,000.5', () => {
    expect(jdFromFixed(MJD_EPOCH) - 2400000.5).toBe(0);
  });
});

describe('clock times (1.16), (1.34)–(1.35)', () => {
  test('time-from-moment is non-negative for negative moments', () => {
    expect(timeFromMoment(-0.25)).toBe(0.75);
  });

  test('time-from-clock', () => {
    expect(timeFromClock({ hour: 18 })).toBe(0.75);
  });

  test('clock-from-moment rounded to the second', () => {
    expect(clockFromMoment(10.2, { roundToSecond: true })).toEqual({ hour: 4, minute: 48, second: 0 });
  });
});

describe('durations (p. 23)', () => {
  test('a fifth of a day is 4h48m', () => {
    expect(daysFromDuration({ hours: 4, minutes: 48 })).toBeCloseTo(0.2, 12);
  });

  test('10d − 4h48m = 9.8d = 9d19h12m', () => {
    expect(10 - daysFromDuration({ hours: 4, minutes: 48 })).toBeCloseTo(9.8, 12);
    expect(daysFromDuration({ days: 9, hours: 19, minutes: 12 })).toBeCloseTo(9.8, 12);
  });
});

describe('angles (1.36)–(1.37)', () => {
  test('angle-from-degrees', () => {
    const a = angleFromDegrees(23.5);
    expect(a.degrees).toBe(23);
    expect(a.minutes).toBe(30);
    expect(a.seconds).toBeCloseTo(0, 9);
  });

  test('degrees-from-angle', () => {
    expect(degreesFromAngle({ degrees: 23, minutes: 26, seconds: 21.448 })).toBeCloseTo(23.43929111, 8);
  });
});
