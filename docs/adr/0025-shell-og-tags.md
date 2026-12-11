# 0025 — Shell OG tags with the production origin hardcoded

**Status:** accepted

**Context.** Sharing the home link on social media rendered a bare URL: the shell carried zero OG tags, while the `/r/` result routes got theirs server-injected. The OG image asset already existed (`/api/og` renders a generic branded card without a code).

**Decision.** The shell carries the full social-card set — `og:type`, `og:title`, `og:description`, `og:url`, `og:image` (the generic `/api/og` card), `og:image:width`/`og:image:height`, `twitter:card`, and a `canonical` link — inside the marked SEO block that the result route replaces (ADR-0024). Absolute URLs carry the production origin `https://fruitbox10.vercel.app`: a static shell cannot template per-deploy origins. Canonical spec: [sharing.md §Site metadata](../design/sharing.md#site-metadata).

**Considered options.** Keep the metadata scope minimal — description only (rejected: the home link is the site's front door, and the bare-URL share was the reported defect); per-deploy origin injection (rejected: build complexity for a cosmetic gain — preview-deploy cards pointing at production are acceptable).

**Consequences.** Preview deployments serve home-page cards whose URLs and image point at production.

**Amendment.** ADR-0095 adds `og:image:alt` (`Fruit Box — drag a box around apples that add up to 10`) to the shell's social-card tag set inside the marked SEO block; the production-origin hardcoding and the preview-deploy consequence stand. Current spec: [sharing.md §Site metadata](../design/sharing.md#site-metadata).
