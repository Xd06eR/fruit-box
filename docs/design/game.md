# Game design

Fruit Box is a web recreation of [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/) (the official game): drag a rectangle around apples whose digits total exactly 10 to clear them. This doc fixes the game rules, modes, seeds, stuck handling, undo and hint, hint and reveal, end of game, board generation, sound, and non-goals.

## Faithful core

- Board: 17x10 grid (170 cells), each cell a digit 1-9.
- Move: drag an axis-aligned rectangle; exactly the cells whose centers lie inside the dragged rect are enclosed; a drag that stays outside the grid encloses nothing.
- A move clears the enclosed cells exactly when their digits sum to exactly 10 and at least 2 uncleared cells are enclosed; a rectangle meeting both conditions is a valid rectangle.
- Cleared cells become gaps: they count as 0 and do not block future rectangles.
- Scoring: 1 point per cleared apple.
- Live selection feedback (the official game's behavior): the rubber band (the rectangle that follows the drag) has a fill that turns red the moment the enclosed sum hits exactly 10; no numeric sum is ever shown. Releasing on a non-10 selection has no visual effect (a soft invalid sound only).
- Touch scrolling: on the board, one finger draws the selection; a second finger down cancels any in-progress selection without committing and switches to page scroll, following the tracked touches' centroid (re-anchored when a finger lifts) until fewer than two remain, and a remaining finger does not resume selection until a fresh pointerdown.

## Modes

| Mode | Timer | Undo | Hint |
|---|---|---|---|
| Classic | 120s countdown | 3 per game | 3 per game |
| Blitz | 60s countdown, +1s refunded per valid clear (the countdown may exceed 60s) | 3 per game | 3 per game |
| Zen | untimed | unlimited | unlimited |

- Blitz's +1s clear refund is never revoked by Undo, and re-clearing after an undo grants it again. Classic has no refunds, so its timer scale's denominator stays at the mode limit.

## Seeds

- Each game draws a short 6-char seed code (unambiguous alphabet, no 0/O/1/I/L); it appears in the HUD and the end-of-game overlay. Games started from a shared board ("Play this board") have no seed; neither the HUD nor the overlay shows one.
- The menu's seed card latches a typed code: "Use seed" commits it (Enter commits too; an empty input does nothing), and while a latch is set every mode entry — the hero card and the two mode rows — plays that board in its own mode; a ✕ inside the card clears the latch, empties the input, and returns the entries to random boards. The latch survives returning to the menu after a game and resets on reload. The engine accepts any string as a seed; the menu input is stricter: it filters to the unambiguous alphabet as characters land (typing and paste; lowercase normalizes to uppercase; an IME composition is sanitized when it commits), caps at 6 characters after the filter, and 1–6 chars all play.
- The result page offers "Play this board", reconstructing the exact board from the share payload's digits.

## Stuck handling

- A board is checked for stuck — no valid rectangle remains — when the game starts and after every clear. The opening check returns a clear's verdict: a board that holds no apple is finished at once ([§End of game](#end-of-game)), and one that holds apples but no valid rectangle is stuck.
- On a stuck board the game raises a signal-only alert — "No moves left" on a ribbon riding the board frame's top edge ([DESIGN.md §Layout](../../DESIGN.md#layout)) — and the exits are the HUD's Undo (disabled whenever its press can give nothing, [§Undo and Hint](#undo-and-hint)) and End; the alert carries no actions, sets `pointer-events: none` so drags pass straight through it, and announces through its `role="alert"` alone, with no separate live-region write. No shuffle, no hint with the alert: Hint is disabled while the board is stuck. Once the game is over the ribbon stays hidden, including when the end overlay is dismissed on a stuck-ended board ([§End of game](#end-of-game)).

## Undo and Hint

- Undo and Hint are the HUD's tools; their look lives in [DESIGN.md §Layout](../../DESIGN.md#layout).
- A button dims and disables whenever its press can give nothing, in every mode, and lights again as soon as a press can. Undo is disabled while no clear stands to be undone — on the opening board and once every clear has been undone — and once its quota is spent; Hint while the board is stuck ([§Stuck handling](#stuck-handling)), while a hint is already on the board ([§Hint and Reveal](#hint-and-reveal)), or its quota is spent; and both once the game is over ([§End of game](#end-of-game)).
- The button's state and the engine's answer to a press read one rule, so a lit button always gives something.

## Hint and Reveal

- A valid box is a valid rectangle hugged to its apples: its top row, bottom row, left column, and right column each hold at least one uncleared cell. Gaps count as 0 ([§Faithful core](#faithful-core)), so dropping a rectangle's empty edge cells leaves the sum unchanged, and rectangles that differ only by empty edge cells are the same box. A gap between a box's apples stays inside it, because that clear spans it. Hint and Reveal read one list of valid boxes for the board as it stands.
- Hint (HUD button) marks the valid box holding the most apples. Ties go to the top-most box, then the left-most, then the one whose bottom edge is higher, then the one whose right edge is further left. One hint shows at a time: while a hint is on the board, a press of Hint leaves the quota and the board untouched, and the Hint button is disabled meanwhile ([§Undo and Hint](#undo-and-hint)).
- A hint stays on the board for as long as it is still a valid clear, and only the last hint requested is remembered. A clear elsewhere leaves it in place, and so does an undo, unless the undo puts an apple back inside the box; an undo that makes the box valid again brings the hint back. A clear that takes any apple inside its box removes it, the hinted clear itself included. Game over clears it, and every new game starts with none.
- Reveal solution draws every valid box of the finished board, one static outline per box; boxes that share an apple cross one another. It is the list of what could still be cleared. The overlay's toggle switches it ([§End of game](#end-of-game)); the marks' look lives in [DESIGN.md §Motion](../../DESIGN.md#motion).

## End of game

- Triggered by: timer reaches 0, board fully cleared, or player ends.
- Overlay shows: the title "Perfect!" when 170/170, "No moves left" on a stuck-ended board ([§Stuck handling](#stuck-handling)), and "Game over" otherwise, with the dialog's accessible name (`role="dialog"`) reading the same string; the score as `Score N/170`, with no separate apples-cleared figure; the seed when the game has one; and a New-best marker (only when the score beats the stored best and is above 0). Actions: Play again and New game stand side by side as the replay pair — full-width base buttons with a leading icon (a circular arrow; a dice) — Play again replays the game just played (its seed when it has one, the shared opening board otherwise) and New game deals a fresh random board in the same mode, ignoring the latch; beneath them an icon row carries Share result, Reveal solution, and Menu as icon-only buttons (the share glyph; a lightbulb; a home) with accessible names, in that order.
- The overlay sizes with the game screen: its panel, padding, gaps, stats, button heights, and icon sizes take per-property cqw clamps against the game screen's container, scoped to this overlay; the menu's first-run prompt takes the same clamp family against `#app` with its own thicker panel ([app.md §Help screen](app.md#help-screen)). Panel sizing, chrome, and type clamps live in [DESIGN.md §Layout](../../DESIGN.md#layout) and [DESIGN.md §Typography](../../DESIGN.md#typography).
- The overlay's top-right corner carries a × close — dismissing the dialog leaves the board exactly as it is, and the finished board stays inspectable for the self-test (finding more without the solution); focus returns to the HUD's Results button. Reveal solution is a toggle: on draws the valid boxes ([§Hint and Reveal](#hint-and-reveal)) and dismisses the dialog, off clears them; the button carries `aria-pressed` and keeps its state across dismiss and reopen. When the finished board holds no valid box — stuck when the game ended, or fully cleared — Reveal solution dims and disables in its icon-row seat, as the HUD's tools do when a press can give nothing ([§Undo and Hint](#undo-and-hint)). Once the game is over the HUD's End button reads Results and, while the overlay is hidden, reopens it, focusing Play again; Undo and Hint are disabled once the game is over, and play-time marks are cleared when the game ends.
- The post-game board stays live for the self-test: the rubber band still follows a drag and turns red at sum 10, but a release never clears and never plays the invalid sound (the release commits nothing).

## Board generation

- Uniform random digits 1-9 per cell (seeded PRNG, FNV-1a + mulberry32).
- Solvability floor: regenerate until at least 10 valid rectangles exist, capped at 100 attempts; after the cap, the last draw is accepted as-is.
- Full-clear is not guaranteed: "Perfect!" is a rare achievement.

## Sound

- WebAudio-synthesized effects (no asset files), unlocked on first pointer interaction. Three voices: clear (a pop pitched up by the number of apples in that clear; the throw's sound half), invalid (a soft low blip, the only failed-release signal), and click (UI actions).

## Non-goals

- Daily mode and cross-player comparability.
- Live sum display, combo scoring, streaks, leaderboards, accounts.
- Keyboard gameplay, per-cell screen-reader board semantics, deep focus management, and other non-pointer interaction: play is pointer-driven (mouse or touch) by design; accessibility work targets perception (contrast, motion, zoom, accessible names), not alternative input. The board is announced to assistive technology as a single summary image (a remaining-apples count), never per-cell state. The number-only HUD score pill carries a visually hidden "Score" label and announces digit changes through its `role="status"`. A polite live region (`aria-live="polite"`) announces `Doesn't add up to 10` on an invalid release and `Cleared <N> apples. Score <score>` on a clear; the stuck ribbon announces separately through `role="alert"` ([§Stuck handling](#stuck-handling)), never through this live region. The timer track carries no accessible value; time is never announced.
