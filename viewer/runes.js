// Norse runes for the Pagan calendar, drawn from the imported glyph images
// (img/runes/, see scripts/import-runes.js). Spaces between words are drawn as
// the runic word divider, a raised dot.

let runes = {};
const base = new URL('./img/runes/', import.meta.url);
export const runesReady = fetch(new URL('manifest.json', base))
  .then((r) => (r.ok ? r.json() : { runes: {} }))
  .then((m) => { runes = m.runes ?? {}; })
  .catch(() => {});

function layout(text, h) {
  const items = [];
  let x = 0;
  const gap = h * 0.08;
  for (const ch of String(text)) {
    const r = runes[ch];
    if (r) { const w = r.aspect * h; items.push({ ch, x, w, file: r.file, name: r.name }); x += w + gap; } else if (ch === ' ') { items.push({ sep: true, x, w: h * 0.3 }); x += h * 0.3 + gap; }
  }
  return { width: Math.max(0, x - gap), items };
}

/** SVG: runes in a group at (x, y = top), anchored start/middle/end. */
export function runeText(parent, text, { h = 14, x = 0, y = 0, anchor = 'middle' } = {}) {
  const { width, items } = layout(text, h);
  const dx = anchor === 'middle' ? -width / 2 : anchor === 'end' ? -width : 0;
  const g = parent.append('g').attr('class', 'rune-text').attr('transform', `translate(${x + dx},${y})`).attr('aria-label', text);
  for (const it of items) {
    if (it.sep) { g.append('circle').attr('class', 'rune-dot').attr('cx', it.x + it.w / 2).attr('cy', h * 0.42).attr('r', h * 0.07); continue; }
    for (const ink of ['light', 'dark']) {
      g.append('image').attr('class', `glyph-ink-${ink}`).attr('href', new URL(`${ink}/${it.file}`, base).href)
        .attr('x', it.x).attr('width', it.w).attr('height', h).attr('preserveAspectRatio', 'none');
    }
  }
  return g;
}

/** HTML: replace an element's content with a line of runes h pixels high. */
export function runeLine(selection, text, h = 24) {
  const { width } = layout(text, h);
  selection.selectAll('*').remove();
  selection.text('');
  const svg = selection.append('svg').attr('class', 'rune-line').attr('width', width + 2).attr('height', h + 2)
    .attr('viewBox', `-1 -1 ${width + 2} ${h + 2}`).attr('role', 'img').attr('aria-label', text);
  runeText(svg, text, { h, anchor: 'start' });
  return svg;
}
