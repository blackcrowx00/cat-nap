import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, cleanProgress, recordWin, isOpen, totalStars, formatTime } from '../../web/engine/progress.js';
import { SETTINGS_DEFAULTS } from '../../web/engine/rules.js';

test('R15 only level 1 is open at first; a win opens the next', () => {
  let p = emptyProgress();
  assert.ok(isOpen(p, 1));
  assert.ok(!isOpen(p, 2));
  p = recordWin(p, 1, 2, 60000, 15);
  assert.ok(isOpen(p, 2));
  assert.ok(!isOpen(p, 3));
});

test('R15 replaying keeps the best stars and the best time', () => {
  let p = recordWin(emptyProgress(), 1, 3, 90000, 15);
  p = recordWin(p, 1, 1, 30000, 15);
  assert.deepEqual(p.best[1], { stars: 3, ms: 30000 });
  assert.equal(p.unlocked, 2);
  assert.equal(totalStars(p), 3);
});

test('R15 the last level does not open a level that does not exist', () => {
  const p = recordWin({ ...emptyProgress(), unlocked: 15 }, 15, 3, 1000, 15);
  assert.equal(p.unlocked, 15);
});

test('R16 a damaged save falls back to safe values', () => {
  assert.deepEqual(cleanProgress(null, 15), emptyProgress());
  assert.deepEqual(cleanProgress('junk', 15), emptyProgress());
  const p = cleanProgress({ unlocked: 99, best: { 1: { stars: 9, ms: -5 }, 40: { stars: 3 }, x: 1 }, settings: { autoDots: 'yes', patterns: true } }, 15);
  assert.equal(p.unlocked, 15);
  assert.deepEqual(p.best, { 1: { stars: 3, ms: null } });
  assert.equal(p.settings.autoDots, SETTINGS_DEFAULTS.autoDots);
  assert.equal(p.settings.patterns, true);
});

test('R6 R14 helper dots start on and rug patterns start off', () => {
  assert.equal(emptyProgress().settings.autoDots, true);
  assert.equal(emptyProgress().settings.patterns, false);
});

test('times read as minutes and seconds', () => {
  assert.equal(formatTime(65000), '1:05');
  assert.equal(formatTime(0), '0:00');
});
