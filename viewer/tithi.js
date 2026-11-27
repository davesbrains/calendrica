// The tithi dial for the old Hindu lunisolar calendar. One lunar month (new
// moon to new moon) is a ring of 30 tithis: the bright fortnight (śukla) from
// the new moon at the top to the full moon at the bottom, the dark fortnight
// (kṛṣṇa) back again. Each civil day is a sunrise marker outside the ring and
// takes the tithi in force at its sunrise; tithis with no sunrise are lost
// (kṣaya). A silver tick marks the saṃkrānti, where a solar month begins; a month
// without one is leap (adhika).

import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm';
import { vedicOfLunarMonth,
  oldHinduLunarMonthModel, oldHinduLunarYearMonths, HINDU_LUNAR_MONTHS, HINDU_SOLAR_MONTHS, devanagariNumeral,
} from '../src/index.js';

const R = { inner: 150, outer: 222, sunrise: 238, label: 270 };
const TAU = 2 * Math.PI;
const angleOf = (fraction) => fraction * TAU; // 0 at the top, clockwise

/**
 * A moon disc's lit part for a phase angle (0° new, 180° full): the bright
 * limb is a semicircle, the terminator a half-ellipse.
 */
export function moonPath(r, phaseDeg) {
  const p = (((phaseDeg % 360) + 360) % 360);
  const waxing = p < 180;
  const rx = r * Math.cos((p * Math.PI) / 180);
  const limb = `M 0 ${-r} A ${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}`;
  const sweep = waxing ? (rx > 0 ? 0 : 1) : (rx > 0 ? 1 : 0);
  return `${limb} A ${Math.abs(rx)} ${r} 0 0 ${sweep} 0 ${-r} Z`;
}

/** Fill for tithi n: night-navy at the new moon, silvery moonlight at the full. */
function tithiColor(n, dark) {
  const light = n <= 15 ? n / 15 : (30 - n) / 15;
  return d3.interpolateRgb(dark ? '#0f1b30' : '#1d3557', dark ? '#dce8f7' : '#e8f0fb')(light);
}

const monthLabel = (m) => `${m.leap ? 'Adhika ' : ''}${HINDU_LUNAR_MONTHS[m.month - 1].name}`;
const monthLabelNative = (m) => `${m.leap ? 'अधिक ' : ''}${HINDU_LUNAR_MONTHS[m.month - 1].native}`;

let built = false;

function build(svg) {
  svg.selectAll('*').remove();
  svg.attr('viewBox', '-320 -320 640 640');
  svg.append('g').attr('class', 'tithi-ring');
  svg.append('g').attr('class', 'tithi-labels');
  svg.append('g').attr('class', 'sunrises');
  svg.append('g').attr('class', 'sankranti');
  svg.append('g').attr('class', 'tithi-hand')
    .call((g) => {
      g.append('line').attr('x1', 0).attr('y1', -86).attr('x2', 0).attr('y2', -(R.sunrise - 6));
      g.append('circle').attr('cy', -R.sunrise).attr('r', 6);
    });
  const center = svg.append('g').attr('class', 'tithi-center');
  center.append('circle').attr('class', 'moon-dark').attr('r', 58).attr('cy', -14);
  center.append('path').attr('class', 'moon-lit').attr('transform', 'translate(0, -14)');
  center.append('text').attr('class', 'tithi-center-main').attr('y', 72);
  center.append('text').attr('class', 'tithi-center-native native').attr('lang', 'sa').attr('y', 94);
  center.append('text').attr('class', 'tithi-center-sub').attr('y', 114);
  // Fortnight captions along the outside.
  const arcText = svg.append('defs');
  arcText.append('path').attr('id', 'paksha-right').attr('d', `M 0 ${-R.label - 14} A ${R.label + 14} ${R.label + 14} 0 0 1 0 ${R.label + 14}`);
  arcText.append('path').attr('id', 'paksha-left').attr('d', `M 0 ${R.label + 14} A ${R.label + 14} ${R.label + 14} 0 0 1 0 ${-R.label - 14}`);
  for (const [id, text] of [['paksha-right', 'Śukla pakṣa · bright fortnight · waxing'], ['paksha-left', 'Kṛṣṇa pakṣa · dark fortnight · waning']]) {
    svg.append('text').attr('class', 'paksha-caption')
      .append('textPath').attr('href', `#${id}`).attr('startOffset', '50%').text(text);
  }
  built = true;
}

