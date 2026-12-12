# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure. WebAudio unlocks on first pointer interaction ([DESIGN.md §Aesthetic Direction](DESIGN.md#aesthetic-direction)); no mute or volume control exists in Settings today.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event (start with `/grill-with-docs #4` when picked)

## 5. Copy and link-preview refinement

**Status:** 🟡 OPEN

**Context:** Q4-B (the three OG preview cards) is settled in R23–R27 and ready to bake; Q4-C (favicon) and Q4-D (500 HTML page styling) remain open for the next session.

- R22: Scope — Q4-B bakes now as one batch; Q4-C and Q4-D stay open in #5 for the next session (the user deferred C and D at the close of the Q4-B walk)
- R23: Q4-B result and perfect cards — 400px left panel (padding `44px 40px`, content width 320px) with the shared `Fruit Box` wordmark + mode chip at top and score (`108px` Baloo 2) + `/ 170` (`30px` Nunito 800 in `--muted` `#82623e`) + CTA (`25px` Nunito 800) grouped at vertical center (`margin-top/bottom: auto`, 18px gap, no `space-between` dead gap); CTA reads `Can you clear them all?` below perfect and `Perfect!` / `Can you do it too?` on two lines at perfect. A perfect result (`score === 170 && cleared.every(Boolean)`) redraws the full opening board instead of an empty cloth; the same `isPerfect` predicate gates the `/r/` perfect meta description. Right side redraws the 17×10 board at `boardW = 676px` (`cell = 39.76px`, `7.5px` gingham tile = `0.189×` cell), inside a `744 × 465.65px` outer frame
- R24: OG apple rasterization — bake board and hero digits plus their two-layer digit shadow (and the body drop-shadow on hero apples) into cached apple PNGs (`appleSvgImage` + Baloo 2 vector outlines in `api/ogDigitPaths.ts`) instead of satori `<span>` textShadows — per-cell satori textShadow masks pushed a 170-apple render to ~6.9s; baked PNGs use the same vector artwork with the game's `translate(0 3)` optical drop. `ogRender.ts` installs a stable `rasterizeApplePng` reference idempotently so warm instances reuse the bounded cache. Frame and cloth `boxShadow`s sit on childless backing and overlay layers so the 170-cell grid is never wrapped in a filtered subtree
- R25: Q4-B generic card — Cozy Gap two-apple Picnic Crate — left column (`500px`, padding `56px 16px 56px 64px`) carries the `Fruit Box` wordmark (`84px`), `Clear them all!` (`54px` Baloo 2 ink), and `Drag a box around apples that add up to 10.` (`26px` Nunito 800, `line-height: 1.35`, `max-width: 410px`, 18px stack gap); right stage (`padding-right: 36px`) holds a compact `522 × 318px` `-3°` tilted wooden crate (16px frame padding, 3px `#5c3617` border, `linear-gradient(180deg, #c68b52, #8f5a2b 58%, #6f421d)`, 28px radius, `0 16px 30px rgba(96,54,16,0.18)` shadow) with mint gingham (`14px` tile, `14px` cloth margin, `inset 0 0 0 2px rgba(92,54,23,0.18)`) and two 236px hero apples `3` and `7` (`-10°` / `+9°` tilt, `translateY(5px)` / `translateY(-5px)`, `-16px` flex margin = ~32px visible gap). Two numbered apples were chosen over one because `3 + 7` hints at `3 + 7 = 10` without any UI overlay and fills the horizontal crate evenly; the fine `14px` weave was chosen over scaling gingham to `0.186×` apple diameter (`44px` tile, 48px or 64px margins) because the large apples need a small weave to stay visually balanced
- R26: OG wordmark (OG-specific tokens; `DESIGN.md` §Typography app wordmark is unchanged) — all three OG cards carry `Fruit Box` in Baloo 2 800, wood `#8f5a2b`, `letter-spacing: -1px`, `white-space: nowrap`, `0 3px 0 #fff, 0 6px 0 rgba(74,42,16,0.22)` at 84px on the generic card and `0 3px 0 #fff, 0 5px 0 rgba(74,42,16,0.22)` at 76px on result/perfect cards (305px wide inside the 320px panel, never wrapping)
- R27: Q4-B OG board and apple material (faithful reproduction of the live game's board chrome and shadows) — result/perfect frame uses the game `.board-host` styling: `linear-gradient(180deg, #a9713c, #7c4c22)`, 26px radius, 12px padding, 3px `#5c3617` border, `inset 0 2px 0 rgba(255,255,255,0.28)` top inner highlight, solid `0 4px 0 rgba(74,42,16,0.55)` bottom lip, and `0 10px 20px rgba(96,54,16,0.18)` soft seat on a childless backing plate; cloth uses 16px radius, 19px margin (2.81% of grid, matching the game's 2.83%), and a childless overlay carrying the game's exact `7.5px` gingham (`0.189×` cell) + `inset 0 3px 12px rgba(60,90,30,0.3), inset 0 0 0 2px rgba(255,255,255,0.6)` four-sided inset shadow. Baked board apples omit a body drop-shadow (baking a blur into 40px PNGs smudged the cloth, unlike the live DOM at 53px cells) and keep the game's exact two-layer digit shadow (`0 2px 0 rgba(122,14,5,0.6)` hard + `0 0 4px rgba(122,14,5,0.5)` halo at `translate(0 3)`); the two 236px generic hero apples keep a soft body drop-shadow (`dy: 3px`, blur: `3px`, `rgba(80,35,10,0.28)`) and `3.5px` hard digit shadow + halo
- Rejected (result board): CSS-shadow approximations that diverged from the live game — a top-only 14px dark-green gradient stripe in place of the four-sided inset shadow, a translucent `6px` bottom border, a 2px hard white border, and per-apple `<feDropShadow>` baked into 80×80 board PNGs — all four made the 40px-cell cloth look smudged or dirty in rendered review
- Rejected (generic card): full 17×10 numbered board with a small sum-10 box (built in an earlier Q4-B pass) — a dense board reads as a UI screenshot and confuses first-time viewers; result/perfect share cards keep the board
- Rejected (generic card): rubber band / selection overlay (cyan frame + yellow apple rims) on the branding key art — gameplay UI overlays clutter the front-door card
- Rejected (generic card): Picnic Emblem (centered paper card + symmetric fruit), The Throw (dotted diagonal flight arcs), scattered rotated apples in a flat crate ("just stacks many apples and rotates them"), Equation Poster (`[4] + [6] = 10` arch), Bold Scale Hero (deep wood color-block + cropped giant apple), Sticker Orbit (die-cut stickers around a 10 badge), and both hand-coded SVG perspective crates (top-down Picnic Crate v2 with draped cloth/nails/spills and isometric Harvest Crate v2) — perspective SVG crates looked "unreal and fake, not really inside the object"
- Rejected (generic card): upright/listed apple arrangements — Simple A (thin-bordered panel + 3 apples in a row), Simple B (container-free pair), Simple C (full-bleed gingham tablecloth), Blend 1–3 (crate row, gentle wave, 2×3 market pack) — "apples just listed there is boring"
- Rejected (generic card): larger apple counts — Plus A/B/C (7 apples) and Capsule 1–3 (4–5 apples) — "too much apples"
- Rejected (generic card): single hero apple `7` — two apples `3` and `7` communicate `3 + 7 = 10` and fill the horizontal crate more evenly; Airy Gap (~54px visible gap) — lost to Cozy Gap (~32px); scaled-up gingham weave (`44px` tile with 48px or 64px cloth margins, matching Settings Showcase's `0.186×` ratio) — big apples need a small weave to balance
- Rejected (result card): Variant B (yellow mid-drag fill on generic demo box — moot once generic dropped the board) and Variant C (360px panel / 726px board, ~2px smaller left-panel type) — Variant A's 400px panel gave cleaner single-line CTA fit

**Open:**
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
