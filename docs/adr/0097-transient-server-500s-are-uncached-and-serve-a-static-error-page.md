# 0097 — Transient server 500s are uncached and serve a static error page

**Status:** accepted

**Context.** Both Vercel functions returned bare 500s without `cache-control`: `/r/:code` returned one line of plain text when the shell fetch or marker check failed, and `/api/og` returned JSON. A human tapping a shared link during a transient cold-start or upstream hiccup saw an unformatted browser-default error, and intermediaries had no explicit instruction against caching a transient failure.

**Decision.** Both serverless functions send `cache-control: no-store` on HTTP 500 and keep internal error details in server-side `console.error` only. `/r/:code` returns a static, zero-interpolation, self-contained `noindex` HTML page (`Fruit Box — Page unavailable`, `Fruit Box couldn't load this page. Please try again.`, and a `Back to Fruit Box` link to `/`); `/api/og` keeps its JSON `{ error: "Failed to render preview image" }` body. A failed shell fetch clears the cached shell promise so the next request retries, and invalid or missing share codes keep returning HTTP 200 fallbacks (friendly invalid-link state on `/r/`, generic branded card on `/api/og`). Canonical spec: [sharing.md §Result route](../design/sharing.md#result-route), [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** Leaving 500 caching to platform defaults (rejected: an explicit `no-store` guarantees a transient render or fetch failure never sticks in a browser or CDN); rendering the 500 page with the app's stylesheet and card markup (rejected: a shell-fetch failure means the app's CSS and shell are unavailable, so the fallback must be self-contained); returning non-200 status codes for invalid share codes (rejected: humans tapping a mangled link get a working way back to the menu, and chat crawlers still get a branded preview).

**Consequences.** Transient failures never cache; humans hitting a `/r/` server error get a readable, keyboard-focusable link home; crawlers and OG consumers keep stable machine-readable contracts.
