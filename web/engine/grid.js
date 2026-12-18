// Grid helpers: cells are numbered row by row, cell = row * size + col.

export const rowOf = (size, cell) => Math.floor(cell / size);
export const colOf = (size, cell) => cell % size;

/** Cells touching `cell` (8 directions, or 4 if diagonals don't count). */
export function neighbors(size, cell, diagonal = true) {
  const r = rowOf(size, cell);
  const c = colOf(size, cell);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      if (!diagonal && dr && dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) out.push(rr * size + cc);
    }
  }
  return out;
}

/** Rows, columns and rugs as lists of cells. `rugs[i]` is the rug number of cell i. */
export function groups(size, rugs) {
  const rows = [];
  const cols = [];
  const rugList = Array.from({ length: size }, () => []);
  for (let i = 0; i < size; i++) {
    rows.push([]);
    cols.push([]);
  }
  for (let cell = 0; cell < size * size; cell++) {
    rows[rowOf(size, cell)].push(cell);
    cols[colOf(size, cell)].push(cell);
    rugList[rugs[cell]].push(cell);
  }
  return { rows, cols, rugs: rugList };
}

/** True if the cells of one rug form a single connected piece (side to side). */
export function isConnected(size, cells) {
  if (!cells.length) return false;
  const set = new Set(cells);
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const cell = stack.pop();
    for (const n of neighbors(size, cell, false)) {
      if (set.has(n) && !seen.has(n)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return seen.size === set.size;
}

/** Rug map from rows of letters ("aab", "acb", ...) to an array of rug numbers. */
export function parseRugs(rows) {
  return rows.join('').split('').map((ch) => ch.charCodeAt(0) - 97);
}

/** Rug numbers back to rows of letters. */
export function formatRugs(size, rugs) {
  const rows = [];
  for (let r = 0; r < size; r++) rows.push(rugs.slice(r * size, r * size + size).map((n) => String.fromCharCode(97 + n)).join(''));
  return rows;
}
