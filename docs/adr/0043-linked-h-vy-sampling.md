# 0043 — Linked h↔vy sampling: one percentile drives both

**Status:** accepted

**Context.** Under the two-phase throw model (ADR-0041), apex height and launch speed are independent primitives. Sampled independently, the mismatch extremes read wrong: a high apex at the lowest speed climbs balloon-slow, and a minimal hop at the top speed twitches.

**Decision.** h and vy share one uniformly sampled percentile, interpolated linearly across their ranges: a low throw is always gentle, a high throw brisk. The width samples uniformly and independently of the percentile. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Independent sampling of h and vy — rejected: the mismatch extremes above. The accepted cost: the high-and-gentle combination never occurs.

**Consequences.** The flight distribution is one-dimensional in the h↔vy plane; variety comes from the percentile plus the independent width draw and the direction pairing (ADR-0044).
