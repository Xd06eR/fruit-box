# Fruit Box — Agent Rules

[AGENTS.md](AGENTS.md) is a symlink to this file; edit here, never there. Every line earns its place: work goes wrong without it, or the same problem has bitten twice.

## Decisions

- Fonts are self-hosted in `public/fonts/` (variable woff2, OFL). The OG card (the result link's preview image) is rendered server-side by satori (`api/og*.ts`), which needs font files inlined as base64 TTF modules under `api/`. Never re-add Google Fonts links; the app makes zero third-party requests.
- Share = copy the result link to the clipboard. No OS share sheet, no image download.

## Traps

- `api/` runs on Vercel's Node runtime with web-standard fetch handlers; zero-config builds do NOT support tsconfig path mappings, so no runtime `@/` alias imports there (type-only imports are erased). Package imports in `api/` must be static: Vercel's file tracing does not follow `createRequire`, so a required package's dependency closure never reaches the bundle and the function dies at cold start (`Cannot find module`). The render stack's wasm binaries (satori, resvg, harfbuzzjs) load by file path at runtime and are untraceable by nature, so `vercel.json` force-includes `node_modules/**/*.wasm` via `includeFiles`; `createRequire` remains only to resolve their paths.
- Vercel compiles `api/` to unbundled ESM: every relative import in the api graph must be an explicit file path with a `.js` extension (e.g. `../src/features/records/shareCode.js`), never a directory or barrel import — Node ESM throws `ERR_UNSUPPORTED_DIR_IMPORT` at cold start. `tsc`, vitest, and vite all accept the `.js` style, so local checks do not catch a violation.
- satori emits one SVG `<mask>` per rounded element and resvg scales superlinearly in masks (806 masks once cost 10.3s per render). In `api/ogCard.ts` the apples and gingham are embedded images. Never compose per-cell artwork from rounded divs.
- satori is not a browser: it sizes border-box (add padding outside the content size), flex lines compress when content exceeds a fixed container (give grid cells `flexShrink: 0`), absolute + `textAlign: center` does not center text (use flex centering), and it reads TTF only (no woff2).
- Testing the official [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/): headless Chromium crashes its CreateJS input pipeline; use chrome-devtools-mcp real Chrome.
- Synthetic PointerEvent drags (scripted tests) throw `NotFoundError` at `setPointerCapture` — pointer state is set before the throw, so the drag still completes; expect the console error, don't chase it.
- Profiling via chrome-devtools-mcp: an occluded window throttles the page's rAF (frame gaps pin at ~1000ms, or frames stop entirely) — bringToFront the page and health-gate the frame rate before trusting any measurement.

## Visual design

- Always read [DESIGN.md](DESIGN.md) before making any visual or UI decisions.
- [DESIGN.md](DESIGN.md) is the only home for visual design (colors, typography, spacing, sizing, layout tiers, artwork, presentation motion); [docs/design/](docs/design/) carries system design only (screens, boot, storage, rules, state predicates, copy, accessible names, contracts) and links to `DESIGN.md` for presentation — never write visual values into `docs/design/`.
- Do not deviate without explicit user approval.
- When reviewing or QA-ing UI, flag code that does not match [DESIGN.md](DESIGN.md).

## Documentation

- [DESIGN.md](DESIGN.md) — canonical visual design; implementation derives from it for presentation.
- [docs/design/](docs/design/) — canonical system design; implementation derives from these for behavior and contracts.
- [docs/adr/](docs/adr/) — decision snapshots.
- [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) — the design capture surface: rulings land as they are made; entries leave when finalized into `DESIGN.md` (visual) or `docs/design/` (system).

Any skill exploring a codebase or producing domain-facing text respects [ADRs](docs/adr/) covering the code being explored.
