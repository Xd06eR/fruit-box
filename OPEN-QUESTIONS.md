# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (visual design → `DESIGN.md`, system design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 1. End-overlay medallion score lockup

**Status:** 🟢 RULED

**Context:** In the in-game result overlay, the apple medallion places the score numeral and `/ 170` on one baseline (`N` at `24cqi`, `/ 170` at `9.5cqi`, `margin-top: 10%`). At three digits (`170 / 170`) the lockup spans 64.1% of the medallion on desktop and 68.7% on a 360px phone: the `1` leaves only 0.9px to the apple's curved outline on desktop and overlaps it by 2.9px on phone, while the upper and lower body of the apple sit empty. The user wants the real score on top and the full score on the bottom, using the apple's vertical space with clear horizontal margins inside the whole apple.

- ~~R1: Stack the lockup vertically inside the unchanged 44% medallion — real score `N` on top (Baloo 2 800, `#fff`, `var(--digit-shadow)`), `/ 170` below (Nunito 800, `rgba(255,233,184,0.95)`, `text-shadow: none` in Light colors) — with the same DOM order and visually hidden `Score ` prefix, so card height and panel top padding stay unchanged. Starting sizes `27cqi` / `10.5cqi` with `3px` gap, centered horizontally and optically centered between the apple's top notch (`y = 27%`) and bottom notch (`y = 82%`) at ~54.5% of medallion height. Clears the curved outline by 11.3px on desktop and 6.3px on phone at `170 / 170`.~~ SUPERSEDED → R3
- ~~R2: Keep `/ 170` on the bottom line — matches the result card and OG preview card, keeps the accessible text `Score N / 170`, and stays compact above the bottom notch.~~ SUPERSEDED → R3
- R3: Show only the real score `N` inside the unchanged 44% medallion (Baloo 2 800, `#fff`, `var(--digit-shadow)`, `clamp(1.5rem, 29cqi, 4rem)`, `line-height: 0.95`), centered horizontally and at `margin-top: 9%` so its optical center sits at `y = 54.5%` between the apple's top notch (`27%`) and bottom notch (`82%`); remove `.overlay-medal-of` and its Light-colors shadow rule. The `/ 170` total is already visible on the HUD pill (`N/170`) and menu best lines (`Best N/170`). At `29cqi`, `170` measures 61.5px on desktop (vs 57.2px in R1) with 11.1px minimum clearance to the curved outline (vs 9.9px in R1), and 40.5px / 7.3px on a 360px phone (vs 37.7px / 5.3px); `33cqi` was rejected because `170` narrowed the curved-edge margin to 1.5px.
- R4: Keep the denominator for assistive technology only — the lockup renders a visually hidden `Score ` prefix and a visually hidden ` of 170` suffix around `N`, so screen readers announce `Score N of 170` while sighted players see only `N`.
- R5: Keep `/170` in the live HUD score pill (`N/170`) and remove it only in the end-overlay medallion. The HUD pill has no visible `Score` label (ADR-0052), so `/170` identifies the count and gives in-play progress pacing against the timer (ADR-0065); at the end-of-game medallion the total is already known.
- Rejected: 48% medallion (Option B — adds ~18px panel overhang/height on short landscape windows, against ADR-0107's 44% cap) and shrunk single-line lockup (Option C — shrinks the payoff numeral and leaves the upper and lower apple unused). Dropping `/170` from the HUD as well (rejected: saves only ~30px in an already slack center grid column while leaving the in-play counter unlabeled and losing remaining-board pacing).

**Open:**
- Q1 — lockup layout and medallion size → R1, superseded by R3
- Q2 — bottom-line wording → R2, superseded by R3
- Q3 — live in-app tuning of the medallion numeral → R3 (`29cqi`, cap `4rem`, `margin-top: 9%`, confirmed by the owner)
- Q4 — single hero numeral vs two-line lockup → R3
- Q5 — accessible name under single-numeral display → R4
- Q6 — whether the live HUD score pill also drops `/170` → R5 (HUD keeps `/170`)

## 2. HUD actions wrap before the 630px split breakpoint

**Status:** 🟢 RULED

**Context:** Between 631px and the HUD's true single-row content width, `@container game (max-width: 800px)` wraps `.hud-actions` onto row 2 before `@container game (max-width: 630px)` applies `flex-basis: 100%` and `.hud-end { margin-left: auto }`, leaving `End` / `Results` shrink-wrapped on the left of row 2 while the score pill sits on row 1's right. Across the real seed alphabet (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`, proportional Nunito), `CLASSIC` + `170/170` + `Undo 3 Hint 3 Results` measures 619.2px (`JJJJJJ`) to 678.9px (`WWWWWW`) at the ≤937.5px font floors, and 691.9px to 765.3px when the `vw` font clamps reach their caps under App size zoom > 100% on wide viewports (at 100% zoom the 75% board-width floor keeps wide viewports above 800px in the grid HUD).

- ~~R1: Raise the HUD actions split breakpoint from `630px` to `766px` (`@container game (max-width: 766px)`), covering the measured 765.3px worst case so no viewport, seed, score, or zoom leaves a wrap band with the actions shrink-wrapped on row 2. Keep the split layout unchanged (`Undo` / `Hint` left, `End` / `Results` right); update the `--hud-reserve` proxy comments (`630px` / `631` → `766px` / `767`) and canonical `DESIGN.md §Layout` accordingly.~~ SUPERSEDED → R2
- R2: Set the HUD actions split breakpoint to `680px` (`@container game (max-width: 680px)`), covering the measured 678.9px worst case across all windows ≤937.5px where the `vw` font clamps sit at their floors, so normal windows hold one row until it genuinely cannot fit. Keep the split layout unchanged (`Undo` / `Hint` left, `End` / `Results` right); update the `--hud-reserve` proxy comments (`630px` / `631` → `680px` / `681`) and canonical `DESIGN.md §Layout` accordingly.
- Rejected: `640px` (fixes only `RC9BBJ` at `170/170`, leaving wider seeds broken at floored fonts), `712px` (adds ~33px of early-split spare above the 678.9px floored-font max without covering zoomed wide windows), and `766px` (covers the 765.3px capped-font worst case under App size zoom > 100% on wide viewports, but splits normal windows into two rows with up to ~148px of spare on row 1).
- Disclosed cost: narrower seeds (`JJJJJJ` measures 619.2px floored), shorter labels (`End`, `ZEN`), or lower scores split into two rows with spare space on row 1 above their own wrap point; under App size zoom > 100% on wide viewports (where `vw` clamps rise up to 765.3px capped), a wide seed can still wrap unstyled between 681px and 765px — accepted by the owner in favor of delaying the two-row split on normal windows.

**Open:**
- Q1 — HUD split breakpoint leaving an unstyled wrap band above 630px → R1, superseded by R2
- Q2 — delay the two-row split threshold to avoid spare space on row 1 → R2 (`680px`)

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure. WebAudio unlocks on first pointer interaction ([game.md §Sound](docs/design/game.md#sound)); no mute or volume control exists in Settings today.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event (start with `/grill-with-docs #4` when picked)

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses
