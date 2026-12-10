# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 9. Marks follow the board's transpose

**Status:** 🟢 RULED

**Context:** A hint or reveal box is placed in percentages of the grid for the orientation of that moment. When the board transposes (a phone turns, a window narrows past the 7/10 aspect), the box keeps the old orientation's percentages and frames other cells until something replaces it. ADR-0040 records that as cosmetic and self-healing; with a hint staying on the board while valid (ADR-0077) and Hint doing nothing meanwhile (ADR-0076), a misplaced hint now persists until the board changes.

- R1: Marks re-place themselves when the board transposes: a hint or reveal box drawn in one orientation moves to the same cells in the other.
- R2: The board view re-places its own marks — the orientation switch (`data-board` on `#app`) notifies it as it changes, and each mark moves to the same cells in the same instant the board flips, keeping its node so the hint's march does not restart — the smallest change, and the same visible result as the alternative — Rejected: making the marks grid items of the board so the flip carries them unaided (no script, but a second grid layer, a new placement rule, and a replacement for the percent placement and its tests)
- Rejected: cancelling an in-progress drag when the board transposes — a rotation with the pointer held down does not occur in normal play; reproduced with a scripted drag, it commits a rectangle the player never drew

## 11. Reveal solution on a board with nothing left

**Status:** 🟡 OPEN

**Context:** A finished board can hold no valid box: stuck when the game ended, or fully cleared. There, Reveal solution closes the overlay and draws nothing — the toggle reads pressed and the board carries no mark. Game over also hides the stuck alert, so nothing on screen says that no box was left. The control reads available and gives nothing: a lit-but-dead control, the state the HUD's Undo and Hint buttons disable out of.

**Open:** Q1 — what Reveal solution does on a finished board with no valid box: disabled with the overlay saying why, enabled and answering the press, or something else
