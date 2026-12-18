// The rules engine. Pure: applyAction(state, action) -> { state, events } | { error }.
// State is plain JSON, so it can be saved and loaded as-is.
//
// cells[i]: 0 empty, 1 marked "no cat here", 2 cat.

import { RULES } from './rules.js';
import { parseRugs, neighbors, rowOf, colOf } from './grid.js';
import { solveLogic } from './solver.js';

export const EMPTY = 0;
export const MARK = 1;
export const CAT = 2;
const NAME = { empty: EMPTY, mark: MARK, cat: CAT };

/** Start level `level` ({ n, size, rugs (rows of letters), answer }). */
export function newGame(level) {
  const size = level.size;
  return {
    v: 1,
    n: level.n,
    size,
    rugs: parseRugs(level.rugs),
    answer: level.answer.slice(),
    cells: new Array(size * size).fill(EMPTY),
    history: [],
    hints: 0,
    moves: 0,
    undos: 0,
    won: false,
    stars: 0,
  };
}

export function applyAction(state, action) {
  if (!action || typeof action.type !== 'string') return { error: 'bad action' };
  if (action.type === 'restart') return restart(state);
  if (state.won) return { error: 'level already finished' };
  switch (action.type) {
    case 'tap':
      return tap(state, action);
    case 'paint':
      return paint(state, action);
    case 'undo':
      return undo(state);
    case 'hint':
      return hint(state);
    default:
      return { error: `unknown action ${action.type}` };
  }
}

const validCell = (state, cell) => Number.isInteger(cell) && cell >= 0 && cell < state.size * state.size;

function copy(state) {
  return { ...state, cells: state.cells.slice(), history: state.history.slice() };
}

// R4: one tap moves a cell one step along the tap order.
function tap(state, { cell, catFirst }) {
  if (!validCell(state, cell)) return { error: 'bad cell' };
  const order = RULES.tapOrder.map((k) => NAME[k]);
  if (catFirst) order.splice(1, 2, order[2], order[1]);
  const from = state.cells[cell];
  const to = order[(order.indexOf(from) + 1) % order.length];
  return commit(state, [[cell, from, to]]);
}

// R5: dragging across cells marks them (or clears marks). Cats are never touched by a drag.
function paint(state, { cells, to }) {
  if (!Array.isArray(cells) || !cells.length || !cells.every((c) => validCell(state, c))) return { error: 'bad cells' };
  if (to !== 'mark' && to !== 'empty') return { error: 'bad paint' };
  const value = NAME[to];
  const changes = [];
  for (const c of new Set(cells)) {
    const from = state.cells[c];
    if (from === CAT || from === value) continue;
    changes.push([c, from, value]);
  }
  if (!changes.length) return { state, events: [] };
  return commit(state, changes);
}

function commit(state, changes, extraEvents = [], hintUsed = false) {
  const next = copy(state);
  for (const [c, , to] of changes) next.cells[c] = to;
  next.history.push(hintUsed ? { changes, hint: true } : { changes });
  next.moves++;
  if (hintUsed) next.hints++;
  const events = [...extraEvents];
  for (const [c, from, to] of changes) {
    if (to === CAT) events.push({ type: 'cat', cell: c });
    else if (from === CAT) events.push({ type: 'uncat', cell: c });
  }
  const bad = conflicts(next);
  if (bad.length && events.some((e) => e.type === 'cat')) events.push({ type: 'conflict', cells: bad });
  // R9: finished when every cat is placed and none breaks a rule.
  if (countCats(next) === next.size && !bad.length) {
    next.won = true;
    next.stars = starsFor(next.hints);
    events.push({ type: 'win', stars: next.stars });
  }
  return { state: next, events };
}

// R8: undo one action at a time (a whole drag is one action).
function undo(state) {
  if (!state.history.length) return { error: 'nothing to undo' };
  if (RULES.undoLimit !== null && state.undos >= RULES.undoLimit) return { error: 'no undos left' };
  const next = copy(state);
  const last = next.history.pop();
  for (const [c, from] of last.changes) next.cells[c] = from;
  next.undos = state.undos + 1;
  return { state: next, events: [{ type: 'undo' }] };
}

