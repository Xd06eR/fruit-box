# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 01. Settings instant visual feedback — Display and Motion previews

**Status:** 🟢 RULED

**Context:** the Settings screen changes things that are invisible from the screen itself: the Display group changes apple artwork + digit shadow (apples appear only in-game), and the Motion group changes the throw (visible only when clearing). High-contrast ink/paper/wood and Zoom already give live global feedback on the settings screen. The user wants instant visual feedback per option for review. Mechanism facts: the apple is a single `<symbol>` driven by CSS custom properties (a showcase apple inherits the live state with zero extra CSS); settings apply globally and instantly on change.

- R1: Both Display and Motion get previews — Motion is doable and suggested (Q1)
- R2: One shared showcase area ~~with a single apple~~ SHARED by both groups — per-option swatches would crowd the settings page with too many elements (Q2); the apple count is superseded by R5 (two apples)
- R3: The showcase sits at the top of the Settings screen (below the title, above the groups): ~~one digit-carrying apple~~ digit-carrying apples (two per R5) on a small gingham cloth scrap (Q3)
- R4: The showcase follows committed selection only — settings already apply instantly, so selecting is reviewing; one path for pointer, touch, and keyboard (Q4)
- R5: The Motion preview shows a full mini clear on TWO apples: a simulated pointer (Windows-style arrow cursor) drags the rubber band diagonally over the pair, its fill flips at sum 10, then the outcome — Full throws both apples, Reduced vanishes them instantly; the drag gives the vanish its cause, so Reduced no longer reads as a glitch (user). User-tuned values: sweep 200ms, sum-10 hold 240ms, throw at 0.625× the reference scale (`SHOWCASE_SPEED`), Reduced vanish 500ms, reset = both flights done + 30ms; stage = two 72px cells (digits 3+7) with 14px padding, band pads 4px outward, pointer is an 18px arrow cursor
- Rejected: per-option inline swatches — one swatch per option is too many elements on the settings page
- Rejected: hover/focus temporary preview — two sources of truth (previewing vs applied), and no hover on touch
- Rejected: single-apple outcome-only Motion preview — an apple vanishing with no cause confuses (superseded by R5)

**Open:** none — Q1 → R1, Q2 → R2, Q3 → R3, Q4 → R4; R5 ruled in conversation

## 02. Hint and reveal presentation — overlay visibility and highlight visuals

**Status:** 🟢 RULED

**Context:** two defects. (1) The end-of-game overlay is a full-screen fixed modal with a 50% dark backdrop; the Reveal button marks the solution rects on the board but leaves the overlay up, so the solution renders behind the dimmed backdrop and the panel — the player cannot see what Reveal showed. (2) Hint and reveal share one visual language — per-apple drop-shadow glows differing only in hue (hint blue `#2b7fff` 6px, reveal green `#1e9e38` 5px): a color-only distinction with no connection to the game's rectangle/rubber-band vocabulary. Facts: hint marks persist until the next hint; reveal marks persist; the solution is a greedy non-overlapping sample, so reveal rects never overlap.

