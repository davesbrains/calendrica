# calendrica

A dependency-free JavaScript package for converting dates between the calendars of the world and history. It follows Dershowitz & Reingold, *Calendrical Calculations*, 3rd ed., with historical context from E. G. Richards, *Mapping Time*. An HTML/D3 viewer will be built on top of it later.

```js
import { getCalendar, convert, dayOfWeekFromFixed, WEEKDAY_NAMES, easternOrthodoxChristmas } from './src/index.js';

const gregorian = getCalendar('gregorian');
const rd = gregorian.toFixed({ year: 1945, month: 11, day: 12 }); // 710347
WEEKDAY_NAMES[dayOfWeekFromFixed(rd)];                            // "Monday"
convert({ year: 1945, month: 11, day: 12 }, 'gregorian', 'julian'); // { year: 1945, month: 10, day: 30 }
getCalendar('julian').dayName({ year: 1945, month: 10, day: 30 });  // "a.d. iii Kal. Nov."
getCalendar('egyptian').format(getCalendar('egyptian').fromFixed(rd)); // "10 Phamenoth 2694"
easternOrthodoxChristmas(2026);                                   // [739623]  (January 7, 2026)
```

The package has no runtime dependencies. Tests use Jest: run `npm install` once, then `npm test`, `npm run test:watch`, or `npm run test:coverage`. Jest runs the native ES modules directly, with `--experimental-vm-modules` and no Babel transform. Import `describe`, `test`, and `expect` from `@jest/globals` in each test file.

## Viewer

```
npm run viewer   # → http://localhost:5173/viewer/
```

A D3 page with a calendar selector. One fixed day stays selected when you switch calendars. The **year wheel** draws every day of the year in the chosen calendar's months, and a clock hand points at the selected day. The inner ring marks Sundays, showing the week running straight through every calendar. Alongside are a month grid, the same day in every other calendar, and notes on the calendar. Keys: ← → day, ↑ ↓ month, Shift+← → year, T today. The URL hash (`#cal=julian&rd=739580`) holds the view, so it can be bookmarked.

With the viewer running, `npm run viewer:check` drives it in headless Chromium through Playwright. It screenshots each calendar in light and dark mode and at phone width into `screenshots/`. It also fails on any console error or horizontal overflow, and exercises the keys, the selector, and clicks on the wheel. Run `npx playwright install chromium` once first.

The sky section sits under the dial (`viewer/sky.js`, `viewer/sky-chart.js`). It opens with two diagrams:
- a top-down map of the solar system, with orbits on a log scale and ♈ marking the vernal equinox;
- the Sun, Moon, and planets along the ecliptic as seen from Earth, measured in the 12 tropical signs of 30° (labelled as such: precession has moved the constellations away from them), with ℞ for retrograde and a list of close conjunctions.

Below the diagrams it shows the following for a chosen place: one of the book's four locations, or yours if you allow it.
- **Sun:** sunrise, sunset, the sun's longitude, and the next equinox or solstice.
- **Moon:** phase, illumination, age, the last new moon and the next full moon, and distance.
- **Planets:** each planet's sky position and its Maya cycle.

For calendars whose days begin at sunset, it shows when the day began. The year wheel marks the equinoxes and solstices (♈ ♋ ♎ ♑).

The Mayan long count gets its own view (`viewer/maya.js`): bar-and-dot numerals for the long count, and the calendar round as a tzolkin wheel meshing with a haab wheel, with day-sign styles (monumental, codex, generic). Glyphs come from the Maya glyph packs `maya-calendar-glyphs-002663/` (navy ink) and `maya-calendar-glyphs-006fcf/` (blue ink), on transparent backgrounds. `node scripts/import-glyphs.js` scales both to 256 px into `viewer/img/maya/{light,dark}/` and writes the manifest that `viewer/credits.html` lists file by file, including each file's changes. The viewer shows navy ink on the light theme and blue ink on the dark; an SVG filter thickens the fine Haab' line drawings to match the Tzolk'in signs.

The old Hindu lunisolar calendar gets a tithi dial (`viewer/tithi.js`). Each lunar month is a ring of 30 tithis, the bright fortnight brightening to the full moon and the dark fortnight darkening back. Each civil day is a sunrise marker outside the ring, labelled with the tithi it takes, and a tithi that no sunrise falls in is hatched as lost (kṣaya). A gold tick marks the saṃkrānti, where a solar month begins; a month without one is leap (adhika). A moon disc shows the mean phase, and a strip lists the lunar year's 12 or 13 months. The geometry comes from `oldHinduLunarMonthModel` and `oldHinduLunarYearMonths` in the package, which are tested.

The Balinese Pawukon gets a circular tika (`viewer/pawukon.js`, `#cal=balinese`). Its 210 days sit in 30 named weeks (wuku), shaded by weekday, with rings for the 5-day and 3-day cycles. Dots mark the conjunctions: Kajeng Keliwon every 15 days and Tumpek every 35, with larger dots for Galungan and Kuningan. The centre names the selected day on all ten cycles. The Pawukon has no years, so the nav buttons step by one 35-day month or a whole 210-day cycle.

The Tibetan wheel uses `tibetanView`, which gives each leap month its own slot in the year. Its grid flags repeated (leap) lunar days and skipped (expunged) ones.

`viewer/model.js` holds the layout logic, with no D3, and is tested in `test/viewer-model.test.js`. `viewer/main.js` does the drawing. D3 7.9.0 loads from jsDelivr. `scripts/serve.js` is a dependency-free static server for `viewer/` and `src/`, because browsers won't load ES modules from `file://`.

