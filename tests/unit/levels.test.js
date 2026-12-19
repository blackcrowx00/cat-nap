import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../web/data/levels.js';
import { LEVEL_CURVE, CURVE_BLOCKS, buildLevel } from '../../web/engine/levels.js';
import { countSolutions, solveLogic } from '../../web/engine/solver.js';
import { parseRugs } from '../../web/engine/grid.js';

const RELEASED_0_1_0 = 2056395095;
const RELEASED_0_2_0 = 1444516969;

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

test('R18 the 500 levels follow LEVEL_CURVE, growing from 5x5 to 10x10', () => {
  assert.equal(LEVELS.length, 500);
  assert.equal(LEVEL_CURVE.length, LEVELS.length);
  LEVELS.forEach((l, i) => {
    assert.equal(l.n, i + 1);
    assert.equal(l.size, LEVEL_CURVE[i].size);
    assert.equal(l.tech, LEVEL_CURVE[i].tech);
  });
  assert.equal(LEVELS[0].size, 5);
  assert.equal(LEVELS[14].size, 8);
  assert.deepEqual(LEVELS.slice(15, 20).map((l) => l.size), [9, 9, 9, 9, 9]);
  assert.equal(LEVELS.at(-1).size, 10);
  for (let i = 1; i < 25; i++) assert.ok(LEVELS[i].size >= LEVELS[i - 1].size, 'the first 25 boards never shrink');
  for (const l of LEVELS) assert.ok(l.size >= 5 && l.size <= 10, `level ${l.n} is ${l.size}x${l.size}`);
});

test('web/data/levels.js matches a fresh build (levels 1-25 and every 25th; CI checks all 500 with npm run levels -- --check)', () => {
  for (const l of LEVELS.filter((x) => x.n <= 25 || x.n % 25 === 0)) assert.deepEqual(buildLevel(l.n), l, `level ${l.n}`);
});

test('R18 every level uses its hardest step at least minSteps times, and later blocks ask for more', () => {
  for (const l of LEVELS) {
    const spec = LEVEL_CURVE[l.n - 1];
    const res = solveLogic(l.size, parseRugs(l.rugs), { maxTech: l.tech });
    assert.ok(res.counts[l.tech] >= (spec.minSteps || 1), `level ${l.n}`);
  }
  const avgMin = (b) => b.pattern.reduce((s, p) => s + p[0] * 10 + p[1] * 3 + p[2], 0) / b.pattern.length;
  for (let i = 1; i < CURVE_BLOCKS.length; i++) assert.ok(avgMin(CURVE_BLOCKS[i]) > avgMin(CURVE_BLOCKS[i - 1]), `block ${i + 1} is harder than block ${i}`);
  assert.equal(CURVE_BLOCKS.at(-1).to, 500);
  for (let i = 1; i < CURVE_BLOCKS.length; i++) assert.equal(CURVE_BLOCKS[i].from, CURVE_BLOCKS[i - 1].to + 1, 'no gaps between blocks');
});

test('R18 levels already played never change (levels 1-15 as released in 0.1.0)', () => {
  // A fingerprint of the first 15 levels as shipped. If this fails, a change
  // altered levels people have played: add new levels after the old ones instead.
  const fp = (l) => `${l.size}:${l.tech}:${l.rugs.join('')}:${l.answer.join('')}`;
  const released = LEVELS.slice(0, 15).map(fp).join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < released.length; i++) h = Math.imul(h ^ released.charCodeAt(i), 0x01000193) >>> 0;
  assert.equal(h, RELEASED_0_1_0);
});

test('R18 levels already played never change (levels 1-25 as released in 0.2.0)', () => {
  const fp = (l) => `${l.size}:${l.tech}:${l.rugs.join('')}:${l.answer.join('')}`;
  const released = LEVELS.slice(0, 25).map(fp).join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < released.length; i++) h = Math.imul(h ^ released.charCodeAt(i), 0x01000193) >>> 0;
  assert.equal(h, RELEASED_0_2_0);
});
