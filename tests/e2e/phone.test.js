import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, openPage, progressSave, waitModal } from './harness.js';
import { LEVELS } from '../../web/data/levels.js';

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
  const { page, context, errors } = await openPage(env, { phone: 'iphoneSE', save: progressSave(15) });
  assert.deepEqual(await tooSmall(page, 'button'), []);
  await page.click('#settings-btn');
  await waitModal(page);
  assert.deepEqual(await tooSmall(page, '#modal button'), []);
  await page.click('#settings-done');
  await page.click('#levels-btn');
  assert.deepEqual(await tooSmall(page, '#levels button'), []);
  await page.click('.level-btn[data-level="1"]');
  assert.deepEqual(await tooSmall(page, '#game button'), []);
  await page.click('#restart-btn');
  await waitModal(page);
  assert.deepEqual(await tooSmall(page, '#modal button'), []);
  assert.deepEqual(errors, []);
  await context.close();
});

test('every level fits the smallest iPhone with cells at least 44px and no sideways scrolling', async () => {
  const { page, context } = await openPage(env, { phone: 'iphoneSE', save: progressSave(15) });
  for (const lvl of LEVELS) {
    await page.click('#game-back').catch(() => {});
    await page.click('#levels-btn');
    await page.click(`.level-btn[data-level="${lvl.n}"]`);
    const m = await page.evaluate(() => {
      const cells = [...document.querySelectorAll('#board .cell')].map((c) => c.getBoundingClientRect());
      const tools = document.querySelector('.tools').getBoundingClientRect();
      return { min: Math.min(...cells.map((r) => Math.min(r.width, r.height))), right: Math.max(...cells.map((r) => r.right)), width: innerWidth, scrollW: document.scrollingElement.scrollWidth, toolsBottom: tools.bottom, height: innerHeight };
    });
    assert.ok(m.min >= 44, `level ${lvl.n}: cells ${m.min.toFixed(1)}px`);
    assert.ok(m.right <= m.width, `level ${lvl.n}: board runs off the screen`);
    assert.ok(m.scrollW <= m.width, `level ${lvl.n}: sideways scrolling`);
    assert.ok(m.toolsBottom <= m.height, `level ${lvl.n}: buttons below the screen`);
  }
  await context.close();
});

test('in Safari with its toolbars on the smallest iPhone, board cells still stay at least 44px', async () => {
  const { page, context } = await openPage(env, { phone: 'iphoneSESafari', save: progressSave(15) });
  for (const n of [1, 15]) {
    await page.click('#game-back').catch(() => {});
    await page.click('#levels-btn');
    await page.click(`.level-btn[data-level="${n}"]`);
    const m = await page.evaluate(() => {
      const cells = [...document.querySelectorAll('#board .cell')].map((c) => c.getBoundingClientRect());
      return { min: Math.min(...cells.map((r) => Math.min(r.width, r.height))), scrollW: document.scrollingElement.scrollWidth, width: innerWidth };
    });
    assert.ok(m.min >= 44, `level ${n}: cells ${m.min.toFixed(1)}px`);
    assert.ok(m.scrollW <= m.width, `level ${n}: sideways scrolling`);
  }
  await context.close();
});