### Original scripts

Each calendar with its own script has a `native` description: `{ script, lang, dir, monthName(month, year), format(date), numeral(n), source }`. The viewer shows it beside the English: on the date heading, the wheel's month labels, the month grid's day numbers, and "This day elsewhere". `src/core/numerals.js` provides the numeral systems. Fonts are Noto, loaded from Google Fonts and chosen by `lang`.

| Calendar | Script | Names from | Numerals |
|---|---|---|---|
| Hebrew | Hebrew, RTL | book, pp. 89–90 | Hebrew letters with geresh/gershayim (ט״ו, ה׳תשפ״ז) |
| Islamic | Arabic, RTL | book, pp. 83–84 | Arabic-Indic digits, era هـ |
| Coptic | Coptic | book, pp. 73–74 | overlined letters for days; Western digits for years |
| Ethiopic | Ge'ez | book, p. 75 | Ge'ez numerals, era ዓ.ም. |
| Julian | Latin | Roman reckoning, §3.2–3.3 | Roman numerals; year A.U.C. |
| Egyptian | Greek (as Ptolemy wrote it) | not in the book | Greek alphabetic numerals |
| Armenian | Armenian | not in the book (classical spellings) | Armenian alphabetic numerals |
| Zoroastrian | Persian, RTL | day names from p. 26; month names not in the book | Persian digits |
| Persian | Persian, RTL | book, p. 218 | Persian digits, era A.P. |
| Tibetan | Tibetan | book, pp. 315–316 | Tibetan digits; year named by element and animal (མེ་རྟ, Fire Horse, for 2026) |

The book doesn't give the numeral systems, the era marks, or the "not in the book" names; each `native.source` says so. The Zoroastrian months are named after the matching day names, and the epagomenae are the Andargāh. Mayan glyphs will come with chapter 10.

## Conventions

- **Rata Die is the hub.** Every calendar converts to and from an integer R.D. fixed date (R.D. 1 = Monday, January 1, 1 Gregorian). Converting x → y is `y.fromFixed(x.toFixed(date))`.
- **Fixed dates vs moments.** Integer R.D. values mark civil midnight. Real-valued *moments* carry time of day. Cross-calendar correspondence is taken at noon (p. 12).
- **Always `mod`, never `%`.** JavaScript's `%` truncates toward zero, but the book's algorithms need `mod(x, y) ≥ 0` for `y > 0`. Use `mod` and `amod` from `src/core/math.js`.
- **Exact fractions where boundaries matter.** Mean-year leap tests use BigInt rationals (`src/core/rational.js`), so a leap year is never misplaced by float rounding.
- **Lenient conversion, strict validation.** As in the book, `toFixed` accepts out-of-range fields such as month 13, day 6. `isValid(date)` applies the round-trip test of p. 40. Non-integer fields throw `TypeError`.
- **Year 0 exists**, except on the Julian and Persian calendars (p. 40).
- **No D3 or DOM in the package.** The viewer consumes `structure(year)`, `monthName`, `dayName`, and `allFromFixed(rd)`.

## Layout

```
src/
  core/
    math.js       mod, amod, round, signum, gcd, lcm, modInverse, sumWhile   §1.6
    rational.js   exact BigInt rationals
    time.js       R.D., moments, JD/MJD, clock, angles                        §1.5, §1.8
    cycles.js     weekdays, kday-*, cycle formulas, simultaneous cycles,
                  leap-year cycles, mean years, Table 1.4                     §1.10–1.12
    search.js     MIN/MAX search, bisection, angular inverse                  §1.7
    epochs.js     Table 1.2
  calendars/
    define.js     adapter contract + isValid
    egyptian.js   Egyptian, Armenian, Zoroastrian                             §1.9
    gregorian.js  Gregorian; alternative formulas; Zeller's congruence        ch. 2
    julian.js     Julian; Roman kalends/nones/ides; A.U.C. years              ch. 3
    coptic.js     Coptic, Ethiopic; coptic/ethiopic-in-gregorian              ch. 4
    iso.js        ISO week dates { year, week, day }                          ch. 5
    islamic.js    arithmetic Islamic; islamic-in-gregorian                    ch. 6
    hebrew.js     Hebrew: molad, postponements, conversions                   §7.1–7.2
    balinese.js   Balinese Pawukon: ten concurrent cycles, Galungan, Tumpek   ch. 11
    persian.js    Persian: astronomical (Tehran noon) and arithmetic forms    ch. 14
    tibetan.js    Tibetan (Phugpa): leap months, leap and expunged days       ch. 19
    index.js      registry: getCalendar, listCalendars, convert, allFromFixed
  holidays/
    gregorian.js  nth-kday, U.S. holidays, Advent, Epiphany, Friday the 13th  §2.5
    julian.js     julian-in-gregorian, Eastern Orthodox Christmas            §3.4
    hebrew.js     holidays, fasts, omer, birthdays, yahrzeit, possible days   §7.3–7.5
test/             Jest suites (*.test.js); helpers.js has `sweep` for day-by-day checks
viewer/           D3 viewer: index.html, style.css, main.js (drawing), model.js (layout)
scripts/serve.js  local static server for the viewer
```

### Adding a calendar

Write a module that calls `defineCalendar({ id, name, epoch, fields, toFixed, fromFixed, structure, ... })`, register it in `src/calendars/index.js`, and add tests. The tests should cover the Table 1.2 epoch, sample dates, round trips over negative years, and invalid dates.

