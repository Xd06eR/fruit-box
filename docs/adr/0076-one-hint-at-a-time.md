# 0076 — One hint at a time

**Status:** accepted

**Context.** Every press of Hint spent a quota, and on an unchanged board the pick is the same box, so a double-click burned two hints on one box.

**Decision.** One hint shows at a time. While a hint is on the board, a press of Hint leaves the quota and the board untouched, whatever changed elsewhere on the board. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).

**Considered options.** Refreshing the hint on a press after the board changed, spending a quota when the new pick differs (rejected: the press already guards against waste, a new box could overlap the one on the board, and one hint at a time with no second case is the simpler rule).

**Consequences.** A better box that appears while a hint holds stays unseen until that hint is gone; ADR-0077 decides when it goes.