/**
 * Render the dial for fixed date rd. `onSelect(rd)` is called when a sunrise
 * marker is clicked. Returns facts for the side panel.
 */
export function renderTithi(svg, rd, { dark = false, onSelect, tooltip, monthModel = oldHinduLunarMonthModel } = {}) {
  if (!built) build(svg);
  const model = monthModel(rd);
  const selected = model.days.find((d) => d.rd === rd);
  const arc = d3.arc().innerRadius(R.inner).outerRadius(R.outer);
  const step = TAU / 30;

  svg.select('.tithi-ring').selectAll('path')
    .data(model.tithis, (t) => t.number)
    .join('path')
    .attr('class', (t) => `tithi${t.lost ? ' lost' : ''}${selected && t.number === selected.tithi ? ' current' : ''}`)
    .attr('d', (t) => arc({ startAngle: (t.number - 1) * step, endAngle: t.number * step }))
    .attr('fill', (t) => (t.lost ? 'url(#tithi-hatch)' : tithiColor(t.number, dark)))
    .on('mousemove', (event, t) => tooltip?.(event, `${t.paksha === 'śukla' ? 'Śukla' : 'Kṛṣṇa'} ${t.number} (tithi ${t.number}/30)${t.lost ? ' · lost: no sunrise falls in it' : ''}`))
    .on('mouseleave', () => tooltip?.(null));

  // Hatch pattern for lost tithis.
  if (svg.select('#tithi-hatch').empty()) {
    svg.select('defs').append('pattern').attr('id', 'tithi-hatch').attr('width', 6).attr('height', 6)
      .attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)')
      .call((p) => {
        p.append('rect').attr('width', 6).attr('height', 6).attr('class', 'hatch-bg');
        p.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6).attr('class', 'hatch-line');
      });
  }

  // Tithi numbers within each fortnight, Devanagari beneath.
  svg.select('.tithi-labels').selectAll('g')
    .data(model.tithis, (t) => t.number)
    .join((enter) => {
      const g = enter.append('g');
      g.append('text').attr('class', 'tithi-num');
      g.append('text').attr('class', 'tithi-num-native native').attr('lang', 'sa').attr('dy', '1.15em');
      return g;
    })
    .attr('transform', (t) => {
      const a = (t.number - 0.5) * step;
      const r = (R.inner + R.outer) / 2;
      return `translate(${Math.sin(a) * r}, ${-Math.cos(a) * r - 6})`;
    })
    .attr('class', (t) => (t.lost ? 'lost' : null))
    // Light text on the dark tithis near the new moon.
    .style('--tithi-ink', (t) => ((t.number <= 15 ? t.number / 15 : (30 - t.number) / 15) < 0.45 && !t.lost ? '#eef4fc' : null))
    .call((g) => {
      g.select('.tithi-num').text((t) => (t.lost ? '✕' : t.number));
      g.select('.tithi-num-native').text((t) => (t.lost ? 'क्षय' : devanagariNumeral(t.number)));
    });

  // Sunrises: one per civil day, labelled with the tithi it takes.
  svg.select('.sunrises').selectAll('g')
    .data(model.days, (d) => d.rd)
    .join((enter) => {
      const g = enter.append('g').attr('class', 'sunrise');
      g.append('circle').attr('r', 7);
      g.append('text').attr('dy', '0.35em');
      return g;
    })
    .classed('current', (d) => d.rd === rd)
    .attr('transform', (d) => {
      const a = angleOf(d.fraction);
      return `translate(${Math.sin(a) * R.sunrise}, ${-Math.cos(a) * R.sunrise})`;
    })
    .call((g) => g.select('text').text((d) => (d.tithi > 15 ? d.tithi - 15 : d.tithi)))
    .on('click', (_, d) => onSelect?.(d.rd))
    .on('mousemove', (event, d) => tooltip?.(event, `Sunrise of R.D. ${d.rd.toLocaleString('en-US')} · day takes tithi ${d.tithi} (${d.tithi > 15 ? 'Kṛṣṇa' : 'Śukla'} ${d.tithi > 15 ? d.tithi - 15 : d.tithi})`))
    .on('mouseleave', () => tooltip?.(null));

  // Saṃkrānti: the solar month boundary, if any.
  const s = model.sankranti;
  svg.select('.sankranti').selectAll('g')
    .data(s ? [s] : [])
    .join((enter) => {
      const g = enter.append('g');
      g.append('line').attr('x1', 0).attr('x2', 0).attr('y1', -R.inner + 8).attr('y2', -R.outer - 26);
      g.append('text').attr('class', 'sankranti-label').attr('y', -R.outer - 32);
      return g;
    })
    .attr('transform', (d) => `rotate(${d.fraction * 360})`)
    .call((g) => g.select('text').text((d) => `${HINDU_SOLAR_MONTHS[d.solarMonth - 1].name} begins`));

  // Hand to the selected day's sunrise.
  svg.select('.tithi-hand').transition().duration(450)
    .attr('transform', `rotate(${(selected?.fraction ?? model.selectedFraction) * 360})`);

  // Centre: the mean moon at sunrise, and the day's name.
  const phase = model.selectedFraction * 360;
  svg.select('.moon-lit').attr('d', moonPath(58, phase));
  const t = model.tithis[(selected?.tithi ?? 1) - 1];
  svg.select('.tithi-center-main').text(`${t.paksha === 'śukla' ? 'Śukla' : 'Kṛṣṇa'} ${t.number > 15 ? t.number - 15 : t.number}`);
  svg.select('.tithi-center-native').text(`${t.nativePaksha} ${devanagariNumeral(t.number > 15 ? t.number - 15 : t.number)}`);
  svg.select('.tithi-center-sub').text(`${monthLabel(model)} · ${model.leap ? 'leap: no saṃkrānti' : `${model.days.length} days`}`);

  const lost = model.tithis.filter((x) => x.lost).map((x) => x.number);
  return {
    model,
    illumination: (1 - Math.cos((phase * Math.PI) / 180)) / 2,
    lost,
    monthLabel: monthLabel(model),
    monthLabelNative: monthLabelNative(model),
  };
}

/** The strip of the lunar year's months, adhika marked; click to jump to a month. */
export function renderLunarYear(container, rd, year, onSelect, yearMonths = oldHinduLunarYearMonths) {
  const months = yearMonths(year);
  container.selectAll('button')
    .data(months, (m) => `${m.leap}-${m.month}`)
    .join('button')
    .attr('type', 'button')
    .attr('class', (m) => `lunar-month${m.leap ? ' adhika' : ''}`)
    .attr('aria-current', (m) => (rd >= m.startRd && rd < m.startRd + m.days ? 'true' : null))
    .attr('title', (m) => `${monthLabel(m)} · Vedic ${vedicOfLunarMonth(m.month).name} (${vedicOfLunarMonth(m.month).native}), ${vedicOfLunarMonth(m.month).ritu.name} · ${m.days} days`)
    .on('click', (_, m) => onSelect(m.startRd))
    .html((m) => `<span>${monthLabel(m)}</span><span class="native" lang="sa">${monthLabelNative(m)}</span><span class="vedic">${vedicOfLunarMonth(m.month).name}</span>`);
  return months;
}

export function resetTithi() {
  built = false;
}
