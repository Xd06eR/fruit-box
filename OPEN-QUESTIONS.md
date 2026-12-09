# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per #2 R6, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 5. Menu wordmark relative sizing

**Status:** 🟡 OPEN

**Context:** The menu wordmark carries two independent per-layout clamps — narrow `clamp(2.8rem, 13cqw, 4.2rem)` (styles.css `.menu-banner .title`), wide `clamp(3.2rem, 5.8cqw, 4.8rem)` (styles.css wide query). Measured curve (viewport width → wordmark font): 360→44.8 · 516→64.5 · 640→67.2 (narrow cap) · layout switch ~650→**drops to 51.2** (wide floor) · 900→51.2 · 1100→61.9 · 1400→76.8 (wide cap). The wide formula was tuned for the desktop grid and never checked for continuity at the 641px container switch: the narrow side exits capped at 67.2px while the wide side enters floored at 51.2px. The user found the non-monotonic "big > small > big > super big" curve weird.

- R1: the wordmark must be monotonic — its size really tracks the screen size across the layout switch — the user's ruling
- R2: the wide-layout clamp is `clamp(4.2rem, 10.5cqw, 4.8rem)` — continuous with the narrow cap at the 641px switch, keeps the 4.8rem desktop cap — option (a), the user's pick

**Open:** Q1 → R2 · Q2 (full-type audit) — done, findings below

