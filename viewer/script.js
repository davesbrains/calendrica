// Aurebesh and Mandalorian lettering for the planetary calendars, drawn from
// the imported glyph images (img/scripts/, see scripts/import-scripts.js).
// English text is spelled letter by letter, as these alphabets are used; the
// separators (· : – and spaces) are drawn as shapes so they read the same in
// both scripts. Lettering styles vary width, weight and spacing per planet,
// keeping each glyph's silhouette (markdowns/Planetary_Calendars_Transcription.md, shared rules).

import { nativeReady, nativeRuns, inkFit } from './native-script.js';

let manifest = { height: 160, scripts: {} };
const base = new URL('./img/scripts/', import.meta.url);
export const scriptsReady = Promise.all([fetch(new URL('manifest.json', base))
  .then((r) => (r.ok ? r.json() : manifest))
  .then((m) => { manifest = m; })
  .catch(() => {}), nativeReady, document.fonts?.ready]);

/** Append runs of native-script text (each in its own face) to a <text> or <textPath>. */
function appendRuns(el, runs, h) {
  for (const r of runs) el.append('tspan').attr('class', 'native-run').attr('font-size', inkFit(r.family, h).size).style('font-family', `"${r.family}", sans-serif`).text(r.text);
  return el;
}
const NATIVE_H = 0.9; // ink height, as a share of the label height

const WIDTH = { narrow: 0.78, compact: 0.9, regular: 1, broad: 1.18, wide: 1.32 };
/** Mandalorian letters are tall and fine-stroked: draw them larger and wider (and thickened in CSS). */
const SCRIPT_SCALE = { mandalorian: { h: 1.2, w: 1.15 }, aurebesh: { h: 1, w: 1 } };
const scaled = (script, h) => h * (SCRIPT_SCALE[script]?.h ?? 1);
const SPACING = { tight: 0.07, even: 0.14, generous: 0.26, wide: 0.32, archival: 0.3 };

/**
 * Lay out `text` in `script` at glyph height h: returns { width, items },
 * items being glyphs { ch, x, w, file } and separators { sep, x, w }.
 */
export function layoutScript(text, script, h, style = {}) {
  const glyphs = manifest.scripts[script] ?? {};
  const wf = (WIDTH[style.width] ?? 1) * (SCRIPT_SCALE[script]?.w ?? 1);
  const gap = (SPACING[style.spacing] ?? 0.14) * h;
  const items = [];
  let x = 0;
  for (const raw of String(text).toUpperCase()) {
    const g = glyphs[raw];
    if (g) {
      const w = g.aspect * h * wf;
      items.push({ ch: raw, x, w, file: g.file });
      x += w + gap;
    } else if (raw === ' ') {
      x += h * 0.45;
    } else if (raw === '·' || raw === '.' || raw === ':' || raw === '-' || raw === '–' || raw === '/') {
      const w = raw === '-' || raw === '–' || raw === '/' ? h * 0.5 : h * 0.32;
      items.push({ sep: raw, x, w });
      x += w + gap;
    }
  }
  return { width: Math.max(0, x - gap), items };
}

const inkHref = (script, file, ink) => new URL(`${ink}/${script}/${file}`, base).href;

/** English for a label: given, or the label itself in title case when it has letters (digits read the same). */
const englishOf = (text, en) => {
  if (en === false) return null;
  if (typeof en === 'string') return en;
  if (!/[A-Za-z]/.test(text)) return null;
  return String(text).toLowerCase().replace(/(^|[\s·])([a-z])/g, (m, p, c) => p + c.toUpperCase());
};
const enSize = (h) => Math.max(8.5, Math.min(13, h * 0.55));
let arcId = 0;

// 'latin': the English edition. The same layouts, in plain lettering: labels
// in title case (or their given English), sized so capitals match the glyph
// height; no caption beneath, since the label is already English.
export const LATIN = 'latin';
const latinOf = (text, en) => (typeof en === 'string' ? en : en === false ? String(text) : englishOf(text) ?? String(text));
const latinSize = (h) => h * 1.3;

function drawSeparator(g, it, h, ink) {
  const cls = `script-sep ink-${ink}`;
  const cx = it.x + it.w / 2;
  if (it.sep === '·' || it.sep === '.') g.append('circle').attr('class', cls).attr('cx', cx).attr('cy', it.sep === '.' ? h * 0.9 : h / 2).attr('r', h * 0.085);
  else if (it.sep === ':') {
    g.append('circle').attr('class', cls).attr('cx', cx).attr('cy', h * 0.3).attr('r', h * 0.075);
    g.append('circle').attr('class', cls).attr('cx', cx).attr('cy', h * 0.7).attr('r', h * 0.075);
  } else g.append('rect').attr('class', cls).attr('x', it.x).attr('y', h * 0.46).attr('width', it.w).attr('height', h * 0.08);
}

/**
 * Draw text in an SVG group at (x, y) (y = top of the glyphs), anchored
 * 'start' | 'middle' | 'end'. `ink`: 'auto' (navy in light, blue in dark) or
 * 'white'. Returns the group.
 */
