# 0082 — A game checks for a stuck board when it starts

**Status:** accepted

**Context.** Stuck was detected only after a clear, so a board passed in already stuck carried no stuck flag: the game opened with no alert, and Hint stayed lit with a press that gave nothing. Only a hand-built share code carries such a board in practice.

**Decision.** A game checks for a stuck board when it starts, not only after each clear. The opening check returns a clear's verdict: a board that holds no apple is finished at once, and one that holds apples but no valid rectangle raises the alert at once, with Hint disabled. Canonical spec: [game.md §Stuck handling](../design/game.md#stuck-handling), [game.md §Undo and Hint](../design/game.md#undo-and-hint).

**Considered options.** Leaving the opening board unchecked and recording the gap as a known limit (rejected: it leaves a stuck board without the stuck treatment).

**Consequences.** Wherever apples remain and no box exists, the stuck flag is true from the first frame, so a hint press that gets past the refusal always has a box to choose from. A board that holds no apple reaches the engine only by a direct call: every board the app passes holds a digit in every cell.
