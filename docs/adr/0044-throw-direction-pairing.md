# 0044 — Throw directions pair up within a clear

**Status:** accepted

**Context.** Directions were drawn independently per apple (50/50 left/right, ADR-0007), so a two-apple clear could fly both the same way. The ruling: a clear's apples must visibly split — one left, one right.

**Decision.** Directions pair within each clear: one left and one right per pair, each pair's assignment drawn independently, the pairs dealt in the grid's row-major cell order (the same order in both board orientations); an odd leftover's direction is random. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Independent per-apple directions (the previous behavior) — rejected: a pair can fly the same way. Position-outward assignment (the left apple flies left) — rejected: random assignment within the pair won.

**Consequences.** A two-apple clear always splits. The Settings showcase's sum-10 pair demonstrates the split on every Motion preview.