## Calendars

| id | Status | Source |
|---|---|---|
| `egyptian` | done | CC §1.9 |
| `armenian` | done | CC §1.9 |
| `zoroastrian` | done; month names not in transcribed pages | CC §1.9, Table 1.2 |
| `gregorian` | done; proleptic, with year 0 | CC ch. 2 |
| `julian` | done; no year 0; Roman day names via `dayName` | CC ch. 3 |
| `coptic` | done | CC §4.1 |
| `ethiopic` | done | CC §4.2 |
| `iso` | done; dates are `{ year, week, day }` | CC ch. 5 |
| `islamic` | done; arithmetic (civil) calendar, not observation | CC ch. 6 |
| `hebrew` | done; months numbered from Nisan, year starts at Tishri | CC ch. 7 |
| `persian` | done; the astronomical calendar, with each year starting on the day the vernal equinox falls before true noon in Tehran; no year 0, years A.P.; the arithmetic 2820-year form of Birashk as `fixedFromArithmeticPersian` / `arithmeticPersianFromFixed`; `nawRuz`, `persianInGregorian`; the four seasons via `seasonOfMonth` | CC ch. 14 |
| `mayan` | done; long count `{ baktun, katun, tun, uinal, kin }` with haab, tzolkin, year bearer, calendar round | CC §10.1–10.2 |
| `chinese` | done; `{ cycle, year, month, leap, day }`, the 1645 astronomical rules at Beijing; sexagenary names, 24 solar terms, festivals, Chinese age; Japanese, Korean and Vietnamese rules by location; `chineseView` gives `{ year, month, day }` for the wheel | CC ch. 17 |
| `tibetan` | done; `{ year, month, leapMonth, day, leapDay }`, Phugpa Kālacakra rules in exact rationals; a leap month comes before its namesake; lunar days can repeat or be expunged; years from the epoch in astronomical year −127 (128 B.C.E.), named by `tibetanYearName` (element, animal, gender, rabjung); `losar`, `tibetanNewYear`, `tibetanHoliday` (moves a holiday that falls on an expunged day to the day before); `tibetanView` gives `{ year, month, day }` for the wheel | CC ch. 19 |
| `hindu-solar` | done; Sūrya-Siddhānta true sun, Śaka years, days from sunrise at Ujjain | CC ch. 18 |
| `hindu-lunar` | done; `{ year, month, leapMonth, day, leapDay }`, amānta, Vikrama years; pūrṇimānta reckoning, astronomical variants (§18.5), holidays and the pañcāṅga | CC ch. 18 |
| `old-hindu-solar` | done; elapsed Kali Yuga years, exact rationals | CC §9.2 |
| `old-hindu-lunar` | done; `{ year, month, leap, day }`, leap is a boolean; tithis by fortnight | CC §9.3 |
| `pagan` | done (formerly `wiccan`, still exported under that name); Wheel of the Year from Samhain, `{ year, month, day }`; solstices and equinoxes astronomical in the observer's zone, cross-quarters customary (or `crossQuarters: 'astronomical'`); southern hemisphere by `setWiccanObserver` (the viewer follows the sky panel's place); `sabbat()` keeps the moment apart from the date; moon phases on the grid, esbats in the holidays. Lettered in Norse runes after the medieval runic calendars: sabbats in Younger Futhark (`toYoungerFuthark`), Old Norse weekday names (`NORSE_WEEKDAYS`), the runic day letters ᚠᚢᚦᚬᚱᚴᚼ from 1 January, and the year's Golden Number rune on new moons (ᛮ ᛯ ᛰ for 17–19); runes drawn from `viewer/img/runes/` (`node scripts/import-runes.js`, Noto Sans Runic, OFL) | `markdowns/Wiccan_Calendar_Transcription.md` |
| `megalithic` | done; Thom's hypothetical 16-“month” year from the March equinox, `{ year, month, day }` | MT ch. 9, Table 9.1 |
| `lunar-tally` | done; `{ lunation, day }` between real new moons, Brown lunation numbers | MT ch. 9 |

### Holidays catalogue (`src/holidays/catalog.js`)

`holidaysBetween(start, end, { traditions })` lists holidays by fixed date for 16 traditions, each with its name in English and in its own script. `holidaysForCalendar(id, …)` gives the set a calendar's view shows: its own tradition, or the major holidays of every tradition on the Gregorian and ISO wheels.
- **From the book:** Jewish (ch. 7), Islamic (p. 87, arithmetic calendar; observance by sighting can differ by a day or two), Coptic and Ethiopian (p. 77), Western and Orthodox Christian (ch. 8), Persian Nowruz (14.11), Tibetan Losar (19.7), Balinese Galungan, Kuningan and Tumpek (ch. 11).
- **Not from the book:** Old Hindu festivals placed on the old mean calendars (within a day or two of modern dates, which use the astronomical calendar), Roman festivals on the Julian calendar, and the Egyptian, Armenian and Zoroastrian new years and feasts. Also Sizdah Bedar, Chaharshanbe Suri and Yalda for the Persian calendar, and the four great Tibetan düchen (Chotrul, Saga Dawa, Chökhor, Lhabab).

The viewer marks holidays as dots on the wheel and in the month grid, lists them under the grid, and shows the day's holiday and the next one in the date card.

