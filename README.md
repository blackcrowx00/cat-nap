# Cat Nap

A free, ad-free, offline cat logic puzzle for the family. Put one cat in every
row, every column and on every rug; cats never touch, not even at the corners.
500 levels (5x5 up to 10x10), every one proven solvable without
guessing. Free hints, unlimited undo, no lives, no ads, no tracking.

**Play:** https://blackcrowx00.github.io/cat-nap/ (after GitHub Pages is
switched on). Phone setup: [docs/PHONE-SETUP.md](docs/PHONE-SETUP.md).

## For developers

```
npm ci              # dev tools only (Playwright); the game itself has no dependencies
npm start           # http://localhost:8080 (and your Wi-Fi address for a phone)
npm test            # unit tests: rules, levels, solver, saving, project checks
npm run test:e2e    # browser tests on iPhone-sized screens (Chromium)
npm run simulate    # thousands of random games, 0 stuck games
npm run levels      # rebuild web/data/levels.js from LEVEL_CURVE (about 3 minutes; -- --check to compare only)
npm run icons       # re-render the PNG icons from web/icons/icon.svg
```

- `web/` is the whole game, served as-is (no build step).
- `web/engine/` is the pure rules engine, generator and solver. The same files run in Node tests and on the phone.
- Rules: [docs/RULES.md](docs/RULES.md). Decisions: [docs/DECISIONS.md](docs/DECISIONS.md). Roadmap: [docs/ROADMAP.md](docs/ROADMAP.md). Research: [docs/RESEARCH.md](docs/RESEARCH.md).

## Releasing

Bump the version in `package.json`, `web/version.js` and `web/sw.js` (a test
checks they match), run `npm test`, `npm run test:e2e` and `npm run simulate`,
and merge to `main`. GitHub Actions tests and publishes `web/` to Pages.
