// The phone app: screens, popups, saving, the timer. Game rules live in ../engine/.

import { LEVELS } from '../data/levels.js';
import { newGame, applyAction, conflicts, rugsDone } from '../engine/engine.js';
import { cleanProgress, recordWin, isOpen, totalStars, formatTime, emptyProgress } from '../engine/progress.js';
import { RULES } from '../engine/rules.js';
import { rowOf, colOf, neighbors } from '../engine/grid.js';
import { drawBoard, attachInput } from './boardview.js';
import { installSprites, catImage, SLEEP_Z, RUG_COLORS } from './art.js';
import * as storage from './storage.js';
import { VERSION } from '../version.js';

const $ = (id) => document.getElementById(id);
const COUNT = LEVELS.length;

let progress = emptyProgress();
let game = null; // { state, ms } for the level in progress
let seen = { howTo: false };
let preview = null;
let flash = null;
let runningSince = null;
let toastTimer = null;

// ---------- saving (R16) ----------

function persist() {
  storage.save({ v: 1, progress, game: game ? { state: game.state, ms: elapsed() } : null, seen });
}

function restore() {
  const saved = storage.load();
  progress = cleanProgress(saved && saved.progress, COUNT);
  if (saved && saved.seen && typeof saved.seen === 'object') seen = { howTo: !!saved.seen.howTo };
  const g = saved && saved.game;
  const lvl = g && g.state && LEVELS[g.state.n - 1];
  const fresh = lvl && newGame(lvl);
  const same = fresh && JSON.stringify(g.state.rugs) === JSON.stringify(fresh.rugs) && JSON.stringify(g.state.answer) === JSON.stringify(fresh.answer);
  if (same && !g.state.won && Array.isArray(g.state.cells) && g.state.cells.length === lvl.size * lvl.size && Array.isArray(g.state.history) && isOpen(progress, lvl.n)) {
    game = { state: g.state, ms: Number.isFinite(g.ms) ? g.ms : 0 };
  }
}

// ---------- timer ----------

function elapsed() {
  if (!game) return 0;
  return game.ms + (runningSince === null ? 0 : performance.now() - runningSince);
}
function startClock() {
  if (game && !game.state.won && runningSince === null) runningSince = performance.now();
}
function stopClock() {
  if (game && runningSince !== null) game.ms = elapsed();
  runningSince = null;
}
setInterval(() => {
  if (!$('game').hidden && game) $('timer').textContent = formatTime(elapsed());
}, 500);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopClock();
    persist();
  } else if (!$('game').hidden && $('modal-back').hidden) startClock();
});

// ---------- screens ----------

function show(id) {
  for (const s of ['home', 'levels', 'game']) $(s).hidden = s !== id;
  if (id === 'game') startClock();
  else stopClock();
}

function renderHome() {
  const allDone = !!progress.best[COUNT];
  const n = game ? game.state.n : progress.unlocked;
  const lvl = LEVELS[n - 1];
  if (allDone && !game) {
    $('play-title').textContent = `All ${COUNT} levels done!`;
    $('play-sub').textContent = 'Play any level again';
  } else {
    $('play-title').textContent = `${game ? 'Keep playing' : 'Play'} Level ${n}`;
    $('play-sub').textContent = `${lvl.size} × ${lvl.size} · ${lvl.size} cats`;
  }
  $('star-total').textContent = `★ ${totalStars(progress)}`;
  show('home');
}

// The level list shows one group of levels at a time (a screen layout choice, not a rule).
const PER_GROUP = 50;
let levelGroup = null; // index of the group on show; null = the one holding the next level

function renderLevels() {
  const groupCount = Math.ceil(COUNT / PER_GROUP);
  const current = game ? game.state.n : progress.unlocked;
  if (levelGroup === null || levelGroup >= groupCount) levelGroup = Math.floor((current - 1) / PER_GROUP);
  const row = $('level-groups');
  row.innerHTML = '';
  row.hidden = groupCount < 2;
  for (let g = 0; g < groupCount; g++) {
    const first = g * PER_GROUP + 1;
    const last = Math.min(COUNT, first + PER_GROUP - 1);
    const b = document.createElement('button');
    b.className = 'group-btn';
    b.dataset.group = g;
    b.textContent = `${first}–${last}`;
    b.setAttribute('aria-pressed', String(g === levelGroup));
    b.disabled = !isOpen(progress, first);
    b.addEventListener('click', () => {
      levelGroup = g;
      renderLevels();
    });
    row.appendChild(b);
  }
  const grid = $('level-grid');
  grid.innerHTML = '';
  for (const lvl of LEVELS.slice(levelGroup * PER_GROUP, (levelGroup + 1) * PER_GROUP)) {
    const b = document.createElement('button');
    b.className = 'level-btn';
    b.dataset.level = lvl.n;
    const open = isOpen(progress, lvl.n);
    const best = progress.best[lvl.n];
    b.disabled = !open;
    b.setAttribute('aria-label', open ? `Level ${lvl.n}` : `Level ${lvl.n}, locked`);
    const stars = best ? '★'.repeat(best.stars) + '☆'.repeat(RULES.starsMax - best.stars) : open ? 'new' : 'locked';
    b.innerHTML = `<span class="level-n">${lvl.n}</span><span class="level-size">${lvl.size}×${lvl.size}</span><span class="level-stars">${stars}</span>`;
    b.addEventListener('click', () => startLevel(lvl.n));
    grid.appendChild(b);
  }
  show('levels');
}