- R1: Overlay hide model — the panel gains a "View board" button that hides the overlay and leaves the board completely unmarked (the self-test: can I still find more without the solution); Reveal solution = View board + solution marks (Q1)
- R2: Hint visual = marching ants — a dashed outline with a light fill around the suggested rect, marching to alert the eye; deliberately distinct from the drag-select visual; under Reduced motion the dashes stand still (Q2)
- R3: Reveal visual = green outlines only around each remaining solution rect, no dimming (Q3)
- R4: The return path is the top-right HUD button with a state-driven label — "End" during play, "Results" once the game is over — reopening the overlay; post-game Undo/Hint are disabled; no floating chip (user's proposal, endorsed: zero new elements)
- R5: With the overlay hidden post-game the rubber band stays live — it evaluates and turns red at sum 10, but release never clears and never plays the invalid sound (the self-test completes: drag to verify a found rect); the view layer has no status gate and clearing is already gated in `commit` and the engine, so this is the zero-cost behavior (Q4)
- Rejected: floating Results chip — a new floating element when the existing top-right button carries the role with a label swap
- Rejected: H1 rubber-band ghost as the hint — reads as an in-progress drag; transferred to #03 as the help-page image candidate
- Rejected: H3 corner brackets — a camera-focus metaphor foreign to the game
- Rejected: R1 dim-the-rest spotlight — the user prefers the board undimmed (chose R2)
- Rejected: post-game view-only board (band suppressed) — suppressing costs code and breaks the self-test loop; the band is the verification tool

**Open:** none — Q1 → R1, R4; Q2 → R2; Q3 → R3; Q4 → R5

## 03. Introduction and help pages

**Status:** 🟡 OPEN

**Context:** the game has no introduction anywhere — a new player lands on the menu with no explanation of the rules. The H1 rubber-band-ghost visual rejected for hint in #02 is a candidate for help images: it shows the drag gesture frozen. Queued behind #02.

**Open:**
- Q1 — scope and form: what the intro/help covers (rules, gesture, modes, seeds) and whether it is one page or per-context tips
- Q2 — entry point: a menu button, a first-run prompt, or both

## 04. Gingham tile sizing — the board's scaling rule and the showcase match

**Status:** 🟢 RULED

**Context:** the board's gingham tile was meant to scale with the cloth (`1.05cqw`), but the cqw sat on the cloth's own background — an element is never its own query container, so it silently fell back to the viewport width and the tile:apple ratio drifted with window size (the user spotted it in-game). Fixed by moving the gingham to a `.board-cloth::before` child layer, where cqw resolves against the cloth. Post-fix the ratio is a near-constant 0.186–0.187 across viewport sizes (measured at 1064px and 1500px). The #01 showcase scrap initially used fixed 10.5px tiles, matching the board at no size.

- R1: Apples-relative scaling everywhere — the board's tile is cloth-relative (the `::before` fix restores the documented intent); the showcase tile derives from the same ratio (0.186 × the 72px showcase cell = 13.4px), so the background-to-apple ratio never differs between board and showcase or across window sizes (Q1)
- Rejected: fixed-px tiles system-wide — the tile's density relative to the apples would drift with window size (chunky on phones, dense on large windows); also supersedes the baked scaling rule for no gain
- Rejected: showcase tracks the live board tile via JS — duplicates the board's layout formula, fragile

**Open:** none — Q1 → R1

## 05. Leaf and stem follow the Colors states

**Status:** 🟢 RULED

**Context:** the apple's leaf gradient (`#a5d94f → #4f9b26`), leaf outline (`#3f7d1d`), and stem (`#7c4a22`) are hardcoded in the symbol; Light colors and High contrast recolor only the body, so the leaf and stem stay saturated against the pale or high-contrast body. The user ruled they must follow the states.

- R1: Leaf gradient, leaf outline, and stem become per-state variables alongside the body vars (user directive)
- R2: The values are the theme-consistent set — Light pales the leaf/stem the way it pales the body, High deepens them the way it deepens the body outline; one set per state, no variant exploration, reviewed via the side-by-side views (preview page #05 section + the live Settings showcase) (Q1). Light: leaf `#cdeba0 → #7fbc63`, line `#5e9440`, stem `#a5754a`. High: leaf `#8fc73a → #3d7d1a`, line `#1e4a0c`, stem `#46280e` (body ramp stays Normal)

**Open:** none — Q1 → R2

## 06. Board drag band mispositioned under UI zoom

**Status:** 🟡 OPEN

**Context:** with the Settings zoom at anything but 100%, the in-game rubber band draws at the wrong position and size: the drag handlers measure with `getBoundingClientRect()` (post-zoom px) but write `style.left/width` (local px), so at zoom 200% the band renders at twice the pointer's geometry (verified live with real mouse input during the #01–#05 pre-commit review; the selection logic itself is correct — only the band visual is off). The throw's flight geometry (`boardView.flyAway` reads rects for its bounds) shares the mixed-unit pattern. The Settings showcase had the same defect and fixed it with `offset*` local measurements; the board fix follows the same direction. Deferred to a future session (user call).

**Open:**
- Q1 — fix the drag band (and audit the throw geometry) in local px, mirroring the showcase's `offset*` approach
