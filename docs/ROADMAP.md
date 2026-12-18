# Roadmap

## Phase 1: First playable (2026-12-18, version 0.1.0)

- [x] Research: breakdown of the owner's screen recording (`docs/RESEARCH.md`)
- [x] Rules engine: tap, drag to mark, undo, hints, start over, finishing and stars (R1-R13)
- [x] Puzzle generator and reasoning solver; every level has one answer and needs no guessing (R12)
- [x] 15 levels, 5x5 to 8x8, harder reasoning as they go (R18)
- [x] Phone UI: home, levels, game, How to play, Settings (helper dots, rug patterns, tap order)
- [x] Saving and resume (R16), offline service worker and Home Screen icon (R17)
- [x] Tests: 44 unit tests (every rule in docs/RULES.md), 17 browser tests on iPhone-sized screens (including Safari with toolbars), simulator (3,000 games, 0 stuck)
- [ ] Owner: create the GitHub repository, then switch on GitHub Pages (Settings, Pages, Source: GitHub Actions)
- [ ] Play-test on the family's iPhones

## Next (ask the owner first)

- Boards bigger than 8x8 (9x9 and 10x10, like the original): smaller board cells, or pinch-zoom?
- More levels (the generator can make hundreds; the curve needs extending).
- Possible: a daily puzzle, sounds, a family leaderboard like Kit's Color Splash.