- R3: the hero mode name is one clamp for both layouts, `clamp(2.1rem, 5.4cqw, 2.6rem)` — the old fixed pair (2.1rem narrow / 2.6rem wide) are its floor and cap, so it grows through the switch instead of jumping 33.6→41.6px
- ~~R4: the tagline is `clamp(1rem, 2.6cqw, 1.05rem)` — 1rem is the inherited default it read at on narrow, 1.05rem the wide value; no more switch step~~ SUPERSEDED → R5 (the user asked for a touch larger before R4's first verification landed)
- R5: the tagline is a touch larger, `clamp(1.05rem, 2.75cqw, 1.15rem)` — 16.8px on phones (the value desktop always read at), 18.4px cap — candidate B, the user's pick after an A/B/C live comparison
- R6: the "More ways to play" label is 0.85rem (was 0.78rem) — candidate B; it stays a fixed value, not a clamp
- R7: the row mode names are 1.7rem (was 1.6rem) — candidate B; fixed value
- R8: the hero hint is 1rem and the row hints and best lines are 0.9rem (were 0.95rem / 0.85rem) — candidate B; fixed values
- R9: the seed chip is 0.85rem, the Play pill 1rem, the ghost pills 0.95rem (were 0.8 / 0.95 / 0.92) — candidate B; fixed values
- R10: the seed chip rides 2px above its vertical-align anchor (`transform: translateY(-2px)`) — Baloo's glyphs sit high in the line box, so the box center reads visibly below the mode name's optical center; the user spotted the misalignment. The lift first shipped hero-scoped because a wrapped row chip floated, then R11's two tiers shrank the wrap zone to the <~310px floor and the user ruled the rows need the same lift — it now sits on the base `.seed-chip` rule, all chips alike
- R11: the chip stays on the mode name's line — the user's ruling. `.menu-rows` is its own inline-size container (`container: rows / inline-size`) with two tiers: below a 420px column the rows tighten (gap 8, padding 14px 12px, share button 40px wide, Play pill 8px 14px); below 320px — raised from 300 in the soundness gate, which measured a ~15px wrap band for worst-case wide-glyph codes at columns 301–315 — the controls drop to their own right-aligned line (the tier-2 block sits after `.menu-row-main`'s base rule; at equal specificity the later rule wins). The seed card tightens under a 400px #app container (gap 8, padding 14px 12px, its pill 8px 12px, the input's horizontal padding to 12px) so the latched card shows the full 6-character code including the widest glyphs — the gate caught the block losing to the base `.seed-card`/`.seed-input` rules on source order, fixed by moving it after them. The gate also caught the latched card's min-content pinning the wide grid's left track (grid items default to `min-width: auto`), squeezing the rows column across the 661–758px band and snapping ~30px on release — fixed with `min-width: 0` on `.menu-footer .seed-card`, after which the track follows 1.1fr and the documented max-width cap engages. `.pill-btn` is `white-space: nowrap`; `.menu-footer > *` keeps `align-self: start` and `.menu-footer .menu-pills` rides `align-self: center` — the user's ruling. Verified after the gate: 360 (QWERTY fits) · 661 rows 254.6 · 758 rows 293.6 no snap · 810 (col 314.5, controls dropped) / 835 (col 324.5, controls inline) seam exact · 1280 (share 44); chip on the name's line at every width, no horizontal overflow down to 280px

- Q3 → R3 · Q4 → R5 (R3 live-verified monotonic: 360→44.8/33.6 · 640→67.2/33.6 · 700→71.3/36.7 · 900→76.8/41.6; R5 curve 360→16.8 · 640→17.6 · 900→18.4)
- R12: the settings group legends and choice labels are 1.05rem, the hints 0.9rem (were inherited 16px / 0.85rem) — candidate B; fixed values. The settings screen's text is tuned; groups and choices read one step up from the help-adjacent body default
- R13: the help section h2s are 1.1rem and the paragraphs 1.05rem (were 1.05rem / inherited 16px) — candidate B; fixed values
- R14: the first-run prompt tracks the screen like the result menu — the user's ruling. Its title mirrors the end overlay title's clamp, `clamp(1.5rem, 2.4cqw, 1.85rem)` scoped to `#app > .overlay` (the prompt is #app's direct child; the base `.overlay-title` returns to 1.7rem as the shared fallback) — 24px at this tab, 29.6px cap. A non-breaking space joins "Fruit Box?" so a wrapping title never splits the brand. The user found 32px (a tuning candidate) too large; the clamp's floor replaces the long-standing fixed 1.7rem
- R15: the first-run prompt's panel and buttons take the end overlay's scoped clamps too — the user's ruling, wanting the two dialogs the same, with two refinements: both overlays' button font floor is **14px**, not the 13px bake 7 shipped (`clamp(14px, 1.4cqw, 17px)` on both — 13px under-read against the wood title), and the prompt panel's width is its own thicker read, `clamp(16rem, 32cqw, 26rem)` with `max-width: 100%` (the user ruled a larger height-to-width ratio than the result menu's 20rem/44cqw/34rem). Padding and gap clamps and the button min-height/padding clamps mirror the result menu, all resolved against #app where the end overlay resolves against the game screen
- R16: the prompt's wording is variant A — "New to Fruit Box?" with "How to play" and "Skip"; the user found the old "First time playing Fruit Box?" / "I know how to play" odd. The skip button's accessible name and the dialog's aria-label carry the new wording; the earlier non-breaking-space brand join is moot with the new title
- Q5: menu secondary type — row names 1.6rem, hints 0.85rem/0.95rem, best lines, the "More ways to play" label 0.78rem, seed chip 0.8rem, pill 0.95rem / ghost 0.92rem (both override the relative base-button clamp) — all fixed at every size
- Q6: settings + help type — settings hints 0.85rem with legend and choices inheriting body 16px; help section h2 1.05rem with paragraphs inheriting — all fixed; the help modes table is the only adaptive piece (stacks below a 360px container)
- Q7: the first-run prompt title — base `.overlay-title` 1.7rem, never relative (deliberately kept base when the end overlay scoped its clamps)

Verified relative, no action: the wordmark (R2), screen `.title` headers `clamp(2.6rem, 9cqw, 4rem)`, the base button `clamp(14px, 1.4vw, 17px)`, HUD timer/score/seed vw clamps, board digits 46cqw, the end overlay's scoped clamps (bake 7), the result route titles.
