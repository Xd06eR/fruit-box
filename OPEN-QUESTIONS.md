# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure. WebAudio unlocks on first pointer interaction ([DESIGN.md §Aesthetic Direction](DESIGN.md#aesthetic-direction)); no mute or volume control exists in Settings today.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event (start with `/grill-with-docs #4` when picked)

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses

## 7. Parked UI and ADR-hygiene observations

**Status:** 🟡 OPEN

**Context:** Three observations surfaced during earlier walks and were parked awaiting the user's call (none is scheduled work yet):
1. Menu `Use seed` stays lit on an empty input and silently does nothing (`src/app/main.ts:437-441`; `game.md §Seeds` rules "an empty input does nothing", so the question is whether the button should dim/disable like the HUD tools).
2. Pre-0079 ADR bodies use `, ` where two docs meet in canonical link lists (noted as 15 records in earlier audits); a repo-wide mechanical pass over frozen bodies needs owner approval.
3. Settings' fixed 172px showcase stage (ADR-0030) overflows a 320px window at 200% CSS zoom (160px local width).

**Open:** Q1 — the user decides whether any of the three parked items becomes scheduled work

## 8. Result link action button fill

**Status:** 🟢 RULED

**Context:** On `/r/<code>` (valid result link), `Play this board` is a wood-gradient pill while `New board` and `Menu` use a flat `var(--paper)` (`#fffdf4`) fill (`src/app/styles.css:1486-1504`, ruled in ADR-0094 Second Amendment / ADR-0098). The user wants the plain-white button(s) changed to the gradient of the in-game end-of-game overlay's `Play again` / `New game` buttons. Code fact: those overlay buttons (`src/app/styles.css:182-206`) use the base-button paper-to-cream gradient `linear-gradient(180deg, var(--paper), #ffe4b0)` with 16px radius, not the wood gradient. Side-by-side preview: `.scratch/design-previews/design-system-preview.html`.

- R1: On `/r/<code>`, `New board` and `Menu` switch from flat `var(--paper)` (`#fffdf4`) to the in-game overlay's base-button paper-to-cream gradient `linear-gradient(180deg, var(--paper), #ffe4b0)`; `Play this board` stays the sole wood-gradient primary action — matches the overlay buttons the user named while preserving the primary/secondary hierarchy.
- R2: All three result-link actions keep one shared shape: the `999px` pill radius (`8px 20px` padding, `1rem` weight 800, 44px min-height, 2px `--wood-line` border, `0 4px 0 var(--wood-edge)` hard lip), matching `Play this board` and the result mode pill — only the secondary fill changes, no mixed 16px/999px radii. Hover (`brightness(1.04)` under `@media (hover: hover)`), active press (`translateY(3px)`, 1px lip), `:focus-visible` ring, and High contrast (`#ffffff → #ffe4b0`) inherit from existing base-button rules.

**Open:** none — Q1 resolved by R1; Q2 resolved by R2 (all three actions stay 999px pills; fill-only change)
