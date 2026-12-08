# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per #2 R6, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 5. End menu buttons and sizing

**Status:** 🟢 RULED

**Context:** The end-of-game overlay carries six word buttons in one column (Share result, Reveal solution, Play again, New game, Menu, View board), all on the base button style whose font clamp is vw-anchored while height and padding stay fixed — on small screens the text shrinks but the button shells do not. The user wants Share result as an icon button on the menu share button's pattern, the whole overlay relative in size (buttons and text scale together), Play again and New game as clear icon buttons to cut reading load, the buttons reordered, and icon+word hybrid is on the table.

- R1: the overlay sizes relatively by the DESIGN.md house mechanism — every internal (title, stats, gaps, button height and padding, icon size) becomes a per-property `clamp(px floor, cqw, px cap)`, the vw font term goes, ~~cqw against #app~~ SUPERSEDED on the anchor by R7's correction (cqw resolves to the nearest ancestor query container, and the overlay lives inside `.game-screen` — the game screen's container is the anchor), button height holds the 44px tap floor — no em-based internals.
- R2: the six actions split by the preview-page intuitiveness test — Share result and Menu pass as bare icons (the existing share glyph; a home) and Play again and New game keep icon + text (a single circular arrow; a dice); ~~Reveal solution and View board fail the bare-icon test and keep their text.~~ SUPERSEDED → R3
- R3: Reveal solution goes bare icon with the lightbulb — "the answer" reads at a glance and the HUD Hint is a word pill, so no glyph collision; View board becomes a × close control at the panel's top-right corner — dismissing the dialog is the view, and reopening stays on the HUD's relabeled Results. The overlay's six word buttons become five: the hybrid replay pair, three bare icons (share, lightbulb, home), and the ×.
- R4: the bare icon buttons and the × close carry the menu share button's soft chrome — 2px wood border, soft 2px shadow, no slab; ~~the replay pair's chrome is part of Q2 and undecided.~~ SUPERSEDED — settled by R6 (the pair keeps the current base-button chrome).
- R5: the overlay drops the apples-cleared figure — scoring is 1 point per apple, so the score already is the apple count; the stats carry the score line (with its /170 denominator), the seed when present, and the New best marker.
- R6: the replay pair arranges side-by-side as full base-paper buttons (current chrome, icons added), with the icon row beneath in the order share, lightbulb, home; no wood-pill hierarchy.
- R7: the overlay grows with the screen, fullscreen included — "it is intended to be larger in full screen." The panel width itself is relative too, `clamp(20rem, 44cqw, 34rem)`, and the internal caps rise above the long-standing px (button height to 54, button font to 17, icons to 26, ~~panel padding to 24/16~~ RESTATED — panel padding runs uniform from a 16px floor to a 24px cap (the 16px inline cap lives on the button padding, which R7 never enumerated) — each cap chosen to bind within the game screen's own width cap, so the growth curve fully realizes instead of pinning below an unreachable number); the floors keep the 44px tap target and narrow-screen coherence. Wrapping is solved by the widening panel, not by shrinking the text. The sizing is scoped to the end overlay (`.game-screen`) — the first-run prompt keeps its long-standing fixed sizes.
- R8: Reveal solution is a toggle, not a one-shot — pressing shows the solution marks and dismisses the dialog (unchanged); pressing again clears the marks; the button carries `aria-pressed` and keeps its state across dialog open and close. The × close no longer clears marks or re-arms Reveal — dismissing the dialog leaves the board's mark state untouched. SUPERSEDES R3's "× clears marks and re-arms" clause.

**Open:**

- Q1 → R2 + R3
- Q2 → R4 + R6
- Q3 → R1
- Q4 → R2 + R3
