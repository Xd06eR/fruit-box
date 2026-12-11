# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 11. Reveal solution on a board with nothing left

**Status:** 🟢 RULED

**Context:** A finished board can hold no valid box: stuck when the game ended, or fully cleared. There, Reveal solution closes the overlay and draws nothing — the toggle reads pressed and the board carries no mark. Game over also hides the stuck alert, so nothing on screen says that no box was left, and the overlay's title reads "Game over". A player can reach that overlay without ever reading the alert: in Classic, whose clears refund no time, the clear that leaves the board stuck can coincide with the timer reaching zero, and the alert then shows for a frame at most. The control reads available and gives nothing: a lit-but-dead control, the state the HUD's Undo and Hint buttons disable out of.

- R1: On a finished board that holds no valid box — stuck when the game ended, or fully cleared — Reveal solution dims and disables, as the HUD's Undo and Hint do whenever a press can give nothing ([game.md §Undo and Hint](docs/design/game.md#undo-and-hint)) — no dead press, no new feedback, and the icon row keeps its three seats. When the finished board holds valid boxes, the toggle of ADR-0064 and the marks of ADR-0078 stand unchanged.
- R2: When the game ends on a stuck board (apples remain and no valid rectangle exists), the end overlay's title reads "No moves left" in place of "Game over" — the ribbon's own words, carried by the title's existing style, so a player who never saw the ribbon still learns why the board ended. "Perfect!" is unchanged on a full clear, and "Game over" still covers an end or timeout with valid boxes left.
- R3: Once the game is over, the stuck ribbon stays hidden on the board — including when the player dismisses the overlay on a stuck-ended board to inspect or self-test it — the overlay's title already states why the game ended, and the ribbon's exits (Undo, End) no longer apply.
- R4: The end overlay's accessible name (`role="dialog"`) matches its visible title — "Perfect!", "Game over", or "No moves left" — one string drives both, fixing the existing mismatch where a Perfect! run announced "Game over".
- Rejected: keeping Reveal lit with an answering press or message — a dead press needs a new feedback string for a state the disabled button already shows; hiding Reveal from the icon row — shifts Share and Menu sideways between endings; keeping the stuck ribbon on the board after game over or restoring it on dismiss — the ribbon's exits (Undo, End) are no longer the live actions once the game is over, and it straddles the frame edge over the board; leaving the dialog's accessible name hardcoded as "Game over" — a screen reader would announce "Game over" over a visible "Perfect!" or "No moves left".

**Open:** Q1 — what Reveal solution does on a finished board with no valid box — settled by R1; Q2 — how a stuck-ended overlay says no moves remained — settled by R2; Q3 — whether the ribbon returns when a stuck-ended board is inspected — settled by R3; Q4 — whether the dialog's accessible name follows its visible title — settled by R4
