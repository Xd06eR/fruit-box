# 0019 — The throw replaces the pluck

**Status:** accepted

**Context.** Cleared apples originally scaled to zero in place (the pluck). The official pops and flings cleared apples off the board with projectile motion — the game's most memorable behavior.

**Decision.** Cleared apples pop and fly a true parabola off the cloth (the throw); the pluck is retired. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping the pluck (rejected: loses the official's projectile motion, the behavior the game is remembered by).

**Consequences.** The throw's launch model and spin curve carry their own records: ADR-0007 and ADR-0008.

**Amendment.** The Decision's "pop" clause no longer holds — the flight starts at the clear with no scale beat (ADR-0042) — and "a true parabola" is now a two-phase flight: a scripted rise handed to a real-gravity fall (ADR-0041). The Consequences pointer to ADR-0007 resolves to a superseded record; ADR-0041 carries the current launch model. The core decision stands: cleared apples fly off the cloth (the throw), and the pluck stays retired.
