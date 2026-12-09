# 0072 — The stuck alert is signal-only

**Status:** accepted

**Context.** The stuck banner carried Undo and End game buttons — duplicates of the HUD's own actions, a second action vocabulary for the same resource sitting on the board's edge.

**Decision.** The stuck alert carries no actions: it announces "No moves left" and the HUD owns the exits — Undo (disabled when none remain) and End. The alert is `pointer-events: none`, so drags pass straight through it. Canonical spec: [game.md §Stuck handling](../design/game.md#stuck-handling), [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Keeping the banner's buttons — rejected: they duplicated the HUD and split the action vocabulary. A guidance sub-line under the message — rejected at live review: the bare message won. A rounded message pill — rejected at live review: the weakest urgency of the three.

**Consequences.** One exit vocabulary for the stuck state; the alert needs no tap targets, so `pointer-events: none` costs nothing and the drag surface stays whole beneath it.
