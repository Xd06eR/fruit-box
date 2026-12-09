# Game design

Fruit Box is a web recreation of [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/) (the official game): drag a rectangle around apples whose digits total exactly 10 to clear them. This doc fixes the game rules, modes, seeds, stuck handling, end of game, and board generation.

## Faithful core

- Board: 17x10 grid (170 cells), each cell a digit 1-9.
- Move: drag an axis-aligned rectangle; exactly the cells whose centers lie inside the dragged rect are enclosed; a drag that stays outside the grid encloses nothing.
- A move clears the enclosed cells exactly when their digits sum to exactly 10 and at least 2 uncleared cells are enclosed; a rectangle meeting both conditions is a valid rectangle.
- Cleared cells become gaps: they count as 0 and do not block future rectangles.
- Scoring: 1 point per cleared apple.
- Live selection feedback (the official game's behavior): the rubber band (the rectangle that follows the drag) has a fill that turns red the moment the enclosed sum hits exactly 10; no numeric sum is ever shown. Releasing on a non-10 selection has no visual effect (a soft invalid sound only).

## Modes

| Mode | Timer | Undo | Hint |
|---|---|---|---|
| Classic | 120s countdown | 3 per game | 3 per game |
| Blitz | 60s countdown, +1s refunded per valid clear (the countdown may exceed 60s) | 3 per game | 3 per game |
| Zen | untimed | unlimited | unlimited |

## Seeds

- Each game draws a short 6-char seed code (unambiguous alphabet, no 0/O/1/I/L); it appears in the HUD and the end-of-game overlay. Games started from a shared board ("Play this board") have no seed; neither the HUD nor the overlay shows one.
- The menu's seed card latches a typed code: "Use seed" commits it (Enter commits too; an empty input does nothing), and while a latch is set every mode entry — the hero card and the two mode rows — plays that board in its own mode; a ✕ inside the card clears the latch, empties the input, and returns the entries to random boards. The latch survives returning to the menu after a game and resets on reload. The engine accepts any string as a seed; the menu input is stricter: it filters to the unambiguous alphabet as characters land (typing and paste; lowercase normalizes to uppercase; an IME composition is sanitized when it commits), caps at 6 characters after the filter, and 1–6 chars all play.
- The result page offers "Play this board", reconstructing the exact board from the share payload's digits.

## Stuck handling

- After every clear, detect mechanically stuck (no valid rectangle remains).
- On a stuck board the game raises a signal-only alert — "No moves left" on a ribbon riding the board frame's top edge ([DESIGN.md §Layout](../../DESIGN.md#layout)) — and the exits are the HUD's Undo (disabled when none remain) and End; the alert carries no actions and announces through its `role="alert"` alone, with no separate live-region write. No shuffle, no hint with the alert.
- Hint (HUD button, available during play but not offered with the stuck alert) highlights one valid rectangle, choosing the largest area.

## End of game

- Triggered by: timer reaches 0, board fully cleared, or player ends.
- Overlay shows: the title "Perfect!" when 170/170 else "Game over"; the score as `Score N/170`, with no separate apples-cleared figure; the seed when the game has one; and a New-best marker (only when the score beats the stored best and is above 0). Actions: Play again and New game stand side by side as the replay pair — full-width base buttons with a leading icon (a circular arrow; a dice) — Play again replays the game just played (its seed when it has one, the shared opening board otherwise) and New game deals a fresh random board in the same mode, ignoring the latch; beneath them an icon row carries Share result, Reveal solution, and Menu as icon-only buttons (the share glyph; a lightbulb; a home) with accessible names, in that order.
- The overlay sizes with the game screen: the panel spans `clamp(20rem, 44cqw, 34rem)` (yielding to the viewport below its floor), and its padding, gaps, stats, button heights, and icon sizes take per-property cqw clamps against the game screen's container — the button height floors at the 44px tap target, the button text runs 14 to 17px, and the caps rise to 54px on button height and 26px on icons, while panel padding runs from a 16px floor to a 24px cap. The icon-only buttons and the × close carry the menu share button's soft chrome — a 2px wood border and a soft 2px shadow, no hard shadow; the replay pair keeps the base-button chrome. The sizing is scoped to this overlay; the menu's first-run prompt takes the same clamp family against `#app` with its own thicker panel ([app.md §Help screen](app.md#help-screen)).
- The overlay's top-right corner carries a × close — dismissing the dialog leaves the board exactly as it is, and the finished board stays inspectable for the self-test (finding more without the solution); focus returns to the HUD's Results button. Reveal solution is a toggle: on shows the solution rectangles and dismisses the dialog, off clears them; the button carries `aria-pressed` and keeps its state across dismiss and reopen. Once the game is over the HUD's End button reads Results and, while the overlay is hidden, reopens it, focusing Play again; Undo and Hint are disabled once the game is over, and play-time marks are cleared when the game ends.
- The post-game board stays live for the self-test: the rubber band still follows a drag and turns red at sum 10, but a release never clears and never plays the invalid sound (the release commits nothing).
- Reveal marks the sampled solution rectangles ([§Board generation](#board-generation)) whose cells are all still uncleared.

## Board generation

- Uniform random digits 1-9 per cell (seeded PRNG, FNV-1a + mulberry32).
- Solvability floor: regenerate until at least 10 valid rectangles exist, capped at 100 attempts; after the cap, the last draw is accepted as-is.
- `solution` is a greedy non-overlapping sample of the valid rectangles (smallest first), exposed for the reveal button.
- Full-clear is not guaranteed: "Perfect!" is a rare achievement.

## Non-goals

- Daily mode and cross-player comparability.
- Live sum display, combo scoring, streaks, leaderboards, accounts.
- Keyboard gameplay, per-cell screen-reader board semantics, deep focus management, and other non-pointer interaction: play is pointer-driven (mouse or touch) by design; accessibility work targets perception (contrast, motion, zoom, accessible names), not alternative input. The board is announced to assistive technology as a single summary image (a remaining-apples count), never per-cell state. The timer track carries no accessible value; time is never announced.
