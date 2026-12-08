# 0064 — Reveal solution is a toggle

**Status:** accepted

**Context.** Reveal solution was a one-shot: once the marks showed, dismissing the dialog (View board then, the × close now) cleared them as a side effect. The user found that weird — closing a dialog should not silently switch the board's state.

**Decision.** Reveal solution is a toggle. On shows the solution rectangles and dismisses the dialog; off clears the marks and leaves the dialog open. The button carries `aria-pressed` and keeps its state across dismiss and reopen; the × close never clears marks and never re-arms Reveal — dismissing the dialog leaves the board exactly as it is. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** One-shot with dismissal-clears (rejected: clearing as a side effect of closing the dialog surprises — the user's ruling). A separate clear-marks action (rejected: a second press of the same button says it naturally; an extra control adds reading load back).

**Consequences.** The re-arm clause of ADR-0031 no longer holds; its body carries an Amendment naming this ADR. The toggle state is per overlay render, so every new game-over starts with Reveal off.
