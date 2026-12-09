# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per #2 R6, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 6. Fix Hint

**Status:** 🟢 RULED

**Context:** Two defects in the in-game Hint — the HUD action (3 per game in Classic/Blitz, ∞ in Zen) that highlights one valid rectangle as marching ants.

- R1: Pressing Hint while a hint is already shown is a complete no-op — no quota consumed, no animation replay (the march never stops, so a replay adds nothing). A double-click currently burns a hint on the identical rectangle (the largest-area pick is deterministic on an unchanged board).
- R2: The shown hint rectangle must tightly wrap its live apples — its top row, bottom row, left column, and right column each hold at least one live apple. Empty edge rows/columns read as the hint not matching its apples (the box visibly larger than the set it hints); interior gaps between apples are fine and stay legal everywhere else in play. Always satisfiable: shrinking a valid rectangle to its live bounding box leaves the sum and live count unchanged, so the hint shows the picked apples' bounding box.
- ~~R3: The pick stays largest-area among valid rectangles; R2's shrink applies to the pick. (No fallback question arises: every valid rectangle has a tight form.)~~ SUPERSEDED → R4
- R4: The pick is the valid rectangle holding the most apples — one point per apple, so the most a single clear can score; ties go to the top-most, then left-most candidate. R2's shrink applies to the pick.
- Rejected: largest box area — empty cells count toward the area, so a two-apple rectangle spanning many gaps can beat one holding more apples.

**Open:** Q1 — named the two defects → R1, R2; Q2 — the gappy fallback → mooted by R2 (every valid rectangle has a tight form); Q3 — the pick's criterion → R4

## 7. Fix Reveal solution

**Status:** 🟡 OPEN

**Context:** The user wants to fix Reveal solution — the end-overlay toggle that draws the sampled solution rectangles (those whose cells are all still uncleared) as green static outlines; keeps its state across dismiss and reopen. Two suspected defects: the outlines include empty cells, as the Hint's did (#6 R2); and a further one the user has seen but not yet described.

- Diagnosis of the first suspicion: not reproducible. Reveal does not share the Hint's mechanism. The Hint enumerates valid rectangles on the live board at each press, so its pick could span emptied cells; the reveal set is sampled once from the full opening board (greedy non-overlapping, smallest first) and only the rectangles whose every cell is still uncleared are drawn, so a drawn outline never contains an empty cell. Checked on a 32-apple game: 16 outlines expected, 16 drawn, none containing an empty cell. The filter has carried this shape since the first commit.

**Open:** Q1 — the further Reveal solution defect the user will describe

## 8. Infinity seating in the HUD quota slot

**Status:** 🟢 RULED

**Context:** In Zen the quota slot's ∞ read a little low against the slot while digits read centered. The two shared one rule: Nunito has no ∞ glyph, so the mark is drawn by the OS font, whose ink center rests about 0.55px below a Nunito digit's at 14px (4.38px vs 4.92px above the baseline), and the slot's padding was tuned for the digit.

- R1: The unlimited slot carries its own padding, `0.5px 5px`: the ∞ lifts 0.5px so its ink center rests at the slot's center, where a digit's already rests. Digit slots keep `1px 5px 0` and do not move; the menu's hint slots are untouched.
- Rejected: a 1px lift — reads a hair high.
- Known limit: the ∞ glyph belongs to the OS font, so the seating is measured on Windows; another OS's ∞ may rest at another height.
