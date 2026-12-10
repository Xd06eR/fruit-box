# 0074 — A valid box hugs its apples

**Status:** accepted

**Context.** The Hint marked a rectangle as the engine listed it, and a valid rectangle may reach over cleared cells at its edges, because gaps count as 0 and never block a rectangle. After a clear beside a pair, the hint framed the pair and the emptied cells beside it, and read as not matching its apples.

**Decision.** A valid box is a valid rectangle hugged to its apples: its top row, bottom row, left column, and right column each hold at least one uncleared cell. Rectangles that differ only by empty edge cells are the same box, and a gap between a box's apples stays inside it. Hint and Reveal read one list of valid boxes for the board as it stands. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).

**Considered options.** Keeping each rectangle as listed, empty edge cells included (rejected: the box reads larger than the apples it marks, and one pair appears more than once). Requiring every cell of the box to be an apple (rejected: apples separated by a gap are a legal clear, and late in a game they are often the only ones left).

**Consequences.** One box list serves both tools, so the Hint and Reveal never disagree about what a box is. A box is itself a valid clear, so the hinted box can be dragged exactly as drawn.
