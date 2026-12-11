# 0084 — Reveal solution disables when no valid box remains

**Status:** accepted

**Context.** On a finished board with no valid box — stuck when the game ended, or fully cleared — Reveal solution dismissed the overlay and drew nothing: the toggle read pressed while the board carried no mark, the same lit-but-dead state the HUD's tools prevent by disabling.

**Decision.** On a finished board that holds no valid box, Reveal solution dims and disables in place, keeping its seat between Share result and Menu; whenever the finished board holds at least one valid box it stays lit, and the toggle of ADR-0064 and the marks of ADR-0078 are unchanged. Canonical spec: [game.md §End of game](../design/game.md#end-of-game), [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).

**Considered options.** Keeping Reveal lit with an answering press or message (rejected: the press gives nothing, and a new feedback string would only restate what the disabled button already shows); hiding Reveal from the icon row on such boards (rejected: Share result and Menu would shift sideways between endings).

**Consequences.** The icon row keeps its three controls in the same seats at every ending. A stuck board undone before game over holds a valid rectangle again, so Reveal stays lit on that ending.
