import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countSolutions, solveLogic } from '../../web/engine/solver.js';
import { generatePuzzle, randomAnswer } from '../../web/engine/generator.js';
import { parseRugs } from '../../web/engine/grid.js';
import { Rng } from '../../web/engine/rng.js';

test('R2 R3 a random answer has one cat per row and column, none touching', () => {
  const rng = new Rng(7);
  for (let size = 4; size <= 10; size++) {
    const a = randomAnswer(size, rng);
    assert.equal(new Set(a).size, size);
    for (let r = 1; r < size; r++) assert.ok(Math.abs(a[r] - a[r - 1]) > 1);
  }
});

test('countSolutions finds both answers of a puzzle with two', () => {
  // 4x4 with rugs by column: both 4x4 no-touch answers fit.
  const rugs = parseRugs(['abcd', 'abcd', 'abcd', 'abcd']);
  const { count, solutions } = countSolutions(4, rugs, 5);
  assert.equal(count, 2);
  assert.deepEqual(solutions.sort(), [[1, 3, 0, 2], [2, 0, 3, 1]]);
});

test('R12 the generator only makes puzzles with one answer that reasoning solves', () => {
  for (const [size, tech] of [[5, 1], [6, 2], [7, 3], [8, 4]]) {
    for (let seed = 1; seed <= 3; seed++) {
      const p = generatePuzzle(size, seed * 101 + size, tech);
      assert.equal(countSolutions(size, p.rugs, 2).count, 1);
      const logic = solveLogic(size, p.rugs, { maxTech: tech });
      assert.ok(logic.solved);
      assert.equal(logic.hardest, tech);
    }
  }
});

test('the generator gives the same puzzle for the same seed', () => {
  assert.deepEqual(generatePuzzle(7, 42, 2), generatePuzzle(7, 42, 2));
});

test('solveLogic reports a contradiction when given impossible cats', () => {
  const rugs = parseRugs(['abcd', 'abcd', 'abcd', 'abcd']);
  const res = solveLogic(4, rugs, { cats: [0, 1] });
  assert.equal(res.solved, false);
  assert.equal(res.contradiction, true);
});
