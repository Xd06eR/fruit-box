# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 5. How to play and Settings review

**Status:** 🟢 RULED

**Context:** The user wants to review and refine the whole How to play page (content, staged-scene figures, sweep playback, and layout) and the Settings screen (showcase, Motion, Display, and Zoom controls) together, walking section by section from the user's comments first. Canonical homes: `docs/design/app.md` §Help screen and §Settings screen, `DESIGN.md` §Help and §Settings; prior rulings in ADR-0009–0013, 0030, 0034–0037, 0053, 0066–0069.

- R1: Remove the Scoring and Modes and tools sections from How to play whole — scoring (`Best N/170` on the menu, the HUD score pill, `Score N/170` on the end overlay) and mode quotas (`120s · 3 undo · 3 hints` etc. on the menu rows) are already shown in the game, and mini-game instructions should be a quick look rather than repeat the UI. How to play drops from seven sections to five: The goal, The drag, The release, Gaps are fine, Seeds.
- Rejected: keeping the Modes/Time/Undo/Hint table (plus the Hint and stuck sentences) and the Scoring/Perfect! line in Help — redundant with the menu hint lines, HUD, and end overlay, and adds reading load to a quick-look page.
- R2: Remove the Gaps are fine section from How to play — The release's staged scene already encloses cleared cells inside its red sum-10 box (`2 . 3` over `. 5 .`), so non-adjacent apples and empty cells counting as nothing are shown visually, and empty cells inside a dragged rectangle are intuitive in common puzzle games. How to play drops to four sections: The goal, The drag, The release, Seeds.
- Rejected: keeping a dedicated Gaps are fine card and scene — repeats what The release's figure already shows and adds a third auto-playing scene to a quick-look page.
- R3: Merge The goal, The drag, and The release into one How to play section, The move, with a single staged figure (`HELP_SCENES.move`, the sum-10 red-beat scene whose opening sweep already demonstrates the drag), leaving two sections — The move and Seeds. Rewrite the copy in the menu and in-game voice: "box" (not "rectangle" or "enclosing"), "add up to 10", no internal jargon ("HUD" becomes "at the top"), and no narration of visible visual effects (the yellow selected edge and red sum-10 fill are left for the figures to show) — the text carries only how to play and the rules. Final copy: The move — "Drag anywhere on the board to draw a box. Let go when the numbers add up to 10 to clear them. On a touch screen, one finger draws and two fingers scroll." Seeds — "Menu games show a 6-character seed at the top. Type a friend's seed and press Use seed to play the same board."
- Rejected: keeping The goal as a separate card (repeats the merged text and the menu tagline "Drag a box around apples that add up to 10. Clear them all!"); keeping separate The drag and The release cards (splits one continuous gesture across two cards and plays the same sweep twice); narrating visible effects such as "Apples inside get a yellow edge." and "The box turns red..." (obvious from the screen and figures); spelling out "any other total clears nothing." ("when the numbers add up to 10 to clear them" already states the condition).
- R4: Refine the Settings screen's layout and copy — (1) order the groups Display → Motion → Zoom so the instant color re-skin sits directly below the shared apple showcase; (2) style the Zoom dropdown to the app's paper-and-wood chrome (44px min-height tap target, 2px wood border, 14px input radius, custom chevron, matching focus ring), replacing the unstyled 26px native select that broke the DESIGN.md §Spacing tap-target floor; (3) tighten three option hints in the plain menu voice: Auto "Follow your device's setting", Reduced "No animations — apples vanish instantly" (covers hint march and transitions too, symmetric with Full's "Play all animations"), High contrast "Darker text, bolder outlines".
- Rejected: replacing the Zoom dropdown with a − / + stepper (changes the ADR-0013 dropdown control and crowds narrow rows when styling the select fixes both defects); leaving the native select unstyled (26px height violates the 44px tap-target floor and clashes with the card chrome).
- R5: Keep the Help scene's playback unchanged — a 200ms simulated-pointer sweep auto-plays once when half of the scene scrolls into view, freezes on the red sum-10 beat (the apples never fly away), and Replay animation replays that sweep; under Reduced motion the scene is the static end frame from first paint with Replay hidden. The throw keeps its dedicated preview in Settings → Motion and its reveal in live play.
- Rejected: auto-playing the throw in Help or adding a manual second step for it — technically feasible via `sampleThrow` against the stage bounds (as the smaller Settings showcase proves), but the frozen red sum-10 frame is the teaching aid and would vanish on scroll or need an artificial apple reset, while the throw already has its preview home in Settings.

**Open:** none — Help playback settled in R5; R1–R5 awaiting bake

## 6. Whole-app UI/UX review

**Status:** 🟢 RULED

**Context:** After the How to play and Settings refinements (#5), the user asked for a whole-app UI/UX scan with the same approach — plain, quick-read copy, visible-state clarity, layout/format consistency against `DESIGN.md`, and live verification across screens and display states — then proposals put to the user for decision.

Live scan (Chrome, desktop 1280×900, narrow 360×800, compact 600×900 portrait transpose, High contrast, first-run prompt, end overlay, valid/invalid result routes, copy toast) surfaced six candidates, ruled in R1:

- R1: Apply all six whole-app UI/UX refinements — (1) menu Blitz/Zen Play buttons always carry their mode in the accessible name ("Play Blitz" / "Play Zen", or "Play <Mode> with seed <code>" when latched); (2) Normal-mode `--muted` darkens from `#96774f` to `#82623e` on the same hue line to clear WCAG AA 4.5:1 on the darkest paper stop `#ffe4b0` (4.51:1; 5.47:1 on `--paper`); (3) `.hud-score` and `.result-score` use `font-variant-numeric: tabular-nums` so Baloo 2 digit widths stay fixed; (4) `.seed-input:focus-visible` uses the app's 3px `var(--focus)` ring; (5) button, `.menu-hero`, and `.menu-row` `:hover` rules gate behind `@media (hover: hover)`; (6) the Result route's fresh-board button reads "New random board" and `.result-actions` centers; plus `text-wrap: pretty` on `.settings-hint` and `.help-section p` and an orchard-yellow `::selection` (`rgba(255, 200, 40, 0.45)`).
- Rejected: keeping "Play Fruit Box" for a random board in the shared mode (ambiguous beside "Play this board"); leaving Normal `--muted` at `#96774f` (3.36:1–4.08:1 on paper surfaces, below WCAG AA).
- R2: Keep Settings radio circles at a fixed 20×20px (`flex-shrink: 0` on `.settings-choice input`) — narrow or zoomed rows wrap the hint text instead of compressing the circle into an oval (~14px wide).

**Open:** none — R1 and R2 settled, awaiting bake

