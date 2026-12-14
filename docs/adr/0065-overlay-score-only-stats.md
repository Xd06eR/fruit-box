# 0065 — The end overlay omits the duplicate apples-cleared stat

**Status:** accepted

**Context.** The overlay's stats read "Score N/170 · Apples M", and scoring is 1 point per cleared apple — the two numbers are always identical. The user spotted the duplication mid-discussion.

**Decision.** The stats carry the score line with its /170 denominator, the seed when the game has one, and the New best marker; no apples-cleared figure appears. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** Keep both figures (rejected: identical numbers side by side read as a bug). Show the apples count instead of the score (rejected: the /170 denominator is the progress signal the player reads).

**Consequences.** None beyond the line itself.

**Amendment.** The stat list gains a timed Perfect! `Time <t>s` chip ahead of the seed and New-best chips (ADR-0109, [game.md §End of game](../design/game.md#end-of-game), [DESIGN.md §Layout](../../DESIGN.md#layout)). What stands: no separate apples-cleared figure appears, because scoring is 1 point per cleared apple; the title is retitled to match.
