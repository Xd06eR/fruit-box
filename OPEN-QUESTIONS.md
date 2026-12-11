# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure. WebAudio unlocks on first pointer interaction ([DESIGN.md §Aesthetic Direction](DESIGN.md#aesthetic-direction)); no mute or volume control exists in Settings today.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event (start with `/grill-with-docs #4` when picked)

## 5. Copy and link-preview refinement

**Status:** 🟡 OPEN

**Context:** Only the visual refinements below remain open from the copy, link-preview, and Result-route walkthrough.

**Open:**
- Q4-B — OG preview card visual (`api/ogCard.ts`; current renders from the real satori + resvg pipeline at `.scratch/og-review/after-generic.png`, `after-result.png`, `after-perfect.png`): (1) generic card's right side is empty cloth with one giant digit-less apple, so first-time viewers cannot tell it is a 17×10 numbered-apple sum-10 game; (2) the 340px left panel wraps widows (`to 10.`, `all?`, `it too?`) with large vertical gaps; (3) `/ 170` still hardcodes pre-0090 muted ink `#96774f` (`api/ogCard.ts:20`) instead of `#82623e`; (4) perfect 170/170 renders an empty board. Constraints: apples and gingham stay embedded images (never per-cell rounded divs — satori mask cost, repo `CLAUDE.md`); Nunito/Baloo 2 inlined TTF; content stays inside ADR-0004's center-crop safe area; check legibility at ~300–500px chat-preview width. Present variants side by side in `.scratch/design-previews/design-system-preview.html` (re-run `embed-fonts.py` after edits; Vite dev does not serve `/api/og`, so render via `.scratch/og-review/vitest.config.ts`).
- Q4-C — favicon (`index.html:6` is empty `<link rel="icon" href="data:," />`): candidate is a small apple icon derived from the existing `#apple` SVG artwork (inline data URI or `public/` asset, zero third-party requests).
- Q4-D — static 500 HTML page styling (`ERROR_HTML` in `api/result.ts:70-86`): semantic and `noindex`/`no-store` already shipped in R9, but visually unstyled browser-default HTML; decide whether to add a few lines of inline paper/wood CSS or keep it minimal.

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
