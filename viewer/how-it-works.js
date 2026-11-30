// “How this calendar works”: a plain-language section for every Earth
// calendar tab, written for a curious 15-year-old. One shared renderer; the
// content is keyed by calendar id. Each entry has:
//   status      what kind of calendar it is (in use, historical, modern, hypothesis)
//   sky         the astronomy behind it (the planet tabs' “Science” idea, for Earth)
//   why         why it is built this way
//   qa          answers to the six shared questions, in order
//   tryIt       { rd, label, text }: a date to open, and what to watch for
//   distinctive one or two bullets a reader is likely to remember
// Where Calendrica's calculation differs from traditional practice, the answer
// says so. Every tryIt date is checked by test/how-it-works.test.js.

export const HOW_QUESTIONS = Object.freeze([
  'What is it counting?',
  'When does a new day begin?',
  'What starts a new month?',
  'What starts a new year?',
  'What happens when the counts don’t line up?',
  'What would people use it to decide?',
]);

// The three cycles nearly every calendar juggles, in one place.
const DAY = 'A day is one turn of the Earth, measured from the Sun (sunrise to sunrise, or midnight to midnight).';
const MONTH = 'A synodic month (new moon to new moon) averages 29.53 days: the Moon goes round the Earth in 27.3 days, but the Earth has moved along its orbit meanwhile, so the Moon needs about two more days to line up with the Sun again.';
const TROPICAL = 'The tropical year (spring equinox to spring equinox, the cycle of the seasons) is about 365.2422 days.';

