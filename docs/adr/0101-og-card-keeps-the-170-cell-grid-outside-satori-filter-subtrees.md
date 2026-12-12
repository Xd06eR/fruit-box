# 0101 — OG card keeps the 170-cell grid outside satori filter subtrees

**Status:** accepted

**Context.** Satori emits an SVG `<mask>` per `borderRadius` and an offscreen `<filter>` group per `boxShadow` or `textShadow`, and resvg's single-threaded software rasterizer re-rasterizes filtered subtrees: per-cell `<span>` digit `textShadow`s pushed a 170-apple render to ~6.9s. Baking a blurred body drop-shadow into 80x80 board apple PNGs also smudged the 40px-cell cloth, and large blurred container `boxShadow`s over the 170-cell grid slowed warm resvg to ~2.9s.

**Decision.** Bake each apple's Baloo 2 vector digit outlines (`api/ogDigitPaths.ts`) and two-layer digit shadow into PNG data URIs cached per `(size, digit, hero)` (with a soft body drop-shadow on the generic hero apples only), and place result-board frame and cloth shadows on childless backing and overlay layers so the 170-cell grid stays outside filtered subtrees. Canonical spec: [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** Per-cell satori `<span>` digits with CSS `textShadow` (rejected: ~6.9s per 170-apple render from per-text masks); per-apple baked `<feDropShadow>` on the 170-cell board (rejected: read as gray smudges across the 40px-cell cloth); a top-only dark-green gradient stripe, a 2px hard white border, and a translucent bottom border in place of the game's frame and cloth shadows (rejected: diverged from the live game's chrome); blurred container `boxShadow`s wrapping the 170-cell grid (rejected: ~2.9s warm resvg).

**Consequences.** The result board reproduces the live game's frame highlight, solid lip, and four-sided inset cloth shadow without smudging the cloth; `ogRender.ts` installs one stable `rasterizeApplePng` reference idempotently so warm instances reuse the bounded `(size, digit, hero)` cache; ADR-0001's embedded-artwork rule stands.
