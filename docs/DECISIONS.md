# Decisions

Newest last. Each entry: date, decision, reason.

## 2026-12-18: An original game in the "Queens" puzzle genre, not a copy of Meowdoku

The owner asked for a family version of the App Store game Meowdoku (see
`docs/RESEARCH.md`). Cat Nap uses the genre's rules (one per row, column and
region, no touching), which are a common puzzle type, but its name, art,
colors and levels are our own. Working title "Cat Nap"; the owner can rename
it. Free, no ads, no purchases, no tracking, no accounts.

## 2026-12-18: Same setup as Kit's Color Splash

An offline web app on GitHub Pages, added to the iPhone Home Screen. Plain
JavaScript ES modules, no build step, no runtime dependencies; Playwright is a
dev-only dependency for browser tests and icons. Reason: it already works for
the family, it's free, and nothing needs a Mac or an App Store account.

## 2026-12-18: Mistakes are shown, never punished

The original game takes a "life" when a cat isn't in the hidden answer and then
asks you to watch an ad. Ours only marks cats that break a rule you can see
(R7), and has no lives. Hints are free and unlimited; they cost stars only.
Reason: the owner's main complaint was the ads, and the lives exist to sell them.

## 2026-12-18: Levels are generated and proven fair

`web/engine/generator.js` makes each level from a fixed seed, and
`web/engine/solver.js` proves it has exactly one answer and can be solved by
reasoning alone, with a known hardest step (single, confine, squeeze, groups).
The curve in `LEVEL_CURVE` sets size and hardest step per level. Reason: no
copied levels, no guessing, and difficulty that rises on purpose.

## 2026-12-18: First 15 levels stop at 8x8

The original reaches 10x10. On the smallest iPhone (375px wide) a 9x9 board
makes cells smaller than our 44px tap-target rule. Levels 1-15 go 5x5 to 8x8;
bigger boards wait for the owner's choice (smaller cells for the board only,
or pinch-zoom). Logged in `docs/RULES.md` Open items.

## 2026-12-18: Helper dots on by default

When a cat is placed, cells it rules out show a small dot (R6), which saves the
player marking them by hand (the original does something similar). It can be
turned off in Settings for a harder game.

## 2026-12-19: Bigger boards with smaller cells, not pinch-zoom

The owner asked for boards past 8x8. Levels 16-20 are 9x9 and 21-25 are 10x10
(R18). On the smallest iPhone a 10x10 board only fits if its cells shrink to
about 36px, so big boards may go down to 34px cells (R19); buttons stay 44px.
Chosen over pinch-zoom because it's how the original plays, it needs no extra
gesture, and drag-to-mark makes small cells easy to fill. The owner also said
Undo and Hint may sit below the board on short screens (the page scrolls).

## 2026-12-19: 500 levels, all proven completable

The owner asked for levels up to 500, all completable. Levels 26-500 come from
`CURVE_BLOCKS` in `web/engine/levels.js`: five blocks, each repeating a
pattern of 10 board sizes and reasoning steps, harder block by block. Boards
stay at most 10x10 (the biggest that fits the smallest iPhone, R19), so later
levels get harder by needing the hardest reasoning step more times
(`minSteps`), not by growing. Every level is checked for exactly one answer
and solvable without guessing by `npm test`, by `npm run simulate` (which also
plays random games on every level and finishes each with hints), and in CI by
`npm run levels -- --check`, which rebuilds all 500 and compares. Levels 1-25
are unchanged (a test locks them). The generator now checks difficulty on the
rug numbering players see, which changed no existing level.

