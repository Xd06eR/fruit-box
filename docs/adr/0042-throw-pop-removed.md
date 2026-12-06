# 0042 — Throw pop removed: the flight starts at the clear

**Status:** accepted
**Supersedes:** 0023

**Context.** Every flight opened with a fixed 90ms scale beat (ADR-0023): the apple held position while the pop played. The throw-revision directive ruled the beat out — the flight should start at the clear.

**Decision.** The pop is removed: no scale keyframe, the apple's motion starts at the clear. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping the 90ms pop as the clear-registered beat — rejected: the flight starts at the clear.

**Consequences.** ADR-0023 is superseded; the pop adoption recorded in ADR-0007's Amendment is history. The removal orphaned the 0.35s flight-time floor, which existed to fit the pop — its removal is ADR-0045. The clear sound (a pop pitched by the apple count) is unaffected: it is the throw's audio half, not the visual beat.
