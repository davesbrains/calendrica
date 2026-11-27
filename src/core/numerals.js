// Native numeral systems for rendering dates in their original scripts.
// These are display helpers; none come from Calendrical Calculations, which
// uses Western digits throughout. Each takes a positive integer.

function assertPositive(n, system, max = Infinity) {
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new RangeError(`${system} numerals need an integer 1…${max}, got ${n}`);
  }
}

/** Substitute digits 0–9 positionally (Arabic-Indic, Persian). Works for any integer. */
const digitMapper = (zero) => (n) => String(n).replace(/\d/g, (d) => String.fromCodePoint(zero + Number(d)));

/** Arabic-Indic digits ٠١٢٣٤٥٦٧٨٩, used with Arabic. */
export const arabicIndicNumeral = digitMapper(0x0660);

/** Extended Arabic-Indic (Persian) digits ۰۱۲۳۴۵۶۷۸۹. */
export const persianNumeral = digitMapper(0x06f0);

/** Devanagari digits ०१२३४५६७८९. */
export const devanagariNumeral = digitMapper(0x0966);

/**
 * Maya bar-and-dot numeral for 0–19: bars of five and dots of one. Zero is
 * a shell. Returns the parts; the viewer draws them.
 */
export function mayaNumeral(n) {
  if (!Number.isInteger(n) || n < 0 || n > 19) throw new RangeError(`Maya numerals need 0…19, got ${n}`);
  return { zero: n === 0, bars: Math.floor(n / 5), dots: n % 5 };
}

// ---------------------------------------------------------------------------
// Hebrew: additive letters, geresh (׳) after a single letter, gershayim (״)
// before the last letter. 15 and 16 are written ט״ו and ט״ז to avoid spelling
// the divine name; a few combinations with unpleasant meanings are reordered.

const HEBREW_UNITS = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const HEBREW_TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HEBREW_HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
const GERESH = '׳';
const GERSHAYIM = '״';
const HEBREW_REORDER = [['רעה', 'ערה'], ['רעב', 'ערב'], ['רע', 'ער'], ['רצח', 'רחצ'], ['שמד', 'שדמ']];

function hebrewBelowThousand(n) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  let tensUnits;
  if (rest === 15) tensUnits = 'טו';
  else if (rest === 16) tensUnits = 'טז';
  else tensUnits = HEBREW_TENS[Math.floor(rest / 10)] + HEBREW_UNITS[rest % 10];
  let letters = HEBREW_HUNDREDS[hundreds] + tensUnits;
  for (const [from, to] of HEBREW_REORDER) {
    if (letters.endsWith(from)) {
      letters = letters.slice(0, -from.length) + to;
      break;
    }
  }
  return letters;
}

const punctuate = (letters) => (letters.length === 1
  ? letters + GERESH
  : `${letters.slice(0, -1)}${GERSHAYIM}${letters.slice(-1)}`);

/**
 * Hebrew numeral. Years use a thousands letter with geresh, e.g. 5786 →
 * ה׳תשפ״ו; pass { thousands: false } for the common short form תשפ״ו.
 */
export function hebrewNumeral(n, { thousands = true } = {}) {
  assertPositive(n, 'Hebrew', 9999);
  const high = Math.floor(n / 1000);
  const low = n % 1000;
  const prefix = high && thousands ? HEBREW_UNITS[high] + GERESH : '';
  if (low === 0) return prefix || HEBREW_UNITS[high] + GERESH;
  return prefix + punctuate(hebrewBelowThousand(low));
}

// ---------------------------------------------------------------------------
// Ge'ez (Ethiopic): digits ፩–፱ and tens ፲–፺ written in base-100 groups, with
// ፻ (hundred) and ፼ (ten thousand) as group markers. A leading 1 before a
// marker is omitted: 100 = ፻, 10000 = ፼, but 1000 = ፲፻.

const GEEZ_UNITS = ['', '፩', '፪', '፫', '፬', '፭', '፮', '፯', '፰', '፱'];
const GEEZ_TENS = ['', '፲', '፳', '፴', '፵', '፶', '፷', '፸', '፹', '፺'];

