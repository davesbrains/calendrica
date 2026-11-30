#!/usr/bin/env node
// Screenshot the viewer in headless Chromium and report page errors.
// Requires the viewer server (npm run viewer).
//
//   node scripts/screenshot.js [outDir]

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fixedFromGregorian, gregorian, julian } from '../src/index.js';
import { shiftDate } from '../viewer/model.js';

const BASE = process.env.VIEWER_URL ?? 'http://localhost:5173/viewer/';
const OUT = process.argv[2] ?? 'screenshots';
// A fixed day so shots are comparable between runs.
const RD = fixedFromGregorian({ year: 2025, month: 11, day: 12 });

const SHOTS = [
  { name: 'astrolabe-light', cal: 'astrolabe', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'astrolabe-dark', cal: 'astrolabe', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'star-wheel-light', cal: 'star-wheel', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'star-wheel-dark', cal: 'star-wheel', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'star-wheel-phone', cal: 'star-wheel', scheme: 'light', viewport: { width: 390, height: 844 } },
  { name: 'planet-mercury-light', cal: 'planet-mercury', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-venus-dark', cal: 'planet-venus', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-mars-light', cal: 'planet-mars', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-mars-dark', cal: 'planet-mars', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-jupiter-light', cal: 'planet-jupiter', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-saturn-dark', cal: 'planet-saturn', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-uranus-light', cal: 'planet-uranus', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-neptune-dark', cal: 'planet-neptune', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-mercury-sw-light', cal: 'planet-mercury-sw', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-venus-sw-dark', cal: 'planet-venus-sw', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-mars-sw-light', cal: 'planet-mars-sw', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-jupiter-sw-light', cal: 'planet-jupiter-sw', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-saturn-sw-dark', cal: 'planet-saturn-sw', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-uranus-sw-light', cal: 'planet-uranus-sw', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'planet-neptune-sw-dark', cal: 'planet-neptune-sw', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'chinese-light', cal: 'chinese', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'chinese-dark', cal: 'chinese', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'persian-light', cal: 'persian', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'tibetan-light', cal: 'tibetan', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'balinese-light', cal: 'balinese', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'balinese-dark', cal: 'balinese', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'hindu-solar-light', cal: 'hindu-solar', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'hindu-lunar-dark', cal: 'hindu-lunar', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'pagan-light', cal: 'pagan', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'pagan-dark', cal: 'pagan', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'megalithic-light', cal: 'megalithic', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'megalithic-dark', cal: 'megalithic', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'tally-light', cal: 'lunar-tally', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'tally-dark', cal: 'lunar-tally', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'megalithic-phone', cal: 'megalithic', scheme: 'light', viewport: { width: 390, height: 900 } },
  { name: 'gregorian-light', cal: 'gregorian', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'gregorian-dark', cal: 'gregorian', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'egyptian-light', cal: 'egyptian', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'julian-light', cal: 'julian', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'zoroastrian-dark', cal: 'zoroastrian', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'hebrew-light', cal: 'hebrew', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'islamic-dark', cal: 'islamic', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'iso-light', cal: 'iso', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'coptic-light', cal: 'coptic', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'mayan-light', cal: 'mayan', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'mayan-dark', cal: 'mayan', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'old-hindu-solar-light', cal: 'old-hindu-solar', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'zoroastrian-light', cal: 'zoroastrian', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'old-hindu-lunar-light', cal: 'old-hindu-lunar', scheme: 'light', viewport: { width: 1400, height: 1000 } },
  { name: 'old-hindu-lunar-dark', cal: 'old-hindu-lunar', scheme: 'dark', viewport: { width: 1400, height: 1000 } },
  { name: 'old-hindu-lunar-phone', cal: 'old-hindu-lunar', scheme: 'light', viewport: { width: 390, height: 844 }, fullPage: true },
  { name: 'mayan-phone', cal: 'mayan', scheme: 'light', viewport: { width: 390, height: 844 }, fullPage: true },
  { name: 'ethiopic-phone', cal: 'ethiopic', scheme: 'dark', viewport: { width: 390, height: 844 }, fullPage: true },
  { name: 'gregorian-phone', cal: 'gregorian', scheme: 'light', viewport: { width: 390, height: 844 }, fullPage: true },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const problems = [];

for (const shot of SHOTS) {
  const context = await browser.newContext({ viewport: shot.viewport, colorScheme: shot.scheme, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) problems.push(`[${shot.name}] console.${msg.type()}: ${msg.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`[${shot.name}] pageerror: ${error.message}`));
  await page.goto(`${BASE}#cal=${shot.cal}&rd=${RD}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700); // let transitions finish
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) problems.push(`[${shot.name}] horizontal overflow of ${overflow}px`);
  await page.screenshot({ path: join(OUT, `${shot.name}.png`), fullPage: Boolean(shot.fullPage) });
  await context.close();
}

// Interaction checks: keys, selector, and the hash.
const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
const page = await context.newPage();
page.on('pageerror', (error) => problems.push(`[interaction] pageerror: ${error.message}`));
await page.goto(`${BASE}#cal=gregorian&rd=${RD}`, { waitUntil: 'networkidle' });
const checks = [];
const hash = () => page.evaluate(() => location.hash);
await page.keyboard.press('ArrowRight');
checks.push(['ArrowRight advances one day', await hash(), `#cal=gregorian&rd=${RD + 1}`]);
await page.keyboard.press('ArrowUp');
const monthBack = shiftDate(gregorian, RD + 1, { months: -1 });
checks.push(['ArrowUp goes back one month', await hash(), `#cal=gregorian&rd=${monthBack}`]);
await page.getByRole('radio', { name: 'Julian' }).click();
checks.push(['selector switches calendar, keeps the day', await hash(), `#cal=julian&rd=${monthBack}`]);
checks.push(['heading shows the Julian date', await page.textContent('#date-main'), julian.format(julian.fromFixed(monthBack))]);
await page.locator('#wheel path.day').nth(0).click();
const jan1 = julian.format({ year: julian.fromFixed(monthBack).year, month: 1, day: 1 });
checks.push(['clicking the first wheel day selects 1 January', await page.textContent('#date-main'), jan1]);
await page.waitForTimeout(600);
await page.screenshot({ path: join(OUT, 'interaction-julian-jan1.png') });

// Hovering a Mayan glyph shows its name in the tooltip.
await page.goto(`${BASE}#cal=mayan&rd=${RD}`, { waitUntil: 'networkidle' });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(700);
for (const [selector, expected] of [['.tz-slot[data-name="1"]', 'Imix'], ['.hb-slot[data-month="2"]', 'Uo'], ['.tz-center', 'tzolkin date'], ['.lc-baktun', 'baktun']]) {
  await page.hover(`#maya ${selector}`);
  const tip = await page.evaluate(() => (document.querySelector('#tooltip').hidden ? '' : document.querySelector('#tooltip').textContent));
  checks.push([`hover ${selector} shows “${expected}”`, tip.includes(expected) ? expected : tip, expected]);
}
await page.screenshot({ path: join(OUT, 'interaction-maya-hover.png') });

// Leaving a planet or moon (in each lens) for an Earth calendar leaves none of its card behind.
for (const from of ['planet-mars', 'planet-jupiter', 'moon-europa']) {
  for (let lens = 0; lens < 3; lens += 1) {
    for (const to of ['Gregorian', 'Mayan long count', 'Balinese Pawukon']) {
      await page.goto(`${BASE}#cal=${from}&rd=${RD}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      if (lens >= await page.locator('.lens-btn').count()) continue;
      await page.locator('.lens-btn').nth(lens).click();
      await page.waitForTimeout(300);
      await page.getByRole('radio', { name: to, exact: true }).click();
      await page.waitForTimeout(300);
      const left = await page.$$eval('#month-grid .planet-grid-sub, #month-grid .planet-grid-key, #month-grid .mars-grid-note, #month-grid table.planet-grid, #month-holidays li.hol-planet', (x) => x.length);
      checks.push([`no ${from} (lens ${lens}) card left on ${to}`, left, 0]);
    }
  }
  await page.goto(`${BASE}#cal=${from}&rd=${RD}`, { waitUntil: 'networkidle' });
  if (await page.locator('.lens-btn').count()) await page.locator('.lens-btn').nth(0).click(); // leave the lens on Science
}
// “This day elsewhere”: every calendar the selector offers is navigable (Chinese and Tibetan are view wrappers, which an
// object comparison once disabled); clicking keeps the R.D.
await page.goto(`${BASE}#cal=gregorian&rd=${RD}`, { waitUntil: 'networkidle' });
const disabled = await page.$$eval('#elsewhere button[disabled] .name', (x) => x.map((n) => n.textContent));
const offered = await page.$$eval('#selector button', (x) => x.map((b) => b.textContent));
checks.push(['no selectable calendar is disabled in “This day elsewhere”', disabled.filter((n) => offered.includes(n)).join(', '), '']);
for (const name of ['Chinese', 'Tibetan']) {
  await page.goto(`${BASE}#cal=gregorian&rd=${RD}`, { waitUntil: 'networkidle' });
  const entry = page.locator('#elsewhere button', { has: page.locator('.name', { hasText: new RegExp(`^${name}$`) }) });
  if (await entry.isDisabled()) { checks.push([`“This day elsewhere” opens ${name} at the same R.D.`, 'disabled', `#cal=${name.toLowerCase()}&rd=${RD}`]); continue; }
  await entry.click();
  checks.push([`“This day elsewhere” opens ${name} at the same R.D.`, await hash(), `#cal=${name.toLowerCase()}&rd=${RD}`]);
}
// The “Try it” shortcut under the wheel: keyboard reaches the activity without changing calendar or date.
await page.goto(`${BASE}#cal=gregorian&rd=${RD}`, { waitUntil: 'networkidle' });
if (await page.locator('#how-jump:not([hidden]) button').count()) {
  await page.locator('#how-jump button').focus();
  await page.keyboard.press('Enter');
} else checks.push(['Try it shortcut is shown under the wheel', 'missing', 'present']);
await page.waitForTimeout(800);
checks.push(['Try it shortcut moves focus to the activity', await page.evaluate(() => document.activeElement?.id), 'how-try-title']);
checks.push(['Try it shortcut keeps calendar and date', await hash(), `#cal=gregorian&rd=${RD}`]);
await page.keyboard.press('Tab');
checks.push(['Tab from the activity heading reaches the example link', await page.evaluate(() => document.activeElement?.getAttribute('href')), '#cal=gregorian&rd=730179']);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
checks.push(['the example opens Gregorian 29 February 2000', await page.textContent('#date-main'), gregorian.format({ year: 2000, month: 2, day: 29 })]);
// 10-minute lessons: a short share link opens the lesson at its first example, and the lesson survives date and calendar changes.
const shown = (sel) => page.evaluate((x) => { const el = document.querySelector(x); return String(!!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0); }, sel);
await page.goto(`${BASE}#cal=gregorian&rd=${RD}`, { waitUntil: 'networkidle' });
checks.push(['lessons are hidden until their tab is clicked', await shown('#lessons-list'), 'false']);
await page.locator('#lessons-toggle').click();
checks.push(['clicking the lessons tab lists them', await shown('#lessons-list'), 'true']);
await page.goto(`${BASE}#lesson=names`, { waitUntil: 'networkidle' });
checks.push(['a lesson link opens its first example', await hash(), '#cal=balinese&rd=739994&lesson=names']);
await page.keyboard.press('ArrowRight');
checks.push(['the lesson stays open after a date change', await hash(), '#cal=balinese&rd=739995&lesson=names']);
await page.locator('#lesson-panel a', { hasText: 'Same day, Gregorian' }).click();
checks.push(['a same-day lesson link keeps the R.D. on another calendar', await hash(), '#cal=gregorian&rd=739995&lesson=names']);
checks.push(['the lesson panel is still shown', String(await page.evaluate(() => !document.getElementById('lesson-panel').hidden)), 'true']);
await page.locator('#lessons-toggle').click();
checks.push(['clicking the lessons tab again hides the lesson, keeping calendar and date', await hash(), '#cal=gregorian&rd=739995']);
checks.push(['…and hides the lesson panel', await shown('#lesson-panel'), 'false']);
checks.push(['…and the list of lessons', await shown('#lessons-list'), 'false']);
await page.locator('#lessons-toggle').click();
await page.locator('#lessons-list a', { hasText: 'One day' }).click();
await page.locator('#lesson-panel .lesson-close').click();
checks.push(['Close lesson also leaves calendar and date', await hash(), '#cal=balinese&rd=739994']);
for (const [label, actual, expected] of checks) {
  if (actual !== expected) problems.push(`[interaction] ${label}: got ${actual}, expected ${expected}`);
}
await context.close();
await browser.close();

console.log(`Screenshots in ${OUT}/`);
console.log(problems.length ? problems.join('\n') : 'No page errors, overflow, or failed checks.');
process.exitCode = problems.length ? 1 : 0;