export const HOW_IT_WORKS = Object.freeze({
  gregorian: {
    status: 'In use today: the world’s civil calendar.',
    sky: `${TROPICAL} The seasons come from the tilt of the Earth’s axis (about 23.4°): as the Earth circles the Sun, first one hemisphere and then the other leans toward it. The equinoxes are the two moments a year when neither leans, and day and night are about equal everywhere.`,
    why: 'It keeps the Julian calendar’s months and its leap day every four years, and adds one correction: century years leap only if they divide by 400. That small exception makes the average year 365.2425 days, close enough to the seasons that the equinox stays near 20 March for thousands of years. The months ignore the Moon entirely; they are Roman leftovers, kept by habit.',
    qa: [
      'Days in a solar year, so that the seasons stay on the same dates. Months are just convenient blocks of 28 to 31 days.',
      'At midnight. Calendrica uses midnight too.',
      'The calendar date alone: each month has a fixed length (“30 days hath September…”), and February has 28, or 29 in a leap year. The Moon plays no part.',
      'January 1. Years are counted from the traditional birth year of Jesus. Calendrica runs the rules backward before 1582 (a “proleptic” calendar, one extended to dates before it existed) and counts astronomically, with a year 0 that stands for 1 B.C.E.',
      '365 days is about a quarter of a day short of the seasons, so a leap day, February 29, is added every 4 years. That overshoots slightly, so century years skip it unless they divide by 400. The result: 97 leap days in 400 years, an average of 365.2425 days, off by only about a day in 3,000 years.',
      'Almost everything civil: school terms, taxes, birthdays, elections, contracts. Western churches also use it to find Easter.',
    ],
    tryIt: { rd: 730179, label: '29 February 2000', text: 'Open February 2000 and count its days: 29, because 2000 divides by 400. Then type R.D. 693654 in the box above (28 February 1900) and step forward one day: 1900 goes straight to 1 March.' },
    distinctive: [
      'A century year can look like a leap year and still skip February 29. The year 1900 skipped it, while 2000 kept it.',
      'Its months have nothing to do with the Moon. September, October, November and December mean seventh, eighth, ninth and tenth, from when the Roman year began in March.',
    ],
  },

  julian: {
    status: 'Historical, still used by some Orthodox churches and for dates in astronomy and history.',
    sky: `${TROPICAL} Julius Caesar’s astronomers took the year as exactly 365¼ days. That is about 11 minutes too long: small in one year, but about a day every 128 years, so the calendar slowly runs ahead of the Sun.`,
    why: 'A fixed rule that anyone could follow: three years of 365 days, then one of 366. No officials, no observations. Simple beat precise, and for over 1,600 years most of Europe used it.',
    qa: [
      'Days in a solar year taken as exactly 365¼ days.',
      'At midnight: the Roman civil day ran midnight to midnight, and Calendrica uses midnight.',
      'The date alone, with the same month lengths as today’s calendar, which inherited them.',
      'January 1 in Calendrica. Historically, many places began the year elsewhere, such as 25 March in England until 1752, so an old document’s year can differ by one from the one shown here. Calendrica has no year 0: 1 B.C.E. is followed directly by 1 C.E.',
      'Every fourth year gets a leap day, with no exceptions. The calendar therefore gains a day on the seasons about every 128 years; by now it is 13 days behind the Gregorian. Early on, Rome’s priests misapplied the rule (leaping every third year) until it was fixed around 8 C.E.; Calendrica applies the regular rule throughout.',
      'Dates of events before 1582 (and in Britain until 1752, Russia until 1918). Some Orthodox churches still keep Christmas on 25 December Julian, which is now 7 January Gregorian.',
    ],
    tryIt: { rd: 693667, label: '29 February 1900 (Julian)', text: 'The Julian calendar had a 29 February in 1900, though the Gregorian did not. Look under “This day elsewhere”: the same day was 13 March 1900 in the Gregorian calendar.' },
    distinctive: [
      'Its leap rule is the simplest possible, every fourth year with no exceptions. That one shortcut is why the Gregorian reform was needed.',
      'There is no year zero. Historians count 1 B.C.E. straight to 1 C.E., which is why the 1st century ran from year 1 to year 100.',
    ],
  },

  iso: {
    status: 'In use today: an international standard (ISO 8601) built on the Gregorian calendar.',
    sky: 'Nothing astronomical is new here: the week is a human cycle of 7 days with no match in the sky (it may echo the Moon’s quarter phases, about 7.4 days, or the seven moving lights of the ancient sky: Sun, Moon and five planets). ISO week dates sit on top of the Gregorian calendar, so they inherit its solar year.',
    why: 'Businesses plan in whole weeks, but years don’t divide into weeks: 365 days is 52 weeks and 1 day. ISO solves it by letting each “week-year” contain only whole weeks, Monday to Sunday, so week 23 always means the same seven days for everyone.',
    qa: [
      'Weeks of 7 days, Monday (day 1) to Sunday (day 7), numbered within a week-year. Calendrica writes a date as year, week and day, like 2020-W53-5.',
      'At midnight, the same as the Gregorian calendar.',
      'There are no months, only weeks numbered 1 to 52, or 53.',
      'Week 1 is the week that contains the year’s first Thursday (the same thing as the week containing 4 January). So the week-year starts on a Monday between 29 December and 4 January.',
      '52 weeks is 364 days, so the week-years slowly fall behind the calendar year until a 53-week (“long”) year catches up. That happens in 71 of every 400 years. Near New Year a few days can belong to the neighbouring week-year.',
      'Work schedules, payroll, production plans and school planners, especially in Europe, where people say “see you in week 12”.',
    ],
    tryIt: { rd: 737791, label: '1 January 2021', text: 'New Year’s Day 2021 was a Friday. Look at the date: it is day 5 of week 53 of 2020, because that week’s Thursday fell in 2020.' },
    distinctive: [
      'Early January can still belong to the previous week-year. January 1, 2021, was in week 53 of 2020.',
      'It is a calendar with no months at all, just a year of numbered weeks.',
    ],
  },

  babylonian: {
    status: 'Historical: the calendar of ancient Babylon, as kept in the last six centuries B.C.E.',
    sky: `${MONTH} Right after new moon the Moon sits too close to the Sun to be seen. A day or two later a thin crescent appears low in the west just after sunset, and the higher it is and the longer it stays up after the Sun sets, the easier it is to spot. Babylonian astronomers watched for it, and in time learned to predict it. ${TROPICAL}`,
    why: 'A month that starts when you can see the new crescent needs no tables: anyone can look west at dusk. But twelve such months are about 354 days, 11 days short of the seasons, and the barley harvest and the spring New Year festival had to stay in spring. So Babylon added a thirteenth month when needed, at first by royal order. By about 499 B.C.E. this had become a regular 19-year cycle, because 19 solar years are almost exactly 235 lunar months (the “Metonic cycle”).',
    qa: [
      'Lunar months, fitted into solar years so that the year stays with the seasons.',
      'At sunset: the evening when the crescent is seen is the first evening of the new month. Calendrica stores the day that contains noon, so a Babylonian day begins on the evening before the date it shows.',
      'Traditionally, the first sighting of the new crescent at sunset; if clouds hid it, the month could be counted as 30 days. Calendrica computes the sighting with the rule of Calendrical Calculations (the Moon must set more than 48 minutes after the Sun, a day or more after new moon). It matches the start days in Parker and Dubberstein’s tables (reconstructed from clay tablets) in about two months of three, and is within a day in 99%.',
      'Nisannu 1, the new crescent near the spring equinox. Years were named by the king’s year of reign (“year 5 of Darius”); from 311 B.C.E. they were also counted in the Seleucid Era, which Calendrica uses.',
      'Seven years in every nineteen get a 13th month: a second Addaru (Addaru II), or a second Ululu in one year of the cycle. Before about 499 B.C.E. these were added irregularly, so the leap months Calendrica shows for earlier years are modelled, not recorded.',
      'Temple offerings and festivals (above all the spring Akitu festival), rents, loans and contracts, and the dates in the Astronomical Diaries, records of the sky kept night after night for centuries.',
    ],
    tryIt: { rd: -117816, label: '29 Ayyaru, year 14 of Alexander (323 B.C.E.)', text: 'A Babylonian diary records that Alexander the Great died on this day. Look at the facts panel for “Record today”, and note how the year is named after the king.' },
    distinctive: [
      'Its months were started by people looking at the sky. A cloudy evening could make a month one day longer.',
      'It is the parent of the Hebrew calendar: Nisan, Iyyar, Tammuz, Elul and Adar are Babylonian month names, and the 19-year leap cycle came from Babylon too.',
    ],
  },

  hebrew: {
    status: 'In use today: the Jewish religious calendar, and an official calendar of Israel.',
    sky: `${MONTH} The calendar uses an average new moon, the molad, of exactly 29 days, 12 hours and 793 “parts” (a part is 1/1080 of an hour), very close to the true average. ${TROPICAL}`,
    why: 'The Torah ties festivals to both the Moon and the seasons: Passover must fall on the 15th of the spring month. Lunar months alone would let Passover slide into winter, so leap months keep it in spring. Once the Sanhedrin could no longer gather witnesses who had seen the new moon, a fixed calculation replaced sighting (traditionally in 359 C.E., under Hillel II), so that Jews everywhere could keep the same dates.',
    qa: [
      'Lunar months fitted into solar years, using the average new moon (the molad), not the visible Moon.',
      'At sunset. Calendrica begins the day at sunset too, so the evening before a date belongs to it; for example, Shabbat begins on Friday evening.',
      'The calculated molad, not a sighting. Months alternate between 29 and 30 days; two of them, Marḥeshvan and Kislev, can each be either length, which adjusts the year.',
      'Rosh Hashanah, 1 Tishri, in autumn, set from the molad of Tishri and four postponement rules. Years count from the traditional date of creation (Anno Mundi): 5787 began in September 2026. Months are numbered from Nisan in spring, although the year number changes in Tishri.',
      'Seven years in every 19 add a whole month, Adar I, before the usual Adar (then called Adar II). Ordinary years have 353 to 355 days and leap years 383 to 385.',
      'Shabbat and festivals (Passover, Shavuot, Rosh Hashanah, Yom Kippur, Sukkot), bar and bat mitzvahs, and anniversaries of a death (yahrzeit).',
    ],
    tryIt: { rd: 738956, label: '1 Adar II 5784 (11 March 2024)', text: 'Year 5784 was a leap year. Look at the year wheel: it has 13 months, with Adar I and Adar II side by side, and the year totals 383 days.' },
    distinctive: [
      'A leap year adds an entire month. Instead of gaining one day like February in the Gregorian calendar, the year gains an extra Adar.',
      'The postponement rules mean Rosh Hashanah never falls on a Sunday, Wednesday or Friday, which keeps Yom Kippur off the days just before and after Shabbat.',
    ],
  },

  islamic: {
    status: 'In use today: the Islamic religious calendar (this tab shows the arithmetic version).',
    sky: `${MONTH} Twelve synodic months add up to about 354.37 days, roughly 11 days shorter than the year of the seasons. A lunar calendar that never adds a 13th month therefore starts each year about 11 days earlier against the Sun, passing through every season in about 33 years.`,
    why: 'The Qur’an fixes the year at twelve months and forbids adding a month (an older Arabian practice). So the calendar follows the Moon alone and lets its months move through the seasons on purpose. Ramadan’s fast falls in summer heat some decades and in short winter days in others, so believers in every place and generation share it in every season.',
    qa: [
      'Lunar months only: 12 per year, with no connection to the seasons.',
      'At sunset. Calendrica begins the day at sunset too, so the first night of Ramadan comes before its first day of fasting.',
      'Traditionally, the sighting of the new crescent after sunset, so a month can start a day or two apart in different countries. This tab shows the arithmetic (civil) calendar instead: months alternate 30 and 29 days, and the last month, Dhu al-Hijja, gains a day in 11 years of every 30.',
      '1 Muharram. Years are counted from the Hijra, the Prophet Muhammad’s move from Mecca to Medina in 622 C.E.; Calendrica’s arithmetic version begins on 16 July 622 (Julian).',
      'Nothing corrects the year to the Sun, on purpose. The only adjustment is the leap day that keeps the months in step with the Moon. A 355-day year in 11 of every 30 years makes the average about 354.37 days.',
      'The fast of Ramadan and the festivals that end it (Eid al-Fitr), the pilgrimage to Mecca (Hajj) and Eid al-Adha, and the start of the Islamic new year.',
    ],
    tryIt: { rd: 739665, label: '1 Ramadan 1447 (18 February 2026)', text: 'Press Shift+→ to move to the next year. 1 Ramadan 1448 falls on 8 February 2027, ten days earlier. Keep pressing and watch Ramadan slide back through winter.' },
    distinctive: [
      'Its months move through the seasons on purpose. Someone who lives 66 years will have fasted Ramadan twice in every season.',
      'The printed (arithmetic) date and the date a community actually observes can differ by a day or two, because many still start the month by seeing the Moon.',
    ],
  },

  persian: {
    status: 'In use today: the official calendar of Iran and Afghanistan.',
    sky: `${TROPICAL} The March (vernal) equinox is the moment the Sun crosses the celestial equator heading north. It can happen at any hour, and since a year is about 365 days and 6 hours, it comes about 6 hours later each year until a leap day pulls it back.`,
    why: 'The calendar goes back to the Jalali calendar of 1079, made by a committee that included the poet and astronomer Omar Khayyam. Instead of a fixed leap rule it follows the real equinox, so Nowruz, the Persian New Year, always lands on the first day of spring. Each month roughly matches the time the Sun spends in one sign of the zodiac. That is why the six spring and summer months are longer: the Earth moves more slowly when it is farther from the Sun, in July.',
    qa: [
      'Days in the real solar year, from one March equinox to the next.',
      'At midnight. Calendrica uses midnight, and runs the equinox rule on Tehran time.',
      'The date alone: the first six months have 31 days, the next five have 30, and Esfand, the last, has 29 or 30.',
      'Nowruz, 1 Farvardin: the day of the March equinox if it happens before noon in Tehran, otherwise the next day. Years are counted from 622 C.E., the Hijra, but in solar years (A.P.), with no year 0.',
      'When the next equinox falls a day later on the calendar than the rule allows, Esfand gets a 30th day. Because the rule follows the sky, leap years usually come every 4 years but sometimes every 5, with no simple formula. Some writers prefer a fixed 2,820-year arithmetic cycle; Calendrica uses the astronomical rule, which is the official one.',
      'Nowruz and the civil year in Iran and Afghanistan: school, government, tax years and birthdays.',
    ],
    tryIt: { rd: 739696, label: 'Nowruz 1405 (21 March 2026)', text: 'Press Shift+← twice to reach Nowruz 1403. It fell on 20 March 2024, a day earlier, because the 2024 equinox came before noon in Tehran on the 20th.' },
    distinctive: [
      'It has no leap-year formula: an astronomical observatory effectively decides, by computing when spring begins.',
      'Its months get shorter through the year (31, then 30, then 29), following how fast the Sun appears to move against the stars.',
    ],
  },

  chinese: {
    status: 'In use today: the traditional calendar of China, also used for Lunar New Year across East Asia.',
    sky: `${MONTH} The Sun’s yearly path is split into 24 solar terms, every 15° of the Sun’s apparent motion against the stars; twelve of them, the major terms (zhongqi), include the solstices and equinoxes. ${TROPICAL} Twelve lunar months fall about 11 days short of it, so roughly every third year has 13 months.`,
    why: 'Farmers needed the seasons (the solar terms) while festivals and daily life ran on the Moon. The calendar keeps both. Each month is meant to contain one major solar term, so a month that contains none is the natural one to make a leap month. Since 1645 (the Qing dynasty’s reform, with help from Jesuit astronomers) it has used the true positions of the Sun and Moon rather than averages.',
    qa: [
      'Lunar months, kept in step with the 24 solar terms of the Sun’s year.',
      'At midnight, Beijing time. Calendrica uses Beijing time throughout (local time at Beijing before 1929).',
      'The day of the astronomical new moon at Beijing (the moment the Moon passes between Earth and Sun), not a sighting. So months have 29 or 30 days.',
      'Lunar New Year, the new moon that usually falls second after the winter solstice, between 21 January and 20 February. Years are named in a repeating cycle of 60 by “stems and branches”, with the 12 animals marking the branches. Calendrica also numbers the cycles from a legendary epoch of 2637 B.C.E.',
      'In a year with 13 new moons between winter solstices, the first month with no major solar term becomes a leap month and repeats the number of the month before. Calendrica applies the 1645 rules to all dates; calendars used earlier in Chinese history differed.',
      'Lunar New Year, the Lantern and Mid-Autumn Festivals, Qingming (a solar term, so always about 4–5 April), weddings and other events chosen on lucky days, and the animal of a birth year.',
    ],
    tryIt: { rd: 739457, label: 'leap 6th month, 2025', text: 'In 2025 the 6th month repeated. Open this date and look at the month name: it is the leap (intercalary) 6th month, which follows the ordinary 6th. Step back a month with ↑ to see the ordinary one.' },
    distinctive: [
      'A leap month borrows the number of the month before, so a year can have two 6th months.',
      'It mixes two clocks: festivals follow the Moon, while farming terms like Qingming follow the Sun.',
    ],
  },

  tibetan: {
    status: 'In use today: the Phugpa version of the Tibetan calendar, used by most Tibetans.',
    sky: `${MONTH} Dividing it into 30 “lunar days” (each the time it takes the Moon to gain 12° on the Sun) gives lunar days just under a solar day long, about 0.98 days, and they vary because the Moon speeds up and slows down along its elliptical orbit. ${TROPICAL}`,
    why: 'It comes from the Kālacakra (“Wheel of Time”) texts, brought from India in the 11th century. They use arithmetic, not observation, with mean and corrected motions of the Sun and Moon. Each civil day takes the number of the lunar day that is current at daybreak. Since lunar days and solar days have different lengths, the numbering has to stretch and squeeze, so some numbers repeat and some are skipped.',
    qa: [
      'Lunar days and lunar months, fitted to the solar year by arithmetic.',
      'At daybreak. Calendrica begins the day at sunrise.',
      'The end of the previous month at new moon: the month runs from the day after new moon to new moon, with 29 or 30 civil days.',
      'Losar, the first day of the first month, usually in February or early March. Years are named by one of five elements and one of twelve animals, and Calendrica numbers them from the enthronement of King Nyatri Tsenpo, 127 B.C.E. by its count.',
      'About 24 years in 65 add a leap month, which comes before the ordinary month of the same name. Inside a month, a lunar day that spans two daybreaks gives its number to both days, and a lunar day that starts and ends between daybreaks is skipped.',
      'Losar, Saga Dawa (the month of the Buddha’s enlightenment), monthly holy days such as the 8th, 15th and 30th, and astrological choices of auspicious days.',
    ],
    tryIt: { rd: 739647, label: '31 January 2026', text: 'This is day 14 of the 12th month. Step back one day with ←: the day before is day 12, so day 13 was skipped. Then go forward to 11–12 February 2026: day 25 appears twice.' },
    distinctive: [
      'A numbered lunar date can appear twice, or the calendar can skip a number. Ordinary days still pass in order.',
      'A leap month comes before the regular month of the same name, not after it.',
    ],
  },

  coptic: {
    status: 'In use today: the calendar of the Coptic Orthodox Church, also used by Egyptian farmers.',
    sky: `${TROPICAL} Its leap rule takes the year as exactly 365¼ days, like the Julian calendar, so it slowly runs ahead of the seasons, by about a day every 128 years.`,
    why: 'It is the old Egyptian calendar (12 months of 30 days plus 5 extra days) with one fix: around 25 B.C.E., under the Roman emperor Augustus, Egypt adopted a Julian-style leap day so the year would stop drifting. Coptic Christians later counted its years from 284 C.E., the start of Diocletian’s reign, remembering the martyrs of his persecution.',
    qa: [
      'Days in a solar year of 365¼ days, in twelve 30-day months and a short 13th month.',
      'Calendrica, following Calendrical Calculations, starts the day at sunset.',
      'Every 30 days, no Moon involved. After the 12th month comes Pi Kogi Enavot (“the little month”) of 5 days, or 6 in a leap year.',
      '1 Thout (Nayrouz), which falls on 11 September, or 12 September before a Gregorian leap year. Years are Anno Martyrum (“year of the martyrs”), from 284 C.E.',
      'A sixth day is added to the little month every fourth year (the Coptic year before a Julian leap year). Because it follows the Julian rule, it keeps drifting against the Gregorian calendar, by one day in each century year that is not a Gregorian leap year.',
      'Church fasts and feasts, such as Christmas on 29 Koiak (now 7 January), and in Egypt the traditional farming seasons and the Nile flood.',
    ],
    tryIt: { rd: 738774, label: '6 Pi Kogi Enavot 1739 (11 September 2023)', text: 'This is the rare 6th day of the little month. Step forward one day: it is 1 Thout 1740, New Year (Nayrouz), on 12 September.' },
    distinctive: [
      'It has a 13th month of only five or six days, which collects the days left over after twelve 30-day months.',
      'It is one of the oldest calendar designs still in daily use: its months are those of ancient Egypt, with a Roman leap day added.',
    ],
  },

  ethiopic: {
    status: 'In use today: the official civil calendar of Ethiopia and the calendar of its Orthodox church.',
    sky: `${TROPICAL} Like the Coptic and Julian calendars it takes the year as 365¼ days, so over centuries it drifts slowly against the seasons and the Gregorian calendar.`,
    why: 'It shares the Coptic design (twelve 30-day months and a little 13th month, with a Julian-style leap day), with Ge’ez and Amharic names. Its years count from a different calculation of the year of the Incarnation (the “Era of Mercy”), about 7 to 8 years behind the Gregorian count.',
    qa: [
      'Days in a 365¼-day solar year: twelve months of 30 days and Pagume, a short 13th month.',
      'Calendrica starts the day at sunset. In everyday life Ethiopian clocks count hours from dawn, so 7 a.m. is “1 o’clock in the day”.',
      'Every 30 days. Pagume, after the 12th month, has 5 days, or 6 in a leap year.',
      'Enkutatash, 1 Meskerem, on 11 September (12 September before a Gregorian leap year). Years run about 7 to 8 behind the Gregorian: 2019 began in September 2026.',
      'Every fourth year Pagume gains a 6th day, as in the Julian calendar. It still drifts a day per Gregorian century year that is not a leap year.',
      'Everything civil in Ethiopia (school, government, business), and church feasts such as Genna (Christmas, 29 Tahsas) and Meskel.',
    ],
    tryIt: { rd: 739870, label: '1 Meskerem 2019 (11 September 2026)', text: 'Ethiopian New Year 2019. Look under “This day elsewhere”: it is 11 September 2026, seven years and some months ahead in the Gregorian count.' },
    distinctive: [
      'Ethiopian tourism advertises “thirteen months of sunshine”: the 13th month is the 5- or 6-day Pagume.',
      'A whole nation runs on a year number about seven years behind most of the world.',
    ],
  },

  mayan: {
    status: 'Historical: the Classic Maya calendars (the 260-day count is still kept by some highland Maya communities).',
    sky: 'The long count follows no sky cycle at all: it simply counts days. The 365-day haab is close to the solar year but has no leap day. The 260-day tzolkin matches no single astronomical cycle; suggested links include human pregnancy, the farming year in the lowlands, and eclipse timing (two eclipse seasons come 173 days apart, and 3 × 173 ≈ 2 × 260).',
    why: 'Maya scribes wanted a count that could date events across thousands of years without a king’s name. So they counted days in a place-value system, mostly base 20 like their numbers. Separate cycles (the 260-day tzolkin and 365-day haab) named each day for ritual and daily life. Together the two cycles repeat only every 52 years, the “Calendar Round”.',
    qa: [
      'Days, in units: 20 kin make a uinal, 18 uinal (360 days) a tun, 20 tun a katun, 20 katun a baktun (about 394 years).',
      'No one knows for sure: scholars argue for sunrise, sunset or midnight. Calendrica just counts whole days.',
      'The long count has no months. The haab has 18 named periods of 20 days plus 5 extra days (Wayeb), and the tzolkin pairs 13 numbers with 20 day names.',
      'The long count has no years, only its tun of 360 days. The haab’s year starts at 0 Pop. Converting to our calendar needs a “correlation”; Calendrica uses the widely accepted GMT correlation, which puts the start of the count, 0.0.0.0.0, on 11 August 3114 B.C.E.',
      'Nothing is corrected: the haab drifts through the seasons by about a day every four years, and the 360-day tun ignores the Sun. The counts simply run on, and their combinations make the long cycles.',
      'Dating the deeds of rulers on monuments (long count), ritual timing and divination (tzolkin, still used by daykeepers in Guatemala), and festivals of the haab.',
    ],
    tryIt: { rd: 734858, label: '21 December 2012', text: 'The long count rolled over from 12.19.19.17.19 to 13.0.0.0.0, the end of the 13th baktun. Look at the long count and the tzolkin and haab dates beside it; the next day the count simply goes on.' },
    distinctive: [
      'The 2012 “end of the world” was really an odometer rolling over: 13.0.0.0.0, the completion of 13 baktuns since 3114 B.C.E.',
      'It names each day twice at once (a tzolkin and a haab date), and that pair recurs only every 52 years.',
    ],
  },

  'hindu-solar': {
    status: 'In use today: the solar calendars of Tamil Nadu, Kerala, Bengal, Odisha and elsewhere (this tab computes one standard version).',
    sky: 'Indian astronomy measures the Sun’s position against the fixed stars (the sidereal zodiac), not from the equinox. The Earth moves faster when it is closer to the Sun (in early January) and slower when farther (in early July), so the Sun takes 29 to 32 days to cross each 30° sign. The sidereal year (about 365.256 days) is 20 minutes longer than the year of the seasons, because of precession, the slow wobble of the Earth’s axis.',
    why: 'Following the Sun through the star signs ties the months to the true motion of the Sun, and the New Year to the Sun entering Aries (Mesha), not to an arbitrary date. Uneven month lengths are not a mistake: they are a record of the Earth’s elliptical orbit.',
    qa: [
      'The Sun’s journey through the 12 signs of the sidereal zodiac.',
      'At sunrise. Calendrica uses sunrise at Ujjain, the traditional reference city; almanacs use local sunrise.',
      'The Sun entering a new sign (a saṅkrānti). In Calendrica the month starts at the first sunrise after that moment; regions have different rules for a saṅkrānti late in the day, so a local month can start a day apart.',
      'Mesha saṅkrānti, the Sun entering Aries, now about 14 April. Years are counted in the Śaka era (from 78 C.E.).',
      'No leap days are needed: month lengths of 29 to 32 days absorb the fractions. But because the year is sidereal, the New Year creeps later against the seasons, about a day every 71 years; that is why Makar Saṅkrānti is now in mid-January though it began near the winter solstice.',
      'New Year festivals (Puthandu, Vishu, Pohela Boishakh), Makar Saṅkrānti and Pongal, and farming seasons.',
    ],
    tryIt: { rd: 739720, label: 'New Year, 14 April 2026', text: 'Open the year wheel and compare the month lengths: from 32 days in midsummer down to 29 in winter, matching the Earth’s speed on its orbit.' },
    distinctive: [
      'Its month lengths record the Earth’s elliptical orbit: the longest month comes in summer, when the Earth is farthest from the Sun and moving slowest.',
      'Its New Year has drifted about three weeks from the spring equinox since Roman times, because it follows the stars, not the seasons.',
    ],
  },

  'hindu-lunar': {
    status: 'In use today: the lunisolar calendar that sets most Hindu festivals (this tab computes one standard version).',
    sky: `${MONTH} A tithi, or lunar day, is the time the Moon takes to gain 12° on the Sun, so a month has 30 tithis. Because the Moon’s speed varies, a tithi lasts between about 19 and 26 hours. The solar months come from the Sun’s passage through the sidereal zodiac (see the Hindu solar tab).`,
    why: 'Festivals belong to particular phases of the Moon (Diwali on a new moon, Holi on a full moon), but also to seasons, so the lunar months are named after the solar month in which they begin. A lunar month that sees no new solar month begin becomes an extra (adhika) month, which keeps the names, and the festivals, in season.',
    qa: [
      'Tithis (lunar days) and lunar months, named to match the solar months.',
      'At sunrise. Each day takes the number of the tithi current at sunrise (Calendrica uses sunrise at Ujjain; almanacs use local sunrise).',
      'The new moon, in this version (amānta, new moon to new moon, used in much of south and west India). Much of north India counts months from full moon to full moon (pūrṇimānta), so the month names there run half a month ahead.',
      'Chaitra 1, the day after the new moon before the Sun enters Aries, in March or April. Years are counted in the Vikrama era (from 57 B.C.E.); other regions use the Śaka era.',
      'About every three years a month with no saṅkrānti (no new solar month) becomes adhika, a leap month. Day numbers also stretch and squeeze: a tithi that spans two sunrises repeats, and one that falls between sunrises is skipped (kṣaya).',
      'Festivals and fasts (Diwali, Holi, Navaratri, Ekadashi), and choosing auspicious times (muhūrta) for weddings and new ventures.',
    ],
    tryIt: { rd: 739753, label: 'adhika Jyeshtha, 17 May 2026', text: 'In 2026 the month of Jyeshtha happened twice. This date opens the leap (adhika) Jyeshtha; the ordinary Jyeshtha follows it. Watch the tithi dial as you step through.' },
    distinctive: [
      'Day numbers follow the Moon, not the clock: a date can be skipped or repeated, so the 14th can come straight after the 12th.',
      'A leap month repeats a whole month’s name; festivals usually wait for the ordinary month.',
    ],
  },

  'old-hindu-solar': {
    status: 'Historical: the mean solar calendar of the Ārya Siddhānta (499 C.E.), as reconstructed in Calendrical Calculations.',
    sky: 'Older Indian astronomy worked with mean (average) motions: an imaginary Sun moving at a steady speed around the zodiac, completing a sidereal year of about 365.2588 days in the Ārya Siddhānta’s figures. Real sunrise and the real Sun’s uneven speed are smoothed away.',
    why: 'Mean motions make the calendar pure arithmetic: anyone with the rules can compute any date without observing the sky. The price is that the months no longer follow the real Sun’s varying speed, so they are 30 or 31 days instead of 29 to 32.',
    qa: [
      'The mean Sun’s passage through the 12 signs of the sidereal zodiac.',
      'At mean sunrise, taken as 6 a.m. at Ujjain.',
      'The first mean sunrise after the mean Sun enters a new sign. Months have 30 or 31 days.',
      'The mean Sun entering Aries, now about mid-April. Years are elapsed years of the Kali Yuga, counted from 18 February 3102 B.C.E.: like an age, the first year is year 0.',
      'No leap days: the 30- and 31-day months absorb the fractions. Being sidereal, the year drifts slowly against the seasons, like the modern Hindu solar calendar.',
      'Historically, dating events and astronomical calculation; it is the ancestor of today’s Hindu solar calendars.',
    ],
    tryIt: { rd: 739723, label: 'New Year, 17 April 2026', text: 'The mean New Year falls three days after the modern one (14 April, on the Hindu solar tab). The difference comes from using an average Sun instead of the true one.' },
    distinctive: [
      'It counts elapsed years, so the year number says how many whole years have passed, as your age does.',
    ],
  },

  'old-hindu-lunar': {
    status: 'Historical: the mean lunisolar calendar of the Ārya Siddhānta, as reconstructed in Calendrical Calculations.',
    sky: `${MONTH} This old version uses a mean Moon and a mean Sun, moving at steady speeds, so every tithi (lunar day, 1/30 of a month) lasts the same 0.98 days.`,
    why: 'With steady motions the calendar is pure arithmetic, but it still keeps the key idea: lunar months are fitted to the solar months, and a lunar month in which no solar month begins is doubled.',
    qa: [
      'Mean lunar days (tithis) and mean lunar months, fitted to mean solar months.',
      'At mean sunrise (6 a.m. at Ujjain).',
      'The mean new moon (amānta reckoning, new moon to new moon).',
      'The month Chaitra, beginning at the mean new moon before the mean Sun enters Aries. Years are elapsed years of the Kali Yuga.',
      'A lunar month with no solar month beginning in it is leap (adhika) and shares the next month’s name. Since a mean tithi is always shorter than a day, day numbers can be skipped, but never repeated.',
      'Historically, festivals and religious dates; today’s Hindu lunisolar calendars grew from it.',
    ],
    tryIt: { rd: 739723, label: '17 April 2026', text: 'This old reckoning makes Vaiśākha (month 2) the leap month in 2026, a month earlier than the modern calendar’s adhika Jyeshtha. Compare with the Hindu lunisolar tab on 17 May 2026.' },
    distinctive: [
      'With a perfectly steady Moon, day numbers can be skipped but never repeated, unlike the modern Hindu and Tibetan calendars, where both happen.',
    ],
  },

  egyptian: {
    status: 'Historical: the civil calendar of ancient Egypt, here with Ptolemy’s era and the pharaohs’ regnal years.',
    sky: `${TROPICAL} The Egyptians watched the star Sirius: after weeks hidden in the Sun’s glare it reappears at dawn (its “heliacal rising”), which in early times came near the start of the Nile flood. A 365-day year is a quarter-day short, so the calendar’s New Year moves a day earlier against Sirius and the seasons every four years, returning after about 1,460 years (the “Sothic cycle”). The viewer computes each year’s rising of Sopdet as seen from Memphis and marks it as a holiday, so you can watch it wander through the calendar.`,
    why: 'It is the simplest calendar ever used: twelve months of exactly 30 days and five extra days, every year the same. That made it perfect for officials and astronomers. Ptolemy used it for his tables because counting days was trivial, but it meant the calendar wandered through the seasons.',
    qa: [
      'Days in a 365-day year: 12 months of 30 days and 5 epagomenal (“added”) days.',
      'At dawn, as most Egyptologists think; Calendrica uses dawn.',
      'Every 30 days. Egyptians grouped the months into three seasons of four: Akhet (flood), Peret (growing) and Shemu (harvest), and wrote dates like “III Shemu 18”.',
      '1 Thoth. Egyptians named years by the king’s reign (“year 11 of Ramesses II”), which Calendrica now shows, approximately before 664 B.C.E. The calendar’s own year numbers are Ptolemy’s Nabonassar era, from 747 B.C.E.',
      'Nothing corrects it: with no leap day, the “flood” season drifted through the real seasons and came back after about 1,460 years. A leap day arrived only under Augustus, turning it into the Coptic calendar.',
      'Taxes, administration, contracts and temple festivals; and, later, astronomers’ tables, because the arithmetic was so easy.',
    ],
    tryIt: { rd: 50603, label: '1 Thoth, 139 C.E.', text: 'The Roman writer Censorinus reported that, around this year, the Egyptian New Year again matched the rising of Sirius. Look under “This day elsewhere”: 20 July 139 (Julian), the start of a new Sothic cycle.' },
    distinctive: [
      'Five extra days finish the year, yet the calendar slowly drifts through the seasons because it has no leap day.',
      'Its “flood season” could fall in the middle of the dry summer, and everyone carried on anyway.',
    ],
  },

  armenian: {
    status: 'Historical: the calendar of medieval Armenia and its church records.',
    sky: `${TROPICAL} Like the Egyptian calendar it has 365 days and no leap day, so it slips a quarter-day a year against the seasons: a day every four years, a full lap in about 1,460 years.`,
    why: 'The Armenian church adopted the Egyptian design (twelve 30-day months and five extra days, the Aweleach) with its own month names, and began counting its own era in 552 C.E. to keep its church calendar, especially Easter tables, independent.',
    qa: [
      'Days in a 365-day year: twelve 30-day months and the 5 days of Aweleach.',
      'At dawn in Calendrica, which uses the Egyptian rules.',
      'Every 30 days, with no connection to the Moon.',
      '1 Navasard. Years count from 552 C.E.: year 1 began on 11 July 552 (Julian).',
      'Nothing corrects it, so New Year wanders through the seasons. Since 552 it has wandered almost a full lap, and 1 Navasard is back in July.',
      'Church feasts, chronicles and dated documents in medieval Armenia (Armenia today uses the Gregorian calendar).',
    ],
    tryIt: { rd: 739818, label: '1 Navasard 1476 (21 July 2026)', text: 'Armenian year 1476 began on 21 July 2026, yet only about 1,474 solar years have passed since 552. Look at the year number and the Gregorian date under “This day elsewhere”.' },
    distinctive: [
      'Its years run fast: a 365-day year is shorter than the solar year, so 1,476 Armenian years have fitted into about 1,474 of ours.',
    ],
  },

  zoroastrian: {
    status: 'Historical, still kept by Zoroastrian communities (Parsis and Iranis) in several versions.',
    sky: `${TROPICAL} This version has 365 days and no leap day, so it drifts against the seasons by about a day every four years. Sirius matters here too: as Tishtrya, the star that brings the rains, it is honoured at Tiregan, and the viewer marks the star’s actual first dawn rising each year (seen from Yazd), which no longer matches Tiregan because the calendar has drifted.`,
    why: 'Every one of the 30 days in a month is dedicated to a divine being (a yazata) and named after it, and twelve of those names are also month names. Dates were remembered by name, not number. Five Gatha days complete the year. Over the centuries Zoroastrians split over how to make up the drift, so today there are three versions: Shahanshahi, Kadmi (a month apart) and the Fasli, which adds leap days.',
    qa: [
      'Days in a 365-day year: twelve 30-day months and 5 Gatha days.',
      'At sunrise in tradition; Calendrica uses dawn.',
      'Every 30 days. Each day has its own name (Ohrmazd, Bahman, … Anagran), repeated in every month.',
      'Nowruz, 1 Farvardin of this calendar. Years count from 632 C.E., the accession of the last Sasanian king, Yazdegerd III (the Yazdegerdi era).',
      'Nothing corrects it in this version, so its New Year has drifted from spring into summer. Historically a month may have been added every 120 years; the modern Fasli version adds a leap day like the Gregorian calendar. Calendrica shows a single 365-day count from 632.',
      'Feasts (jashans) when a day’s name matches its month’s name, the seasonal Gahambars, and the days of remembering the dead before New Year.',
    ],
    tryIt: { rd: 740196, label: 'Farvardin day of the month Farvardin, 1397 (3 August 2027)', text: 'On the 19th day, named Farvardin, of the month Farvardin, the names match, which makes it a feast day honouring the spirits of the departed. Look at the day’s name in the date and on the month card.' },
    distinctive: [
      'A day can be named instead of numbered, and when the day’s name matches the month’s name, it is a festival.',
    ],
  },

  pagan: {
    status: 'Modern observance: the Wheel of the Year of Wicca and much modern paganism, assembled in the mid-20th century.',
    sky: `${TROPICAL} The solstices are the longest and shortest days; the equinoxes are the two days of equal day and night. Halfway between them fall four “cross-quarter” days. The Moon’s phases run alongside: full moons come every 29.5 days.`,
    why: 'Modern pagans combined older festivals into one cycle in the 1950s: the four Gaelic fire festivals (Samhain, Imbolc, Beltane, Lughnasadh) and the four solar turning points. The result is a calendar of eight evenly spread seasonal celebrations, a “wheel” rather than a numbered count.',
    qa: [
      'The Sun’s yearly cycle, divided into eight festivals (sabbats), plus the Moon’s phases.',
      'At sunset in Calendrica: festivals traditionally begin on the eve, as Samhain begins on the night of 31 October.',
      'There are no months. The wheel has eight “spokes” from one sabbat to the next, 38 to 53 days long in Calendrica; full moons, called esbats, are marked on the month card.',
      'In Calendrica, Samhain, the Celtic New Year; some traditions begin at Yule instead. Years are labelled by the Gregorian years they span, such as 2026–27. In the southern hemisphere the wheel turns half a year.',
      'The solstices and equinoxes follow the real sky (Calendrica computes them for your time zone), while the fire festivals sit on fixed customary dates, so the spokes are unequal. Underneath, the Gregorian leap rule keeps everything in season.',
      'When to hold seasonal rituals and gatherings, and moon rituals at the full moon.',
    ],
    tryIt: { rd: 739971, label: 'Yule, 21 December 2026', text: 'Yule falls on the winter solstice, computed from the sky. Compare it with Samhain, which is always 31 October in Calendrica.' },
    distinctive: [
      'It is a new calendar made from old pieces: 20th-century people gathered Celtic fire festivals and astronomical solstices into one wheel.',
      'It has festivals but no numbered months or days of its own; it rides on the Gregorian calendar.',
    ],
  },

  megalithic: {
    status: 'Hypothesis: Alexander Thom’s proposed Bronze Age solar calendar, from alignments of standing stones.',
    sky: 'As the year turns, the point on the horizon where the Sun rises slides north toward the summer solstice, pauses, and slides back south. Near the solstices it barely moves; near the equinoxes it moves most, close to a full Sun-width a day. A marker stone lined up with a distant notch can therefore pin down a date, and is most precise in spring and autumn.',
    why: 'In the 1960s and 70s the engineer Alexander Thom surveyed hundreds of British stone sites and argued that some lines pointed to sunrises and sunsets that split the year into 16 parts of 22 to 24 days. That would put markers at the solstices, equinoxes and the cross-quarter days that later became Celtic festivals. Many archaeologists doubt that the alignments were intended, or as precise as he claimed.',
    qa: [
      'Days in the solar year, in 16 “months” marked by the Sun’s rising and setting points (if Thom is right).',
      'At sunrise in Calendrica. How Bronze Age people reckoned the day is unknown.',
      'In Thom’s idea, the Sun reaching a marked point on the horizon. Calendrica fixes the starts on the Gregorian dates of Richards’ table (20 March, 12 April, 5 May and so on), so months have 22 to 24 days.',
      'The spring equinox. Calendrica uses a fixed 20 March rather than the computed equinox, and labels the year by the Gregorian year it starts in.',
      'In the sky, nothing needs correcting: the Sun returns to the same horizon marks every year. Calendrica borrows the Gregorian leap day, which lands in month 16 (25 February to 19 March). How a real community would have handled the extra quarter-day is unknown.',
      'Possibly the timing of seasonal gatherings, festivals and farm work, but this is inference: no written record survives.',
    ],
    tryIt: { rd: 740406, label: '29 February 2028', text: 'The Gregorian leap day lands in month 16, which therefore has 24 days in that year instead of 23. Look at the month’s length.' },
    distinctive: [
      'It divides the year into 16, not 12, and its month boundaries include days that later became May Day, Lammas, Hallowmas and Candlemas.',
      'It may not have existed: it is a modern reading of the stones, and the evidence is thin.',
    ],
  },

  'lunar-tally': {
    status: 'Hypothesis: a count of days per lunation, after Alexander Marshack’s reading of marked bones about 30,000 years old.',
    sky: `${MONTH} Watching the Moon night after night you see it grow from a thin evening crescent to full, shrink to a morning crescent, and vanish for a night or two near new moon. Counting those nights is perhaps the simplest calendar there is.`,
    why: 'Marshack argued that rows of marks on palaeolithic bones such as the Blanchard plaque track the phases of the Moon over months, as the 19th-century Winnebago (Ho-Chunk) calendar stick did. If he is right, these are the oldest calendars we know. Many archaeologists remain unconvinced, since marks can be counted in many ways.',
    qa: [
      'Days (or nights) in each lunation, from one new moon to the next.',
      'Unknown for the palaeolithic. Calendrica changes the day at midnight (universal time).',
      'In Calendrica, the day of the real astronomical new moon. An actual observer would more likely start at the first visible crescent, a day or two later, or count from full moon; we cannot tell.',
      'There is no year. Calendrica numbers lunations in the modern Brown series (lunation 1 began on 17 January 1923), a convention for convenience, not Marshack’s.',
      'Nothing needs correcting: each lunation is 29 or 30 days, and the count just starts again. Fitting moons to the seasons is a later idea.',
      'Perhaps how many nights until the next full moon, for gatherings, travel or hunting; this is guesswork.',
    ],
    tryIt: { rd: 739929, label: 'new moon, 9 November 2026', text: 'Lunation 1285 begins here and runs 30 days; the next has 29. Step through and watch the moon marks fill in, phase by phase.' },
    distinctive: [
      'A calendar without names or numbers, only marks: if Marshack is right, people kept it tens of thousands of years before writing.',
    ],
  },

  balinese: {
    status: 'In use today: the Pawukon of Bali, kept alongside a lunisolar calendar and the Gregorian.',
    sky: 'Nothing in the sky: the Pawukon is purely a count of days. Bali’s other calendar, the lunisolar Śaka calendar, handles the Moon and the year (its New Year is Nyepi, the Day of Silence).',
    why: 'The Pawukon combines ten repeating weeks of 1 to 10 days. The 5-, 6- and 7-day weeks (pancawara, sadwara, saptawara) are the important ones, and together they repeat every 210 days (5 × 6 × 7). Each combination of names has a character, good or bad for certain tasks, so the calendar answers “what kind of day is this?” rather than “what date is it?”.',
    qa: [
      'Days, in ten overlapping weeks of 1 to 10 days and 30 named 7-day wuku. Everything repeats every 210 days.',
      'Calendrica counts whole days and changes at midnight; it does not model a Balinese day boundary.',
      'There are no months. The nearest thing is the wuku, 30 named weeks of 7 days.',
      'There is no year: the 210-day cycle simply repeats, and its cycles are never numbered.',
      'Nothing needs correcting, because it follows no sky cycle. The 4-, 8- and 9-day weeks don’t divide 210, so they fill out by repeating certain days at fixed points.',
      'Temple anniversaries (odalan), Galungan and Kuningan, offerings on Kajeng Keliwon (every 15 days), and good days for ceremonies such as weddings. Birthdays (otonan) come every 210 days.',
    ],
    tryIt: { rd: 739994, label: 'Galungan, 13 January 2027', text: 'Galungan falls on Wednesday (Buda) Keliwon of the wuku Dungulan. Watch the cycle names line up on the wheel; ten days later comes Kuningan.' },
    distinctive: [
      'A day can have several names at once because the calendar tracks ten overlapping cycles. Some celebrations are tied to particular combinations of those names.',
      'Every Balinese child celebrates a “birthday” every 210 days.',
    ],
  },
});

