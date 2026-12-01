# 0017 — Rubber band: constant cyan border, fill carries the state

**Status:** accepted

**Context.** The drag rectangle needs a sum-exactly-10 signal that reads at a glance, without numbers. The official was verified live: its band is yellow while dragging and turns red at exactly 10, with no numeric sum shown.

**Decision.** The rubber band's border is cyan at all times; only the fill changes state — yellow while dragging, red the moment the enclosed sum hits exactly 10. No numeric sum is ever shown during a drag. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Showing the live numeric sum (rejected: the official shows none — the color flip is the whole signal); recoloring the border per state (rejected: a constant border keeps the band's identity while the fill carries the state).
