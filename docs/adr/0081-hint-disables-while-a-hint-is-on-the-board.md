# 0081 — Hint disables while a hint is on the board

**Status:** accepted

**Context.** ADR-0076 made a press while a hint is on the board leave the quota and the board untouched, but the button stayed lit, so that press read broken — the same lit-but-dead state as on a stuck board.

**Decision.** While a hint is on the board the Hint button dims and disables, and it lights again the moment that hint leaves the board. The press rule of ADR-0076 stands as the engine's guard behind the disabled button. Canonical spec: [game.md §Undo and Hint](../design/game.md#undo-and-hint), [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).

**Considered options.** Keeping the button lit with a silent press (rejected: it reads broken, the same as on a stuck board).

**Consequences.** The button dims the instant a hint is requested, so a keyboard focus resting on it is dropped when it disables; pointer-only interaction is the design (ADR-0014).
