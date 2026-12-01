# 0031 — The end overlay hides: View board, Reveal with marks, and the state-labeled exit

**Status:** accepted

**Context.** The end-of-game overlay is a full-screen modal with a dark backdrop. The Reveal button marked the solution rectangles on the board but left the overlay up, so the solution rendered behind the dimmed backdrop and the panel — the player could not see what Reveal showed.

**Decision.** The overlay hides so the finished board can be inspected. The panel gains a View board action that hides the overlay leaving the board completely unmarked — the self-test: finding more without the solution. View board also clears solution marks from an earlier Reveal and re-arms Reveal, so the player can alternate between the clean board and the solution. Reveal solution is View board plus the solution marks. Once the game is over the HUD's End button reads Results and, while the overlay is hidden, reopens it — one button whose label follows the state, no new floating element. Undo and Hint are disabled once the game is over, and play-time marks are cleared when the game ends, so View board always shows a clean board. The post-game board stays live for the self-test: the rubber band still follows a drag and turns red at sum 10, but a release never clears and never plays the invalid sound. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** A floating Results chip to reopen the overlay (rejected: a new floating element when the existing top-right button carries the role with a label swap); a view-only post-game board with the band suppressed (rejected: the band is the self-test's verification tool, and suppressing it costs code the live band never needed); an overlay that never fully covers the board, such as a bottom sheet (rejected: it squeezes the 17-column board and demotes the results panel).

**Consequences.** Every exit still goes through the overlay; the silent-abandon path stays gone. The overlay panel grows to five actions. Reopening the overlay moves focus into it. The label clause of ADR-0029 is amended: the button reads "End" during play and "Results" once the game is over.
