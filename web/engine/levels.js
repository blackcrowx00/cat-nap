// The difficulty curve. Each level: board size (also the number of cats and
// rugs) and `tech`, the hardest reasoning step it needs (see solver.js).
// web/data/levels.js is built from this by `npm run levels`; a test checks
// the built file matches. Don't change the curve without asking (hard rule 6).

import { hashString } from './rng.js';
import { generatePuzzle } from './generator.js';
import { formatRugs } from './grid.js';

export const LEVEL_CURVE = [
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

/** The seed for level n. Changing this changes every level, so don't. */
export const levelSeed = (n) => hashString(`cat-nap-level-${n}`);

/** Build level n (1-based) from the curve. */
export function buildLevel(n) {
  const spec = LEVEL_CURVE[n - 1];
  if (!spec) throw new Error(`no level ${n}`);
  const p = generatePuzzle(spec.size, levelSeed(n), spec.tech);
  return { n, size: p.size, tech: p.tech, rugs: formatRugs(p.size, p.rugs), answer: p.answer };
}
