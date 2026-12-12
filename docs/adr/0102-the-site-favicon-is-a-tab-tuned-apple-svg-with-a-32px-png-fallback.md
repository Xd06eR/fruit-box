# 0102 — The site favicon is a tab-tuned apple SVG with a 32px PNG fallback

**Status:** accepted

**Context.** The app shell shipped an empty `<link rel="icon" href="data:," />`, leaving browser tabs and bookmarks without a site icon. Reusing the in-game `#apple` symbol verbatim at 1:1 left an apple body ~12px wide with thin leaf and stem strokes inside a 16px tab, and Safari 18.7 and older (which lack SVG favicon support; support arrived in Safari 26) ignore an SVG-only favicon and keep the browser's default blank icon.

**Decision.** Ship the site icon as two static same-origin files in `public/`: `public/favicon.svg` (the `#apple` vector paths and Normal-state palette on a transparent background, scaled `1.1×` with a 4-unit body outline, 5.6-unit stem, and `1.15×` specular highlights) and `public/favicon-32.png` (a 32×32 rasterized fallback). Link the PNG first with `sizes="any"` and the SVG second with `type="image/svg+xml"` in `index.html` above the `<!-- seo:start -->` marker so `/r/<code>` inherits both links and SVG-capable browsers fetch only the SVG. Canonical spec: [sharing.md §Site metadata](../design/sharing.md#site-metadata).

**Considered options.** Reusing `#apple` at 1:1 with its 3-unit stroke (rejected: ~12px body and faint leaf at 16px); an apple inside a rounded cream paper tile (rejected: the tile rim shrank the 16px apple to ~10px); an inline base64 data URI in `index.html` (rejected: added ~2 KB to every HTML response, including every `/r/<code>` body, and defeated cross-page icon caching); an SVG-only favicon (rejected: Safari ≤18.7 does not support SVG favicons); an `.ico` container instead of a 32×32 PNG (rejected: extra format tooling for the same fallback coverage); a 180×180 `apple-touch-icon` (rejected: out of scope for browser tab icons).

**Consequences.** The browser and CDN cache one static icon fetch across `/`, `/r/<code>`, and the static 500 page ([sharing.md §Result route](../design/sharing.md#result-route)); the favicon intentionally uses the Normal-state palette because browser chrome does not follow in-app Light colors or High contrast settings.
