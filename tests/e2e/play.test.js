import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, openPage, progressSave, tapCell, dragCells, cellStates, waitModal, SAVE_KEY } from './harness.js';
import { LEVELS } from '../../web/data/levels.js';

let env;
before(async () => {
  env = await setup();
});
after(async () => {
  await env.close();
});

const L1 = LEVELS[0];
const answer = (l) => l.answer.map((c, r) => r * l.size + c);

async function startLevel1(opts = {}) {
  const o = await openPage(env, opts);
  if (!opts.howToSeen && opts.howToSeen !== undefined) return o;
  await o.page.click('#play-btn');
  return o;
}

test('R4 tapping a cell on the board marks it, then puts a cat there, then clears it', async () => {
  const { page, context, errors } = await startLevel1();
  await tapCell(page, 7);
  assert.equal((await cellStates(page))[7], 'mark');
  await tapCell(page, 7);
  assert.equal((await cellStates(page))[7], 'cat');
  await tapCell(page, 7);
  assert.equal((await cellStates(page))[7], 'empty');
  assert.deepEqual(errors, []);
  await context.close();
});

test('R9 R10 R15 solving level 1 with taps shows 3 stars and opens level 2', async () => {
  const { page, context } = await startLevel1();
  for (const c of answer(L1)) {
    await tapCell(page, c);
    await tapCell(page, c);
  }
  await waitModal(page);
  assert.equal(await page.textContent('#modal-title'), 'All cats are napping!');
  assert.equal(await page.textContent('.win-stars'), '★★★');
  await page.click('#win-next');
  assert.equal(await page.textContent('#game-title'), 'Level 2');
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE_KEY);
  assert.equal(saved.progress.unlocked, 2);
  assert.equal(saved.progress.best[1].stars, 3);
  await context.close();
});

test('R5 dragging across a row marks every cell in it as one undo step (R8)', async () => {
  const { page, context } = await startLevel1();
  await dragCells(page, [0, 1, 2, 3, 4]);
  assert.deepEqual((await cellStates(page)).slice(0, 5), ['mark', 'mark', 'mark', 'mark', 'mark']);
  await dragCells(page, [2, 3]);
  assert.deepEqual((await cellStates(page)).slice(0, 5), ['mark', 'mark', 'empty', 'empty', 'mark']);
  await page.click('#undo-btn');
  await page.click('#undo-btn');
  assert.deepEqual((await cellStates(page)).slice(0, 5), ['empty', 'empty', 'empty', 'empty', 'empty']);
  await context.close();
});

test('R5 a fast swipe still marks every cell it passes over', async () => {
  const { page, context } = await startLevel1();
  const a = await page.locator('#board .cell[data-cell="0"]').boundingBox();
  const b = await page.locator('#board .cell[data-cell="4"]').boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 1 });
  await page.mouse.up();
  assert.deepEqual((await cellStates(page)).slice(0, 5), ['mark', 'mark', 'mark', 'mark', 'mark']);
  await context.close();
});

test('R7 touching cats turn red with a plain reason, and nothing is taken away', async () => {
  const { page, context } = await startLevel1();
  // Two corner-touching cells on different rugs.
  const rugs = L1.rugs.join('');
  const a = [...Array(20).keys()].find((c) => c % 5 < 4 && rugs[c] !== rugs[c + 6]);
  for (const c of [a, a, a + 6, a + 6]) await tapCell(page, c);
  assert.equal(await page.locator('#board .conflict').count(), 2);
  assert.match(await page.textContent('#toast'), /touching/);
  assert.equal(await page.isVisible('#modal-back'), false);
  await context.close();
});