function startLevel(n) {
  if (!isOpen(progress, n)) return;
  if (!game || game.state.n !== n) {
    stopClock();
    game = { state: newGame(LEVELS[n - 1]), ms: 0 };
  }
  flash = null;
  $('game-title').textContent = `Level ${n}`;
  $('timer').textContent = formatTime(game.ms);
  show('game');
  renderGame();
  persist();
  if (!seen.howTo) showHowTo();
}

function renderGame() {
  const s = game.state;
  // R19: cells never shrink below their minimum; on a short screen the page scrolls instead.
  const cellPx = s.size >= RULES.bigBoardFrom ? RULES.bigBoardCellPx : RULES.cellPx;
  $('board').style.setProperty('--board-min', `${cellPx * s.size + 6}px`);
  drawBoard($('board'), s, { autoDots: progress.settings.autoDots, patterns: progress.settings.patterns, preview, flash });
  const done = new Set(rugsDone(s));
  let tray = '';
  for (let i = 0; i < s.size; i++) {
    tray += `<span class="chip${done.has(i) ? ' done' : ''}" data-rug="${i}" style="background:${RUG_COLORS[i]}">${done.has(i) ? '<svg viewBox="0 0 100 100"><use href="#cat"/></svg>' : ''}</span>`;
  }
  $('tray').innerHTML = tray;
  $('undo-btn').disabled = !s.history.length || s.won;
  $('hint-btn').disabled = s.won;
}

// ---------- playing ----------

function dispatch(action) {
  if (!game) return;
  const res = applyAction(game.state, action);
  if (res.error) {
    if (action.type === 'undo') toast('Nothing to undo.');
    return;
  }
  game.state = res.state;
  flash = null;
  for (const e of res.events) {
    if (e.type === 'hint') {
      flash = e.cell;
      toast(
        e.kind === 'wrongCat'
          ? "That cat wasn't in its spot, so I moved it off."
          : e.kind === 'wrongMark'
            ? 'A cat belongs on that marked cell. I cleared the mark.'
            : "Here's one cat's spot.",
      );
    } else if (e.type === 'conflict') {
      toast(conflictReason(game.state));
    }
  }
  renderGame();
  if (res.events.some((e) => e.type === 'win')) finish();
  else persist();
}

function conflictReason(s) {
  const cats = conflicts(s);
  for (const a of cats) {
    for (const b of cats) {
      if (a >= b) continue;
      if (rowOf(s.size, a) === rowOf(s.size, b)) return 'Two cats in one row.';
      if (colOf(s.size, a) === colOf(s.size, b)) return 'Two cats in one column.';
      if (s.rugs[a] === s.rugs[b]) return 'Two cats on one rug.';
      if (neighbors(s.size, a, RULES.touchDiagonal).includes(b)) return "Those cats are touching. They need their space.";
    }
  }
  return '';
}

function finish() {
  stopClock();
  const s = game.state;
  const ms = game.ms;
  const before = progress.best[s.n];
  progress = recordWin(progress, s.n, s.stars, ms, COUNT);
  game = null;
  persist();
  const record = before && before.ms && ms < before.ms ? ' New best!' : '';
  const last = s.n === COUNT;
  setTimeout(() => {
    showModal(
      'All cats are napping!',
      `<div class="win-art">${catImage(110, SLEEP_Z)}</div>
       <p class="win-stars" aria-label="${s.stars} stars">${'★'.repeat(s.stars)}${'☆'.repeat(RULES.starsMax - s.stars)}</p>
       <p class="win-time">Time ${formatTime(ms)}.${record}</p>
       ${s.stars < RULES.starsMax ? `<p class="small">Hints used: ${s.hints}. Play it again with no hints for ${RULES.starsMax} stars.</p>` : ''}
       ${last ? `<p>You finished all ${COUNT} levels. More are on the way!</p>` : ''}`,
      [
        last
          ? { id: 'win-levels', label: 'Levels', main: true, onClick: renderLevels }
          : { id: 'win-next', label: `Next: Level ${s.n + 1}`, main: true, onClick: () => startLevel(s.n + 1) },
        { id: 'win-home', label: 'Home', onClick: renderHome },
      ],
    );
  }, 450);
}

function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.toggle('show', !!text);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

// ---------- popups ----------

