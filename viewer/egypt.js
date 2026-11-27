// Egyptian dates in hieroglyphs. Signs come from the imported image pack
// (img/egypt/, see scripts/import-hieroglyphs.js): navy ink in the light
// theme, blue in the dark. A sign missing from the pack is drawn as Unicode
// text in Noto Sans Egyptian Hieroglyphs.

let pack = {};
const base = new URL('./img/egypt/', import.meta.url);
const ready = fetch(new URL('manifest.json', base))
  .then((r) => (r.ok ? r.json() : { signs: {} }))
  .then((m) => { pack = m.signs ?? {}; })
  .catch(() => { pack = {}; });

/** Render sign groups into a selection; each group's signs are images from the pack where available. */
export async function renderHieroglyphs(selection, groups, { tooltip } = {}) {
  await ready;
  selection.selectAll('*').remove();
  for (const g of groups) {
    const span = selection.append('span').attr('class', 'hiero-sign').attr('data-sign', g.id)
      .attr('role', 'img').attr('aria-label', `${g.gloss} (${g.gardiner.join(' ')})`);
    for (const ch of g.text) {
      const entry = pack[ch];
      if (!entry) { span.append('span').attr('class', 'hiero-char').text(ch); continue; }
      for (const theme of ['light', 'dark']) {
        span.append('img').attr('class', `glyph-ink-${theme}`).attr('alt', '')
          .attr('src', new URL(entry[theme], base).href)
          .style('width', `${(entry.aspect * 1.3).toFixed(3)}em`);
      }
    }
    if (tooltip) {
      span.on('mousemove', (event) => tooltip(event, `${g.gloss} · Gardiner ${g.gardiner.join(' ')}`))
        .on('mouseleave', () => tooltip(null));
    }
  }
}

// ---------------------------------------------------------------------------
// Quadrat layout (right to left by default)

const SVG_NS = 'http://www.w3.org/2000/svg';
const GAP = 0.07; // between signs side by side within a quadrat, in ems
const VGAP = 0.13; // between stacked signs, so stacked strokes read as rows
const QUAD_GAP = 0.16; // between quadrats

const leaf = (t) => (typeof t === 'string' ? { c: t, k: 1 } : t);

/** Natural size of a quadrat tree in ems. */
function measure(t) {
  if (typeof t === 'string' || t.c) {
    const { c, k } = leaf(t);
    const e = pack[c];
    return { w: (e?.w ?? 0.9) * k, h: (e?.h ?? 0.9) * k };
  }
  const kids = (t.h ?? t.v).map(measure);
  const gaps = (t.h ? GAP : VGAP) * (kids.length - 1);
  return t.h
    ? { w: kids.reduce((s, k) => s + k.w, 0) + gaps, h: Math.max(...kids.map((k) => k.h)) }
    : { w: Math.max(...kids.map((k) => k.w)), h: kids.reduce((s, k) => s + k.h, 0) + gaps };
}

/** Signs of a tree placed in a box at (x, y) of its natural size times s. */
function place(t, x, y, s, out) {
  if (typeof t === 'string' || t.c) {
    const { c } = leaf(t);
    const m = measure(t);
    out.push({ c, x, y, w: m.w * s, h: m.h * s });
    return;
  }
  const kids = t.h ?? t.v;
  const box = measure(t);
  let cursor = t.h ? x : y;
  for (const kid of kids) {
    const m = measure(kid);
    if (t.h) { place(kid, cursor, y + ((box.h - m.h) * s) / 2, s, out); cursor += (m.w + GAP) * s; }
    else { place(kid, x + ((box.w - m.w) * s) / 2, cursor, s, out); cursor += (m.h + VGAP) * s; }
  }
}

/**
 * Draw quadrats as an SVG line in `container`: each block scaled to fit a
 * one-em square (wide blocks may run to 1.3 em), right to left with signs
 * mirrored to face the start of the line, as most inscriptions run.
 */
export async function renderQuadrats(container, quadrats, { rtl = true, size = 46, tooltip, label } = {}) {
  await ready;
  container.selectAll('*').remove();
  let x = 0;
  const laid = quadrats.map((q) => {
    const m = measure(q.tree);
    const s = Math.min(1, 1 / m.h, 1.3 / m.w);
    const signs = [];
    place(q.tree, x, (1 - m.h * s) / 2, s, signs);
    const box = { q, x, w: m.w * s, signs };
    x += m.w * s + QUAD_GAP;
    return box;
  });
  const total = x - QUAD_GAP;
  const flipX = (bx, w) => (rtl ? total - bx - w : bx);
  const svg = container.append('svg').attr('class', 'quadrats').attr('role', 'img')
    .attr('aria-label', label ?? quadrats.map((q) => q.gloss).join(' '))
    .attr('viewBox', `-0.05 -0.05 ${total + 0.1} 1.1`)
    .attr('height', size).attr('width', (size * (total + 0.1)) / 1.1);
  for (const b of laid) {
    const g = svg.append('g').attr('class', 'quadrat').attr('data-sign', b.q.id);
    g.append('rect').attr('class', 'quadrat-hit').attr('x', flipX(b.x, b.w)).attr('y', 0).attr('width', b.w).attr('height', 1);
    for (const sg of b.signs) {
      const e = pack[sg.c];
      const sx = flipX(sg.x, sg.w);
      if (!e) {
        g.append('text').attr('x', sx + sg.w / 2).attr('y', sg.y + sg.h).attr('font-size', sg.h).attr('text-anchor', 'middle')
          .attr('transform', rtl ? `translate(${2 * (sx + sg.w / 2)},0) scale(-1,1)` : null).text(sg.c);
        continue;
      }
      for (const theme of ['light', 'dark']) {
        g.append('image').attr('class', `glyph-ink-${theme}`).attr('href', new URL(e[theme], base).href)
          .attr('x', sx).attr('y', sg.y).attr('width', sg.w).attr('height', sg.h).attr('preserveAspectRatio', 'none')
          .attr('transform', rtl ? `translate(${2 * sx + sg.w},0) scale(-1,1)` : null);
      }
    }
    if (tooltip) {
      g.on('mousemove', (event) => tooltip(event, `${b.q.gloss} · Gardiner ${b.q.gardiner.join(' ')}`))
        .on('mouseleave', () => tooltip(null));
    }
  }
}
