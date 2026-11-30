# 0001 — OG card rendered by satori + resvg-wasm

**Status:** accepted

**Context.** The OG preview image must render at request time inside a Vercel serverless function: no persistent backend, no network access at render time, no bundler pipeline. `@vercel/og`'s published node/edge builds turned out to run only inside a bundler (`Dynamic require of "fs"` in plain Node; the edge build uses bundler-only `?module` wasm imports).

**Decision.** Compose `satori` (HTML/CSS element tree to SVG) and `@resvg/resvg-wasm` (SVG to 1200x630 PNG) directly in `api/ogRender.ts`. Fonts are inlined as base64 TTF modules. Apples and gingham are embedded images, not composed elements. Canonical spec: [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** `@vercel/og` (rejected: bundler-only builds fail in plain Node); request-time Google Fonts fetch (rejected: a network dependency at render time); WOFF2 font payloads (rejected: satori's opentype.js reads TTF only).

**Consequences.** `react` becomes a server-side-only dependency (satori needs element trees; the client bundle never ships it). Wasm assets resolve via `require.resolve` of package export-map subpaths so bundlers trace them. Rounded elements are expensive (satori emits one SVG mask per borderRadius; resvg scales superlinearly in masks), so card artwork is embedded images rather than composed elements.