function showModal(title, body, buttons) {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = body;
  const row = $('modal-buttons');
  row.innerHTML = '';
  for (const b of buttons) {
    const el = document.createElement('button');
    el.className = `modal-btn${b.main ? ' main' : ''}`;
    el.id = b.id;
    el.textContent = b.label;
    el.addEventListener('click', () => {
      if (!b.keepOpen) closeModal();
      b.onClick && b.onClick();
    });
    row.appendChild(el);
  }
  $('modal-back').hidden = false;
  stopClock();
}

function closeModal() {
  $('modal-back').hidden = true;
  if (!$('game').hidden) startClock();
}

function showHowTo() {
  seen.howTo = true;
  persist();
  showModal(
    'How to play',
    `<div class="howto-art">${catImage(72, SLEEP_Z)}</div>
     <ul class="howto">
       <li><b>One cat</b> in every row, every column and on every rug.</li>
       <li>Cats <b>never touch</b>, not even at the corners.</li>
       <li><b>Tap</b> a cell once to mark <span class="x">✕</span> (no cat). Tap again for a cat. Tap a cat to clear it.</li>
       <li><b>Drag</b> across cells to mark lots at once.</li>
       <li>Red means two cats break a rule. <b>Hint</b> fixes a mistake or shows a cat (it costs a star).</li>
     </ul>
     <p class="small">No lives, no ads, no rush. Every level can be solved without guessing.</p>`,
    [{ id: 'howto-ok', label: "Let's play", main: true }],
  );
}

function showSettings() {
  const s = progress.settings;
  const toggles = [
    ['autoDots', 'Helper dots', 'Dots where a cat already rules a cell out'],
    ['patterns', 'Rug patterns', 'A pattern on each rug, as well as its color'],
    ['catFirst', 'Tap puts a cat first', 'Tap once for a cat, twice for a mark'],
  ];
  showModal(
    'Settings',
    `<div class="toggles">${toggles
      .map(([k, label, sub]) => `<button class="toggle" data-key="${k}" aria-pressed="${s[k]}"><span><b>${label}</b><small>${sub}</small></span><span class="switch" aria-hidden="true"></span></button>`)
      .join('')}</div>`,
    [
      { id: 'settings-done', label: 'Done', main: true, onClick: () => (!$('game').hidden ? renderGame() : null) },
      { id: 'settings-reset', label: 'Reset progress', onClick: confirmReset },
    ],
  );
  for (const el of document.querySelectorAll('#modal .toggle')) {
    el.addEventListener('click', () => {
      const k = el.dataset.key;
      progress = { ...progress, settings: { ...progress.settings, [k]: !progress.settings[k] } };
      el.setAttribute('aria-pressed', String(progress.settings[k]));
      persist();
    });
  }
}

function confirmReset() {
  showModal('Reset progress?', '<p>This clears every star and locks the levels again. Settings stay.</p>', [
    {
      id: 'reset-yes',
      label: 'Yes, reset',
      main: true,
      onClick: () => {
        const settings = progress.settings;
        progress = { ...emptyProgress(), settings };
        game = null;
        persist();
        renderHome();
      },
    },
    { id: 'reset-no', label: 'Keep my progress' },
  ]);
}

// ---------- start ----------

function wire() {
  $('play-btn').addEventListener('click', () => {
    if (!game && progress.best[COUNT]) renderLevels();
    else startLevel(game ? game.state.n : progress.unlocked);
  });
  $('levels-btn').addEventListener('click', () => {
    levelGroup = null;
    renderLevels();
  });
  $('howto-btn').addEventListener('click', showHowTo);
  $('game-help').addEventListener('click', showHowTo);
  $('settings-btn').addEventListener('click', showSettings);
  $('levels-back').addEventListener('click', renderHome);
  $('game-back').addEventListener('click', () => {
    stopClock();
    persist();
    renderHome();
  });
  $('undo-btn').addEventListener('click', () => dispatch({ type: 'undo' }));
  $('hint-btn').addEventListener('click', () => dispatch({ type: 'hint' }));
  $('restart-btn').addEventListener('click', () =>
    showModal('Start over?', `<p>This clears the board. Your time keeps going, and all ${RULES.starsMax} stars are possible again.</p>`, [
      { id: 'restart-yes', label: 'Start over', main: true, onClick: () => dispatch({ type: 'restart' }) },
      { id: 'restart-no', label: 'Keep going' },
    ]),
  );
  attachInput($('board'), {
    getState: () => (game && $('modal-back').hidden ? game.state : null),
    onTap: (cell) => dispatch({ type: 'tap', cell, catFirst: progress.settings.catFirst }),
    onPaint: (cells, to) => dispatch({ type: 'paint', cells, to }),
    onPreview: (p) => {
      preview = p;
      if (game) renderGame();
    },
  });
}

installSprites($('sprites'));
$('logo-art').innerHTML = catImage(120, SLEEP_Z);
$('version').textContent = `v${VERSION}`;
restore();
wire();
renderHome();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
