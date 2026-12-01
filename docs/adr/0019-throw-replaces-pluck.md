# 0019 — The throw replaces the pluck

**Status:** accepted

**Context.** Cleared apples originally scaled to zero in place (the pluck). The official pops and flings cleared apples off the board with projectile motion — the game's most memorable behavior.

**Decision.** Cleared apples pop and fly a true parabola off the cloth (the throw); the pluck is retired. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping the pluck (rejected: loses the official's projectile motion, the behavior the game is remembered by).

**Consequences.** The throw's launch model and spin curve carry their own records: ADR-0007 and ADR-0008.
