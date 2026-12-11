# 0086 — The end overlay's accessible name matches its visible title

**Status:** accepted

**Context.** The end overlay's `role="dialog"` element carried a hardcoded `aria-label="Game over"`, so a full-clear run whose visible title read "Perfect!" announced "Game over"; adding the "No moves left" title (ADR-0085) would have widened the mismatch.

**Decision.** One string drives both the end overlay's visible title and its `role="dialog"` accessible name, so the accessible name always equals the visible title. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** Leaving the dialog's accessible name hardcoded as "Game over" (rejected: a screen reader would announce "Game over" over a visible "Perfect!" or "No moves left").

**Consequences.** A "Perfect!" run announces "Perfect!", and any future overlay title reaches assistive technology without a second edit or a change to the overlay's visual design.
