// “10-minute lessons”: three guided comparisons for students aged 13–16,
// each Predict → Try it → Explain, with a collapsed answer key for teachers.
// A lesson lives in the URL hash beside the calendar and date
// (#cal=…&rd=…&lesson=leap), so a teacher can share one link and the lesson
// stays open while students switch calendars and step through dates. The
// short form #lesson=leap opens the lesson at its first example.
// Every date and observation here is checked by test/lessons.test.js.

// A link to a calendar and date inside a lesson. `same` marks a same-day comparison (the R.D. is carried across tabs).
const go = (cal, rd, label, same = false) => ({ cal, rd, label, same });

export const LESSONS = Object.freeze([
  {
    id: 'leap',
    title: 'Why does one calendar add a day and another add a month?',
    short: 'Leap day or leap month?',
    calendars: ['gregorian', 'hebrew'],
    start: go('gregorian', 730179),
    predict: 'The Gregorian calendar sometimes adds one day. The Hebrew calendar sometimes adds a whole month. Before you touch anything: what do you think each one is trying to keep in step, and why might they need different-sized fixes?',
    steps: [
      { text: 'Count the days of February on the month card, then press → (next day) once. What comes after the 29th?', links: [go('gregorian', 730179, 'Example A · Gregorian: 29 February 2000')] },
      { text: 'Count the months around the year wheel, and find the two Adars. Then press » (next year) and count again. Read the caption under the wheel each time.', links: [go('hebrew', 738956, 'Example B · Hebrew: 1 Adar II 5784 (11 March 2024)')] },
    ],
    explain: 'Use one thing you saw in each calendar to explain why the Gregorian adds a day but the Hebrew adds a month. What is each adjustment keeping aligned?',
    teacher: [
      'Expected: February 2000 has 29 days, and → goes to 1 March 2000. Hebrew year 5784 shows 13 months (Adar I and Adar II) and 383 days; 5785 shows 12 months and 355 days.',
      'Rule: the Gregorian calendar follows only the Sun. Its 365-day year is about a quarter-day short of the seasons (365.2422 days), so it adds a day every four years (except century years not divisible by 400), which keeps the equinox near 20 March.',
      'The Hebrew calendar’s months follow the Moon (29.5 days), and 12 of them make about 354 days, 11 short of the solar year. Adding a single day would break the link between months and the Moon, so it adds a whole 30-day month (Adar I) in 7 years of every 19, which keeps Passover in spring.',
    ],
  },
  {
    id: 'seasons',
    title: 'Why does Ramadan move through the seasons while Passover stays in spring?',
    short: 'Ramadan and Passover',
    calendars: ['islamic', 'hebrew'],
    start: go('islamic', 730452),
    predict: 'Ramadan starts on 1 Ramadan; Passover starts on 15 Nisan. Between 2000 and 2026, which do you predict will move further through the seasons, and in which direction?',
    steps: [
      { text: 'Open each start of Ramadan and write down its Gregorian date from “This day elsewhere”. These dates come from the viewer’s arithmetic Islamic calendar; communities that sight the moon may begin a day or two apart.', links: [go('islamic', 730452, '1 Ramadan 1421 (in 2000)'), go('islamic', 735058, '1 Ramadan 1434 (in 2013)'), go('islamic', 739665, '1 Ramadan 1447 (in 2026)')] },
      { text: 'Do the same for Passover. For each year, also look at the year wheel: does it have an Adar I (a leap month)?', links: [go('hebrew', 730230, '15 Nisan 5760 (in 2000)'), go('hebrew', 734953, '15 Nisan 5773 (in 2013)'), go('hebrew', 739708, '15 Nisan 5786 (in 2026)')] },
    ],
    explain: 'Was your prediction right? Use your dates to explain why Ramadan moved but Passover did not, and say what the Hebrew leap month does.',
    teacher: [
      'Expected (Ramadan, arithmetic model): 28 November 2000 → 9 July 2013 → 18 February 2026, about 11 days earlier each year: from autumn, through summer, into winter.',
      'Expected (Passover): 20 April 2000 → 26 March 2013 → 2 April 2026, always in spring. 5760 (2000) is a leap year with Adar I, which is why that Passover fell late.',
      'Rule: the Islamic year is 12 lunar months (354 or 355 days) with no correction, on purpose, so its months cycle through the seasons in about 33 years. The Hebrew year is also lunar, but adds Adar I in 7 of every 19 years; each time Passover has slid about 11 days a year too early, the extra month pushes it back about 30 days.',
    ],
  },
  {
    id: 'names',
    title: 'Why can one day have several names?',
    short: 'One day, many names',
    calendars: ['balinese', 'gregorian'],
    start: go('balinese', 739994),
    predict: 'A Balinese day has ten names at once, one from each of ten cycles. Tomorrow, how many of them do you predict will change? And after how many days will every name be the same again?',
    steps: [
      { text: 'Read the “Ten cycles” line in the panel and the day’s events (Galungan).', links: [go('balinese', 739994, 'Balinese Pawukon: Galungan, 13 January 2027')] },
      { text: 'Press → (next day) once. Which of the ten names changed? Then open the Gregorian calendar on that same day: which parts of the Gregorian date changed?', links: [go('gregorian', 739995, 'Same day, Gregorian: 14 January 2027', true)] },
      { text: 'Back on Galungan, press » (on the Pawukon it jumps 210 days), or open the date below. Compare all ten names with Galungan’s.', links: [go('balinese', 739994, 'Back to Galungan'), go('balinese', 740204, '210 days later: 11 August 2027')] },
    ],
    explain: 'Using the names you saw, explain why someone planning a Balinese ceremony cares about names like “Buda Keliwon, Dungulan” more than a date number.',
    teacher: [
      'Expected: after one day, 8 of the 10 names change (the 1-day ekawara, Luang, and here the 2-day dwiwara, Pepet, stay); the events read “Galungan days”. In the Gregorian date only the weekday and day number change (Wednesday 13 → Thursday 14 January).',
      'After 210 days every one of the ten names matches Galungan again, and it is Galungan again, on 11 August 2027: a different Gregorian date but the same weekday, because 210 days is exactly 30 weeks.',
      'Rule: the Pawukon runs ten cycles side by side; the 5-, 6- and 7-day cycles repeat together every 5 × 6 × 7 = 210 days, and the cycles are never numbered. Observances are combinations of names: Galungan is Buda (Wednesday) Keliwon in the wuku Dungulan, and Kajeng-Keliwon comes every 15 days. So the names tell a planner what kind of day it is and which ceremonies fall on it.',
    ],
  },
].map(Object.freeze));

