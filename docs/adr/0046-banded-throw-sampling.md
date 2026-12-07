# 0046 — Throw sampling is banded

**Status:** accepted

**Context.** The two-phase throw model sampled its percentiles uniformly, so extreme throws were as common as medium ones and could string together. The ruling: the medium throw is the good one — most throws should land mid-range.

**Decision.** Every percentile the throw samples — the shared h↔vy percentile and the width draw — comes from three equal-width bands over [0, 1] at 20% / 60% / 20% probability, uniform within a band. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Uniform sampling (rejected: it strings extreme throws together; the medium throw is the good one).

**Consequences.** 60% of throws land in the middle band on each axis. Under the final ramps the 45° cap bites ≈11% of throws.

**Amendment.** The band probabilities are now 30% / 60% / 10% (low/mid/high): the high band's share halved so fast throws occur less often, and the low band took the points; the current form lives in [DESIGN.md §Motion](../../DESIGN.md#motion). The downward shift also lowers the mean apex (~75→65px at reference scale), accepted as part of the gentler feel. Rejected at the rebalance: the 40/50/10 and 50/40/10 splits (live-tested side by side at real cloth size; the ~10-point drop in fast throws at 30/60/10 already read as a clear reduction); lowering the ramps' top control points and narrowing the upper band's percentile range (both change what a fast throw is, not how often one occurs; re-propose only if the ceiling itself becomes the complaint); and per-axis splits (both axes already draw through the same bandedPercentile, so the shared split is the status quo and changes nothing structural). Everything else stands: the three equal-width bands uniform within, the shared draw for both axes, 60% of throws in the middle band, and the 45° cap at ≈11% of throws (10.6% measured under the new split).
