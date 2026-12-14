# 0115 — The live HUD score pill keeps its `/170` denominator

**Status:** accepted

**Context.** Removing the visible `/ 170` from the end-overlay medallion (ADR-0114) raised whether the live HUD score pill should also show a bare `N`, matching the official game. The HUD pill carries no visible `Score` label (ADR-0052).

**Decision.** The live HUD score pill continues to render `N/170` (for example `86/170`), unchanged by ADR-0114's medallion simplification. Canonical spec: [game.md §Non-goals](../design/game.md#non-goals).

**Considered options.** Dropping `/170` from the HUD pill so it hugs a bare `N` (rejected: without a visible `Score` label, `/170` is the only in-play cue that the rising count measures apples cleared out of 170, and it gives remaining-board pacing against the Classic and Blitz timers; the ~30px saved in the HUD's slack `1fr auto 1fr` center column buys nothing).

**Consequences.** The medallion and the HUD intentionally differ: the HUD shows live progress toward 170 during play, while the end-of-game medallion presents only the payoff score.