test('R11 the Hint button fixes a wrong cat, then shows a cat', async () => {
  const { page, context } = await startLevel1();
  const wrong = [...Array(25).keys()].find((c) => !answer(L1).includes(c));
  await tapCell(page, wrong);
  await tapCell(page, wrong);
  await page.click('#hint-btn');
  assert.equal((await cellStates(page))[wrong], 'empty');
  await page.click('#hint-btn');
  const states = await cellStates(page);
  const cats = states.flatMap((s, i) => (s === 'cat' ? [i] : []));
  assert.equal(cats.length, 1);
  assert.ok(answer(L1).includes(cats[0]));
  assert.match(await page.textContent('#toast'), /cat's spot/);
  await context.close();
});

test('R13 Start over clears the board after asking', async () => {
  const { page, context } = await startLevel1();
  await dragCells(page, [0, 1, 2]);
  await page.click('#restart-btn');
  await waitModal(page);
  await page.click('#restart-yes');
  assert.ok((await cellStates(page)).every((s) => s === 'empty'));
  await context.close();
});

test('R16 closing and reopening the app brings back the level in progress', async () => {
  const { page, context } = await startLevel1();
  await dragCells(page, [0, 1]);
  await tapCell(page, 12);
  await tapCell(page, 12);
  await page.reload();
  await page.click('#play-btn');
  const s = await cellStates(page);
  assert.deepEqual([s[0], s[1], s[12]], ['mark', 'mark', 'cat']);
  await page.click('#undo-btn');
  assert.equal((await cellStates(page))[12], 'mark', 'undo steps come back too');
  await context.close();
});

test('R6 helper dots show by default and go away when turned off in Settings', async () => {
  const { page, context } = await startLevel1();
  await tapCell(page, 12);
  await tapCell(page, 12);
  assert.ok((await page.locator('#board .dot').count()) > 0);
  await page.click('#game-back');
  await page.click('#settings-btn');
  await waitModal(page);
  await page.click('.toggle[data-key="autoDots"]');
  await page.click('#settings-done');
  await page.click('#play-btn');
  assert.equal(await page.locator('#board .dot').count(), 0);
  await context.close();
});

test('R14 rugs always have thick borders, and Rug patterns adds a pattern to every cell', async () => {
  const { page, context } = await openPage(env, { save: progressSave(1, { patterns: true }) });
  await page.click('#play-btn');
  assert.equal(await page.locator('#board .pattern').count(), 25);
  const thick = await page.$$eval('#board path', (ps) => ps.filter((p) => Number(p.getAttribute('stroke-width')) >= 6).length);
  assert.ok(thick >= 1);
  await context.close();
});

test('R4 with "Tap puts a cat first" on, one tap places a cat', async () => {
  const { page, context } = await openPage(env, { save: progressSave(1, { catFirst: true }) });
  await page.click('#play-btn');
  await tapCell(page, 3);
  assert.equal((await cellStates(page))[3], 'cat');
  await context.close();
});

test('How to play opens by itself the first time, and only then', async () => {
  const { page, context } = await openPage(env, { howToSeen: false });
  await page.click('#play-btn');
  await waitModal(page);
  assert.equal(await page.textContent('#modal-title'), 'How to play');
  await page.click('#howto-ok');
  await page.reload();
  await page.click('#play-btn');
  assert.equal(await page.isVisible('#modal-back'), false);
  await context.close();
});

test('R15 the level list shows 50 levels at a time, opening on the group with the next level', async () => {
  const { page, context, errors } = await openPage(env, { save: progressSave(120) });
  await page.click('#levels-btn');
  assert.equal(await page.locator('.group-btn').count(), 10);
  assert.equal(await page.getAttribute('.group-btn[data-group="2"]', 'aria-pressed'), 'true');
  assert.equal(await page.locator('.level-btn').count(), 50);
  assert.equal(await page.getAttribute('.level-btn >> nth=0', 'data-level'), '101');
  assert.equal(await page.isDisabled('.level-btn[data-level="121"]'), true);
  assert.equal(await page.isDisabled('.group-btn[data-group="3"]'), true, 'a group with no open levels is locked');
  await page.click('.group-btn[data-group="0"]');
  await page.click('.level-btn[data-level="7"]');
  assert.equal(await page.textContent('#game-title'), 'Level 7');
  assert.deepEqual(errors, []);
  await context.close();
});

test('locked levels cannot be opened from the level list (R15)', async () => {
  const { page, context } = await openPage(env, { save: progressSave(3) });
  await page.click('#levels-btn');
  assert.equal(await page.isDisabled('.level-btn[data-level="3"]'), false);
  assert.equal(await page.isDisabled('.level-btn[data-level="4"]'), true);
  await context.close();
});

test('R17 after one visit the game opens and plays with no internet', async () => {
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(env.base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.click('#play-btn');
  await waitModal(page);
  await page.click('#howto-ok');
  await tapCell(page, 0);
  assert.equal((await cellStates(page))[0], 'mark');
  await context.close();
});
