# 0050 — Flight removals sweep in one batch per clear wave

**Status:** accepted

**Context.** Each flying apple carried its own removal timeout, so a clear's N flights ended in N separate tasks, each forcing its own full-board layout pass — 1–3 layouts of 60–70ms throttled per clear in the trace.

**Decision.** `flyAway` records each flight's end time in a pending map; `render()` arms one sweeper timeout at the longest pending flight's end (overlapping waves share one sweep); the sweeper cancels each cell's animations — the fill:forwards flight animation outlives its flight and would otherwise accumulate on the cell (25 stale animations measured after 22 clears) — removes its contents, and clears the batch. The sweeper's callback captures its own timeout id and bails when a re-arm has superseded it — a stale callback can already be queued when `clearTimeout` runs, and sweeping then would remove apples mid-flight. Undo during flight deletes the index from both flight sets (the flying set and the pending map), so the sweeper never sees it. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Per-apple removal timeouts (rejected: N layout passes per clear — the design this replaces).

**Consequences.** One layout pass per clear wave replaces up to N. A short flight's cell lingers off-cloth until the wave's longest flight ends — invisible, since the removal margin guarantees the apple is fully out of view at flight end and the cloth clips overflow. `destroy()` cancels the pending sweep.
