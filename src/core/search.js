// Search operators from Calendrical Calculations §1.7 (pp. 20–22).
//
// The book's MIN and MAX do not terminate if the predicate never changes.
// Here every search takes a step limit and throws instead of hanging.

import { mod } from './math.js';

const DEFAULT_LIMIT = 100000;

/** MIN_{d ≥ start} ψ(d) (1.28): smallest d = start, start+1, … with ψ(d). */
export function searchMin(start, psi, { limit = DEFAULT_LIMIT } = {}) {
  for (let d = start, i = 0; i < limit; d += 1, i += 1) {
    if (psi(d)) return d;
  }
  throw new RangeError(`searchMin: predicate not satisfied within ${limit} steps of ${start}`);
}

/** MAX_{d ≥ start} ψ(d) (1.29): last d before ψ first fails; start − 1 if ψ(start) is false. */
export function searchMax(start, psi, { limit = DEFAULT_LIMIT } = {}) {
  for (let d = start, i = 0; i < limit; d += 1, i += 1) {
    if (!psi(d)) return d - 1;
  }
  throw new RangeError(`searchMax: predicate still true after ${limit} steps from ${start}`);
}

/**
 * Bisection MIN(μ, ν, φ, ψ) (1.30–1.31). Requires ψ false on [μ, x) and true
 * on [x, ν]. Halves the interval until φ(lo, hi) holds, then returns its midpoint.
 */
export function bisect(lo, hi, psi, phi, { limit = 200 } = {}) {
  let mu = lo;
  let nu = hi;
  for (let i = 0; i < limit; i += 1) {
    const x = (mu + nu) / 2;
    if (phi(mu, nu)) return x;
    if (psi(x)) nu = x;
    else mu = x;
  }
  throw new RangeError(`bisect: interval did not converge in ${limit} halvings`);
}

/**
 * f⁻¹(y, [a, b]) for angular functions (1.32): the moment in [a, b] when f,
 * valued in [0°, 360°), reaches y. Accurate to 10⁻⁵ day (about 0.9 s).
 */
export function invertAngular(f, y, a, b, { tolerance = 1e-5 } = {}) {
  return bisect(
    a,
    b,
    (x) => mod(f(x) - y, 360) < 180,
    (l, u) => u - l < tolerance,
  );
}

/** ℓ ∩ [a, b] (1.33): the elements of a list of moments within [a, b]. */
export function listRange(list, a, b) {
  return list.filter((t) => a <= t && t <= b);
}
