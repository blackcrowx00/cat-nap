// Shared setup for browser tests: a local server and Chromium emulating a phone.
import { chromium, devices } from 'playwright';
import { startServer } from '../../tools/serve.js';

export const PHONES = {
  iphone13: { ...devices['iPhone 13'], deviceScaleFactor: 1 },
  // iPhone SE size, the smallest current iPhone screen.
  iphoneSE: { ...devices['iPhone 13'], viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 }, deviceScaleFactor: 1 },
  // iPhone SE in Safari with its toolbars showing (the first visit, before Add to Home Screen).
  iphoneSESafari: { ...devices['iPhone 13'], viewport: { width: 375, height: 548 }, screen: { width: 375, height: 667 }, deviceScaleFactor: 1 },
};

export async function setup() {
  const server = await startServer(0, '127.0.0.1');
  const port = server.address().port;
  const browser = await chromium.launch();
  return {
    base: `http://127.0.0.1:${port}/`,
    browser,
    async close() {
      await browser.close();
      await new Promise((r) => server.close(r));
    },
  };
}

export const SAVE_KEY = 'cat-nap-v1';

/**
 * Open the game in a fresh phone. `save` (optional) is put in storage before
 * the page's first load only, so reloads keep what the game saved itself.
 */
export async function openPage(env, { phone = 'iphone13', save = null, howToSeen = true } = {}) {
  const context = await env.browser.newContext({ ...PHONES[phone], serviceWorkers: 'block' });
  const data = save ?? { v: 1, progress: { v: 1, unlocked: 1, best: {} }, seen: { howTo: howToSeen } };
  await context.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem(key, value);
      }
    },
    [SAVE_KEY, JSON.stringify(data)],
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(env.base);
  return { page, context, errors };
}

export function progressSave(unlocked, settings = {}, best = {}) {
  return { v: 1, progress: { v: 1, unlocked, best, settings: { autoDots: true, patterns: false, catFirst: false, ...settings } }, seen: { howTo: true } };
}

/** Tap the middle of a board cell like a finger would. */
export async function tapCell(page, cell) {
  const r = await page.locator(`#board .cell[data-cell="${cell}"]`).boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}

/** Drag a finger from the first cell through the others. */
export async function dragCells(page, cells) {
  const boxes = [];
  for (const c of cells) boxes.push(await page.locator(`#board .cell[data-cell="${c}"]`).boundingBox());
  const mid = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  await page.mouse.move(...mid(boxes[0]));
  await page.mouse.down();
  for (const b of boxes.slice(1)) await page.mouse.move(...mid(b), { steps: 4 });
  await page.mouse.up();
}

export const cellStates = (page) => page.$$eval('#board .cell', (els) => els.map((e) => e.dataset.state));

export async function waitModal(page) {
  await page.waitForSelector('#modal-back:not([hidden])');
  await page.evaluate(() => Promise.all(document.getElementById('modal').getAnimations().map((a) => a.finished)));
}
