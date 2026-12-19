import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, openPage, progressSave, waitModal } from './harness.js';
import { LEVELS } from '../../web/data/levels.js';
import { RULES } from '../../web/engine/rules.js';

const minCell = (size) => (size >= RULES.bigBoardFrom ? RULES.bigBoardCellPx : RULES.cellPx);

let env;
before(async () => {
  env = await setup();
});
after(async () => {
  await env.close();
});

const tooSmall = (page, selector) =>
  page.$$eval(selector, (els) =>
    els
      .filter((e) => e.getClientRects().length)
      .map((e) => ({ id: e.id || e.className, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44))
      .map(({ id, r }) => `${id} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );

test('every button is at least 44x44 on the smallest iPhone (home, levels, game, popups)', async () => {
  const { page, context, errors } = await openPage(env, { phone: 'iphoneSE', save: progressSave(25) });
  assert.deepEqual(await tooSmall(page, 'button'), []);
  await page.click('#settings-btn');
  await waitModal(page);
  assert.deepEqual(await tooSmall(page, '#modal button'), []);
  await page.click('#settings-done');
  await page.click('#levels-btn');
  assert.deepEqual(await tooSmall(page, '#levels button'), []);
  await page.click('.level-btn[data-level="1"]');
  assert.deepEqual(await tooSmall(page, '#game button'), []);
  // R19: buttons stay 44px on the biggest board too.
  await page.click('#game-back');
  await page.click('#levels-btn');
  await page.click('.level-btn[data-level="25"]');
  assert.deepEqual(await tooSmall(page, '#game button'), []);
  await page.click('#restart-btn');
  await waitModal(page);
  assert.deepEqual(await tooSmall(page, '#modal button'), []);
  assert.deepEqual(errors, []);
  await context.close();
});

test('R19 every board size fits the smallest iPhone: 44px cells up to 8x8, big boards fill the width, no sideways scrolling', async () => {
  const { page, context } = await openPage(env, { phone: 'iphoneSE', save: progressSave(25) });
  // The layout depends only on board size, so check the first level of each size (5x5 to 10x10).
  const firstOfSize = LEVELS.filter((l, i) => LEVELS.findIndex((m) => m.size === l.size) === i);
  assert.deepEqual(firstOfSize.map((l) => l.size), [5, 6, 7, 8, 9, 10]);
  for (const lvl of firstOfSize) {
    await page.click('#game-back').catch(() => {});
    await page.click('#levels-btn');
    await page.click(`.level-btn[data-level="${lvl.n}"]`);
    const m = await page.evaluate(() => {
      const cells = [...document.querySelectorAll('#board .cell')].map((c) => c.getBoundingClientRect());
      const tools = document.querySelector('.tools').getBoundingClientRect();
      return { min: Math.min(...cells.map((r) => Math.min(r.width, r.height))), right: Math.max(...cells.map((r) => r.right)), width: innerWidth, scrollW: document.scrollingElement.scrollWidth, toolsBottom: tools.bottom, height: innerHeight };
    });
    assert.ok(m.min >= minCell(lvl.size), `level ${lvl.n}: cells ${m.min.toFixed(1)}px`);
    assert.ok(m.right <= m.width, `level ${lvl.n}: board runs off the screen`);
    assert.ok(m.scrollW <= m.width, `level ${lvl.n}: sideways scrolling`);
    // Undo and Hint may sit below the board on big boards (the owner's call, 2026-12-19).
    if (lvl.size < RULES.bigBoardFrom) assert.ok(m.toolsBottom <= m.height, `level ${lvl.n}: buttons below the screen`);
  }
  await context.close();
});

test('R19 in Safari with its toolbars on the smallest iPhone, board cells keep their minimum size', async () => {
  const { page, context } = await openPage(env, { phone: 'iphoneSESafari', save: progressSave(25) });
  for (const n of [1, 15, 20, 25]) {
    await page.click('#game-back').catch(() => {});
    await page.click('#levels-btn');
    await page.click(`.level-btn[data-level="${n}"]`);
    const m = await page.evaluate(() => {
      const cells = [...document.querySelectorAll('#board .cell')].map((c) => c.getBoundingClientRect());
      return { min: Math.min(...cells.map((r) => Math.min(r.width, r.height))), scrollW: document.scrollingElement.scrollWidth, width: innerWidth };
    });
    assert.ok(m.min >= minCell(LEVELS[n - 1].size), `level ${n}: cells ${m.min.toFixed(1)}px`);
    assert.ok(m.scrollW <= m.width, `level ${n}: sideways scrolling`);
  }
  await context.close();
});

test('R19 the big-board numbers: 44px cells up to 8x8, 34px from 9x9, and 10x10 fits the smallest iPhone', () => {
  assert.equal(RULES.cellPx, 44);
  assert.equal(RULES.bigBoardFrom, 9);
  assert.equal(RULES.bigBoardCellPx, 34);
  assert.ok(10 * RULES.bigBoardCellPx + 6 <= 375 - 12);
});

test('R15 the level-group buttons and level buttons are at least 44x44 on the smallest iPhone', async () => {
  const { page, context } = await openPage(env, { phone: 'iphoneSE', save: progressSave(500) });
  await page.click('#levels-btn');
  assert.equal(await page.locator('.group-btn').count(), 10);
  assert.deepEqual(await tooSmall(page, '#levels button'), []);
  const scrollW = await page.evaluate(() => document.scrollingElement.scrollWidth);
  assert.ok(scrollW <= 375, 'no sideways scrolling');
  // The last level opens from the list and fits the screen (R19).
  await page.click('.level-btn[data-level="500"]');
  assert.equal(await page.textContent('#game-title'), 'Level 500');
  const min = await page.$$eval('#board .cell', (els) => Math.min(...els.map((e) => e.getBoundingClientRect().width)));
  assert.ok(min >= RULES.bigBoardCellPx, `cells ${min.toFixed(1)}px`);
  await context.close();
});
