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