/**
 * History: when each calendar arose and what problem it solved. Kept apart
 * from `why` (the design) so each reads on its own.
 */
export const HOW_HISTORY = Object.freeze({
  gregorian: 'The problem was Easter. In 325 C.E. the Council of Nicaea tied Easter to the spring equinox, then on about 21 March. But the Julian year is 11 minutes too long, so the real equinox slipped a day earlier every 128 years; by the 1500s it came around 11 March, and Easter was drifting toward summer. Pope Gregory XIII’s reform of 1582, worked out by the astronomers Aloysius Lilius and Christopher Clavius, did two things: it deleted 10 days (Thursday 4 October 1582 was followed by Friday 15 October) and it dropped three leap days every 400 years so the drift would not return. Catholic countries switched at once; Protestant and Orthodox countries took longer: Britain and its colonies in 1752 (skipping 11 days), Russia in 1918, Greece in 1923.',
  julian: 'By 46 B.C.E. Rome’s calendar was a mess. Its year of 355 days relied on priests adding a short extra month every other year, and they often skipped or added it for political reasons (to stretch a friend’s term of office or cut an enemy’s), so the calendar had drifted about three months from the seasons. Julius Caesar, advised by the Alexandrian astronomer Sosigenes, made 46 B.C.E. 445 days long to catch up (the “year of confusion”), and from 45 B.C.E. used 365 days with a leap day every fourth year. Its one flaw, a year 11 minutes too long, is what the Gregorian reform fixed 1,600 years later.',
  iso: 'Factories, railways and companies had long planned by week number, but countries disagreed on whether weeks start on Sunday or Monday and on which week is “week 1”. The International Organization for Standardization fixed the rules in ISO 8601 (1988, building on earlier standards from the 1970s): weeks start on Monday, and week 1 is the one with the year’s first Thursday. Computers made a single rule essential.',
  babylonian: 'Mesopotamian cities each had their own month names until Babylon’s rise; under Hammurabi (about 1750 B.C.E.) and later, Babylon’s month names spread across the region. For centuries kings simply announced an extra month when the harvest was running late. From the 8th century B.C.E. Babylonian astronomers kept nightly records (the Astronomical Diaries), and from their data they found that 19 years almost exactly equal 235 lunar months; by about 499 B.C.E. leap months followed that fixed 19-year pattern. The Jewish exiles in Babylon took the month names home, and the calendar survived into the first century C.E.',
  hebrew: 'In ancient Israel a court (later the Sanhedrin in Jerusalem) declared each new month when witnesses reported the crescent, and decided each year whether to add a month, often by checking whether the barley was ripe for Passover. After the Romans destroyed the Temple (70 C.E.) and Jews scattered, messengers could no longer reach distant communities in time. Tradition says Hillel II published the fixed calculation in 359 C.E. so that every community could compute the same dates; the system was complete by about the 10th century.',
  islamic: 'Pre-Islamic Arabs used lunar months with occasional added months (nasī’), which could be manipulated to shift the sacred months when fighting was forbidden. The Qur’an (9:36–37) forbade the practice, fixing the year at twelve months. In 638 C.E. the caliph Umar, needing a date for state letters, chose the year of the Hijra (622) as year 1. The arithmetic version on this tab was used by astronomers and for tables; religious practice still often relies on sighting.',
  persian: 'In 1079 the Seljuk sultan Jalal al-Din Malikshah asked a team of astronomers, including Omar Khayyam, to fix Persia’s drifting calendar so that taxes on the harvest would be collected at the right season. Their Jalali calendar started each year at the equinox, as observed. In 1925 Iran’s parliament adopted a simplified version with fixed month lengths and Persian month names; Afghanistan uses the same structure with different names.',
  chinese: 'Chinese calendars were an affair of state: an emperor’s authority rested on predicting the heavens, and an eclipse the court astronomers failed to predict was a bad omen. Over two thousand years the calendar was reformed dozens of times. In 1645 the Qing dynasty adopted the Shixian calendar prepared with the Jesuit astronomer Johann Adam Schall von Bell, using true (not average) positions of the Sun and Moon. China adopted the Gregorian calendar for civil use in 1912, but the traditional calendar still sets the festivals.',
  tibetan: 'The Kālacakra Tantra and its astronomy came to Tibet from India in 1027, the first year of the first 60-year cycle (rabjung). Tibetan scholars later disagreed about details; the Phugpa school’s version, set out in the 15th century, became the official one and is used by most Tibetans today. A rival version, Tsurphu, is kept by some communities, so dates can differ.',
  coptic: 'Egypt’s ancient 365-day calendar wandered through the seasons. Ptolemy III tried to add a leap day in 238 B.C.E. (the Canopus Decree), but the change did not last. After Rome conquered Egypt, Augustus imposed a leap day every four years, matching the Julian calendar: this fixed Alexandrian calendar became the Coptic one. Egyptian Christians later numbered its years from 284 C.E., the accession of the emperor Diocletian, whose persecution created many martyrs.',
  ethiopic: 'The Ethiopian church inherited the Alexandrian (Coptic) calendar. Its year count differs because a 5th-century Alexandrian monk, Annianus, calculated the Incarnation about seven or eight years later than the date Western churches came to use. Ethiopia was never colonised, apart from a brief Italian occupation (1936–41), and kept its own calendar for civil life; the Ethiopian millennium was celebrated in September 2007.',
  mayan: 'The long count appears on monuments from the 1st century B.C.E. and was used through the Classic period (about 250–900 C.E.); the 260- and 365-day cycles are older and shared across Mesoamerica. Spanish conquest in the 16th century ended monument dating, and Bishop Diego de Landa burned most Maya books. Scholars in the 19th and 20th centuries decoded the count from the few surviving codices and inscriptions. The 260-day count never died: K’iche’ daykeepers in Guatemala still keep it.',
  'hindu-solar': 'Indian astronomy grew from Vedic ritual timing and was reshaped by Greek ideas in the early centuries C.E. The Sūrya Siddhānta, revised over centuries until about 1000 C.E., gave rules for the true Sun and Moon. Regional solar calendars (Tamil, Malayalam, Bengali, Odia) grew from it, each with its own rule for when a month begins. In 1957 the Indian government created a reformed national calendar, but traditional almanacs still set the festivals.',
  'hindu-lunar': 'Lunisolar reckoning is ancient in India: the Vedic texts already mention an extra 13th month. Later astronomy gave rules for true tithis and adhika months, and countless local almanacs (pañcāṅgas) were computed from them. Because the rules differ by region and school, an important festival can fall on different days in different parts of India; the 1957 calendar reform tried to standardise them, with limited success.',
  'old-hindu-solar': 'Āryabhaṭa wrote his astronomy in 499 C.E., at the age of 23. His Ārya Siddhānta used steady average motions, and from them simple arithmetic produced the calendar. It was standard for centuries before more accurate “true” methods replaced it, and Calendrical Calculations reconstructs it from the old texts.',
  'old-hindu-lunar': 'The same 5th- and 6th-century astronomy (Āryabhaṭa’s school) gave a lunisolar calendar from average motions of the Sun and Moon. Later astronomers switched to true motions to match the sky better; this older version survives in texts, and in reconstructions such as Calendrical Calculations.',
  egyptian: 'The 365-day civil calendar was established in or before the Old Kingdom: there is probable evidence of it under Shepseskaf (about 2510 B.C.E.) and certain evidence under Neferirkare (mid-25th century). It was probably first meant to track the Nile flood, which the rising of Sirius signalled. Ptolemy III tried to add a leap day in 238 B.C.E. (the Canopus Decree), but priests and people kept the old year until Augustus enforced the change after 30 B.C.E.; astronomers used the old year into the Middle Ages because the arithmetic was easy.',
  armenian: 'Armenia became Christian in about 301 C.E. Its church needed Easter tables, and the Alexandrian tables ran out after a 532-year cycle. In 552 the church started its own count, using the Egyptian 365-day year with Armenian month names. It was used in Armenian chronicles and documents for about a thousand years.',
  zoroastrian: 'Persia’s Zoroastrian calendar probably took its 365-day form under the Achaemenid kings (around the 5th century B.C.E.), modelled on Egypt’s. After the fall of the Sasanian empire, Zoroastrians kept counting years from Yazdegerd III. Those who moved to India (the Parsis) and those who stayed in Iran fell a month out of step over whether a month had been added; the Kadmi reform (1740s) and the Fasli calendar (1906, with leap days) came from those disputes.',
  pagan: 'In the 1950s Gerald Gardner, who popularised Wicca, and Ross Nichols, a Druid, combined the Celtic fire festivals with the solstices and equinoxes into an eight-festival cycle. The name “Wheel of the Year” and the names Ostara, Litha and Mabon were added by later writers (Aidan Kelly named some in 1974). The individual festivals have old roots, especially in Ireland and Scotland, but the eight-part wheel as a whole is modern.',
  megalithic: 'Stone circles and rows were built in Britain and Ireland from about 3000 to 1500 B.C.E. In the 1960s and 70s Alexander Thom, an engineering professor, surveyed hundreds of them and proposed a 16-month solar calendar, a standard “megalithic yard” and precise lunar observatories. Later statistical studies found some alignments (such as Stonehenge’s to the solstices) secure, but many of Thom’s finer claims unproven.',
  'lunar-tally': 'In the 1960s and 70s Alexander Marshack, a journalist turned archaeologist, examined marked bones and stones under the microscope. He argued that marks on objects such as the Blanchard plaque (about 30,000 years old, from France) were made at different times with different tools, like a running record of the Moon’s phases. Some archaeologists accept a calendrical reading for a few objects; others think the marks are decoration or tallies of something else.',
  balinese: 'The Pawukon probably developed in Java before reaching Bali; its 30 wuku carry the names of a legendary king’s family. Bali kept its Hindu traditions after Java became mostly Muslim in the 15th and 16th centuries, and with them this calendar. Today printed Balinese calendars show the Pawukon, the lunisolar Śaka calendar and the Gregorian side by side, and priests consult them to choose days.',
});

