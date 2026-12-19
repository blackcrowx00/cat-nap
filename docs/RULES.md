# Cat Nap: Rules

Every rule has an ID. Each ID must appear in the name of at least one test
(`tests/unit/project.test.js` checks this). Numbers in `code` are settings in
`web/engine/rules.js` or `web/engine/levels.js`, not hard-coded.

## The puzzle

- **R1 Board.** A level is a square board, `size` cells on a side, split into
  `size` colored rugs. Each rug is one connected piece (cells joined side to
  side).
- **R2 One cat each.** Put `size` cats on the board: exactly one in every row,
  one in every column and one on every rug.
- **R3 No touching.** Two cats may never touch, not even corner to corner
  (`touchDiagonal`).

## Playing

- **R4 Tapping.** A tap moves a cell along `tapOrder`: empty, then a mark
  ("no cat here"), then a cat, then empty again. The Settings switch
  "Tap puts a cat first" swaps the mark and the cat.
- **R5 Dragging.** Dragging a finger across cells marks them all. A drag that
  starts on a marked cell clears marks instead. A drag never adds or removes a
  cat, and the whole drag is one undo step.
- **R6 Helper dots.** When the "Helper dots" setting is on (`autoDots`, on by
  default), every empty cell that a placed cat already rules out (same row,
  column or rug, or touching it) shows a small dot. The dots are only a
  picture: they aren't marks, and they go away when the cat does.
- **R7 Mistakes are shown, never punished.** Cats that break R2 or R3 turn red
  right away. The game only checks the rules you can see; it never tells you a
  cat is wrong just because it differs from the hidden answer (only a hint
  does that, R11). There are no lives, no game over and no waiting.
- **R8 Undo.** Undo takes back one action at a time, back to the start of the
  attempt. It has no limit (`undoLimit` is none).
- **R9 Finishing.** The level is finished the moment all `size` cats are on the
  board and none breaks a rule. Every level has only one answer (R12), so this
  is always the answer.
- **R10 Stars.** A finished level earns `starsMax` (3) stars, minus
  `hintStarCost` (1) for each hint used in that attempt, but never fewer than
  `starsMin` (1).
- **R11 Hints.** Hints are free and unlimited (they only cost stars). A hint
  first takes away a cat that isn't in the answer, if there is one; otherwise
  it clears a mark that sits on an answer cell; otherwise it places the next
  cat a person could work out from the cats already placed.
- **R13 Starting over.** "Start over" clears the board and the attempt's
  hints, so all 3 stars are possible again.

## Levels

- **R12 Fair levels.** Every level has exactly one answer, and it can be solved
  by reasoning alone, never by guessing. The game's own reasoning solver
  (`web/engine/solver.js`) must finish it, and the hardest step it needs must be
  the level's `tech` in `LEVEL_CURVE`.
- **R18 The curve.** Levels follow `LEVEL_CURVE`: 500 levels growing from a
  5x5 board (5 cats, 5 rugs) to 10x10 (10 cats, 10 rugs), with harder
  reasoning steps as they go. Levels 1-15 go up to 8x8, 16-20 are 9x9, 21-25
  are 10x10. Levels 26-500 come in blocks (`CURVE_BLOCKS`: 26-100, 101-200,
  201-300, 301-400, 401-500) that mix 8x8 to 10x10 boards in a pattern of 10,
  with easier levels between hard ones; each block asks for the hardest
  reasoning step more often (`minSteps`) than the one before. New levels are
  only ever added after the old ones, so a level never changes once people
  have played it.
- **R19 Big boards.** Board cells are at least `cellPx` (44) pixels on the
  smallest iPhone, except on boards `bigBoardFrom` (9) or more cells wide,
  where they may shrink to `bigBoardCellPx` (34) so the whole board fits the
  screen width. The board never scrolls sideways; on a short screen the page
  scrolls up and down instead. Buttons are always at least 44px.
- **R15 Unlocking.** Levels open in order: finishing a level opens the next.
  Any open level can be played again; a level keeps its best stars and best
  time.

## The app

- **R14 Not just color.** Rugs always have thick borders between them, so the
  board reads without color. The "Rug patterns" setting (`patterns`) also
  draws a different pattern on each rug.
- **R16 Saving.** Progress, settings and the level in progress (with its undo
  steps and time) are saved on the phone after every action and come back
  when the app is opened again.
- **R17 Free and offline.** No ads, purchases, accounts, tracking or network
  calls. The whole game works with no internet once it has been opened once.

## Open items

- (none)
