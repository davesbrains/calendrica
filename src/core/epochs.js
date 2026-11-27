// Table 1.2, "Epochs for various calendars" (Calendrical Calculations p. 15).
// R.D. values are as printed. Calendar modules define their own epoch
// constants from their chapter's formula and are tested against this table.
//
// Every equivalent is checked in test/epochs.test.js. One is misprinted: the
// Tibetan Julian equivalent should read 128 B.C.E., not 127 B.C.E. (Gregorian
// year −127 is 128 B.C.E.). The string below is kept as printed.

export const EPOCHS = Object.freeze({
  jd: { rd: -1721424.5, gregorian: 'Noon, November 24, −4713', julian: 'Noon, January 1, 4713 B.C.E.' },
  hebrew: { rd: -1373427, gregorian: 'September 7, −3760', julian: 'October 7, 3761 B.C.E.' },
  mayan: { rd: -1137142, gregorian: 'August 11, −3113', julian: 'September 6, 3114 B.C.E.' },
  hinduKaliYuga: { rd: -1132959, gregorian: 'January 23, −3101', julian: 'February 18, 3102 B.C.E.' },
  chinese: { rd: -963099, gregorian: 'February 15, −2636', julian: 'March 8, 2637 B.C.E.' },
  egyptian: { rd: -272787, gregorian: 'February 18, −746', julian: 'February 26, 747 B.C.E.' },
  tibetan: { rd: -46410, gregorian: 'December 7, −127', julian: 'December 10, 127 B.C.E.' },
  julian: { rd: -1, gregorian: 'December 30, 0', julian: 'January 1, 1 C.E.' },
  gregorian: { rd: 1, gregorian: 'January 1, 1', julian: 'January 3, 1 C.E.' },
  iso: { rd: 1, gregorian: 'January 1, 1', julian: 'January 3, 1 C.E.' },
  ethiopic: { rd: 2796, gregorian: 'August 27, 8', julian: 'August 29, 8 C.E.' },
  coptic: { rd: 103605, gregorian: 'August 29, 284', julian: 'August 29, 284 C.E.' },
  armenian: { rd: 201443, gregorian: 'July 13, 552', julian: 'July 11, 552 C.E.' },
  persian: { rd: 226896, gregorian: 'March 22, 622', julian: 'March 19, 622 C.E.' },
  islamic: { rd: 227015, gregorian: 'July 19, 622', julian: 'July 16, 622 C.E.' },
  zoroastrian: { rd: 230638, gregorian: 'June 19, 632', julian: 'June 16, 632 C.E.' },
  frenchRevolutionary: { rd: 654415, gregorian: 'September 22, 1792', julian: 'September 11, 1792 C.E.' },
  bahai: { rd: 673222, gregorian: 'March 21, 1844', julian: 'March 9, 1844 C.E.' },
  mjd: { rd: 678576, gregorian: 'November 17, 1858', julian: 'November 5, 1858 C.E.' },
});