/**
 * The holidays this calendar's view shows, as a card: name, the next date it
 * is celebrated (a link that keeps the calendar), how the date is found, and
 * what it means to the people who keep it. `holidays`: [{ name, native, lang,
 * href, own, gregorian, rule, about }], in date order.
 */
function renderHolidayCard(section, holidays) {
  const card = section.append('div').attr('class', 'story-people how-holidays');
  card.append('p').attr('class', 'story-kicker').text('Holidays');
  card.append('h4').text('What its holidays celebrate');
  card.append('p').attr('class', 'story-where').text('The next time each holiday comes round, as this viewer computes it. Communities may keep some a day apart, by local custom, moon sighting or time zone.');
  const table = card.append('table').attr('class', 'why-table how-holiday-table');
  table.append('thead').append('tr').selectAll('th').data(['Holiday', 'Next celebrated', 'How the date is found', 'What it celebrates']).join('th').attr('scope', 'col').text((d) => d);
  const rows = table.append('tbody').selectAll('tr').data(holidays).join('tr');
  const name = rows.append('th').attr('scope', 'row').attr('data-label', 'Holiday');
  name.append('span').attr('class', 'how-hol-name').text((h) => h.name);
  name.filter((h) => h.native).append('span').attr('class', 'how-hol-native native').attr('lang', (h) => h.lang).text((h) => h.native);
  const when = rows.append('td').attr('data-label', 'Next celebrated');
  when.append('a').attr('href', (h) => h.href).text((h) => h.gregorian);
  when.filter((h) => h.own).append('span').attr('class', 'how-hol-own').text((h) => h.own);
  rows.append('td').attr('data-label', 'How the date is found').text((h) => h.rule);
  rows.append('td').attr('data-label', 'What it celebrates').text((h) => h.about);
}

