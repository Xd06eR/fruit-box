# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 1. Seed plays any mode

**Status:** 🟢 RULED

**Context:** The menu's seed card ("Play seed") always starts Classic mode — main.ts `startGame('classic', { seed: code })`, and game.md §Seeds records "(Classic mode), for friend challenges". The user wants a seed playable in any mode. The share path already pairs mode + board (the share payload carries `mode`; the result page's "Play this board" starts that mode), so mode + fixed board is an established combination; only the menu seed card lacks a mode choice.

- R1: Seeded games in every mode update that mode's Best — seeded games share the mode's exact rules, records are per mode, and a seed is a friend-challenge tool where comparing scores is the point (Q2)
- Rejected: excluding seeded games from Best — would mark seeded games as a separate class and deny the challenge its comparison, for no fairness gain (the board is identical for both players anyway)
- R2: The seed card becomes a latch — "Play seed" is renamed "Use seed" and only commits the code (Enter commits too; an empty input is a no-op as today); a ✕ clear button appears only while a seed is latched and clears the latch and the input; the three mode entries consume the latch, whole-card and disc/pill clicks alike starting `startGame(mode, { seed })` when latched and a random board otherwise — the user's structure: the card is for entering, the mode entries play that board in their mode (Q1)
- Rejected: a mode selector inside the seed card — duplicates the mode choice the entries already own; a two-step chooser dialog — an extra click, and the dialog pattern is reserved for the first-run prompt
- R3: While a seed is latched, all three mode entries carry the seed chip beside the mode name, as previewed live — the latched state must be visible at the decision point, because a sticky latch plus R1 would otherwise let a forgotten latch grind every record on one board (Q6)
- R4: The latch is sticky until ✕ — it survives returning to the menu after a game, so one commit serves playing the board across modes; one-shot auto-clear was rejected as breaking the compare-across-modes flow (Q3)
- R5: The menu keeps accepting 1–6 char seeds — the engine treats any string as a valid board, and a short seed is a legitimate private practice board; enforcing six would add a failure path for no real gain, while randomly dealt seeds stay six chars from the unambiguous alphabet by construction (Q4)
- R6: While latched, the play affordances' aria-labels name the seed ("Play Blitz with seed BTPDFY") — a screen-reader player must know the next game is seeded; zero visual change, metadata only (Q5)

- R7: The end overlay carries two replay buttons — "Play again" replays the game just played (its seed when it has one, the shared opening board otherwise) and "New game" deals a fresh random board in the same mode; "New game" ignores the latch — the overlay speaks for the game just played, the latch owns the menu entries (Q7, evolved from the user's two-button proposal; all menu games carry a 6-char seed, so plain replay covers them, and board-override games replay their captured opening digits)
- R8: In the wide layout the footer's children join the menu grid itself (the footer wrapper goes display: contents, so the seed card and the pills take the menu's own 1.1fr / 0.9fr tracks and can never drift from them) — the seed card keeps its content width but right-aligns so its right edge pins to the hero card's right edge, its max-width caps it at the track with the input shrinkable when the ✕ widens it, and How to play + Settings left-align to start where the mode rows start, centered within their own box so they never stretch to the card's height; the narrow single-column footer is untouched (Q8; mechanism fixed live after the first grid-footer version drifted 22px at mid widths — a separate grid resolves its fr tracks against its own content minima, which differ from the menu's)

**Open:** —

## 2. Copy-toast visual and motion

**Status:** 🟡 OPEN

**Context:** The user wants to grill the toast's visual and motion — the pill popup that confirms "Link copied to clipboard" (and "Share failed") after a share action. Raised mid-discussion of #1; grilled after #1 closes.

**Open:** Q1 — the toast's visual and motion