export function scriptText(parent, text, { script, h: h0 = 20, x = 0, y = 0, anchor = 'middle', style = {}, ink = 'auto', title, en } = {}) {
  if (script === LATIN) {
    return parent.append('text').attr('class', `script-latin weight-${h0 >= 18 ? style.weight ?? 'regular' : 'regular'}${ink === 'white' ? ' on-color' : ''}`)
      .attr('x', x).attr('y', y + h0 * 0.95).attr('text-anchor', anchor).attr('font-size', latinSize(h0)).text(latinOf(text, en));
  }
  const runs = nativeRuns(text);
  if (runs) {
    const hn = h0 * NATIVE_H;
    const t = parent.append('text').attr('class', `script-native${ink === 'white' ? ' on-color' : ''}`)
      .attr('x', x).attr('y', y + inkFit(runs[0].family, hn).baseline).attr('text-anchor', anchor).attr('aria-label', title ?? englishOf(text, en) ?? text);
    appendRuns(t, runs, hn);
    const english = englishOf(text, en);
    if (english) {
      const fs = enSize(h0);
      parent.append('text').attr('class', `script-en${ink === 'white' ? ' on-color' : ''}`).attr('x', x).attr('y', y + h0 * 1.2 + fs + 2)
        .attr('text-anchor', anchor).attr('font-size', fs).text(english);
    }
    return t;
  }
  const h = scaled(script, h0);
  const { width, items } = layoutScript(text, script, h, style);
  const dx = anchor === 'middle' ? -width / 2 : anchor === 'end' ? -width : 0;
  // Weight changes apply only to larger lettering; at small sizes they would fill the counters.
  const weight = h >= 18 ? style.weight ?? 'regular' : 'regular';
  const g = parent.append('g').attr('class', `script-text script-${script} weight-${weight}`)
    .attr('transform', `translate(${x + dx},${y})`).attr('role', 'img').attr('aria-label', title ?? text);
  for (const it of items) {
    if (it.sep) { drawSeparator(g, it, h, ink); continue; }
    const inks = ink === 'auto' ? ['light', 'dark'] : [ink];
    for (const k of inks) {
      g.append('image').attr('class', ink === 'auto' ? `glyph-ink-${k}` : null).attr('href', inkHref(script, it.file, k))
        .attr('x', it.x).attr('y', 0).attr('width', it.w).attr('height', h).attr('preserveAspectRatio', 'none');
    }
  }
  // The English, beneath, as on the other calendars.
  const english = englishOf(text, en);
  if (english) {
    const fs = enSize(h);
    parent.append('text').attr('class', `script-en${ink === 'white' ? ' on-color' : ''}`)
      .attr('x', anchor === 'middle' ? x : anchor === 'end' ? x : x).attr('y', y + h + fs + 2)
      .attr('text-anchor', anchor).attr('font-size', fs).text(english);
  }
  return g;
}

/**
 * Draw text along a circular arc of radius r centred on the SVG origin,
 * centred at angle `at` (degrees clockwise from 12 o'clock). Glyphs stand
 * upright toward the outside; on the lower half the text runs the other way so
 * it stays readable.
 */