**Weekday names.** Calendars with a seven-day week name its days in their own tradition, both romanized and in script: Hebrew, Islamic, Coptic, Ethiopic, Old Hindu (book), Persian (p. 218) and Tibetan (§19.1), plus Latin planetary names for the Julian calendar and Armenian names (not in the book). The Egyptian and Zoroastrian calendars had no seven-day week, so they show none. **Vedic months:** `VEDIC_MONTHS` (Table 9.2, with Devanagari and the six ṛtus added) and `vedicOfSolarMonth` / `vedicOfLunarMonth`; the table's “Issa” is read as Iṣa.

### Seasons and the Egyptian date

Calendars with named seasons expose `seasonOfMonth(month)`, and the wheel draws them as an outer band: Egyptian and Coptic (Akhet, Peret, Shemu, four months each), and the Old Hindu calendars (the six ṛtus of the Vedic months). The Egyptian calendar also gives `scribalDate` (“IV Peret 13”), `decadeOf` (first, middle or last ten days), the epagomenal days as the births of Osiris, Horus, Set, Isis and Nephthys, and `hieroglyphicDate`: sign groups (ꜣbd 𓇹𓇼, month numeral, season, sw 𓇳, day numeral) with Gardiner codes. None of this is in the book; season spellings follow Gardiner's codes as given in standard references (Akhet M8 Aa1 X1 N5, Peret O1 D21 X1 N5, Shemu N37 N35A N5). The viewer draws the signs from `viewer/img/egypt/`, imported from the hieroglyph packs by `node scripts/import-hieroglyphs.js` (Noto Sans Egyptian Hieroglyphs, OFL). Zoroastrian gahambars, the six seasonal feasts, are in the holiday catalogue. The Hebrew, Islamic and Gregorian calendars have no named seasons of months, so they show none; the Gregorian wheel marks the astronomical equinoxes and solstices instead.

**Sky cycles.** “Where each body is in its cycle” shows each body's synodic phase as a bar, with ticks at the quarter moons, superior conjunction and opposition. Elsewhere it measures against the real mean cycle; on the Mayan calendar, against the Maya almanac periods with their attested/debated status.

### Egyptian pharaohs

The Egyptian (Nabonassar era) calendar names each year by its ruler, as Egyptian scribes dated: "Year 11 of Ramesses II, III Shemu 18".

- **From 664 B.C.E.:** Psamtik I and the Saite kings, then the Persian kings, Alexander, the Ptolemies and the Roman emperors to Antoninus Pius, following Ptolemy's Canon of Kings, which counts these same 365-day years. A monument's own count may differ by one.
- **Earlier, approximate:** well-known pharaohs back to Djoser (c. 2686 B.C.E.), from their Wikipedia infoboxes; uncertain by years to decades, by up to a century before 2000 B.C.E.
- **Older years:** dates before the era (747 B.C.E.) are labelled by the Julian years they span ("2601/2600 B.C.E."). The 365-day calendar is first attested in the 25th century B.C.E. (probably under Shepseskaf, certainly under Neferirkare); earlier dates are projected back and say so.

## Babylonian calendar (`src/calendars/babylonian.js`)

