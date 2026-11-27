import { describe, test, expect } from '@jest/globals';
import { CALENDARS, fixedFromGregorian } from '../src/index.js';

const rd = fixedFromGregorian({ year: 2026, month: 11, day: 25 });

describe('native-script renderings for November 25, 2026', () => {
  test.each([
    ['julian', 'prid. Id. Nov. MMDCCLXXIX A.U.C.', 'Latin', 'ltr'],
    ['hebrew', 'ט״ו כסלו ה׳תשפ״ז', 'Hebrew', 'rtl'],
    ['islamic', '١٤ جمادى الآخرة ١٤٤٨ هـ', 'Arabic', 'rtl'],
    ['coptic', 'ⲓ̅ⲋ̅ Ϩⲁⲑⲱⲣ 1743', 'Coptic', 'ltr'],
    ['ethiopic', '፲፮ ኅዳር ፳፻፲፱ ዓ.ም.', 'Ethiopic', 'ltr'],
    ['egyptian', 'ιγʹ Φαρμουθί ͵βψοεʹ', 'Greek', 'ltr'],
    ['armenian', 'Ը Քաղոց ՌՆՀԶ', 'Armenian', 'ltr'],
    ['zoroastrian', 'روز تیر، ماه مرداذ ۱۳۹۶', 'Persian', 'rtl'],
  ])('%s → %s', (id, text, script, dir) => {
    const cal = CALENDARS[id];
    expect(cal.native.format(cal.fromFixed(rd))).toBe(text);
    expect(cal.native.script).toBe(script);
    expect(cal.native.dir).toBe(dir);
    expect(typeof cal.native.lang).toBe('string');
    expect(cal.native.source.length).toBeGreaterThan(0);
  });

  test('Gregorian and ISO have no separate native script', () => {
    expect(CALENDARS.gregorian.native).toBeUndefined();
    expect(CALENDARS.iso.native).toBeUndefined();
  });
});

describe('every native calendar can name every month in every year shape', () => {
  test.each(Object.values(CALENDARS).filter((c) => c.native && c.structure).map((c) => [c.id, c]))('%s', (_, cal) => {
    for (const year of [cal.fromFixed(rd).year, cal.fromFixed(rd).year + 1, cal.fromFixed(rd).year + 2]) {
      for (const m of cal.structure(year)) {
        const name = cal.native.monthName(m.month, year);
        expect(typeof name).toBe('string');
        expect(name.length).toBeGreaterThan(0);
      }
    }
  });

  test.each(Object.values(CALENDARS).filter((c) => c.native?.numeral && c.id !== 'mayan').map((c) => [c.id, c]))('%s numerals render days 1–30', (_, cal) => {
    for (let n = 1; n <= 30; n += 1) expect(cal.native.numeral(n)).not.toBe(String(n));
  });
});

test('Hebrew leap years name month 12 Adar I in both scripts', () => {
  const { hebrew } = CALENDARS;
  expect(hebrew.monthName(12, 5784)).toBe('Adar I');
  expect(hebrew.native.monthName(12, 5784)).toBe('אדר ראשון');
  expect(hebrew.native.monthName(12, 5785)).toBe('אדר');
});

test('Zoroastrian months now have names; the epagomenae are the Andargāh', () => {
  const { zoroastrian } = CALENDARS;
  expect(zoroastrian.monthName(1)).toBe('Farvardīn');
  expect(zoroastrian.monthName(13)).toBe('Andargāh');
  expect(zoroastrian.native.format({ year: 1396, month: 13, day: 5 })).toBe('روز بهشت، اندرگاه ۱۳۹۶');
});
