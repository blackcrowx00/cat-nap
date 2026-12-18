import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyAction, conflicts, autoDots, rugsDone, starsFor, EMPTY, MARK, CAT } from '../../web/engine/engine.js';
import { RULES } from '../../web/engine/rules.js';
import { LEVELS } from '../../web/data/levels.js';

const L1 = LEVELS[0];
const at = (r, c, size = L1.size) => r * size + c;
const answerCells = (lvl) => lvl.answer.map((c, r) => at(r, c, lvl.size));

function play(state, ...actions) {
  let events = [];
  for (const a of actions) {
    const res = applyAction(state, a);
    assert.ok(!res.error, `action ${JSON.stringify(a)} failed: ${res.error}`);
    state = res.state;
    events = res.events;
  }
  return { state, events };
}
const tapTwice = (cell) => [{ type: 'tap', cell }, { type: 'tap', cell }];

test('R4 a tap goes empty, mark, cat, empty', () => {
  let s = newGame(L1);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    s = applyAction(s, { type: 'tap', cell: 0 }).state;
    seen.push(s.cells[0]);
  }
  assert.deepEqual(seen, [MARK, CAT, EMPTY]);
  assert.deepEqual(RULES.tapOrder, ['empty', 'mark', 'cat']);
});

test('R4 with "Tap puts a cat first" a tap goes empty, cat, mark, empty', () => {
  let s = newGame(L1);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    s = applyAction(s, { type: 'tap', cell: 0, catFirst: true }).state;
    seen.push(s.cells[0]);
  }
  assert.deepEqual(seen, [CAT, MARK, EMPTY]);
});

test('R5 a drag marks every cell, leaves cats alone, and is one undo step', () => {
  let { state } = play(newGame(L1), ...tapTwice(2));
  state = play(state, { type: 'paint', cells: [0, 1, 2, 3, 4], to: 'mark' }).state;
  assert.deepEqual(state.cells.slice(0, 5), [MARK, MARK, CAT, MARK, MARK]);
  state = play(state, { type: 'undo' }).state;
  assert.deepEqual(state.cells.slice(0, 5), [EMPTY, EMPTY, CAT, EMPTY, EMPTY]);
});

test('R5 a drag that starts on a mark clears marks', () => {
  let s = play(newGame(L1), { type: 'paint', cells: [0, 1, 2], to: 'mark' }).state;
  s = play(s, { type: 'paint', cells: [1, 2], to: 'empty' }).state;
  assert.deepEqual(s.cells.slice(0, 3), [MARK, EMPTY, EMPTY]);
});

test('R1 every level is a square board with size connected rugs', async () => {
  const { isConnected, groups, parseRugs } = await import('../../web/engine/grid.js');
  for (const l of LEVELS) {
    assert.equal(l.rugs.length, l.size);
    for (const row of l.rugs) assert.equal(row.length, l.size);
    const rugs = parseRugs(l.rugs);
    const g = groups(l.size, rugs);
    assert.equal(g.rugs.length, l.size);
    for (const cells of g.rugs) assert.ok(isConnected(l.size, cells), `level ${l.n} has a broken rug`);
    assert.equal(new Set(rugs).size, l.size);
  }
});

test('R2 two cats in a row, a column or a rug are both shown as conflicts (R7)', () => {
  // Row: cells 0 and 4 of the top row.
  let s = play(newGame(L1), ...tapTwice(0), ...tapTwice(4)).state;
  assert.deepEqual(conflicts(s), [0, 4]);
  // Column: (0,0) and (4,0).
  s = play(newGame(L1), ...tapTwice(at(0, 0)), ...tapTwice(at(4, 0))).state;
  assert.deepEqual(conflicts(s), [at(0, 0), at(4, 0)]);
  // Rug: two non-touching cells of rug "a" in different rows and columns.
  const s2 = newGame(L1);
  const a = s2.rugs.flatMap((g, c) => (g === 0 ? [c] : []));
  let pair;
  const row = (c) => Math.floor(c / 5);
  for (const x of a) for (const y of a) if (!pair && Math.abs(row(x) - row(y)) > 1 && x % 5 !== y % 5) pair = [x, y];
  s = play(s2, ...tapTwice(pair[0]), ...tapTwice(pair[1])).state;
  assert.deepEqual(conflicts(s), pair.sort((p, q) => p - q));
});

test('R3 touching cats, corner to corner too, are conflicts', () => {
  let s = play(newGame(L1), ...tapTwice(at(1, 1)), ...tapTwice(at(2, 2))).state;
  assert.deepEqual(conflicts(s), [at(1, 1), at(2, 2)]);
  assert.equal(RULES.touchDiagonal, true);
});

test('R7 a legal cat that differs from the answer is not flagged, and nothing is lost', () => {
  const s0 = newGame(L1);
  const wrong = [...Array(25).keys()].find((c) => L1.answer[(c / 5) | 0] !== c % 5);
  const { state, events } = play(s0, ...tapTwice(wrong));
  assert.deepEqual(conflicts(state), []);
  assert.ok(!events.some((e) => e.type === 'conflict'));
  assert.equal(state.won, false);
  assert.equal(state.hints, 0);
  assert.equal('lives' in state, false);
});

test('R6 helper dots cover the row, column, rug and touching cells of each cat', () => {
  const s = play(newGame(L1), ...tapTwice(at(2, 2))).state;
  const dots = new Set(autoDots(s));
  for (let c = 0; c < 25; c++) {
    if (c === at(2, 2)) continue;
    const r = (c / 5) | 0;
    const col = c % 5;
    const should = r === 2 || col === 2 || s.rugs[c] === s.rugs[at(2, 2)] || (Math.abs(r - 2) <= 1 && Math.abs(col - 2) <= 1);
    assert.equal(dots.has(c), should, `cell ${c}`);
  }
  // Dots are not marks.
  assert.equal(s.cells.filter((v) => v === MARK).length, 0);
});

