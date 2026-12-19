// The difficulty curve. Each level: board size (also the number of cats and
// rugs), `tech`, the hardest reasoning step it needs (see solver.js), and
// optionally `minSteps`, how many times at least it needs that step.
// web/data/levels.js is built from this by `npm run levels`; a test checks
// the built file matches. Don't change the curve without asking (hard rule 6).

import { hashString } from './rng.js';
import { generatePuzzle } from './generator.js';
import { formatRugs } from './grid.js';

const FIRST_25 = [
  { size: 5, tech: 1 }, // 1: learn the rules
  { size: 5, tech: 2 },
  { size: 6, tech: 1 },
  { size: 6, tech: 2 },
  { size: 6, tech: 3 },
  { size: 7, tech: 2 },
  { size: 7, tech: 2 },
  { size: 7, tech: 3 },
  { size: 7, tech: 3 },
  { size: 8, tech: 2 },
  { size: 8, tech: 3 },
  { size: 8, tech: 3 },
  { size: 8, tech: 3 },
  { size: 8, tech: 4 },
  { size: 8, tech: 4 }, // 15
  { size: 9, tech: 2 }, // 16: bigger boards (R19)
  { size: 9, tech: 3 },
  { size: 9, tech: 3 },
  { size: 9, tech: 4 },
  { size: 9, tech: 4 },
  { size: 10, tech: 2 }, // 21
  { size: 10, tech: 3 },
  { size: 10, tech: 3 },
  { size: 10, tech: 4 },
  { size: 10, tech: 4 }, // 25
];

// Levels 26-500 (R18): blocks of levels that repeat a pattern of 10, each
// entry [size, tech, minSteps]. Every block is a bit harder than the one
// before; inside a pattern, easier "breather" levels sit between hard ones.
// Boards stop at 10x10, the biggest that fits the smallest iPhone (R19).
export const CURVE_BLOCKS = [
  { from: 26, to: 100, pattern: [[8, 3, 1], [9, 2, 1], [9, 3, 1], [8, 4, 1], [9, 3, 1], [9, 4, 1], [10, 2, 1], [9, 3, 2], [10, 3, 1], [9, 4, 1]] },
  { from: 101, to: 200, pattern: [[9, 3, 1], [10, 2, 1], [10, 3, 1], [9, 4, 1], [10, 3, 2], [10, 4, 1], [9, 3, 2], [10, 4, 1], [10, 3, 3], [10, 4, 2]] },
  { from: 201, to: 300, pattern: [[10, 3, 2], [10, 4, 1], [9, 4, 2], [10, 3, 3], [10, 4, 2], [9, 3, 3], [10, 4, 1], [10, 3, 4], [10, 4, 2], [10, 4, 2]] },
  { from: 301, to: 400, pattern: [[10, 3, 3], [10, 4, 2], [9, 4, 2], [10, 4, 2], [10, 3, 4], [10, 4, 2], [9, 4, 3], [10, 4, 2], [10, 3, 5], [10, 4, 3]] },
  { from: 401, to: 500, pattern: [[10, 4, 2], [10, 3, 5], [10, 4, 3], [9, 4, 3], [10, 4, 2], [10, 4, 3], [10, 3, 6], [10, 4, 3], [9, 4, 3], [10, 4, 3]] },
];

function expand(blocks) {
  const out = [];
  for (const b of blocks) {
    for (let n = b.from; n <= b.to; n++) {
      const [size, tech, minSteps] = b.pattern[(n - b.from) % b.pattern.length];
      out.push(minSteps > 1 ? { size, tech, minSteps } : { size, tech });
    }
  }
  return out;
}

export const LEVEL_CURVE = [...FIRST_25, ...expand(CURVE_BLOCKS)];

/** The seed for level n. Changing this changes every level, so don't. */
export const levelSeed = (n) => hashString(`cat-nap-level-${n}`);

/** Build level n (1-based) from the curve. */
export function buildLevel(n) {
  const spec = LEVEL_CURVE[n - 1];
  if (!spec) throw new Error(`no level ${n}`);
  const p = generatePuzzle(spec.size, levelSeed(n), spec.tech, 4000, spec.minSteps || 1);
  return { n, size: p.size, tech: p.tech, rugs: formatRugs(p.size, p.rugs), answer: p.answer };
}
