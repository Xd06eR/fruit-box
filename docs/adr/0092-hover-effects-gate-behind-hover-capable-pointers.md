# 0092 — Hover effects gate behind hover-capable pointers

**Status:** accepted

**Context.** Button brightening (`brightness(1.04)`) and the 2px hover lift on the Classic hero card and Blitz/Zen rows were ungated `:hover` rules. On touchscreens, tapping a button or mode row left it stuck in its hover state until the user tapped elsewhere.

**Decision.** All `:hover` styling — button brightening, the `.menu-hero` lift and brightening, and the `.menu-row` lift — applies only inside `@media (hover: hover)`. Press feedback (`:active` 3px translate and shadow collapse) stays ungated. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping ungated `:hover` rules (rejected: touch taps leave sticky lift and brightness residue on hybrid and mobile devices); removing hover feedback everywhere (rejected: pointer users lose the card-lift and button affordance for no gain on touch).

**Consequences.** Desktop pointer behavior is unchanged; touch devices show only the physical press state while a finger is down and return to rest on release.