test('R8 undo goes all the way back with no limit', () => {
  let s = newGame(L1);
  for (let i = 0; i < 30; i++) s = applyAction(s, { type: 'tap', cell: i % 25 }).state;
  for (let i = 0; i < 30; i++) s = play(s, { type: 'undo' }).state;
  assert.ok(s.cells.every((v) => v === EMPTY));
  assert.ok(applyAction(s, { type: 'undo' }).error);
  assert.equal(RULES.undoLimit, null);
});

test('R9 placing every answer cat finishes the level with 3 stars (R10)', () => {
  const cells = answerCells(L1);
  let s = newGame(L1);
  let events;
  for (const c of cells) ({ state: s, events } = play(s, ...tapTwice(c)));
  assert.equal(s.won, true);
  assert.equal(s.stars, 3);
  assert.deepEqual(events.at(-1), { type: 'win', stars: 3 });
  assert.ok(applyAction(s, { type: 'tap', cell: 0 }).error, 'no moves after finishing');
});

test('R9 marks left on the board do not stop a finish', () => {
  let s = newGame(L1);
  const cells = answerCells(L1);
  const others = [...Array(25).keys()].filter((c) => !cells.includes(c));
  s = play(s, { type: 'paint', cells: others, to: 'mark' }).state;
  for (const c of cells.slice(0, -1)) s = play(s, ...tapTwice(c)).state;
  assert.equal(s.won, false);
  s = play(s, ...tapTwice(cells.at(-1))).state;
  assert.equal(s.won, true);
});

test('R10 each hint costs a star, never below 1', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 1, 1, 1]);
  let s = newGame(L1);
  s = play(s, { type: 'hint' }).state;
  for (const c of answerCells(L1)) if (s.cells[c] !== CAT) s = play(s, ...tapTwice(c)).state;
  assert.equal(s.stars, 2);
});

test('R11 a hint first removes a cat that is not in the answer', () => {
  const wrong = [...Array(25).keys()].find((c) => L1.answer[(c / 5) | 0] !== c % 5);
  let s = play(newGame(L1), ...tapTwice(wrong)).state;
  const { state, events } = play(s, { type: 'hint' });
  assert.equal(state.cells[wrong], EMPTY);
  assert.deepEqual(events[0], { type: 'hint', kind: 'wrongCat', cell: wrong });
  assert.equal(state.hints, 1);
});

test('R11 a hint clears a mark on an answer cell before placing cats', () => {
  const cell = answerCells(L1)[0];
  const s = play(newGame(L1), { type: 'tap', cell }).state;
  const { state, events } = play(s, { type: 'hint' });
  assert.equal(state.cells[cell], EMPTY);
  assert.equal(events[0].kind, 'wrongMark');
});

test('R11 hints alone finish every level, one correct cat at a time', () => {
  for (const l of LEVELS) {
    let s = newGame(l);
    const answer = new Set(answerCells(l));
    for (let i = 0; i < l.size; i++) {
      const { state, events } = play(s, { type: 'hint' });
      assert.equal(events[0].kind, 'cat');
      assert.ok(answer.has(events[0].cell), `level ${l.n}: hint placed a wrong cat`);
      s = state;
    }
    assert.equal(s.won, true, `level ${l.n}`);
    assert.equal(s.stars, RULES.starsMin);
  }
});

test('R13 start over clears the board and the hints', () => {
  let s = play(newGame(L1), { type: 'hint' }, ...tapTwice(0)).state;
  s = play(s, { type: 'restart' }).state;
  assert.ok(s.cells.every((v) => v === EMPTY));
  assert.equal(s.hints, 0);
  assert.equal(s.history.length, 0);
});

test('rugsDone lists rugs holding a cat that breaks no rule', () => {
  const s = play(newGame(L1), ...tapTwice(answerCells(L1)[0])).state;
  assert.deepEqual(rugsDone(s), [s.rugs[answerCells(L1)[0]]]);
});

test('bad actions are refused without changing anything', () => {
  const s = newGame(L1);
  assert.ok(applyAction(s, { type: 'tap', cell: 99 }).error);
  assert.ok(applyAction(s, { type: 'tap', cell: 1.5 }).error);
  assert.ok(applyAction(s, { type: 'paint', cells: [], to: 'mark' }).error);
  assert.ok(applyAction(s, { type: 'paint', cells: [1], to: 'cat' }).error);
  assert.ok(applyAction(s, { type: 'jump' }).error);
  assert.ok(applyAction(s, null).error);
  assert.ok(s.cells.every((v) => v === EMPTY));
});

test('the engine never changes the state it was given', () => {
  const s = newGame(L1);
  const before = JSON.stringify(s);
  applyAction(s, { type: 'tap', cell: 3 });
  applyAction(s, { type: 'hint' });
  applyAction(s, { type: 'paint', cells: [1, 2], to: 'mark' });
  assert.equal(JSON.stringify(s), before);
});

test('state is plain JSON and survives a save and load (R16)', () => {
  let s = play(newGame(L1), ...tapTwice(4), { type: 'paint', cells: [0, 1], to: 'mark' }).state;
  const loaded = JSON.parse(JSON.stringify(s));
  assert.deepEqual(loaded, s);
  const a = applyAction(s, { type: 'undo' }).state;
  const b = applyAction(loaded, { type: 'undo' }).state;
  assert.deepEqual(a, b);
});
