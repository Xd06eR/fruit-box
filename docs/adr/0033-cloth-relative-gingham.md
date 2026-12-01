# 0033 — Gingham tile is cloth-relative: the child-layer fix and the constant ratio

**Status:** accepted

**Context.** The gingham tile was specified as `1.05cqw` so it would scale with the board, but the value sat on the cloth's own background — an element is never its own query container, so the cqw silently fell back to the viewport width. The board caps its width while the viewport keeps growing, so the tile-to-cell ratio drifted with window size, and the Settings showcase's fixed-px tile matched the board at no size.

**Decision.** The tile stays cloth-relative everywhere. The board's gingham is drawn on a child layer of the cloth (a `::before`), where cqw resolves against the cloth as intended, holding the tile-to-cell ratio near 0.19 at every window size (0.1785 on untimed boards, up to ≈0.20 on narrow timed ones). The showcase derives its tile from the same measure (13.4px = 0.186 × its 72px cell, the width-capped timed board's ratio), so the showcase reads at the board's tile-to-cell ratio. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** Fixed-px tiles system-wide (rejected: the tile's density relative to the apples would drift with window size — chunky on phones, dense on large windows); the showcase tracking the live board tile via script (rejected: it duplicates the board's layout formula and breaks whenever the layout moves).

**Consequences.** The timer gained `position: relative` to paint above the new child layer. The ratio's residual spread comes from the timer and the padding clamps inside the cloth; the showcase's fixed 13.4px sits between the untimed and narrow-timed extremes.
