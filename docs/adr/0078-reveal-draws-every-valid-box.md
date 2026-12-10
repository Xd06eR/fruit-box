# 0078 — Reveal draws every valid box of the board as it stands

**Status:** accepted

**Context.** Reveal drew the survivors of a set sampled once at the deal: a greedy, non-overlapping subset of the opening board's rectangles, smallest first. A pair the sample never picked never appeared. On a board measured at the time, 13 outlines lit 26 apples while 38 were still clearable. A reported case of outlines over emptied cells did not reproduce: the sample came from a full board, and only whole rectangles survived.

**Decision.** Reveal draws every valid box of the finished board, one static outline per box; boxes that share an apple cross one another, which shows the different ways a sum of 10 can be made. It is the list of what could still be cleared, not a step-by-step solution. The toggle of ADR-0064 switches this list. The sampled set is removed with the `solution` field it fed, since nothing else reads it. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal), [game.md §End of game](../design/game.md#end-of-game), [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping the sampled set (rejected: a set fixed at the deal misses valid boxes). A ring on every clearable apple and no boxes (rejected: it drops the pairing). Boxes that never overlap plus a ring on the clearable apples left out (rejected: a second mark type to learn).

**Consequences.** A nearly full board draws an outline on almost every apple; the density is what a list of everything left costs. The boxes are hugged as ADR-0074 defines. The reveal clauses of ADR-0002 and ADR-0032 are amended.
