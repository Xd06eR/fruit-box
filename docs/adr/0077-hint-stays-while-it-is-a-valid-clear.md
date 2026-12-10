# 0077 — A hint stays on the board while it is a valid clear

**Status:** accepted

**Context.** Any successful clear and any undo removed the hint mark, so clearing an unrelated pair threw away a hint that still worked.

**Decision.** A hint stays on the board for as long as it is still a valid clear. A clear elsewhere leaves it in place, and so does an undo, unless the undo puts an apple back inside the box; an undo that makes the box valid again brings the hint back. A clear that takes any apple inside its box removes it, the hinted clear itself included. Game over clears it, and every new game starts with none. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).

**Considered options.** Removing the hint at every clear and undo (rejected: it discards a hint that still works). Removing it when a clear touches it and keeping it gone through an undo (rejected: the player would spend another quota on a hint that is valid again).

**Consequences.** The game state keeps the last hint requested, and the board shows it only while it is a valid clear. A hint can outlive several clears, so a board transposed under it leaves the mark on the wrong cells until the board changes.

**Amendment.** The Consequences sentence on a transposed board no longer holds: a hint still outlives several clears, but the mark follows the board's transpose to the same cells (ADR-0083). The Decision and the rest of the Consequences stand. Current spec: [DESIGN.md §Motion](../../DESIGN.md#motion).
