# Design System — Fruit Box

## Product Context

- **What this is:** a web puzzle game recreating [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/) (the official game) with refinements: drag a rectangle around apples whose digits total exactly 10 to clear them.
- **Who it's for:** casual puzzle players on desktop and mobile.
- **Space/industry:** casual web puzzle (Game Saien, Two Dots, NYT Games).
- **Project type:** web app (game).
- **Fidelity stance:** game rules and experience follow the official; visuals are judged on their own merit, never on official fidelity.
- **Mode per surface:** menu / game / result = Operate (task-focused tool UI); help = Read (how-to reference); the Open Graph (OG) preview card = Experience (expressive showcase).

## Aesthetic Direction

- **Direction:** Playful/Toy-like × Organic ("orchard crate"): saturated candy colors tamed by warm wood and cream.
- **Decoration level:** intentional — wood grain gradients, gingham cloth, apple gloss are material, not stickers.
- **Mood:** a nostalgic web game: apples scattered on a picnic cloth, not tiles in a grid.
- **Sound:** WebAudio-synthesized effects (no asset files), unlocked on first pointer interaction. Three voices: clear (a pop pitched up by the number of apples in that clear; the throw's sound half), invalid (a soft low blip, the only failed-release signal), and click (UI actions).
- **Memorable thing:** the throw — cleared apples arc off the board in opposite pairs, a scripted rise handed over to a real-gravity fall.
- **Theme:** light only (daylight orchard). Dark mode is a non-goal.

## Typography

- **Display/Hero:** Baloo 2 ExtraBold — wordmark, headings, big score. Bouncy and chunky, closest to the official wordmark's energy.
- **Wordmark:** single-color wood (`--wood`) with the white/dark shadow (`0 2px 0 #fff, 0 5px 0 rgba(74,42,16,0.25)`).
- **Body/UI:** Nunito 400/700/800/900 — buttons, HUD, result pages. Already bundled in the OG renderer, so game and OG card share one voice.
- **Board digits:** Baloo 2 800 in white at `46cqw` of the cell, nudged down `translateY(3%)` for optical centering against the stem; round strokes blend the digit into the apple. The dark-red legibility shadow's per-state behavior lives in [§Color](#color).
- **Loading:** self-hosted variable woff2 (OFL) in `public/fonts/`; the OG renderer's inlined fonts live in [sharing.md §OG preview image](docs/design/sharing.md#og-preview-image).
- **Scale:** title `clamp(2.6rem, 9vw, 4rem)`; result score `clamp(2rem, 6vw, 3.2rem)`; overlay title `1.7rem`; buttons `clamp(14px, 1.4vw, 17px)`; score chip `clamp(15px, 1.6vw, 20px)`; mode chip `clamp(15px, 1.5vw, 19px)`; seed chip `clamp(13px, 1.3vw, 16px)`; small labels `0.85rem`.

## Color

- **Approach:** committed — warm wood and cream carry the page, apple red owns the pieces, a fresh green gradient owns the timer's remaining-time fill, selection yellow appears only while dragging.
- **Wood:** hi `#c68b52`, mid `#8f5a2b`, lo `#6f421d`, edge `#4a2a10`, line `#5c3617`; board-frame gradient `#a9713c → #7c4c22`.
- **Page ground:** fixed radial glow `#fff9ec → #ffeecb → #ffdfae` from top center; paper/inlay `#fffdf4` (buttons, chips, overlay panel); cream `#fff7e6` (toast text).
- **Ink/muted:** text `#5b3a1e`, secondary `#96774f`.
- **Cloth:** mint `#f2f9e3`; gingham `rgba(150,200,105,0.22)` as isolated squares (square:gap = 3:1, SVG tile), never stripes and never a 1:1 checkerboard. The tile is `1.05cqw` — 1.05% of the cloth's content width — keeping the tile-to-cell ratio near 0.19 at every window size (0.1785 on untimed boards, up to ≈0.20 on narrow timed ones); under the portrait transpose ([§Layout](#layout)) the tile is `1.79cqw`, holding the same ratio against the wider cells. The gingham draws on a child layer of the cloth: the cloth is an inline-size container, and an element is never its own query container, so the cqw on the cloth's own background would fall back to the viewport width.
- **Apple:** body ramp `#ffb3a0 → #fb5b48 → #e82c25 → #b80f1a`, body outline `#9c1018` (3 units of the apple's 100-unit viewBox, hidden while selected), leaf gradient `#a5d94f → #4f9b26` with outline `#3f7d1d`, stem `#7c4a22`, lower-body shade `#8f0d16` at 38% opacity. Every apple carries a soft drop shadow (`0 3px 3px rgba(80,35,10,0.28)`); selected apples tighten it (`0 2px 2px`) so it reads as extending onto the yellow edge.
- **Rubber band:** border cyan `#06b6d4`, 2px, constant; fill yellow `rgba(255,200,40,0.28)` turning red `rgba(232,44,37,0.45)` at sum 10.
- **Selected apples:** edge `#ffea00` (20-unit stroke on the apple's 100-unit viewBox) with a black hairline `rgba(0,0,0,0.75)` on its outer rim (20.5-unit rim stroke, ≈0.1px visible at game cell size).
- **Semantic:** warn `#d9481f` (the stuck banner and the New-best marker), hint `#2b7fff` (the hint rectangle's outline and fill), reveal `#1e9e38` (the solution rectangles' outlines and fill), focus `#2f7de1`.
- **Colors variants (Settings):** the palette above is the Normal state; the Light colors and High contrast states change only color values, the board digit's text-shadow, and the rubber band's fill alphas — layout, artwork shapes, and spacing never change. The digit's Normal-state shadow is `0 2px 0 rgba(122,14,5,0.6), 0 0 4px rgba(122,14,5,0.5)`, a legibility need rather than decoration: the apple gradient's light highlight sits under the digit's top half.
- **Light colors:** lightens the apple artwork only — the official's Light Colors feature semantics (cloth, frame, and digit color unchanged): body ramp `#ffd0c4 → #fd8a76 → #fd6554 → #e2574f`, body outline `#cf5a52`, lower-body shade `#b8564f`, leaf gradient `#cdeba0 → #7fbc63` with outline `#5e9440`, stem `#a5754a`. The digit drops its text-shadow in this state.
- **High contrast:** maximum-strength separation: text ink `#0d0600`, secondary `#33200a`, paper `#ffffff`, wood darkened (hi `#a06a35`, mid `#6b3f18`, lo `#46280e`), wood line `#120801`, wood edge `#0a0400`, apple body outline `#3d0409`, leaf gradient `#8fc73a → #3d7d1a` with outline `#1e4a0c`, stem `#46280e`; the board digit's text-shadow strengthens to `0 2px 0 rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.9)`; the rubber band fill strengthens to `rgba(255,200,40,0.62)` yellow and `rgba(232,44,37,0.75)` at sum 10.

## Spacing

- **Steps:** 6.4 / 12 / 20 px (0.4 / 0.75 / 1.25 rem, `--space-1/2/3`).
- **Tap-target floor:** interactive controls keep a 44px minimum height; apple cells are exempt — they scale with the board, and 17 columns of 44px would force the horizontal scrolling the board never does ([§Layout](#layout)).
- **Density:** comfortable; the board keeps a margin of plain cloth on all four sides so the grid never touches the frame.

## Layout

- **Approach:** hybrid — game screen is grid-disciplined (one HUD row, more in the compact state; the board takes the rest), menu/result are centered single columns.
- **Game screen:** HUD (mode chip, seed chip when seeded, score chip, Undo/Hint/End) above the board frame on a `clamp(8px, 1.2cqw, 16px)` column gap; the frame's padding is `clamp(6px, 1.2cqw, 16px)`. Inside the frame the cloth holds the 17×10 grid with a cloth margin on all sides (padding `clamp(12px, 2.6cqw, 36px)` of the game-screen container; in the regular state the grid↔timer gap equals the cloth padding, so the timer sits centered in the right margin), apples filling their cells edge to edge (100%), touching like the official game. The timer is a single drain track (`rgba(74,42,16,0.18)` track, remaining-time fill gradient `#7ed957 → #37a94b`) of thickness `clamp(8px, 1.2cqw, 14px)`: a vertical pill in the cloth's right margin in the regular state, a horizontal track above the grid in the compact state. Untimed modes show no timer element.
- **Board width:** `min(1220px, 100%, max(calc((100dvh / var(--zoom) - 150px) * 1.7), 75%))` — visibility-first with a playability floor: the height term keeps HUD + board on one screen where the height allows; below 75% of the available width the floor wins and the height overflow scrolls vertically. The board never scrolls horizontally — it always fits the available width.
- **Adaptation is space-driven:** every game-screen layout dimension is local-anchored — px, %, or cqw against the nearest container: the named `game` container on `.game-screen` for the board column, `#app` (the unnamed root container) for the game screen's own gap, since an element is never its own query container, and the cloth for the timer's thickness. Raw viewport units never appear in board formulas (the one dvh term divides out the zoom), and width-based media queries stay out of layout (zoom-blind); the portrait transpose keys on the viewport's aspect ratio, which zoom cannot change. Type sizes keep their [§Typography](#typography) clamps — their px floors hold at every width. Zoom reads as a smaller local viewport, so screen size and zoom share one behavior.
- **Compact state:** when the `game` container is 800px or narrower, the HUD stacks into deliberate rows (the chips row, then Undo/Hint/End spread across their own row; chips compress to 8px 12px padding and 0.1em letter-spacing), wrapping further on the narrowest screens, and the timer moves to its horizontal track above the grid.
- **Portrait transpose:** when the viewport aspect (width ÷ height) is 3/5 or below, the board shows as 10 columns × 17 rows — the frame's aspect-ratio flips to 10/17, the height term drops out of the width formula (`min(1220px, 100%)`: a 17-row board fit to height would shrink cells hard for a no-scroll gain only in a narrow band of near-square windows, so width wins and the height overflows to scrolling when it must), and the gingham tile rescales to hold its tile-to-cell ratio against the wider cells ([§Color](#color)). The transpose is presentation-only: the logical grid, seeds, and scores are identical in both orientations. The result screen's replay board keeps the landscape presentation.
- **Border radius** in px: cards/panels 22, buttons 16, chips 999, rubber band 4; board frame 26, cloth 16, grid 10; inputs and the mode chip 14.

## Motion

- **Approach:** intentional-functional; 120ms fast transitions, ease-out-expo.
- **Rubber band:** follows the pointer as a rectangle in pixel space (not snapped to cells); a drag may start anywhere on the board frame (wood, margins, timer), not only on the cloth. The fill flips yellow → red instantly when the enclosed sum hits exactly 10 (no transition, no numeric sum ever shown). Enclosed apples get the yellow edge while dragging.
- **Hint and reveal marks:** rectangle-level marks positioned in percent of the grid so they track board resizes; each mark's box sits 2px inside its rectangle's boundary, so edge-adjacent reveal outlines keep a 4px gap and never touch. The hint is marching ants — a 2px dashed outline (`6 4` dash, square corners) with a `rgba(43,127,255,0.10)` fill, marching on a 0.9s linear loop; only one hint shows at a time, replaced by the next. The reveal is one static outline per surviving solution rectangle (all its cells still uncleared) — 2px `#1e9e38`, 4px radius, `rgba(30,158,56,0.10)` fill.
- **The throw (clear animation):** each cleared apple flies a two-phase arc — a scripted rise, then a real-gravity fall. All values are reference px at cloth width 512 and scale with the cloth (`× cloth width/512`). The rise: the apple launches upward at a launch speed vy ∈ 250–600 px/s and decelerates at a constant rate to zero at an apex h ∈ 0.5–150 px above the launch point, taking t = 2h/vy; h and vy share one uniformly sampled percentile, interpolated linearly across the two ranges (linked — a low throw is always gentle, a high throw brisk). The fall: from the apex, constant gravity `2000 × cloth width/512` px/s² owns the descent until exit. Horizontal: a width w ∈ 0.5–50 px, sampled uniformly and independently of the h↔vy percentile, maps to a launch speed vx = √(2·2000·w), capped at vy (the 45° rule — the launch vector never drops below 45° from horizontal). Directions pair within each clear: one left and one right per pair, each pair's assignment drawn independently, the pairs dealt in the grid's row-major cell order (the same order in both board orientations), an odd leftover's direction random. Spin follows a diminishing power curve (34° × (reference vx/50)^0.5 over the flight) with direction matching travel (rightward = clockwise). The apple exits through the left, right, or bottom cloth edge and is removed only when fully out of view — the removal-bounds margin is 0.75× the cell size, so a rotating apple is not culled while still partly visible; it never vanishes mid-air. Flight time is pure physics with no clamp: the flight ends at the first exit edge, whether the apple is still rising or already falling, drawn as 13 keyframes uniform in time. The digit rides inside the apple cell, so number and apple fly as one entity.
- **Controls:** buttons press down physically (3px translate; the hard shadow collapses 4px → 1px); mode cards lift 2px on hover.
- **Timer:** drains continuously from the top of the vertical track (from the right of the horizontal track in the compact state). The fill shows relative time on a total-granted scale — time left ÷ (mode limit + total refund seconds granted this game) — so a Blitz refund never pins the track at full and no clamp is needed: time left never exceeds granted. Undo does not revoke a grant, and re-clearing after an undo grants again. Classic has no refunds, so its denominator stays at the limit. The near-empty track is the only low-time signal.
- **Reduced motion:** resolved from the Settings Motion option onto `html[data-motion]` — Auto follows `prefers-reduced-motion`, Reduced and Full override it, and an OS-level change re-resolves only while Auto is selected. The throw, transitions, and the hint's march gate on the resolved attribute; when reduced, cleared apples are removed instantly with no flight and the hint's dashes stand still.

## Settings

- **Controls:** native labeled inputs — radio groups and a dropdown — grouped in fieldsets, each option a short bold label plus one small hint line (0.85rem, weight 700, `--muted` on the paper surface — the mode-card hint's size and weight, recolored for paper).
- **Showcase:** one shared stage below the title previews the Display and Motion options — a gingham cloth scrap (14px padding, tile 13.4px = 0.186 × the 72px cell, the width-capped timed board's tile-to-cell ratio) holding two 72px digit-carrying apples (3 and 7, a sum-10 pair). The Display options re-skin it live (settings apply globally, so the stage inherits the active state); selecting or re-selecting a Motion option plays a one-shot preview: a simulated 18px arrow cursor drags the rubber band diagonally over the pair (200ms sweep, the band 4px outside the pair, the fill flipping red as the sweep lands and the apples taking the selected edge), holds 240ms from the sweep's end, then plays the outcome — Full plays the real throw model sampled at 0.625× the 512 reference scale, Reduced vanishes the apples instantly and returns them after 500ms; after a Full flight the apples return once both flights end (+30ms). The stage is aria-hidden (the option hints carry the same information), and its geometry is measured in local px so the preview holds at every zoom level.
- **Motion group** (legend "Motion"): **Auto** ("Follows your device's motion setting"), **Reduced** ("No throw animation — apples vanish instantly"), **Full** ("Play all animations"). Resolution per [§Motion](#motion).
- **Display group** (legend "Display"): **Normal** ("The standard look"), **Light colors** ("Paler, softer apples that are easier on the eyes"), **High contrast** ("Darker text and stronger outlines"). Palettes per [§Color](#color). One radio trio, not independent toggles: Light colors lowers contrast for eye comfort while High contrast raises it for legibility, so the two intents can never be active at once.
- **Zoom group** (legend "Zoom"): one row, **App size** ("Make everything bigger or smaller") — a dropdown of seven fixed levels (50%, 75%, 100%, 125%, 150%, 175%, 200%), default 100%, right-aligned in the row at natural height; only the dropdown is clickable — the row's text is not a hit area (the radio rows' whole-row activation does not extend to this row). Applied as CSS `zoom` on `<body>`: px, rem, and cqw scale with it, while vw and dvh stay anchored to the un-zoomed viewport — the reason board layout is local-anchored and state-keyed per [§Layout](#layout). `#app` divides its `100dvh` min-height by the zoom factor, so the app shell's min-height stays exactly viewport-height at any zoom. 100% applies no zoom.

## Help

- **Figures:** The drag, The release, and Gaps are fine each carry a live staged scene built from the real board components (`.cell` with the apple SVG, the `.selection` band, a gingham cloth scrap), so the figure is the game's look by construction and the Display settings re-skin it; no image files, never a drawn illustration. Each scene is an 8×5 grid in a mid-game state (some cells already cleared) with fluid cells (a 532px max scene, the 64px reference cell) and a tile that scales with the scene (2.24% of its width = 0.186 × the reference cell, the width-capped timed board's tile-to-cell ratio). The band hugs its apples' bounding box. The scenes are aria-hidden; the section text carries the same information.
- **Playback:** a scene sweeps like the Settings showcase — a simulated pointer drags the band from the rectangle's top-left to its bottom-right (200ms, the showcase's sweep) — then freezes at its beat: The drag yellow (4+2+1), The release red (2+3+5), Gaps are fine red across cleared cells (1+2+3+4); the apples never clear. The frozen frame sits in percent of the scene so it tracks resizes. Each scene auto-plays once when half of it scrolls into view and carries a Replay button; under Reduced motion the scene is the static end frame from first paint and the Replay button hides.

## Do's and Don'ts

- Do keep the board one continuous cloth: cleared cells return to plain cloth, never to visible socket tiles.
- Do draw apples as the authored inline SVG: leaf, stem, and small specular highlights kept clear of the digit.
- Do paint the rim and edge strokes behind the body fill so only their outer halves show, and paint stem and leaf last so the yellow edge never covers them.
- Do keep the cloth and grid `user-select: none` so a drag never selects text.
- Do draw the gingham as isolated squares with consistent gaps; stripes and 1:1 checkerboards are defects.
- Do keep the rubber band's border cyan at all times; only its fill changes state.
- Do wrap selected apples in the yellow edge with the hairline on the outer rim only; the apple's own dark-red body stroke is removed while selected so the yellow sits on the red body.
- Don't show numeric sums, scores, or any text during a drag.
- Don't give a failed release any visual feedback (no flash, no shake); the soft invalid sound is the only signal.
- Don't use black or dark outlines for contrast anywhere except the 0.1px hairline on the selected-apple edge and the board digit's dark-red legibility shadow (per-state behavior per [§Color](#color)); contrast comes from color alone.
- Don't let cleared apples fade, shrink in place, or vanish mid-air; they always complete their flight out of the cloth.

Decision history and rationale live in [docs/adr/](docs/adr/README.md); this doc states only what IS.
