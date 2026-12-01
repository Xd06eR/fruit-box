# 0029 — End is the single in-game exit

**Status:** accepted

**Context.** The HUD carried two exit paths with different semantics: End ended the game, recorded the score, and showed the overlay; Menu abandoned silently — no overlay, no record. Two exits where one counts and one doesn't is a confusion source, and the user trims the HUD to one.

**Decision.** The Menu button is removed from the HUD. End is the single in-game exit: every exit goes through the end-of-game overlay, whose Menu button is the path to the menu. The button keeps the label "End" — it ends the game and shows the overlay; "Exit" would promise an immediate exit. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout), [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** Keep Menu as a silent-abandon path (rejected: every exit should show the result and count it).

**Consequences.** The menu is two clicks away (End → Menu), and the silent-abandon path is gone. A misclick on End still lands on the overlay with the score and Play again.
