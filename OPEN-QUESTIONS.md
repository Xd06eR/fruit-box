# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 1. UI rebuild — the entire UI, the cover page first; flexibility throughout

**Status:** 🟢 RULED (menu fully settled — build and bake pending)

**Context:** Started as "UI should adapt to screen size and state change"; mid-grill the user named the real intent: rebuild the entire UI — the cover page (menu) is not good enough. The two flexibility pains stay as defects the rebuild must not reintroduce. The game screen already carries space-driven adaptation (compact state, portrait transpose, board-width formula, zoom — ADR-0038/0039/0040, ADR-0013).

- R1: Scope is all five screens (menu, game, result, settings, help) — "UI should adapt" is a whole-app stance.
- R2: The existing adaptation decisions stand (space-driven layout, compact state, portrait transpose, board-width formula, zoom); this work extends them, never re-opens them — deferred to the grill recommendation at Q4.
- R3: Pain 2 fix — the score chip holds a constant width: the variable numeric part gets a min-width sized to the widest case ("170/170"), so digit growth never resizes the chip or shifts HUD siblings. Nunito's digits are already equal-advance, so no tabular-nums is needed.
- R4: Pain 1 fix — the menu buttons leave the top-right corner; in the rebuilt menu they land in an in-flow footer row beside the seed entry (the corner placement was never deliberated in ADR-0036/0009). Placement settled by R7.
- R5: Sequencing — the menu is the pilot screen; the settled visual language then propagates to game / result / settings / help one screen at a time. R3 (score chip) ships immediately, independent of the rebuild; R4 lands with the menu rebuild.
- R6: The aesthetic direction survives: style, tone, palette, materials (wood, gingham, candy apples, Baloo 2 / Nunito, light-only) all stay — only layout and format change.
- R7: Cover composition locked (variant A from the preview board): centered brand banner (wordmark + tagline) on top; one big Classic card with its play disc on the left — the disc is the affordance, the whole card is the click target (hover lift); the other modes as two thin paper rows under “More ways to play” on the right, whole row clickable with a Play pill inside; footer row shares one line: boxed seed card (paper, content-width input ~150px) + Play seed + How to play + Settings; ~~the share result control is a small pill button beside the best-score line, not bare text~~ SUPERSEDED → R10. Phone keeps the same order stacked full width, seed stays a boxed card. Rejected at the preview: the tile-grid launcher (modes dominate, brand shrinks — the user eliminated it after live comparison). Hero visual rulings: the card carries a single apple artwork with a drop shadow (rejected: a three-apple cluster — reads as scattered decoration, the user reverted it live); the card stretches to equal the two rows plus the label beside it (the user's "one card left equal two cards right"); the interior whitespace around the vertically centered content is intentional breathing room. The seed stays 6 characters (rejected: lengthening it — the seed feeds the mulberry32 PRNG, the 31-char unambiguous alphabet gives ≈887M combinations, and lengthening buys no functional headroom while hurting typeability and the bit-packed share payload of ADR-0006); the seed input narrows to content width (~150px).

**Pains (worked one at a time):**
1. Phone-width menu: the wordmark and the How to play button overlap. Confirmed live: `.menu-actions` is `position: fixed; top/right 14px` (215×44px), the menu is vertically centered, so overlap hits whenever the visible height drops under ~715px at 390w (title band enters the buttons' band; horizontal intersection 18px at 390w). Landscape phones always hit it.
2. HUD score chip shifts layout as the score grows. Confirmed live: chip width 114.1 → 123.1 → 132.1px for 1 → 2 → 3 digits, sliding up to 18px and shifting HUD siblings. Nunito digits are already equal-advance (no intra-count jitter), so the count change is the whole effect.

**Open:**
- ~~Q1: pain 1 fix direction~~ → R4 (settled by R7)
- ~~Q2: pain 2 fix direction~~ → R3
- ~~Q3: rebuild scope and sequencing~~ → R5
- ~~Q4: aesthetic direction~~ → R6
- ~~Q5: what "not good enough" means~~ → folded into Q6's forcing pains
- ~~Q6: cover composition~~ → R7 (variant A locked from the live preview board)
- R8: Cover tagline — "Drag a box around apples that add up to 10. Clear them all!" (mechanic + goal; the OG meta description is a separate surface and keeps its own text).
- R9: Mode hint copy — one three-item structure for all modes, "time · undo · hints", with Blitz's refund folded into the time slot: Classic “120s · 3 undo · 3 hints”, Blitz “60s (+1s/clear) · 3 undo · 3 hints”, Zen “Untimed · ∞ undo · ∞ hints”. Seconds as the “s” suffix (rejected: mm:ss “2:00”, word-form “120 seconds” — both too long for Blitz's slot). Each hint is a set of no-break slots, so wraps land only on the “·” separators. The help screen's Modes-and-tools table must carry the same values at bake — “same values” means the numeric quotas; the table keeps its own word form (“120 seconds”), it is a separate surface whose wording stands.
- R10: Share control — a compact share-icon button (arrow-out-of-box glyph), not text: at the row's action end beside the Play pill, at the card's top-right corner on the Classic hero. Menu share stays (sharing an old best is a real use); the end overlay keeps its own share.
- R11: Build-execution rulings (menu rebuild): the share button renders only when a record exists (the old disabled button is gone); the menu best line drops the record date (the locked mockup shows “Best X/170” only; the date stays in storage); the “Play a friend's seed (Classic mode)” hint line under the seed row is gone (placeholder + help screen carry it); the whole card/row click is a div-level convenience — the real buttons (disc, Play pill, share icon) stay the focusable, labeled controls; the help screen's Modes-and-tools table needed no edit (its numeric quotas already matched R9; its word form is its own surface's and stands); hover gating behind `@media (hover: hover)` was not ported (the app gates no hovers anywhere — a global gate is separate work, surfaced as a proposal).
- R12: Row mode names are 1.6rem — the user's live-tuning override after seeing the built menu (“Blitz and Zen should be larger text, they are the title”), superseding the mockup's 1.3rem. Ratified by the user. The rejected variant C's 1.6rem crates were the same value; rows and crates now agree on name size. Convention note: menu buttons keep the app's global hover (brightness only) — the mockup's per-pill hover lift was not ported.
- R13: Menu-screen ground — the menu carries its own layer of the page radial glow (`.menu::before`, same #fff9ec → #ffeecb → #ffdfae gradient), because the body ground is sized to the viewport and spreads the glow too thin; the layer is sized to the menu box so the distribution matches the locked preview (pale at the banner, warm at the footer) and masked at all four edges so it melts into the body ground with no seam; the body ground is unchanged for the other screens. The user's parity demand, restated after the first layer warmed the top too: the preview is pale-to-warm over the menu's own height, not uniformly warm.
- ~~Q7: mode hint copy~~ → R9
- ~~Q8: cover tagline~~ → R8
- ~~Q9: share-control placement~~ → R10
