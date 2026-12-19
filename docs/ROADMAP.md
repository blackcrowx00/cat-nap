# Roadmap

## Phase 1: First playable (2026-12-18, version 0.1.0)

- [x] Research: breakdown of the owner's screen recording (`docs/RESEARCH.md`)
- [x] Rules engine: tap, drag to mark, undo, hints, start over, finishing and stars (R1-R13)
- [x] Puzzle generator and reasoning solver; every level has one answer and needs no guessing (R12)
- [x] 15 levels, 5x5 to 8x8, harder reasoning as they go (R18)
- [x] Phone UI: home, levels, game, How to play, Settings (helper dots, rug patterns, tap order)
- [x] Saving and resume (R16), offline service worker and Home Screen icon (R17)
- [x] Tests: 44 unit tests (every rule in docs/RULES.md), 17 browser tests on iPhone-sized screens (including Safari with toolbars), simulator (3,000 games, 0 stuck)
- [x] GitHub repository created and Pages switched on; live at https://blackcrowx00.github.io/cat-nap/ (checked online and offline 2026-12-18)
- [ ] Play-test on the family's iPhones

## Phase 2: Bigger boards (2026-12-19, version 0.2.0)

- [x] Team hired: Plover (puzzle designer), Starling (gameplay engineer), Oriole (UI and art)
- [x] 10 new levels: 16-20 are 9x9, 21-25 are 10x10 (R18); levels 1-15 unchanged (a test locks them)
- [x] Big boards fill the screen width with cells of at least 34px (R19); Undo and Hint may sit below the board on short screens (owner's call)
- [x] Tests: 45 unit tests, 18 browser tests, simulator (5,000 games, 0 stuck)
- [ ] Play-test the 9x9 and 10x10 boards on the family's iPhones: are the cells big enough to tap?

## Next (ask the owner first)

- More levels (the generator can make hundreds; the curve needs extending).
- Possible: a daily puzzle, sounds, a family leaderboard like Kit's Color Splash.