export function scriptOnArc(parent, text, { script, h: h0 = 14, r, at, style = {}, ink = 'auto', en } = {}) {
  if (script === LATIN) {
    const lower = Math.cos((at * Math.PI) / 180) < -0.2;
    const re = lower ? r + h0 * 0.05 : r - h0 * 0.05;
    const a0 = ((at - 80) * Math.PI) / 180;
    const a1 = ((at + 80) * Math.PI) / 180;
    const p = (a) => [Math.sin(a) * re, -Math.cos(a) * re];
    const id = `script-arc-${(arcId += 1)}`;
    const d = lower ? `M${p(a1).join(',')} A${re},${re} 0 0 0 ${p(a0).join(',')}` : `M${p(a0).join(',')} A${re},${re} 0 0 1 ${p(a1).join(',')}`;
    const g = parent.append('g').attr('class', 'script-arc script-latin-arc');
    g.append('path').attr('id', id).attr('d', d).attr('fill', 'none');
    g.append('text').attr('class', `script-latin${ink === 'white' ? ' on-color' : ''}`).attr('font-size', latinSize(h0))
      .attr('dominant-baseline', lower ? 'hanging' : 'auto')
      .append('textPath').attr('href', `#${id}`).attr('startOffset', '50%').attr('text-anchor', 'middle').text(latinOf(text, en));
    return g;
  }
  const runs = nativeRuns(text);
  if (runs) {
    const lower = Math.cos((at * Math.PI) / 180) < -0.2;
    const arcPath = (re, spread) => {
      const a0 = ((at - spread) * Math.PI) / 180;
      const a1 = ((at + spread) * Math.PI) / 180;
      const p = (a) => [Math.sin(a) * re, -Math.cos(a) * re];
      return lower ? `M${p(a1).join(',')} A${re},${re} 0 0 0 ${p(a0).join(',')}` : `M${p(a0).join(',')} A${re},${re} 0 0 1 ${p(a1).join(',')}`;
    };
    const g = parent.append('g').attr('class', 'script-arc script-native-arc').attr('aria-label', englishOf(text, en) ?? text);
    const re = lower ? r + h0 * 0.05 : r - h0 * 0.05;
    const id = `script-arc-${(arcId += 1)}`;
    g.append('path').attr('id', id).attr('d', arcPath(re, 80)).attr('fill', 'none');
    const hn = h0 * NATIVE_H;
    appendRuns(g.append('text').attr('class', `script-native${ink === 'white' ? ' on-color' : ''}`)
      .attr('dominant-baseline', lower ? 'hanging' : 'auto')
      .append('textPath').attr('href', `#${id}`).attr('startOffset', '50%').attr('text-anchor', 'middle'), runs, hn);
    const english = englishOf(text, en);
    if (english) {
      const fs = enSize(h0);
      const re2 = lower ? r + h0 * 1.35 + fs * 0.15 : r - h0 * 1.35 - fs * 0.25;
      const id2 = `script-arc-${(arcId += 1)}`;
      g.append('path').attr('id', id2).attr('d', arcPath(re2, 70)).attr('fill', 'none');
      g.append('text').attr('class', `script-en${ink === 'white' ? ' on-color' : ''}`).attr('font-size', fs)
        .attr('dominant-baseline', lower ? 'hanging' : 'auto')
        .append('textPath').attr('href', `#${id2}`).attr('startOffset', '50%').attr('text-anchor', 'middle').text(english);
    }
    return g;
  }
  const h = scaled(script, h0);
  const { width, items } = layoutScript(text, script, h, style);
  const lower = Math.cos((at * Math.PI) / 180) < -0.2;
  const span = (width / r) * (180 / Math.PI);
  const g = parent.append('g').attr('class', `script-arc script-${script} weight-${style.weight ?? 'regular'}`).attr('aria-label', text);
  for (const it of items) {
    const offset = ((it.x + it.w / 2) / width - 0.5) * span;
    const angle = lower ? at - offset : at + offset;
    const rad = (angle * Math.PI) / 180;
    const rr = lower ? r + h / 2 : r - h / 2;
    const cx = Math.sin(rad) * rr;
    const cy = -Math.cos(rad) * rr;
    const rot = lower ? angle + 180 : angle;
    const gi = g.append('g').attr('transform', `translate(${cx},${cy}) rotate(${rot}) translate(${-it.w / 2},${-h / 2})`);
    if (it.sep) { drawSeparator(gi, { ...it, x: 0 }, h, ink); continue; }
    const inks = ink === 'auto' ? ['light', 'dark'] : [ink];
    for (const k of inks) {
      gi.append('image').attr('class', ink === 'auto' ? `glyph-ink-${k}` : null).attr('href', inkHref(script, it.file, k))
        .attr('width', it.w).attr('height', h).attr('preserveAspectRatio', 'none');
    }
  }
  // The English on a parallel arc beneath the lettering as it reads: toward the centre on the upper half, outward on the lower (where the lettering is turned).
  const english = englishOf(text, en);
  if (english) {
    const fs = enSize(h);
    const re = lower ? r + h + fs * 0.15 : r - h - fs * 0.85;
    const a0 = ((at - 70) * Math.PI) / 180;
    const a1 = ((at + 70) * Math.PI) / 180;
    const p = (a) => [Math.sin(a) * re, -Math.cos(a) * re];
    const id = `script-arc-${(arcId += 1)}`;
    const d = lower ? `M${p(a1).join(',')} A${re},${re} 0 0 0 ${p(a0).join(',')}` : `M${p(a0).join(',')} A${re},${re} 0 0 1 ${p(a1).join(',')}`;
    g.append('path').attr('id', id).attr('d', d).attr('fill', 'none');
    g.append('text').attr('class', `script-en${ink === 'white' ? ' on-color' : ''}`).attr('font-size', fs)
      .attr('dominant-baseline', lower ? 'hanging' : 'auto')
      .append('textPath').attr('href', `#${id}`).attr('startOffset', '50%').attr('text-anchor', 'middle').text(english);
  }
  return g;
}

/** HTML: a line of script inside an element (for the side panel). */
export function scriptLine(selection, text, { script, h: h0 = 26, style = {} } = {}) {
  if (script === LATIN) {
    selection.selectAll('*').remove();
    return selection.append('span').attr('class', 'script-line-latin').text(text);
  }
  const runs = nativeRuns(text);
  if (runs) {
    selection.selectAll('*').remove();
    const line = selection.append('span').attr('class', 'script-line-native');
    for (const r of runs) line.append('span').style('font-family', `"${r.family}", sans-serif`).style('font-size', `${inkFit(r.family, h0 * 0.8).size}px`).text(r.text);
    return line;
  }
  const h = scaled(script, h0);
  const { width } = layoutScript(text, script, h, style);
  selection.selectAll('*').remove();
  const svg = selection.append('svg').attr('class', 'script-line').attr('width', width + 4).attr('height', h + 4)
    .attr('viewBox', `-2 -2 ${width + 4} ${h + 4}`);
  scriptText(svg, text, { script, h: h0, anchor: 'start', style, en: false });
  return svg;
}
