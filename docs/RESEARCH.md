# Research: the cat puzzle the owner showed us

Breakdown of the owner's 81-second screen recording of "Meowdoku" (App Store),
level 339 (the number on screen in the recording), made 2026-12-18. The App Store page itself couldn't be read from
our build machine (that site is blocked there), so this comes from the
recording and from how this puzzle type usually works.

## What the game is

A grid logic puzzle in the "Queens" / "Star Battle" family, themed with cats.

- Level 339 is a **10x10 board split into 10 color regions**, so **10 cats**.
- Three rules, shown as small icons above the board:
  1. one cat per color,
  2. one cat per column and row,
  3. cats can't touch (corners included).
- Tap a cell to mark it with a white X ("no cat"); tap again for a cat. Dragging
  marks a whole line of cells at once.
- A row of cat heads above the board, one per color, fills in as each color
  gets its cat.
- Bottom tools with counters: a cat button (4), a light-bulb hint (6), a mouse
  power-up that needs an ad (green "play" badge), and undo (2).
- Score climbs with each correct cat (0, 575, 862, 1322...). "Clear!" pops up
  when a row or column is filled in.

## How difficulty scales

The board grows and the number of cats and colors grows with it (one cat per
color, so a 10x10 board has 10 colors). Bigger boards also need harder
reasoning: on level 339 most of the work is spotting that a color fits in only
one row or column, then crossing out the rest of it.

## Pain points we saw (and what we do instead)

| In their game | Why it hurts | Cat Nap |
|---|---|---|
| **3 fish = lives.** A wrong cat costs a fish (broken heart, red X). | You lose by being wrong, not by breaking a rule you can see. | No lives. A cat only turns red when it breaks a visible rule (R7). |
| A cat is "wrong" if it isn't in the hidden answer, even when it breaks no rule yet. | Feels like guessing is punished; you can't tell why. | Only a hint you ask for ever compares with the answer (R11). |
| **"Out of Fishes"**: watch an ad for 3 more, or restart the level. | The game stops to sell you something. | Never blocks play. Start over is always free (R13). |
| **Full-screen video ad** after the level (a TikTok ad with a fake-looking cursor and "Install"). | Long, loud, easy to tap by mistake. | No ads, purchases, accounts or tracking (R17). |
| Hints limited (6), undo limited (2), power-up behind an ad. | Help is rationed to push ads. | Unlimited undo (R8); free hints that cost a star (R10, R11). |
| Pop-up "43% of players restarted the last level". | Pressure, and it means tracking. | Nothing like it. |
| 10x10 cells are small on a phone; two pinks, two blues and two teals look alike. | Mis-taps and color mix-ups. | Cells stay at least 44px up to 8x8 and 34px on bigger boards (R19); thick borders between rugs and optional patterns (R14). |
| Score numbers that don't mean much. | Noise. | Stars (3 for no hints) and your best time. |
| No sign that every level is fair. | Some puzzles in this genre need guessing. | Every level has one answer and is solvable without guessing; a test proves it (R12). |

## What we keep

- The three rules and the tap-to-mark, tap-again-for-a-cat control.
- Drag to mark many cells.
- A row of rug chips that fill in with a cat as you go.
- Boards and color counts that grow as levels go up.

## What is ours

Name (Cat Nap), art (a sleeping cat face of our own), colors, "rugs" instead
of colors, helper dots, every level (made by our own generator and checked by
our own solver), and no ads. No name, art or levels are copied.
