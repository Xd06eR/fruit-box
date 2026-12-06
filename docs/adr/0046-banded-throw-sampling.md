# 0046 — Throw sampling is banded 20/60/20

**Status:** accepted

**Context.** The two-phase throw model sampled its percentiles uniformly, so extreme throws were as common as medium ones and could string together. The ruling: the medium throw is the good one — most throws should land mid-range.

**Decision.** Every percentile the throw samples — the shared h↔vy percentile and the width draw — comes from three equal-width bands over [0, 1] at 20% / 60% / 20% probability, uniform within a band. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Uniform sampling (rejected: it strings extreme throws together; the medium throw is the good one).

**Consequences.** 60% of throws land in the middle band on each axis. Under the final ramps the 45° cap bites ≈11% of throws.
