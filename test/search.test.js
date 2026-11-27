import { describe, test, expect } from '@jest/globals';
import { searchMin, searchMax, bisect, invertAngular, listRange } from '../src/core/search.js';
import { mod } from '../src/core/math.js';

describe('linear search (1.28)–(1.29)', () => {
  test('searchMin finds the first d satisfying ψ', () => {
    expect(searchMin(0, (d) => d * d > 50)).toBe(8);
  });

  test('searchMax finds the last d before ψ fails', () => {
    expect(searchMax(0, (d) => d * d < 50)).toBe(7);
  });

  test('searchMax returns start − 1 when ψ(start) is false', () => {
    expect(searchMax(10, (d) => d < 5)).toBe(9);
  });

  test('throws instead of looping forever', () => {
    expect(() => searchMin(0, () => false, { limit: 10 })).toThrow(RangeError);
  });
});

test('bisect (1.31) finds a threshold', () => {
  const x = bisect(0, 10, (t) => t >= Math.SQRT2, (l, u) => u - l < 1e-9);
  expect(x).toBeCloseTo(Math.SQRT2, 9);
});

test('invertAngular (1.32) handles the 360° → 0° wrap', () => {
  const f = (t) => mod(350 + 10 * t, 360); // crosses 0° at t = 1
  expect(invertAngular(f, 5, 0, 3)).toBeCloseTo(1.5, 5);
});

test('listRange (1.33)', () => {
  expect(listRange([1, 5, 9, 12], 5, 10)).toEqual([5, 9]);
  expect(listRange([], 0, 1)).toEqual([]);
});
