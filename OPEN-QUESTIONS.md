# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure. WebAudio unlocks on first pointer interaction ([DESIGN.md §Aesthetic Direction](DESIGN.md#aesthetic-direction)); no mute or volume control exists in Settings today.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event (start with `/grill-with-docs #4` when picked)

## 5. Copy and link-preview refinement

**Status:** 🟢 RULED

**Context:** Favicon (Q4-C) and static 500-page styling (Q4-D) are ruled in R29–R34 and await the batch bake; the OG preview cards are baked in [sharing.md §OG preview image](docs/design/sharing.md#og-preview-image).

- R29: Favicon artwork is Variant B, the small-size-tuned `#apple` on a transparent background — same vector paths and Normal-state colors as `index.html`'s `#apple`, scaled 1.1× with a 4-unit body outline (up from 3), 5.6-unit stem (up from 5), and 1.15× specular highlights so the 16px tab reads ~14px wide with a crisp silhouette on light and dark browser chrome — beats Variant A (12.8px body, thin leaf at 16px) and Variant C (paper tile rim shrinks the apple to ~10px at 16px).
- R30: Favicon ships as two static files, `/favicon.svg` plus a 32×32 `/favicon-32.png` fallback — Safari ≤18.7 lacks SVG favicon support (Can I Use: Safari 26+), while Chrome/Edge 80+ and Firefox 41+ support it; listing the PNG first (`sizes="any"`) and the SVG second (`type="image/svg+xml"`) makes SVG-capable browsers fetch only the SVG while older Safari uses the PNG. The 180×180 `apple-touch-icon` stays out of scope.
- R31: Favicon assets live in `public/` rather than an inline base64 data URI — the browser and CDN cache one static fetch across `/` and `/r/<code>`, keeping `index.html` (which is also the `/r/<code>` HTML body) free of ~2 KB of repeated base64 per response.
- R32: The static 500 page (`ERROR_HTML` in `api/result.ts`) adopts the Option 2 paper-card layout — radial page glow, centered 22px-radius paper card (2px `#5c3617` border, `0 4px 0 #4a2a10` lip + soft seat + `inset 0 2px 0 #fff`), a 72px apple mark above the Baloo 2 `Fruit Box` wordmark, the existing message, and a wood-gradient `Back to Fruit Box` pill (44px min-height, 999px radius, `:focus-visible` 3px `#2f7de1` ring, reduced-motion safe) — replacing browser-default unstyled HTML while keeping copy, `noindex`, `no-store`, and zero error interpolation unchanged.
- R33: The 500 page loads same-origin `/fonts/baloo-2.woff2` and `/fonts/nunito.woff2` via inline `@font-face` with `font-display: swap` and system fallbacks — static `public/` assets are served outside the `/index.html` shell-fetch path, so the Baloo 2 wordmark renders whenever static assets are reachable and degrades cleanly to system fonts otherwise (progressive enhancement within ADR-0097's self-contained layout rule).
- R34: The 500 page links the same `/favicon-32.png` + `/favicon.svg` pair in `<head>` and reuses `/favicon.svg` as the card's 72px `<img>` apple mark at fixed 72×72 dimensions — one shared artwork file across shell, result route, and error page, with no layout shift if the image fails to load.
- Rejected: keeping the 500 page as unstyled browser-default HTML (looks unfinished next to the game); an inline base64 favicon in `index.html` (adds ~2 KB to every `/r/<code>` HTML response and defeats cross-page icon caching); a paper-tile favicon (shrinks the 16px apple to ~10px); adding a 180×180 `apple-touch-icon` (out of scope for Q4-C); duplicating an inline `<svg>` copy of the apple inside `ERROR_HTML` (second copy to maintain).

**Open:** None — Q4-C settled in R29–R31; Q4-D settled in R32–R34. Ready to build and bake together.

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