// R13: start the level over. Hints used so far no longer count.
function restart(state) {
  const next = copy(state);
  next.cells = new Array(state.size * state.size).fill(EMPTY);
  next.history = [];
  next.hints = 0;
  next.moves = 0;
  next.undos = 0;
  next.won = false;
  next.stars = 0;
  return { state: next, events: [{ type: 'restart' }] };
}

// R11: a hint first fixes a mistake (a wrong cat, then a wrong mark); if there
// is none, it places one correct cat, the one a person would find next.
function hint(state) {
  const { size, cells, answer } = state;
  const isAnswer = (c) => answer[rowOf(size, c)] === colOf(size, c);
  const wrongCat = cells.findIndex((v, c) => v === CAT && !isAnswer(c));
  if (wrongCat >= 0) return commit(state, [[wrongCat, CAT, EMPTY]], [{ type: 'hint', kind: 'wrongCat', cell: wrongCat }], true);
  const wrongMark = cells.findIndex((v, c) => v === MARK && isAnswer(c));
  if (wrongMark >= 0) return commit(state, [[wrongMark, MARK, EMPTY]], [{ type: 'hint', kind: 'wrongMark', cell: wrongMark }], true);
  const cats = cells.flatMap((v, c) => (v === CAT ? [c] : []));
  const logic = solveLogic(size, state.rugs, { cats });
  let cell = logic.solved ? logic.cats[cats.length] : undefined;
  if (cell === undefined) {
    const row = answer.findIndex((col, r) => cells[r * size + col] !== CAT);
    cell = row * size + answer[row];
  }
  return commit(state, [[cell, cells[cell], CAT]], [{ type: 'hint', kind: 'cat', cell }], true);
}

export function starsFor(hints) {
  return Math.max(RULES.starsMin, RULES.starsMax - hints * RULES.hintStarCost);
}

export const countCats = (state) => state.cells.filter((v) => v === CAT).length;

/** Cats that break a rule: two in a row, column or rug, or touching (R2, R3). Sorted cells. */
export function conflicts(state) {
  const { size, cells, rugs } = state;
  const cats = cells.flatMap((v, c) => (v === CAT ? [c] : []));
  const bad = new Set();
  for (let i = 0; i < cats.length; i++) {
    for (let j = i + 1; j < cats.length; j++) {
      const a = cats[i];
      const b = cats[j];
      const touch = neighbors(size, a, RULES.touchDiagonal).includes(b);
      if (rowOf(size, a) === rowOf(size, b) || colOf(size, a) === colOf(size, b) || rugs[a] === rugs[b] || touch) {
        bad.add(a);
        bad.add(b);
      }
    }
  }
  return [...bad].sort((x, y) => x - y);
}

/** R6: empty cells a placed cat already rules out (shown as small dots). */
export function autoDots(state) {
  const { size, cells, rugs } = state;
  const out = new Set();
  cells.forEach((v, cat) => {
    if (v !== CAT) return;
    for (let c = 0; c < cells.length; c++) {
      if (rowOf(size, c) === rowOf(size, cat) || colOf(size, c) === colOf(size, cat) || rugs[c] === rugs[cat]) out.add(c);
    }
    for (const n of neighbors(size, cat, RULES.touchDiagonal)) out.add(n);
  });
  return [...out].filter((c) => cells[c] === EMPTY).sort((a, b) => a - b);
}

/** Rugs that hold exactly one cat that breaks no rule (for the rug tray). */
export function rugsDone(state) {
  const bad = new Set(conflicts(state));
  const done = new Set();
  state.cells.forEach((v, c) => {
    if (v === CAT && !bad.has(c)) done.add(state.rugs[c]);
  });
  return [...done].sort((a, b) => a - b);
}
