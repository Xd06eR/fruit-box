# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 01. Pop duration in the throw

**Status:** 🟢 RULED

**Context:** the throw's pop (scale 1 → 1.15) spans the first 8% of the flight, so its duration scales with flight time — a 4s flight pops for 0.32s before the apple moves. Flagged as a likely defect during the throw-motion redesign (a fixed 90–120ms was proposed) but never ruled.

- R1: the pop is a fixed 90ms, independent of flight time — the pop is the "clear registered" feedback beat and its perceptual job is unrelated to flight length; 8% failed both extremes (28ms, invisible, on a 0.35s hop; 320ms, reads as lag, on a 4s flight). Ruled in the preview Pop lab: four synchronized lanes on one parabola (8% vs fixed 90/105/120ms) across 0.6s / 1.2s / 3s flights. The change touches the `flyAway` keyframes in `boardView.ts` and [DESIGN.md §Motion](DESIGN.md#motion).
- Rejected: proportional 8% of flight time (the failing status quo above); fixed 105ms and 120ms (live candidates in the lab; 90ms won on feel).

**Open:** Q1 (proportional 8% vs fixed duration) → settled by R1.

## 04. Site metadata leftovers (SEO)

**Status:** 🟢 RULED

**Context:** the accessibility baseline audit (Lighthouse) also flagged non-accessibility items nobody scoped: the app shell has no meta description, robots.txt reported invalid, llms.txt nonstandard (SEO score 82). The `/r/:code` result routes already get a per-result description injected server-side, so any shell-level meta description must not duplicate onto those pages. Recorded per the write-down rule for out-of-scope findings.

- R1: the app shell gains a meta description — `Drag a rectangle around apples that total exactly 10. Can you clear the whole box?` (reuses the `metaFor` fallback sentence, one voice). The shell is the site's only indexable page (`/r/` pages are noindex), so its description is the single search-snippet control point. `buildResultHtml` switches from inject-before-`</head>` to marker-replacement (the title pattern), so a `/r/` page never carries two descriptions.
- R2: llms.txt ruled out of scope — a normal web game has no agent use case, and unlike a static robots.txt the file would need ongoing maintenance; revisit only if the convention stabilizes.
- R3: the shell gains OG tags (`og:title`, `og:description`, `og:image`, `twitter:card`) so a shared home link renders a social card — today it shows a bare URL because the shell carries zero OG tags (the `/r/` routes get theirs server-injected). The OG image already exists at `/api/og`; `buildResultHtml` replaces shell OG tags via the same marker pattern so `/r/` pages never duplicate. Scope extension beyond the original entry, approved by the user.

- R4: serve `public/robots.txt` with `User-agent: *` + `Allow: /` — nothing disallowed, so `/r/` pages stay crawlable for social crawlers and their noindex meta keeps them out of the index. Value is audit hygiene (kills the Lighthouse "invalid robots.txt" finding; `/robots.txt` currently 404s) plus a standard home for future crawler rules.
- R5: the shell's `og:url` and `canonical` link carry the production origin `https://fruitbox10.vercel.app`, hardcoded — a static shell cannot template per-deploy origins; preview-deploy cards pointing at production are accepted, and per-deploy origin injection is rejected as build complexity for a cosmetic gain.

**Open:** ~~Q1~~ → settled by R1 + R2; ~~Q2 (robots.txt)~~ → settled by R4.