export const lessonById = (id) => LESSONS.find((l) => l.id === id) ?? null;

// Whether the reader opened the list of lessons (it also shows while a lesson is open).
let listOpen = false;
let currentLesson = null;
let currentOpts = null;
function syncList(entry, lessonOpen) {
  const open = listOpen || lessonOpen;
  entry.select('#lessons-toggle').attr('aria-expanded', String(open));
  entry.select('#lessons-list').attr('hidden', open ? null : true);
  entry.select('.lessons-caret').text(open ? ' ▾' : ' ▸');
}

/** The hash for a lesson link: calendar, date and lesson together. */
export const lessonHash = (lessonId, link) => `#cal=${link.cal}&rd=${link.rd}&lesson=${lessonId}`;

/**
 * Draw the entry bar (all lessons) and, when a lesson is open, its panel.
 * `opts.calName(id)` gives a calendar's display name, `opts.onClose()` closes
 * the lesson, and `opts.onBackground(calId)` opens that calendar's “How this
 * calendar works” section.
 */
export function renderLessons(entry, panel, back, lessonId, earth, opts) {
  entry.attr('hidden', earth ? null : true);
  const lesson = earth ? lessonById(lessonId) : null;
  // Entry: a single “10-minute lessons” tab; the lessons are listed only once it is clicked (or a lesson is open).
  if (entry.select('ul').empty()) {
    entry.append('button').attr('type', 'button').attr('class', 'lessons-toggle').attr('id', 'lessons-toggle')
      .attr('aria-expanded', 'false').attr('aria-controls', 'lessons-list')
      .on('click', function toggle() {
        // A second click hides the lessons again, closing any open lesson (calendar and date stay as they are).
        const expanded = this.getAttribute('aria-expanded') === 'true';
        listOpen = !expanded;
        if (expanded && lessonById(currentLesson)) currentOpts.onClose();
        else syncList(entry, Boolean(lessonById(currentLesson)));
      })
      .call((b) => { b.append('span').attr('class', 'lessons-label').text('10-minute lessons'); b.append('span').attr('class', 'lessons-caret').attr('aria-hidden', 'true'); });
    const ul = entry.append('ul').attr('id', 'lessons-list').attr('aria-labelledby', 'lessons-toggle');
    ul.selectAll('li').data(LESSONS).join('li').append('a').attr('href', (l) => `#lesson=${l.id}`).text((l, i) => `${i + 1}. ${l.short}`);
  }
  currentLesson = lesson?.id ?? null;
  currentOpts = opts;
  syncList(entry, Boolean(lesson));
  entry.selectAll('li a').attr('aria-current', (l) => (lesson && l.id === lesson.id ? 'true' : null));
  back.attr('hidden', lesson ? null : true);
  panel.attr('hidden', lesson ? null : true);
  if (!lesson) { panel.selectAll('*').remove(); panel.attr('data-lesson', null); return; }
  if (panel.attr('data-lesson') === lesson.id) return; // already drawn; keep any open teacher notes
  panel.attr('data-lesson', lesson.id).selectAll('*').remove();
  const n = LESSONS.indexOf(lesson) + 1;
  const head = panel.append('div').attr('class', 'lesson-head');
  head.append('p').attr('class', 'story-kicker').text(`Lesson ${n} of ${LESSONS.length} · about 10 minutes`);
  head.append('h2').attr('id', 'lesson-title').attr('tabindex', '-1').text(lesson.title);
  const tools = head.append('p').attr('class', 'lesson-tools');
  tools.append('span').text('Link to share: ');
  tools.append('a').attr('href', `#lesson=${lesson.id}`).text(`${location.origin}${location.pathname}#lesson=${lesson.id}`);
  tools.append('button').attr('type', 'button').attr('class', 'lesson-close').text('Close lesson').on('click', () => { listOpen = false; opts.onClose(); });

  panel.append('h3').text('Predict');
  panel.append('p').text(lesson.predict);
  panel.append('h3').text('Try it');
  const ol = panel.append('ol').attr('class', 'lesson-steps');
  for (const step of lesson.steps) {
    const li = ol.append('li');
    const links = li.append('p').attr('class', 'lesson-links');
    for (const link of step.links) links.append('a').attr('href', lessonHash(lesson.id, link)).attr('class', link.same ? 'same-day' : null).text(link.label);
    li.append('p').text(step.text);
  }
  panel.append('h3').text('Explain');
  panel.append('p').text(lesson.explain);
  const bg = panel.append('p').attr('class', 'lesson-bg');
  bg.append('span').text('Background: ');
  lesson.calendars.forEach((id, i) => {
    if (i) bg.append('span').text(' · ');
    bg.append('button').attr('type', 'button').attr('class', 'link-button').text(`How the ${opts.calName(id)} calendar works`).on('click', () => opts.onBackground(id));
  });
  const notes = panel.append('details').attr('class', 'lesson-notes');
  notes.append('summary').text('Teacher notes (answer key)');
  for (const t of lesson.teacher) notes.append('p').text(t);
  const next = LESSONS[n % LESSONS.length];
  panel.append('p').attr('class', 'lesson-next').append('a').attr('href', `#lesson=${next.id}`).text(`Next lesson: ${next.short} ›`);
}
