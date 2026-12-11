# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 6. Whole-app UI/UX review

**Status:** 🟢 RULED

**Context:** After the How to play and Settings refinements (#5), the user asked for a whole-app UI/UX scan with the same approach — plain, quick-read copy, visible-state clarity, layout/format consistency against `DESIGN.md`, and live verification across screens and display states — then proposals put to the user for decision.

Live scan (Chrome, desktop 1280×900, narrow 360×800, compact 600×900 portrait transpose, High contrast, first-run prompt, end overlay, valid/invalid result routes, copy toast) surfaced six candidates, ruled in R1:

- R1: Apply all six whole-app UI/UX refinements — (1) menu Blitz/Zen Play buttons always carry their mode in the accessible name ("Play Blitz" / "Play Zen", or "Play <Mode> with seed <code>" when latched); (2) Normal-mode `--muted` darkens from `#96774f` to `#82623e` on the same hue line to clear WCAG AA 4.5:1 on the darkest paper stop `#ffe4b0` (4.51:1; 5.47:1 on `--paper`); (3) `.hud-score` and `.result-score` use `font-variant-numeric: tabular-nums` so Baloo 2 digit widths stay fixed; (4) `.seed-input:focus-visible` uses the app's 3px `var(--focus)` ring; (5) button, `.menu-hero`, and `.menu-row` `:hover` rules gate behind `@media (hover: hover)`; (6) the Result route's fresh-board button reads "New random board" and `.result-actions` centers; plus `text-wrap: pretty` on `.settings-hint` and `.help-section p` and an orchard-yellow `::selection` (`rgba(255, 200, 40, 0.45)`).
- Rejected: keeping "Play Fruit Box" for a random board in the shared mode (ambiguous beside "Play this board"); leaving Normal `--muted` at `#96774f` (3.36:1–4.08:1 on paper surfaces, below WCAG AA).
- R2: Keep Settings radio circles at a fixed 20×20px (`flex-shrink: 0` on `.settings-choice input`) — narrow or zoomed rows wrap the hint text instead of compressing the circle into an oval (~14px wide).

**Open:** none — R1 and R2 settled, awaiting bake

