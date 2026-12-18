// Draws the board as SVG and turns finger taps and drags into actions.

import { RUG_COLORS, INK } from './art.js';
import { CAT, MARK, conflicts, autoDots } from '../engine/engine.js';

const U = 100; // one cell in SVG units

/**
 * Draw `state` into `svg`.
 * opts: { autoDots, patterns, preview: { cells: Set, to: 'mark'|'empty' } | null, flash: cell | null }
 */
export function drawBoard(svg, state, opts = {}) {
  const { size, rugs } = state;
  const W = size * U;
  const pad = 6;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + pad * 2} ${W + pad * 2}`);
  const cells = state.cells.slice();
  if (opts.preview) for (const c of opts.preview.cells) if (cells[c] !== CAT) cells[c] = opts.preview.to === 'mark' ? MARK : 0;
  const view = { ...state, cells };
  const bad = new Set(conflicts(view));
  const dots = opts.autoDots ? new Set(autoDots(view)) : new Set();
  let html = '';
  for (let c = 0; c < size * size; c++) {
    const x = (c % size) * U;
    const y = Math.floor(c / size) * U;
    const rug = rugs[c];
    html += `<rect class="cell" data-cell="${c}" data-rug="${rug}" data-state="${cells[c] === CAT ? 'cat' : cells[c] === MARK ? 'mark' : 'empty'}" x="${x}" y="${y}" width="${U}" height="${U}" fill="${RUG_COLORS[rug % RUG_COLORS.length]}"/>`;
    if (opts.patterns) html += `<rect class="pattern" x="${x}" y="${y}" width="${U}" height="${U}" fill="url(#pat-${rug % 10})" pointer-events="none"/>`;
  }
  // Thin lines between cells of one rug, thick lines between rugs (R14).
  let thin = '';
  let thick = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const i = r * size + c;
      if (c < size - 1) {
        const seg = `M${(c + 1) * U} ${r * U} V${(r + 1) * U}`;
        if (rugs[i] !== rugs[i + 1]) thick += seg;
        else thin += seg;
      }
      if (r < size - 1) {
        const seg = `M${c * U} ${(r + 1) * U} H${(c + 1) * U}`;
        if (rugs[i] !== rugs[i + size]) thick += seg;
        else thin += seg;
      }
    }
  }
  html += `<path d="${thin}" stroke="rgba(255,255,255,0.7)" stroke-width="3" pointer-events="none"/>`;
  html += `<path d="${thick}" stroke="${INK}" stroke-width="7" stroke-linecap="square" pointer-events="none"/>`;
  html += `<rect x="0" y="0" width="${W}" height="${W}" rx="6" fill="none" stroke="${INK}" stroke-width="9" pointer-events="none"/>`;
  // Marks, dots and cats.
  for (let c = 0; c < size * size; c++) {
    const cx = (c % size) * U + U / 2;
    const cy = Math.floor(c / size) * U + U / 2;
    if (cells[c] === MARK) {
      html += `<path class="mark" d="M${cx - 18} ${cy - 18} L${cx + 18} ${cy + 18} M${cx + 18} ${cy - 18} L${cx - 18} ${cy + 18}" stroke="${INK}" stroke-width="9" stroke-linecap="round" opacity="0.7" pointer-events="none"/>`;
    } else if (cells[c] === CAT) {
      if (bad.has(c)) html += `<circle class="conflict" cx="${cx}" cy="${cy}" r="44" fill="rgba(229,57,53,0.35)" stroke="#D32F2F" stroke-width="7" pointer-events="none"/>`;
      html += `<use class="cat" href="#cat" x="${cx - 42}" y="${cy - 42}" width="84" height="84" pointer-events="none"/>`;
    } else if (dots.has(c)) {
      html += `<circle class="dot" cx="${cx}" cy="${cy}" r="7" fill="${INK}" opacity="0.45" pointer-events="none"/>`;
    }
  }
  if (opts.flash != null) {
    const x = (opts.flash % size) * U;
    const y = Math.floor(opts.flash / size) * U;
    html += `<rect class="flash" x="${x + 5}" y="${y + 5}" width="${U - 10}" height="${U - 10}" rx="14" fill="none" stroke="#FFFFFF" stroke-width="10" pointer-events="none"/>`;
  }
  svg.innerHTML = html;
}

/**
 * Listen for taps and drags on the board.
 * handlers: { getState(), onTap(cell), onPaint(cells, to), onPreview(preview|null) }
 */
export function attachInput(svg, handlers) {
  let drag = null;
  function cellAt(ev) {
    const state = handlers.getState();
    if (!state) return null;
    const box = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const x = ((ev.clientX - box.left) / box.width) * vb.width + vb.x;
    const y = ((ev.clientY - box.top) / box.height) * vb.height + vb.y;
    const c = Math.floor(x / U);
    const r = Math.floor(y / U);
    if (c < 0 || r < 0 || c >= state.size || r >= state.size) return null;
    return r * state.size + c;
  }
  svg.addEventListener('pointerdown', (ev) => {
    const state = handlers.getState();
    const cell = cellAt(ev);
    if (cell == null || !state || state.won) return;
    ev.preventDefault();
    svg.setPointerCapture?.(ev.pointerId);
    // R5: a drag from a marked cell clears marks; from anywhere else it marks.
    drag = { id: ev.pointerId, start: cell, cells: [cell], moved: false, to: state.cells[cell] === MARK ? 'empty' : 'mark' };
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const cell = cellAt(ev);
    const last = drag.cells[drag.cells.length - 1];
    if (cell == null || cell === last) return;
    // A fast swipe can jump over cells; fill in every cell on the way (R5).
    const size = handlers.getState().size;
    for (const c of cellsBetween(size, last, cell)) if (!drag.cells.includes(c)) drag.cells.push(c);
    if (drag.cells.length < 2) return;
    drag.moved = true;
    handlers.onPreview({ cells: new Set(drag.cells), to: drag.to });
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    handlers.onPreview(null);
    if (ev.type === 'pointercancel') return;
    if (!d.moved) handlers.onTap(d.start);
    else handlers.onPaint(d.cells, d.to);
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}

/** Cells on a straight line from a (not included) to b (included). */
export function cellsBetween(size, a, b) {
  const [r0, c0] = [Math.floor(a / size), a % size];
  const [r1, c1] = [Math.floor(b / size), b % size];
  const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  const out = [];
  for (let i = 1; i <= steps; i++) {
    const r = Math.round(r0 + ((r1 - r0) * i) / steps);
    const c = Math.round(c0 + ((c1 - c0) * i) / steps);
    const cell = r * size + c;
    if (out[out.length - 1] !== cell) out.push(cell);
  }
  return out;
}
