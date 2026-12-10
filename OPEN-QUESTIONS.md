# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 8. Infinity seating in the HUD quota slot

**Status:** 🟢 RULED

**Context:** In Zen the quota slot's ∞ read a little low against the slot while digits read centered. The two shared one rule: Nunito has no ∞ glyph, so the mark is drawn by the OS font, whose ink center rests about 0.55px below a Nunito digit's at 14px (4.38px vs 4.92px above the baseline), and the slot's padding was tuned for the digit.

- R1: The unlimited slot carries its own padding, `0.5px 5px`: the ∞ lifts 0.5px so its ink center rests where a digit's does (both about 0.4px above the slot's geometric center, measured). Digit slots keep `1px 5px 0` and do not move; the menu's hint slots are untouched.
- Rejected: a 1px lift — reads a hair high.
- Known limit: the ∞ glyph belongs to the OS font, so the seating is measured on Windows; another OS's ∞ may rest at another height.

## 9. Marks follow the board's transpose

**Status:** ⛔ BLOCKED

**Context:** A hint or reveal box is placed in percentages of the grid for the orientation of that moment. When the board transposes (a phone turns, a window narrows past the 7/10 aspect), the box keeps the old orientation's percentages and frames other cells until something replaces it. ADR-0040 records that as cosmetic and self-healing; with a hint staying on the board while valid (ADR-0077) and Hint doing nothing meanwhile (ADR-0076), a misplaced hint now persists until the board changes.

- R1: Marks re-place themselves when the board transposes: a hint or reveal box drawn in one orientation moves to the same cells in the other.

**Gate:** user-time — the user schedules the build for a later session.

## 10. Hint on a stuck board

**Status:** 🟡 OPEN

**Context:** On a stuck board the HUD's Hint button stays enabled, and a press does nothing: no box, no sound, no announcement, and no quota consumed, because the engine finds no valid box. The stuck alert offers Undo and End and game.md offers no hint with it, but the button itself reads broken.

**Open:** Q1 — what a press does on a stuck board: the button disabled while the alert is up, the invalid-release sound as an answer, or something else
