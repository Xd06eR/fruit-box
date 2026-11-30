# 0005 — Fonts self-hosted, no third-party requests

**Status:** accepted

**Context.** Google Fonts serves the current build of a font (the served version can change without notice), logs every visitor's IP (GDPR exposure), and is a runtime dependency that can fail or be blocked. The app targets full standalone operation: deployed to Vercel, every byte it serves comes from the project itself.

**Decision.** Baloo 2 and Nunito ship as variable woff2 files in `public/fonts/` wired through `@font-face`; the OG renderer inlines TTF builds as base64 modules under `api/`. No font is fetched from a third party at runtime. Canonical spec: [DESIGN.md §Typography](../../DESIGN.md#typography); [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** Google Fonts CDN links (rejected: version drift, visitor-IP logging, and an external failure mode that silently falls back to system fonts).

**Consequences.** OFL license files ship alongside the fonts (`public/fonts/`, `api/`). Adding a weight means adding a file, never a link. The server-side fonts are TTF because satori reads TTF only.
