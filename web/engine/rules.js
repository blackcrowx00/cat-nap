// Every rule number lives here (docs/RULES.md names these settings).
// Change one only after asking the owner.

export const RULES = {
  // R4: what one tap does to a cell, in order. 'mark' first means a tap on an
  // empty cell marks it "no cat here", a second tap puts a cat there.
  tapOrder: ['empty', 'mark', 'cat'],
  // R3: cats may not touch, diagonals included.
  touchDiagonal: true,
  // R10: stars for a finished level. Each hint costs one star, never below starsMin.
  starsMax: 3,
  starsMin: 1,
  hintStarCost: 1,
  // R8: undo has no limit (null). A number would cap undos per attempt.
  undoLimit: null,
  // R19: smallest board cell, in screen pixels. Boards up to 8x8 keep the 44px
  // tap rule; from bigBoardFrom cells wide, cells may shrink to bigBoardCellPx
  // so a 10x10 board fits the smallest iPhone. Buttons always stay 44px.
  cellPx: 44,
  bigBoardFrom: 9,
  bigBoardCellPx: 34,
};

// Settings the player can change in the Settings popup (defaults).
export const SETTINGS_DEFAULTS = {
  // R6: show small dots on cells a placed cat already rules out.
  autoDots: true,
  // R14: draw a pattern on each rug, so color is never the only clue.
  patterns: false,
  // R4: false = tap marks first, then cat. true = tap puts a cat first, then a mark.
  catFirst: false,
};
