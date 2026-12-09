# 0071 — The stuck alert rides the board frame's top edge

**Status:** accepted

**Context.** The stuck alert rendered below the board, and on short windows the board overflows vertically — the alert sat out of view and the player could scroll past the game's answer to a stuck board without noticing it.

**Decision.** The stuck alert rides the board frame's top edge as a ribbon straddling the border: absolutely positioned on the board host at `translate(-50%, -44%)`, warn-colored, 8px 18px padding, 18px text, above the drag band and below the end overlay. The HUD's geometry is untouched — the ribbon's slimness, not any movement of the HUD or the board, keeps it clear of the HUD. Canonical spec: [game.md §Stuck handling](../design/game.md#stuck-handling), [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Below-board placement — rejected: the defect itself, out of view on short windows. Centered paper panel over the board — rejected: blocks the board and adds a second dialog pattern. In-cloth strip pinned inside the cloth's top — rejected: laps onto the first apple row.

**Consequences.** The alert is in view at every window size; being signal-only, its buttons never need a hit area on the frame edge (ADR-0072).
