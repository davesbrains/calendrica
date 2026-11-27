// Arithmetic primitives from Calendrical Calculations §1.6 (pp. 17–20).
//
// JavaScript's `%` truncates toward zero, so `-9 % 5 === -4`. The book's
// algorithms rely on floor-based remainder, where `mod(x, y) >= 0` whenever
// `y > 0` (p. 19). Every calendar module must use `mod` from here, never `%`.

/** Floor-based remainder, x − y⌊x/y⌋ (1.15). Works for non-integers. */
export function mod(x, y) {
  if (y === 0) throw new RangeError('mod: divisor must be nonzero');
  return x - y * Math.floor(x / y);
}

/** Adjusted remainder (1.22): y when x mod y = 0, otherwise x mod y. */
export function amod(x, y) {
  return y + mod(x, -y); // (1.23)
}

/** Floor of x / y, the integer quotient matching `mod`. */
export function quotient(x, y) {
  return Math.floor(x / y);
}

/** round(x) = ⌊x + 0.5⌋ (1.12). Differs from Math.round only for −0.5 → 0 vs −0. */
export function round(x) {
  return Math.floor(x + 0.5);
}

/** signum (1.14). Returns 0 for ±0. */
export function signum(y) {
  if (y < 0) return -1;
  if (y > 0) return 1;
  return 0;
}

/** Greatest common divisor (1.20), defined for positive integers. */
export function gcd(x, y) {
  let a = x;
  let b = y;
  while (b !== 0) [a, b] = [b, mod(a, b)];
  return a;
}

/** Least common multiple (1.21). */
export function lcm(x, y) {
  return (x * y) / gcd(x, y);
}

/**
 * Recenter a remainder (1.25): mod(x + half, period) − half.
 * With the defaults, maps an angle into [−180°, 180°).
 */
export function modRange(x, period = 360) {
  const half = period / 2;
  return mod(x + half, period) - half;
}

/**
 * Multiplicative inverse of a modulo m, for gcd(a, m) = 1.
 * Used by the simultaneous-cycle inversion (1.65).
 */
export function modInverse(a, m) {
  let [oldR, r] = [mod(a, m), m];
  let [oldS, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1) throw new RangeError(`modInverse: ${a} has no inverse modulo ${m}`);
  return mod(oldS, m);
}

/**
 * Conditional summation (1.26–1.27): f(k) + f(k+1) + … while p(i) holds.
 * Returns 0 when p(k) is false.
 */
export function sumWhile(f, k, p) {
  let total = 0;
  for (let i = k; p(i); i += 1) total += f(i);
  return total;
}
