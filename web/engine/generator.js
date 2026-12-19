// Makes a puzzle from a size and a seed. Same seed, same puzzle, everywhere.
// 1. Pick where the cats go: one per row and column, none touching.
// 2. Grow one rug around each cat until every cell belongs to a rug.
// 3. While a second answer exists, move one cell of that answer into a
//    neighboring rug, which breaks it.
// 4. Keep the puzzle only if solveLogic finishes it with exactly the wanted
//    hardest step (rule R12: no guessing needed, ever).

import { Rng } from './rng.js';
import { neighbors, isConnected } from './grid.js';
import { countSolutions, solveLogic } from './solver.js';
import { RULES } from './rules.js';

const MAX_REPAIRS = 60;
const MAX_RUG = 2; // times the board size

/** A random answer: answer[row] = column. */
export function randomAnswer(size, rng) {
  const pick = [];
  const used = new Array(size).fill(false);
  const gap = RULES.touchDiagonal ? 1 : 0;
  function go(r) {
    if (r === size) return true;
    const cols = shuffle([...Array(size).keys()], rng);
    for (const c of cols) {
      if (used[c] || (r > 0 && Math.abs(pick[r - 1] - c) <= gap)) continue;
      used[c] = true;
      pick[r] = c;
      if (go(r + 1)) return true;
      used[c] = false;
    }
    return false;
  }
  if (!go(0)) throw new Error(`no answer exists for size ${size}`);
  return pick;
}

/** Grow a rug around each cat. Returns rugs[cell] = rug number (rug i holds row i's cat). */
export function growRugs(size, answer, rng) {
  const rugs = new Array(size * size).fill(-1);
  // Each rug grows at its own pace, so some rugs end up big and some small.
  const weight = [];
  for (let r = 0; r < size; r++) {
    rugs[r * size + answer[r]] = r;
    weight.push(1 + rng.int(4));
  }
  let left = size * size - size;
  while (left > 0) {
    // Pick a rug that can still grow, by weight.
    // A rug stops growing at about twice the average size, unless nothing else can grow.
    let growable = [];
    for (let i = 0; i < size; i++) {
      const edge = frontier(size, rugs, i);
      if (edge.length) growable.push({ i, edge, cells: rugs.filter((g) => g === i).length });
    }
    const small = growable.filter((x) => x.cells < MAX_RUG * size);
    if (small.length) growable = small;
    const sum = growable.reduce((s, x) => s + weight[x.i], 0);
    let roll = rng.int(sum);
    let chosen = growable[0];
    for (const x of growable) {
      roll -= weight[x.i];
      if (roll < 0) {
        chosen = x;
        break;
      }
    }
    rugs[rng.pick(chosen.edge)] = chosen.i;
    left--;
  }
  return rugs;
}

function frontier(size, rugs, i) {
  const out = new Set();
  for (let c = 0; c < rugs.length; c++) {
    if (rugs[c] !== i) continue;
    for (const n of neighbors(size, c, false)) if (rugs[n] === -1) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}

/** Break a second answer by moving one of its cat cells into a neighboring rug. */
function repair(size, rugs, answer, other, rng) {
  const rows = shuffle([...Array(size).keys()].filter((r) => other[r] !== answer[r]), rng);
  for (const r of rows) {
    const cell = r * size + other[r];
    const from = rugs[cell];
    const rest = [];
    for (let c = 0; c < rugs.length; c++) if (rugs[c] === from && c !== cell) rest.push(c);
    if (!isConnected(size, rest)) continue;
    const targets = shuffle([...new Set(neighbors(size, cell, false).map((n) => rugs[n]).filter((g) => g !== from))], rng);
    if (!targets.length) continue;
    rugs[cell] = targets[0];
    return true;
  }
  return false;
}

/**
 * Make a puzzle. Returns { size, rugs, answer, tech, steps, attempt }.
 * `tech` is the exact hardest reasoning step the puzzle needs, used at least
 * `minSteps` times (more uses of the hardest step make a harder level).
 */
export function generatePuzzle(size, seed, tech, maxAttempts = 4000, minSteps = 1) {
  const rng = new Rng(seed);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const answer = randomAnswer(size, rng);
    const rugs = growRugs(size, answer, rng);
    let unique = false;
    for (let i = 0; i < MAX_REPAIRS; i++) {
      const { count, solutions } = countSolutions(size, rugs, 2);
      if (count === 1) {
        unique = true;
        break;
      }
      const other = solutions.find((s) => s.some((c, r) => c !== answer[r]));
      if (!repair(size, rugs, answer, other, rng)) break;
    }
    if (!unique) continue;
    // Rugs are numbered by the row of their cat; renumber top-left first so
    // the rug colors read in a natural order. Check the renumbered puzzle,
    // since that is the one players get.
    const final = renumber(size, rugs, answer);
    const logic = solveLogic(size, final.rugs, { maxTech: tech });
    if (!logic.solved || logic.hardest !== tech || logic.counts[tech] < minSteps) continue;
    return { size, ...final, tech, steps: logic.counts, attempt };
  }
  throw new Error(`no puzzle found: size ${size}, seed ${seed}, tech ${tech}`);
}

function renumber(size, rugs, answer) {
  const map = new Map();
  for (const g of rugs) if (!map.has(g)) map.set(g, map.size);
  return { rugs: rugs.map((g) => map.get(g)), answer: answer.slice() };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
