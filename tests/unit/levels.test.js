import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../web/data/levels.js';
import { LEVEL_CURVE, buildLevel } from '../../web/engine/levels.js';
import { countSolutions, solveLogic } from '../../web/engine/solver.js';
import { parseRugs } from '../../web/engine/grid.js';

test('R12 every level has exactly one answer, and it is the stored one', () => {
  for (const l of LEVELS) {
    const { count, solutions } = countSolutions(l.size, parseRugs(l.rugs), 2);
    assert.equal(count, 1, `level ${l.n}`);
    assert.deepEqual(solutions[0], l.answer, `level ${l.n}`);
  }
});

test('R12 every level is solved by reasoning alone, and needs exactly its tech', () => {
  for (const l of LEVELS) {
    const rugs = parseRugs(l.rugs);
    const full = solveLogic(l.size, rugs, { maxTech: l.tech });
    assert.ok(full.solved, `level ${l.n} needs guessing`);
    assert.equal(full.hardest, l.tech, `level ${l.n}`);
    if (l.tech > 1) assert.ok(!solveLogic(l.size, rugs, { maxTech: l.tech - 1 }).solved, `level ${l.n} is easier than its tech`);
  }
});

test('R18 the 15 levels follow LEVEL_CURVE, growing from 5x5 to 8x8', () => {
  assert.equal(LEVELS.length, 15);
  assert.equal(LEVEL_CURVE.length, LEVELS.length);
  LEVELS.forEach((l, i) => {
    assert.equal(l.n, i + 1);
    assert.equal(l.size, LEVEL_CURVE[i].size);
    assert.equal(l.tech, LEVEL_CURVE[i].tech);
  });
  assert.equal(LEVELS[0].size, 5);
  assert.equal(LEVELS.at(-1).size, 8);
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].size >= LEVELS[i - 1].size, 'boards never shrink');
});

test('web/data/levels.js matches a fresh build (run npm run levels after changing the engine)', () => {
  for (const l of LEVELS) assert.deepEqual(buildLevel(l.n), l, `level ${l.n}`);
});
