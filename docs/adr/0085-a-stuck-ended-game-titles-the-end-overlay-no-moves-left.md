# 0085 — A stuck-ended game titles the end overlay No moves left

**Status:** accepted

**Context.** Game over hides the stuck alert's ribbon, and the end overlay's title read "Perfect!" on a full clear or "Game over" otherwise. A player whose last clear left the board stuck could reach the overlay without ever reading the ribbon — in Classic the clear and the timer reaching zero can land on the same frame — and see only "Game over" above a board with nothing left to reveal.

**Decision.** When the game ends on a stuck board (apples remain and no valid rectangle exists), the end overlay's title reads "No moves left"; a full clear still reads "Perfect!" and any other ending "Game over". Canonical spec: [game.md §End of game](../design/game.md#end-of-game), [game.md §Stuck handling](../design/game.md#stuck-handling).

**Considered options.** Keeping "Game over" and adding a separate reason line under the score (rejected: an extra text row adds reading load and panel height when the title slot can carry the ending's name directly); keeping the stuck ribbon on the board after game over or restoring it when the overlay is dismissed (rejected: the ribbon's exits — Undo and End — no longer apply once the game is over, and the ribbon straddles the board frame's top edge over the board).

**Consequences.** The ribbon's boundary is explicit: it hides at game over and stays hidden while the finished board is inspected or self-tested. Whether Reveal solution is available on that ending is decided separately (ADR-0084); the dialog's accessible name follows the visible title per ADR-0086.
