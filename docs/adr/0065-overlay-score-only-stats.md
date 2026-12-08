# 0065 — The end overlay shows the score only

**Status:** accepted

**Context.** The overlay's stats read "Score N/170 · Apples M", and scoring is 1 point per cleared apple — the two numbers are always identical. The user spotted the duplication mid-discussion.

**Decision.** The stats carry the score line with its /170 denominator, the seed when the game has one, and the New best marker; no apples-cleared figure appears. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** Keep both figures (rejected: identical numbers side by side read as a bug). Show the apples count instead of the score (rejected: the /170 denominator is the progress signal the player reads).

**Consequences.** None beyond the line itself.
