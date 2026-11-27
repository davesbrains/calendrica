import { describe, test, expect } from '@jest/globals';
import { mod, amod, round, signum, gcd, lcm, modRange, modInverse, sumWhile } from '../src/core/math.js';

describe('mod (1.15)', () => {
  test.each([
    [9, 5, 4],
    [-9, 5, 1],
    [9, -5, -1],
    [-9, -5, -4],
  ])('mod(%i, %i) = %i (p. 18 examples)', (x, y, expected) => {
    expect(mod(x, y)).toBe(expected);
  });

  test('works for non-integers: 5/3 mod 3/4 = 1/6', () => {
    expect(mod(5 / 3, 3 / 4)).toBeCloseTo(1 / 6, 12);
  });

  test('rejects a zero divisor', () => {
    expect(() => mod(1, 0)).toThrow(RangeError);
  });

  test('consequences (1.17)–(1.19)', () => {
    for (let x = -40; x <= 40; x += 1) {
      for (const y of [-7, -3, 3, 7]) {
        const r = mod(x, y);
        expect(signum(y) * r).toBeGreaterThanOrEqual(0); // (1.19)
        expect(signum(y) * r).toBeLessThan(Math.abs(y));
        expect(Number.isInteger((x - r) / y)).toBe(true); // (1.18)
        expect(mod(x * 2, y * 2)).toBe(r * 2); // (1.17)
        if (y > 0 && r !== 0) expect(mod(-x, y)).toBe(y - r);
      }
    }
  });
});

describe('amod (1.22)', () => {
  test.each([
    [10, 10, 10],
    [0, 12, 12],
    [13, 12, 1],
  ])('amod(%i, %i) = %i', (x, y, expected) => {
    expect(amod(x, y)).toBe(expected);
  });

  test('agrees with (1.23) and (1.24)', () => {
    for (let x = -30; x <= 30; x += 1) {
      for (const y of [-5, 5, 12]) {
        expect(amod(x, y)).toBe(mod(x, y) === 0 ? y : mod(x, y));
        expect(amod(x, y)).toBe(x - y * (Math.ceil(x / y) - 1));
      }
    }
  });
});

describe('round, signum, gcd, lcm', () => {
  test('round is ⌊x + 0.5⌋ (1.12)', () => {
    expect(round(2.5)).toBe(3);
    expect(round(-2.5)).toBe(-2);
    expect(round(-2.6)).toBe(-3);
  });

  test('signum (1.14)', () => {
    expect([signum(-3), signum(0), signum(4)]).toEqual([-1, 0, 1]);
  });

  test('gcd and lcm (1.20)–(1.21)', () => {
    expect(gcd(10, 12)).toBe(2);
    expect(lcm(10, 12)).toBe(60);
    expect(lcm(13, 20)).toBe(260);
  });
});

test('modRange recenters angles into [−180, 180) (1.25)', () => {
  expect(modRange(190)).toBe(-170);
  expect(modRange(180)).toBe(-180);
  expect(modRange(-181)).toBe(179);
});

test('modInverse matches the Chinese example k = 5 for 10/2 mod 12/2 (p. 31)', () => {
  expect(modInverse(5, 6)).toBe(5);
  expect(() => modInverse(4, 6)).toThrow(RangeError);
});

test('sumWhile is 0 when the first condition fails (1.27)', () => {
  expect(sumWhile((i) => i, 1, (i) => i <= 4)).toBe(10);
  expect(sumWhile((i) => i, 5, (i) => i <= 4)).toBe(0);
});
