# 0015 — One continuous cloth, no per-cell tiles

**Status:** accepted

**Context.** The board's first rendering gave every cell a visible socket tile, which read as a grid of blocks; the official reads as apples scattered on a picnic cloth.

**Decision.** The board is one continuous cloth; cleared cells return to plain cloth, never to visible socket tiles. Canonical spec: [DESIGN.md §Aesthetic Direction](../../DESIGN.md#aesthetic-direction), [DESIGN.md §Do's and Don'ts](../../DESIGN.md#dos-and-donts).

**Considered options.** Per-cell socket tiles (rejected: the grid-of-blocks look loses the scattered-apples read that defines the game).