The lunisolar calendar of Late Babylonian Babylon, from online sources (no book chapter is transcribed for it).
- **Months** begin at sunset on the evening the new crescent is first seen at Babylon, computed with the rule of Reingold and Dershowitz, *Calendrical Calculations* (4th ed., 2018), as implemented in the open-source R package [calcal](https://cran.r-project.org/package=calcal): the moon waxing, a day or more past conjunction, and setting more than 48 minutes after the sun. Moonset is found from the moon's observed altitude.
- **Years** are counted in the Seleucid Era (S.E. 1 began 3 April 311 B.C.E.) on the 19-year cycle: seven leap years in nineteen, adding Addaru II, or Ululu II in years ≡ 18 (mod 19). Before S.E. 1, years are named by king and regnal year (Babylonian accession-year reckoning), from the year headings of Parker and Dubberstein's *Babylonian Chronology 626 B.C.–A.D. 45* (1942); from S.E. 65 the Arsacid Era is shown too.
- **Checked against the record:** against all 8,299 months in Parker and Dubberstein's tables (via Sean Redmond's transcription, used locally and not distributed), the computed month starts the same day in 66% of months and within a day in 99.2% (both are calculations with different visibility rules); month names and leap months agree in 96% overall and in every month from 200 B.C.E. on. Before about 499 B.C.E. intercalation was decided case by case, so leap months there are modelled. Tests also pin the eclipse before Gaugamela (13 Ululu, year 5 of Darius III = 21 September 331 B.C.E.) and the death of Alexander (29 Ayyaru, year 14 = 11 June 323 B.C.E.) to their diaries.
- **Older years:** months are computed back to about 3000 B.C.E. (modelled; no month table survives before 626 B.C.E., and before Babylon's First Dynasty, c. 1894 B.C.E., the rule is projected back). Years 747–626 B.C.E. are named from Ptolemy's Canon of Kings (Nabonassar to Kandalanu, with the Era of Nabonassar); a few earlier kings (Sumu-abum, Hammurabi, Samsu-iluna, Samsu-ditana, Kassite kings, Nebuchadnezzar I, Nabu-apla-iddina) are given at approximate, disputed dates (Hammurabi in the conventional middle chronology).
- **Days** were numbered, not named: the month card runs in sevens from day 1, so the 7th, 14th, 21st and 28th, counted from the new moon and kept with offerings, end the rows. Month names and day numbers appear in cuneiform (Noto Sans Cuneiform, OFL): months as ITI with the first sign of each Sumerian month name, days as tens (U) and units (DIŠ) wedges.
- **Its descendant:** the Hebrew calendar's month names and 19-year leap cycle come from Babylon, so the selector lists Babylonian just before Hebrew.

### Planetary calendars (`src/planetary/`, exported as `planetary`)

The planet and moon calendars are **calendrical hypotheses**: thought experiments that ask how people living on each world might naturally keep time, as a way to understand how that world moves (its day, year, seasons and sky). The astronomy is real; the peoples, names and holidays are invented.

The calendars of `markdowns/Planetary_Calendars_Transcription.md` for Mercury, Venus, Mars, Jupiter, Saturn, Uranus and Neptune (Earth's is left out, as the Earth calendars cover it) are design proposals on real astronomy. Each planet has a Science view and, in the viewer, the calendars of its settlers and its indigenous people.

The moon calendars (`src/planetary/moons.js`) cover the Moon, Io, Europa, Ganymede, Callisto, Enceladus, Titan, Titania and Triton. Each moon's day is one trip around its planet; its planet hangs fixed in the sky, going through phases and causing daily eclipses in season; and its planet's year gives the seasons (Triton's tipped orbit gives it its own). Positions come from JPL's planetary satellite mean elements, carried at each moon's sidereal period with node drift; tests check them against the Galilean model and the Moon's real eclipses.
- **Orbits:** the JPL approximate elements, with Uranus and Neptune added.
- **Poles and rotation:** IAU constants, checked against astronomy-engine. From them come each planet's solar longitude Lₛ (seasons) and its local solar time.
- **Mars:** Mars24 (Allison & McEwen 2000) for Lₛ, Mars Sol Date and Coordinated Mars Time, with Mars Years after Piqueux et al. (2015). Twelve 30° months begin on the sol containing the crossing at Airy-0. Mars Years 36–38 match their published starts.
- **Jupiter:** the Galilean moons by Meeus ch. 44, referred to the Sun; within 0.35° of astronomy-engine over 1999–2043.
- **Years:** they begin at each planet's northern spring equinox and are counted from the Gregorian epoch: year 1 begins at the first equinox on or after 1 January 1 C.E. That makes 2026 Mars year 1078 (Mars Year 39 in the scientific count), Venus 3293, Jupiter 171, Saturn 69, Uranus 24 and Neptune 12. Mercury counts from perihelion. Equinoxes fall within a few days of published dates (Saturn 2009: 14 vs 11 August).
- **Extras (`extras.js`), redesigned beyond the spec:**
  - **Mercury:** the Sun's path through a 176-day day at a hot pole and a warm pole (the double sunrise), surface temperature, and the 3.6 km/h terminator.
  - **Venus:** the Sun rising in the west, the 117-day surface day, and Earth as seen from Venus (full at inferior conjunction every 584 days).
  - **Mars:** the climate year (aphelion cloud belt, dust storm season, polar caps), perihelion and aphelion, and the sky over Jezero with Phobos and Deimos (mean elements; positions approximate). The Earth link shows signal delay, oppositions, launch windows and conjunctions; oppositions of 2025 and 2027 match.
  - **Jupiter:** the Laplace resonance as nested gears (the Laplace angle stays near 180°), plus a strip chart of the moons and the almanac.
  - **Saturn:** the rings' shadow band on the globe and a noon cross-section, the spoke season, and Titan's seasons and lakes.
  - **Uranus:** a "born today" lifeline of solstices and equinoxes, with the globe's sunlit pole.
  - **Neptune:** discovery (1846), Voyager 2 (1989) and the first full orbit since discovery (2011) on the year arc.
- **Galactic Standard overlay (`galactic.js`):** from Star Wars lore, the 368-day Galactic Standard Calendar with the Tapani Sector's months (Elona … Welona) and festivals (Tapani Day, Expansion Week, Productivity Day, Shelova Week, Harvest Day, Winter Fete, Independence Week). It is stretched over each planet's year, and local days take the five weekday names. Source: kotor.griffcrier.com/workbench/the-star-wars-calendar/. The weekday names Primeday…Benduday are Wookieepedia's Galactic Standard week.
- **Station cycles:** these use real periods: Venus's 4-day super-rotation, Titan and Triton.

`viewer/planets.js` draws a face per planet. In the native-script edition ("Planets · native scripts") `viewer/native-script.js` letters it in the planets' own scripts, from the Planetary Script Kit (`viewer/fonts/planetary/`): fourteen faces, one for each people, settler and indigenous. The script follows the lens: Science and Settlers use the settlers' script, Indigenous the native people's. Alphabets spell the English directly; syllabaries spell it syllable by syllable, as katakana spells foreign words; pictographic peoples write a sign where they have one and borrow the settlers' script for the rest. Lettering is sized by each face's measured ink. Every label carries its English beneath (or along a parallel arc), and a legend under the face explains each.

### Star Wheel (`viewer/star-wheel.js`, `star-wheel-state.js`; `src/astronomy/star-wheel.js`)

A planisphere under Instruments, after the paper star wheels of Sky & Telescope and the Lawrence Hall of Science (`viewer/planisphere.js`), with an all-sky chart as its second view, for the shared date and place at a local observing time (21:00 by default; −1 h, +1 h and Now move it, across midnight too).
- **The wheel:** a polar azimuthal-equidistant star disc about the visible pole turns under a holder with a window cut to the horizon of the effective latitude. Drag the disc, or use the arrow keys (10 minutes), Page Up/Down (an hour) and Shift with arrows (a day). The **date ring** is in the calendar last viewed (Gregorian when that calendar has no year of months, such as the planets, the Pawukon or the Long Count), with its holidays; a lunar year leaves a gap on the ring and a 13-month year wraps into an outer lane. The **hour ring** is local standard time; the date mark for D sits at the sidereal time of D's local standard noon, so date and hour line up within 0.5° (2 minutes).
- **The Sun's glare:** stars within about 45° of the Sun are faded (never hidden) and a glow surrounds the Sun, on both views; in the sky view the glow brightens the horizon after sunset.
- **Projection:** azimuthal equidistant about the zenith: the centre is overhead, the rim the horizon (drawn as a ground band). It is read held overhead, so with north at the top east is on the left.
- **Stars and figures:** the d3-celestial data (Olaf Frohn, BSD-3-Clause; see `viewer/credits.html`), reduced by `scripts/build-star-catalog.js` to `viewer/data/star-wheel.json`: 1,627 stars to magnitude 5.0 (J2000), 449 proper names, and the 88 constellations. Stars are precessed to the date with the IAU 1976 angles; nutation, aberration, proper motion and refraction are not applied. Constellation lines are clipped where they cross the horizon.
- **Moon and planets:** the CC lunar theory (with parallax) and the JPL approximate elements, with the 1800–2050 fitted range shown and dates outside it flagged. The Sun's altitude sets the daylight and twilight banner.
- **Time:** local time uses the place's IANA zone (daylight saving included) where it has one, otherwise its fixed offset, labelled as such. A time skipped by a clock change moves forward; a repeated time takes the earlier instant. The observing instant is separate from the calendars' noon instant.
- **Latitude:** a slider and number box (90° S to 90° N) override the latitude for this chart only; the shared place, longitude, zone and instant stay fixed. Changing the place clears the override. At the exact poles “N” follows the selected meridian (the limit from nearby latitudes).
- **Links:** `#cal=star-wheel&rd=…&t=HHMM&place=…[&lat=…][&view=sky]&ring=<calendar id>` (a custom place adds `plat`, `plon`, `pzone` and `ptz`).
- **Tests:** `test/star-wheel.test.js` covers orientation, clipping, the poles, time zones and link state, and cross-checks ten stars, the Moon and the planets against astronomy-engine at Urbana and Sydney.

### Astrolabe and astrology (`viewer/astrolabe.js`; `src/astronomy/stars.js`, `astrology.js`)

The Instruments tab draws a planispheric astrolabe for the sky panel's place, by stereographic projection from the celestial pole, as on historical instruments:
- **Plate:** horizon, altitude circles, azimuth arcs, twilight line, tropics and equator.
- **Rete:** the ecliptic with its signs, and pointers to 22 bright stars precessed to the date, with their Arabic names.
- **Rule and limb:** the rule reads apparent solar time on the limb. A slider turns the rete through the day.

**Reading the sky** (`viewer/sky-reading.js`, `src/astronomy/sky.js`): the diagrams of Mapping Time ch. 2, redrawn and computed for the place, date and astrolabe time:
- the observer's horizon with altitude, azimuth and zenith distance (Fig. 2.1);
- star trails around the pole (Fig. 2.2);
- the celestial sphere with the equinoxes and solstices (Fig. 2.3);
- star paths at the equator, your latitude and the pole (Fig. 2.4);
- declination and right ascension (Fig. 2.5);
- the Moon's tilted orbit and its regressing nodes, with eclipse seasons (Fig. 2.6);
- the equation of time against Wing's 1752 verse;
- the Sun's year at your place (sunrise bearing, day length, gnomon shadow);
- the precession circle of the pole (Thuban, Polaris, Vega);
- Tables 2.1–2.4 (the zodiac in four traditions, the houses of the Sun by age, and historical determinations of the year and month). The transcription's 366.2589 for Aryabhata is read as 365.2589, as its error column requires.

Beneath it is traditional astrology as an astrolabe user practised it, presented as history, not prediction:
- the tropical signs of the Sun and Moon;
- the ascendant and midheaven (where the ecliptic meets the horizon and the meridian);
- the day's planetary ruler and the planetary hour (unequal hours, Chaldean order);
- the Sun's twelve sign entries for the year.

### Prehistoric (`src/prehistoric/`, exported as `prehistoric`)

Richards, *Mapping Time* (MT), ch. 9. The chapter is descriptive, so the calendars are built from Table 9.1 and the figures, and the directions use standard spherical astronomy with the book's ch. 13 obliquity:
- **`megalithic.js`:** Thom's calendar. Months start on the Gregorian dates of Table 9.1. The table's printed lengths for months 7 (23) and 11 (22) disagree with its start dates; the start dates win.
- **`lunar-tally.js`:** a tally of days per lunation, after Marshack and the Winnebago stick. Each day carries its moon phase, plus first-crescent, full and last-crescent flags; crescent visibility uses a 12° rule of thumb.
- **`moon-names.js`:** traditional full-moon names as popularized by *The Old Farmer's Almanac* (mostly Algonquian, with colonial additions). The Harvest Moon is the full moon nearest the September equinox and the Hunter's Moon the next; a second full moon in a month is a blue moon. Not from either book.
- **`horizon.js`:** rising and setting azimuths, the Fig. 9.6 alignments (solstices, equinoxes, cross-quarter days, lunar standstills) for any era, the Stonehenge plan geometry (approximate, for drawing), sites, and whether sunrise lights New Grange.

Cleaned figures from the chapter are in `images/output/ancient/figures/{002663,006fcf}/`: transparent PNGs in the two glyph inks.

### Astronomy (`src/astronomy/`, exported as `astronomy`)

Chapter 13 of the book, in `basics.js`, `sun.js`, `moon.js`, and `sunrise.js`:
- **Time:** locations, time zones, the ephemeris correction, the equation of time, and sidereal time.
- **Coordinates:** obliquity, declination, right ascension, and direction (for the qibla).
- **The Sun:** solar longitude, equinoxes and solstices, precession.
- **The Moon:** new moons, lunar longitude, latitude, distance, phase, and altitude.
- **Times of day:** dawn, dusk, sunrise and sunset, temporal hours, and asr.

`planets.js` is **not from the book**. It computes planet positions from JPL's approximate Keplerian elements (Standish, best for 1800–2050), with the Maya synodic cycles shown on the reference page.

The transcription of pp. 171–207 is an OCR draft. Every constant that is legible in it matches the code, including the first-edition Meeus values in `nth-new-moon` (5.09765, 0.0001337, 29.10535669, …). Pages 208–213 were transcribed cleanly.

`test/astronomy.test.js` checks the book's worked examples:
- Urbana sunset on November 12, 1945 is 16:42:11, and CFS Alert has none that day.
- The Urbana winter solstice of 2000 is 7:37:13 a.m.
- The qibla from Urbana is about 49°.

It also compares against **astronomy-engine** (a dev dependency only) over 1900–2100:
- solar longitude within 2′ of arc, as the book claims;
- equinoxes and solstices, and new and full moons, within 3 minutes;
- the moon's position within 0.02°;
- sunrise and sunset within 2 minutes, compared at sea level;
- planets within 0.25°.

The **Balinese Pawukon** (CC ch. 11) is not in the registry, since it counts no years. `baliPawukonFromFixed(date)` gives the day's position on all ten cycles (1 to 10 days long) of the 210-day cycle, and `pawukonNames` gives their names. Also included are `baliOnOrBefore`, `positionsInRange`, `kajengKeliwon`, `tumpek` (with `TUMPEKS`), `galungan`, `kuningan`, `WUKU` and `pawukonEvents`.

Cycle calendars (`CYCLES`) label days but have no year count, so they offer `fromFixed` and `onOrBefore` only: `mayan-tzolkin`, `mayan-haab`, `aztec-tonalpohualli`, `aztec-xihuitl` (CC §10.2–10.3). Easter and the movable feasts are in `src/holidays/christian.js` (CC ch. 8).

Calendars with their own day naming expose `dayLabel(date) → { main, sub, event }`: the Julian Roman countdown (“IV Non.”, “prid. Id.”, *Kalends*), and the Zoroastrian day names. The viewer's grid and wheel use it.

Adapters with their own weekday names expose `weekdayNames` (Sunday first): Coptic, Ethiopic, Islamic, Hebrew, Persian, Tibetan. Days on the first four begin at sunset (`dayStart: 'sunset'`), and Tibetan days at sunrise. A fixed date is the civil day containing that calendar day's noon (Figure 1.1).

## Source discrepancies

**Chinese (ch. 17) against ICU.** From 1929 to 2100 the two agree except in ten short stretches (about 400 days in 63,000). Each sits beside a new moon or major solar term within 15 minutes of midnight in Beijing, where the two astronomical models fall on opposite sides of midnight. These include the much-discussed eighth month of 2057. We keep the book's result. Before 1929 the book uses Beijing local mean time and ICU uses U.T. + 8, so they differ more.

**Persian (ch. 14) against ICU.** Every Nowruz from 1900 to 2090 agrees with ICU's `persian` calendar. In 2091 and 2092 the equinox falls within minutes of true noon in Tehran, and the two models put it on opposite sides of noon. We keep the book's astronomical rule.

**Mesha saṃkrānti 2000 (p. 304).** The book gives R.D. 3042337758710946759352142472473 / 4166308986365952000000000, which is 13 April 2000 at 17:55:31; our value agrees to 0.06 s. The text then calls it “5:55:58 p.m.”, which does not match its own fraction.

**Ujjain (18.25).** The zone is 5 461/9000 hours, Ujjain's local mean time (5:03:04).


These are recorded while porting. Appendix B's Lisp code is authoritative where the text and the code differ (p. 40).

| Where | Printed | Used | Why |
|---|---|---|---|
| p. 29, top | `x ≥ … > x + 1` | `x ≥ … > x − 1` | The ceiling step needs it |
| Table 1.3, "On or before" | `δ(d) = d + Δ − k` | `δ(d) = d` | Otherwise (1.62) applies the shift twice |
| Table 1.4, Ecclesiastical δ | 1/19 month | 15/19, derived | `(13·7/19) mod 1`; tested |
| `cyclePosition` with 1-based labels | — | raw labels in (1.65) | The base cancels; tested against the tzolkin and Chinese cycles |
| Table 1.2, Tibetan epoch, Julian | December 10, 127 B.C.E. | December 10, 128 B.C.E. | Gregorian −127 is 128 B.C.E.; every other row keeps this offset |
| (2.32) `nth-kday` with n = 0 | undefined | throws `RangeError` | The book's code returns *bogus* |
| (2.29) `400/146097 × (…)` | real division | one integer division | Exact; no float rounding near year boundaries |
| (2.43) `unlucky-fridays-in-range` | recursive | loop | Same result; no stack growth over long ranges |
| p. 100, molad of Tishri 4683 | Tuesday, September 29, 922 (Julian) | Tuesday, September 24, 922 | September 29, 922 was a Sunday. The 24th is 2 days before Rosh ha-Shanah on Thursday the 26th, as the text describes |
| (7.44) `possible-hebrew-days` | Kislev 1–29 add ⟨sun, wed, fri⟩ and ⟨mon⟩; Adar 30 adds ⟨mon⟩ | Kislev 1–29 add ⟨mon, wed, fri⟩; Kislev 30 ⟨mon⟩; Adar 30 ⟨sun⟩ | As printed, Kislev gets all 7 weekdays and Adar I 30 a Saturday, which never occur. The corrected lists match every month/day observed over 4,000 years |
| (7.28) `hebrew-from-fixed` | `98496/35975351 × (…)` | one integer division | Exact |
| (7.27) `fixed-from-hebrew` | month lengths summed one by one | year length computed once | Same result, far fewer new-year computations |
| p. 104, Tzom Tevet | “left to the reader” | `hebrewInGregorian(TEVET, 10, y)` | Handled like the Islamic holidays, as the text suggests |
| (10.12) `mayan-year-bearer-from-fixed` | 0 Pop on or before *date* + 364 | 0 Pop on or before *date* | As printed it finds the *next* 0 Pop, giving the following year's bearer on every day but 0 Pop. The text defines the bearer as the name of 0 Pop, “the first day of that haab year”. `mayanYearBearerFromFixedAsPrinted` keeps the printed form |
| p. 147, Aztec correlation date | “2 Xocotlhuetzi” | xihuitl (11, 2) = 2 Etzalcualiztli | The printed formula uses month 11; Xocotlhuetzi is another name for a different month |
| p. 146, month 15 | Heui Miccailhuitl | Huei Miccailhuitl | Typo; months 9, 13, and 18 spell *Huei* |
| p. 133 | missing from the photos | transcribed from IMG_4297 | (9.13) `old-hindu-lunar-from-fixed`; round-trips with (9.14) on every tested day |
| (13.14) ephemeris correction after 2019 | the long-term parabola | as printed | It gives about 135 s for 2025, against an observed ΔT of about 69 s. Times in the 2020s are therefore off by about a minute, which is within the book's stated accuracy. A later formula would fix this |
| p. 191, urbana-winter 2000 | R.D. 730,475.3179 (OCR draft) | 730,475.3175 | The printed clock time 7:37:13 is .3175; .3179 would be 7:37:47. Probably an OCR slip |
| (13.72) sunrise and elevation | dip lowers the horizon | as printed | astronomy-engine has no dip, so the tests compare at sea level. Jerusalem's 800 m moves sunrise about 5 minutes earlier |
| p. 104, Yom ha-Shoah | Sunday → Monday | as printed | The text mentions only the Sunday case; current Israeli practice also moves a Friday to Thursday |

**Checked against independent sources.** Gregorian conversions agree with JavaScript's `Date`, which is proleptic Gregorian with a year 0. They match on every day from 1500 to 2100 and on sampled days from −10,000 to 10,000. Julian conversions agree with Meeus's julian-day formula from 4712 B.C.E. to 3000 C.E. Every Gregorian and Julian equivalent in Table 1.2 is tested, including JD 0. Table 3.1 is reproduced cell by cell. Hebrew, Islamic, Coptic, and Ethiopic conversions agree with the ICU calendars built into Node (`Intl`, calendars `hebrew`, `islamic-civil`, `coptic`, `ethiopic`) on every day from 1900 to 2100 and on sampled days back to the 1st century. ICU's `islamic-civil` uses the book's Friday epoch; `islamic-tbla` uses the Thursday epoch. ISO week dates agree with the usual "Thursday rule" on every day from 1600 to 2400. The book's Passover 922 worked example (pp. 100–101) is reproduced number for number, along with the cycle arithmetic of pp. 92–94.

Table 8.1 is reproduced for every year 9–40 C.E. in its three arithmetic columns (Passover Eve, Orthodox and Gregorian Easter full moons), including the arithmetic calendar's month-early Passover in 18 C.E. Easter–Passover coincidences (1609, 1805, 1825, five in the 20th century, 2123) and Orthodox coincidence ending in 783 are checked. Mayan: R.D. 0 = 7.17.18.13.2, 13.0.0.0.0 = December 21, 2012 = 4 Ahau 3 Kankin, Aztec correlations R.D. 555,403 / 555,202 / 555,299. Old Hindu: R.D. 0 = Makara 19 and Pauṣa 19 (dark 4), 3101 K.Y.

**Still to verify:** the p. 39 "twilight zone" δ expression, and the Appendix C sample rows used in `test/egyptian.test.js`.

## Glyph packs

The source glyph packs (Maya, Egyptian hieroglyphs, Aurebesh and Mandalorian, Norse runes; each in #002663, #006FCF, black and white inks, with zips) live in `glyphs/`. The viewer does not load them. It uses the cropped, recoloured copies in `viewer/img/`, made by the import scripts:
- `node scripts/import-glyphs.js` (Maya)
- `node scripts/import-hieroglyphs.js`
- `node scripts/import-scripts.js` (Aurebesh and Mandalorian)
- `node scripts/import-runes.js`

Keep `glyphs/` only if you may re-import.

## Transcriptions

The book transcriptions used as specifications live in `markdowns/` (`*_Transcription.md`). `npm run preview`, or `scripts/build_preview.sh` (zsh, needs pandoc), rebuilds a styled HTML preview with KaTeX math beside each one (`*_Preview.html`). Pass a single file to rebuild just that one: `scripts/build_preview.sh markdowns/Foo_Transcription.md`.
