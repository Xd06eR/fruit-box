# 0065 — The end overlay omits the duplicate apples-cleared stat

**Status:** accepted

**Context.** The overlay's stats read "Score N/170 · Apples M", and scoring is 1 point per cleared apple — the two numbers are always identical. The user spotted the duplication mid-discussion.

**Decision.** The stats carry the score line with its /170 denominator, the seed when the game has one, and the New best marker; no apples-cleared figure appears. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** Keep both figures (rejected: identical numbers side by side read as a bug). Show the apples count instead of the score (rejected: the /170 denominator is the progress signal the player reads).

**Consequences.** None beyond the line itself.

**Amendment.** The stat list gains a timed Perfect! `Time <t>s` chip ahead of the seed and New-best chips (ADR-0109, [game.md §End of game](../design/game.md#end-of-game), [DESIGN.md §Layout](../../DESIGN.md#layout)). ADR-0114 removes the visible `/170` denominator from the end-overlay medallion, keeping it only in visually hidden ` of 170` text (`Score N of 170`); the ban on a separate apples-cleared figure stands, because scoring is 1 point per cleared apple, and the title is retitled to match. Current spec: [game.md §End of game](../design/game.md#end-of-game).