export function geezNumeral(n) {
  assertPositive(n, "Ge'ez");
  const groups = [];
  for (let rest = n; rest > 0; rest = Math.floor(rest / 100)) groups.push(rest % 100);
  let out = '';
  for (let k = groups.length - 1; k >= 0; k -= 1) {
    const v = groups[k];
    const marker = k === 0 ? '' : k % 2 === 1 ? '፻' : '፼';
    if (v === 0) {
      // An empty hundreds group still needs its ten-thousands marker.
      if (k > 0 && k % 2 === 0 && out) out += marker;
      continue;
    }
    const digits = v === 1 && k > 0 ? '' : GEEZ_TENS[Math.floor(v / 10)] + GEEZ_UNITS[v % 10];
    out += digits + marker;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Alphabetic systems: units, tens, hundreds (and thousands) letters added.

function alphabetic(n, tables) {
  let out = '';
  let rest = n;
  for (let place = tables.length - 1; place >= 0; place -= 1) {
    const scale = 10 ** place;
    const digit = Math.floor(rest / scale);
    rest %= scale;
    if (digit) out += tables[place][digit];
  }
  return out;
}

const GREEK = [
  ['', 'α', 'β', 'γ', 'δ', 'ε', 'ϛ', 'ζ', 'η', 'θ'],
  ['', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ϟ'],
  ['', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω', 'ϡ'],
];

/** Greek alphabetic numeral with keraia (ʹ); thousands take a lower keraia (͵): 2774 → ͵βψοδʹ. */
export function greekNumeral(n) {
  assertPositive(n, 'Greek', 9999);
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  return `${thousands ? `͵${GREEK[0][thousands]}` : ''}${alphabetic(rest, GREEK)}ʹ`;
}

const ARMENIAN = [
  ['', 'Ա', 'Բ', 'Գ', 'Դ', 'Ե', 'Զ', 'Է', 'Ը', 'Թ'],
  ['', 'Ժ', 'Ի', 'Լ', 'Խ', 'Ծ', 'Կ', 'Հ', 'Ձ', 'Ղ'],
  ['', 'Ճ', 'Մ', 'Յ', 'Ն', 'Շ', 'Ո', 'Չ', 'Պ', 'Ջ'],
  ['', 'Ռ', 'Ս', 'Վ', 'Տ', 'Ր', 'Ց', 'Ւ', 'Փ', 'Ք'],
];

/** Armenian alphabetic numeral: 1475 → ՌՆՀԵ. */
export function armenianNumeral(n) {
  assertPositive(n, 'Armenian', 9999);
  return alphabetic(n, ARMENIAN);
}

const COPTIC = [
  ['', 'ⲁ', 'ⲃ', 'ⲅ', 'ⲇ', 'ⲉ', 'ⲋ', 'ⲍ', 'ⲏ', 'ⲑ'],
  ['', 'ⲓ', 'ⲕ', 'ⲗ', 'ⲙ', 'ⲛ', 'ⲝ', 'ⲟ', 'ⲡ', 'ϥ'],
  ['', 'ⲣ', 'ⲥ', 'ⲧ', 'ⲩ', 'ⲫ', 'ⲭ', 'ⲯ', 'ⲱ', 'ϣ'],
];
const OVERLINE = '̅';

/**
 * Coptic alphabetic numeral, each letter overlined: 3 → ⲅ̅. Limited to
 * 1…999; the Coptic thousands notation varies, so years stay in Western digits.
 */
export function copticNumeral(n) {
  assertPositive(n, 'Coptic', 999);
  return [...alphabetic(n, COPTIC)].map((c) => c + OVERLINE).join('');
}

const ROMAN = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

/** Uppercase Roman numeral, 1…3999: 2779 → MMDCCLXXIX. */
export function romanNumeral(n) {
  assertPositive(n, 'Roman', 3999);
  let rest = n;
  let out = '';
  for (const [value, glyph] of ROMAN) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}
