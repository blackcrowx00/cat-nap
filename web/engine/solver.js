// Two solvers.
// countSolutions: tries every placement, to prove a puzzle has exactly one answer.
// solveLogic: solves the way a person does, one reasoning step at a time, never
// guessing. A level is fair (rule R12) when solveLogic finishes it.
//
// Reasoning steps, easiest first (a level's "tech" is the hardest one it needs):
//   1 single   a row, column or rug has room for its cat in only one cell
//   2 confine  a rug fits inside one row (or column), so the rest of that row
//              can't have a cat; or a row fits inside one rug, the same way round
//   3 squeeze  a cat in this cell would leave some row, column or rug with no room
//   4 groups   two or more rugs fit inside the same number of rows (or columns)

import { neighbors, groups, rowOf, colOf } from './grid.js';
import { RULES } from './rules.js';

export const TECH_NAMES = { 1: 'single', 2: 'confine', 3: 'squeeze', 4: 'groups' };

/**
 * Count answers, stopping at `limit`. Returns { count, solutions } where each
 * solution is an array: solution[row] = column of that row's cat.
 */
export function countSolutions(size, rugs, limit = 2) {
  const colUsed = new Array(size).fill(false);
  const rugUsed = new Array(size).fill(false);
  const pick = new Array(size).fill(-1);
  const solutions = [];
  const diag = RULES.touchDiagonal;
  function go(r) {
    if (solutions.length >= limit) return;
    if (r === size) {
      solutions.push(pick.slice());
      return;
    }
    for (let c = 0; c < size; c++) {
      if (colUsed[c]) continue;
      if (r > 0 && Math.abs(pick[r - 1] - c) <= (diag ? 1 : 0)) continue;
      const g = rugs[r * size + c];
      if (rugUsed[g]) continue;
      colUsed[c] = rugUsed[g] = true;
      pick[r] = c;
      go(r + 1);
      colUsed[c] = rugUsed[g] = false;
      pick[r] = -1;
      if (solutions.length >= limit) return;
    }
  }
  go(0);
  return { count: solutions.length, solutions };
}

/**
 * Solve with reasoning steps up to `maxTech`, starting from cats already
 * placed (`cats`, a list of cells) and cells already ruled out (`ruledOut`).
 * Returns { solved, stuck, contradiction, cats (in the order found), hardest, counts }.
 */
export function solveLogic(size, rugs, { maxTech = 4, cats = [], ruledOut = [] } = {}) {
  const total = size * size;
  const g = groups(size, rugs);
  const all = [...g.rows, ...g.cols, ...g.rugs];
  // For each cell, the three groups it belongs to.
  const memberOf = Array.from({ length: total }, (_, cell) => [g.rows[rowOf(size, cell)], g.cols[colOf(size, cell)], g.rugs[rugs[cell]]]);
  const open = new Uint8Array(total).fill(1);
  const cat = new Uint8Array(total);
  const found = [];
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let hardest = 0;
  let contradiction = false;

  const hasCat = (grp) => grp.some((c) => cat[c]);
  const openIn = (grp) => grp.filter((c) => open[c]);

  function blockedBy(cell) {
    const out = new Set(neighbors(size, cell, RULES.touchDiagonal));
    for (const grp of memberOf[cell]) for (const c of grp) out.add(c);
    out.delete(cell);
    return out;
  }
  function place(cell) {
    if (cat[cell]) return;
    if (!open[cell]) {
      contradiction = true;
      return;
    }
    cat[cell] = 1;
    open[cell] = 0;
    found.push(cell);
    for (const c of blockedBy(cell)) {
      if (cat[c]) contradiction = true;
      open[c] = 0;
    }
  }
  for (const c of ruledOut) open[c] = 0;
  for (const c of cats) {
    open[c] = 1;
    place(c);
  }

  function eliminate(cells) {
    let any = false;
    for (const c of cells) {
      if (open[c]) {
        open[c] = 0;
        any = true;
      }
    }
    return any;
  }

  function stepSingle() {
    for (const grp of all) {
      if (hasCat(grp)) continue;
      const o = openIn(grp);
      if (o.length === 0) {
        contradiction = true;
        return false;
      }
      if (o.length === 1) {
        place(o[0]);
        return true;
      }
    }
    return false;
  }

  // Lines (rows or columns) as a function of a cell.
  const lineSets = [
    { lines: g.rows, of: (c) => rowOf(size, c) },
    { lines: g.cols, of: (c) => colOf(size, c) },
  ];

  // k rugs whose open cells fit in k lines empty the rest of those lines, and
  // k lines whose open cells fit in k rugs empty the rest of those rugs.
  function stepGroups(minK, maxK) {
    const openRugs = g.rugs.map((cells, i) => i).filter((i) => !hasCat(g.rugs[i]));
    for (const { lines, of } of lineSets) {
      const openLines = lines.map((cells, i) => i).filter((i) => !hasCat(lines[i]));
      // rugs -> lines
      for (const subset of subsets(openRugs, minK, Math.min(maxK, openRugs.length - 1))) {
        const inRugs = new Set(subset);
        const covered = new Set();
        for (const ri of subset) for (const c of openIn(g.rugs[ri])) covered.add(of(c));
        if (covered.size === subset.length) {
          const kill = [];
          for (const li of covered) for (const c of lines[li]) if (open[c] && !inRugs.has(rugs[c])) kill.push(c);
          if (eliminate(kill)) return true;
        }
      }
      // lines -> rugs
      for (const subset of subsets(openLines, minK, Math.min(maxK, openLines.length - 1))) {
        const inLines = new Set(subset);
        const covered = new Set();
        for (const li of subset) for (const c of openIn(lines[li])) covered.add(rugs[c]);
        if (covered.size === subset.length) {
          const kill = [];
          for (const ri of covered) for (const c of g.rugs[ri]) if (open[c] && !inLines.has(of(c))) kill.push(c);
          if (eliminate(kill)) return true;
        }
      }
    }
    return false;
  }

  function stepSqueeze() {
    for (let cell = 0; cell < total; cell++) {
      if (!open[cell]) continue;
      const blocked = blockedBy(cell);
      const mine = memberOf[cell];
      for (const grp of all) {
        if (mine.includes(grp) || hasCat(grp)) continue;
        const o = openIn(grp);
        if (o.every((c) => blocked.has(c))) {
          open[cell] = 0;
          return true;
        }
      }
    }
    return false;
  }

  const steps = [
    [1, stepSingle],
    [2, () => stepGroups(1, 1)],
    [3, stepSqueeze],
    [4, () => stepGroups(2, size)],
  ];

  while (!contradiction && found.length < size) {
    let moved = false;
    for (const [tech, fn] of steps) {
      if (tech > maxTech) break;
      if (fn()) {
        counts[tech]++;
        if (tech > hardest) hardest = tech;
        moved = true;
        break;
      }
      if (contradiction) break;
    }
    if (!moved) break;
  }
  const solved = !contradiction && found.length === size;
  return { solved, stuck: !solved && !contradiction, contradiction, cats: found, hardest, counts };
}

/** All subsets of `items` with between minK and maxK members. */
function* subsets(items, minK, maxK) {
  const n = items.length;
  if (maxK < minK) return;
  const pick = [];
  function* go(start) {
    if (pick.length >= minK) yield pick.slice();
    if (pick.length === maxK) return;
    for (let i = start; i < n; i++) {
      pick.push(items[i]);
      yield* go(i + 1);
      pick.pop();
    }
  }
  yield* go(0);
}