/**
 * Draw the section for this calendar into `section` (a d3 selection), or hide
 * it when there is no entry. `jump`, if given, is a container under the wheel
 * (or whichever view the calendar uses) that gets a “Try it” shortcut: it
 * scrolls to the activity and moves keyboard focus there, without touching
 * the URL hash, which holds the calendar and date.
 */
export function renderHowItWorks(section, cal, jump, holidays = []) {
  const h = HOW_IT_WORKS[cal.id];
  section.attr('hidden', h ? null : true);
  section.selectAll('*').remove();
  if (jump) {
    jump.attr('hidden', h ? null : true).selectAll('*').remove();
    if (h) {
      jump.append('button').attr('type', 'button').attr('class', 'how-jump-btn')
        .attr('aria-describedby', 'how-jump-hint')
        .on('click', () => {
          const target = document.getElementById('how-try-title');
          if (!target) return;
          const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          target.focus({ preventScroll: true });
        })
        .call((btn) => { btn.append('span').attr('aria-hidden', 'true').text('▸ '); btn.append('span').text('Try it'); });
      jump.append('span').attr('class', 'how-jump-hint').attr('id', 'how-jump-hint').text(` ${h.tryIt.label}: an example to explore`);
    }
  }
  if (!h) return;
  section.attr('aria-labelledby', 'how-title');
  section.append('h3').attr('id', 'how-title').attr('tabindex', '-1').text('How this calendar works');
  section.append('p').attr('class', 'story-note').text(h.status);
  const pair = section.append('div').attr('class', 'story-pair');
  for (const [kicker, title, body, cls] of [['Astronomy', 'The sky behind it', h.sky, 'settlers'], ['Design', 'Why it works this way', h.why, 'indigenous']]) {
    const card = pair.append('div').attr('class', `story-people ${cls}`);
    card.append('p').attr('class', 'story-kicker').text(kicker);
    card.append('h4').text(title);
    card.append('p').text(body);
  }
  if (HOW_HISTORY[cal.id]) {
    section.append('h4').attr('class', 'story-sub').text('History: the problem it solved');
    section.append('p').text(HOW_HISTORY[cal.id]);
  }
  section.append('h4').attr('class', 'story-sub').text('Six questions');
  const dl = section.append('dl').attr('class', 'how-qa');
  HOW_QUESTIONS.forEach((q, i) => {
    dl.append('dt').text(q);
    dl.append('dd').text(h.qa[i]);
  });
  // The shortcut under the wheel lands here: focusable, so keyboard users arrive at the activity.
  section.append('h4').attr('class', 'story-sub').attr('id', 'how-try-title').attr('tabindex', '-1').text('Try it');
  const p = section.append('p').attr('class', 'story-today how-try');
  p.append('a').attr('href', `#cal=${cal.id}&rd=${h.tryIt.rd}`).text(`Go to ${h.tryIt.label}`);
  p.append('span').text(`. ${h.tryIt.text}`);
  section.append('h4').attr('class', 'story-sub').text('What makes it distinctive?');
  section.append('ul').attr('class', 'how-distinct').selectAll('li').data(h.distinctive).join('li').text((d) => d);
  if (holidays.length) renderHolidayCard(section, holidays);
}
