// Stuck-game hunt: plays every level many times with a random player who taps,
// drags, undoes, starts over and asks for hints, checking the engine never
// breaks a rule and that hints can always finish the level from wherever the
// player got to. Prints any failing level and seed; exits 1 on failure.
//   npm run simulate            (200 games on each of levels 1-25, 20 on each later level)
//   GAMES=1000 npm run simulate (that many on every level)
import { LEVELS } from '../web/data/levels.js';
import { newGame, applyAction, conflicts, CAT } from '../web/engine/engine.js';
import { Rng } from '../web/engine/rng.js';
import { countSolutions, solveLogic } from '../web/engine/solver.js';
import { parseRugs } from '../web/engine/grid.js';

const GAMES = Number(process.env.GAMES) || 0;
const gamesFor = (n) => GAMES || (n <= 25 ? 200 : 20);
const failures = [];

function check(cond, msg) {
  if (!cond) throw new Error(msg);
}

function randomAction(rng, s) {
  const cells = s.size * s.size;
  const roll = rng.int(100);
  if (roll < 55) return { type: 'tap', cell: rng.int(cells), catFirst: rng.chance(30) };
  if (roll < 75) {
    const start = rng.int(cells);
    const len = 1 + rng.int(s.size);
    const step = rng.chance(50) ? 1 : s.size;
    const list = [];
    for (let i = 0; i < len; i++) if (start + i * step < cells) list.push(start + i * step);
    return { type: 'paint', cells: list, to: rng.chance(70) ? 'mark' : 'empty' };
  }
  if (roll < 90) return { type: 'undo' };
  if (roll < 97) return { type: 'hint' };
  return { type: 'restart' };
}

function playGame(level, seed) {
  const rng = new Rng(seed);
  let s = newGame(level);
  const moves = 20 + rng.int(80);
  for (let i = 0; i < moves && !s.won; i++) {
    const res = applyAction(s, randomAction(rng, s));
    if (res.error) continue;
    s = JSON.parse(JSON.stringify(res.state)); // must survive a save and load
    const cats = s.cells.filter((v) => v === CAT).length;
    check(cats <= s.size * s.size, 'too many cats');
    if (s.won) check(cats === s.size && conflicts(s).length === 0, 'finished with a broken board');
    else check(!(cats === s.size && conflicts(s).length === 0), 'a full, legal board was not finished');
  }
  // From wherever the player got to, hints must finish the level.
  let guard = 0;
  while (!s.won) {
    const res = applyAction(s, { type: 'hint' });
    check(!res.error, `hint refused: ${res.error}`);
    s = res.state;
    check(++guard <= s.size * s.size * 3, 'hints never finish the level (stuck)');
  }
  check(s.cells.every((v, c) => (v === CAT) === (level.answer[Math.floor(c / s.size)] === c % s.size)), 'finished on a board that is not the answer');
}

const t0 = performance.now();
let games = 0;
for (const level of LEVELS) {
  const rugs = parseRugs(level.rugs);
  if (countSolutions(level.size, rugs, 2).count !== 1) failures.push(`level ${level.n}: not exactly one answer`);
  if (!solveLogic(level.size, rugs, { maxTech: level.tech }).solved) failures.push(`level ${level.n}: needs guessing`);
  for (let g = 0; g < gamesFor(level.n); g++) {
    const seed = level.n * 100003 + g;
    try {
      playGame(level, seed);
    } catch (e) {
      failures.push(`level ${level.n} seed ${seed}: ${e.message}`);
    }
    games++;
  }
}
console.log(`${games} games on ${LEVELS.length} levels in ${Math.round(performance.now() - t0)} ms`);
if (failures.length) {
  console.log(`${failures.length} stuck or broken games:`);
  for (const f of failures.slice(0, 50)) console.log(`  ${f}`);
  process.exit(1);
}
console.log('0 stuck games');
