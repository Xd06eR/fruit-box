# 0023 — Pop duration fixed at 90ms

**Status:** superseded by 0042

**Context.** The throw's pop (scale 1 → 1.15) originally spanned the first 8% of the flight, so its duration scaled with flight time: 28ms on a 0.35s hop (invisible) and 320ms on a 4s flight (the apple sits and swells before moving — reads as lag). The defect was flagged during the throw-motion redesign and left open; ADR-0007 recorded the fixed-duration lever as unadopted. Ruled in a preview Pop lab: four synchronized lanes flying one parabola, 8% vs fixed 90/105/120ms across 0.6s / 1.2s / 3s flights.

**Decision.** The pop is a fixed 90ms, independent of flight time: it occupies the first 90ms of the clamped flight, the apple holds position while it plays, and the parabola traverses the remaining time. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Proportional 8% of flight time (rejected: fails both extremes — invisible on short hops, reads as lag on long flights); fixed 105ms and 120ms (real candidates in the lab; 90ms won on feel).

**Consequences.** Amends ADR-0007: its unadopted-levers list no longer includes the fixed-duration pop.
