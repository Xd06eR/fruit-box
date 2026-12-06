# 0045 — Flight-time clamp removed

**Status:** accepted

**Context.** The flight time was clamped to 0.35s–4s. The floor existed to fit the 90ms pop inside every flight; with the pop removed (ADR-0042) nothing needs it — and because keyframe positions are computed from absolute physics time, the floor never changed visible motion, only the invisible off-screen tail. The 4s ceiling was mathematically unreachable: the longest flight under the ruled model is ≈1.2s landscape, ≈1.5s portrait.

**Decision.** No flight-time clamp: the flight ends at the first exit edge, whether the apple is still rising or already falling. The 0.75×cell removal-bounds margin stays as the anti-culling mechanism. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping the 0.35s floor for edge-clear readability — rejected: the visible motion is identical with or without it. Keeping the 4s ceiling as a guard — rejected: dead code.

**Consequences.** An apple cleared next to an exit edge leaves in ≈0.1s — the physical truth of its position. Flight durations are fully determined by the sampled physics and the launch position.
