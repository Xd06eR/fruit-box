# 0012 — Board digit shadow per Colors state

**Status:** accepted

**Context.** Our board digit carries a dark-red text-shadow the official never had: canvas sampling shows the official digit is plain white with no drawn edge in both of its color states. Against the Light colors ramp the shadow read heavy — the opposite of that state's eye-comfort purpose. In the Normal state the shadow does real work: our apple is a gradient whose light highlight (`#ffb3a0`) sits under the digit's top half.

**Decision.** The board digit's dark-red legibility shadow is per Colors state: kept in Normal, removed entirely in Light colors, strengthened in High contrast. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Do's and Don'ts](../../DESIGN.md#dos-and-donts).

**Considered options.** Softening the shadow in Light colors instead of dropping it (rejected as the first move: a half-measure that keeps the muddiness — held as the registered fallback if the live look fails); dropping the shadow in every state for official fidelity (rejected: the official's flat body needs no shadow, our gradient's highlight does — visuals are judged on merit, not fidelity).

**Consequences.** The fallback, if the dropped shadow reads badly live, is a softened shadow (lighter warm tone, lower opacity) — recorded here so it is not re-derived.
