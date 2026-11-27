// Exact rational arithmetic on BigInt, for boundary decisions that depend on
// exact fractions (Table 1.4's mean-year lengths, the old Hindu calendar).
// Floating point can misplace a leap year when y·L̄ + δ lands near an integer.

const toBig = (v) => (typeof v === 'bigint' ? v : BigInt(v));

function bigGcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

/** Floor division for BigInt (BigInt `/` truncates toward zero). */
export function bigFloorDiv(a, b) {
  const q = a / b;
  return (a % b !== 0n && (a < 0n) !== (b < 0n)) ? q - 1n : q;
}

/** Floor-based BigInt remainder matching `mod` in math.js. */
export function bigMod(a, b) {
  return a - b * bigFloorDiv(a, b);
}

/** A normalized rational n/d with d > 0. Accepts numbers or BigInts. */
export function rational(n, d = 1n) {
  let num = toBig(n);
  let den = toBig(d);
  if (den === 0n) throw new RangeError('rational: zero denominator');
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = bigGcd(num, den) || 1n;
  return Object.freeze({ n: num / g, d: den / g });
}

const asRational = (v) => (typeof v === 'object' && v !== null && 'n' in v ? v : rational(v));

export function add(a, b) {
  const x = asRational(a);
  const y = asRational(b);
  return rational(x.n * y.d + y.n * x.d, x.d * y.d);
}

export function sub(a, b) {
  const y = asRational(b);
  return add(a, rational(-y.n, y.d));
}

export function mul(a, b) {
  const x = asRational(a);
  const y = asRational(b);
  return rational(x.n * y.n, x.d * y.d);
}

export function div(a, b) {
  const x = asRational(a);
  const y = asRational(b);
  return rational(x.n * y.d, x.d * y.n);
}

export function floor(a) {
  const x = asRational(a);
  return bigFloorDiv(x.n, x.d);
}

export function ceil(a) {
  const x = asRational(a);
  return -bigFloorDiv(-x.n, x.d);
}

/** x mod y for rationals, y > 0: x − y⌊x/y⌋, in [0, y) (1.15). */
export function mod(a, b) {
  return sub(a, mul(b, rational(floor(div(a, b)))));
}

/** Fractional part, x mod 1, as a rational in [0, 1). */
export function frac(a) {
  return sub(a, rational(floor(a)));
}

export function compare(a, b) {
  const x = asRational(a);
  const y = asRational(b);
  const lhs = x.n * y.d;
  const rhs = y.n * x.d;
  return lhs < rhs ? -1 : lhs > rhs ? 1 : 0;
}

export function toNumber(a) {
  const x = asRational(a);
  return Number(x.n) / Number(x.d);
}

/** Convert a BigInt result back to a Number, refusing to lose precision. */
export function toSafeInteger(big) {
  const value = Number(big);
  if (!Number.isSafeInteger(value)) throw new RangeError(`integer ${big} exceeds Number.MAX_SAFE_INTEGER`);
  return value;
}
