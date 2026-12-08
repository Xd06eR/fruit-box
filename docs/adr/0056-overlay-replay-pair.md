# 0056 — The end overlay's replay pair

**Status:** accepted

**Context.** The end overlay had a single replay action, "Play again", which always dealt a fresh random board. After a seeded or shared-board game there was no way to replay the same board, and once the menu gained a sticky seed latch (ADR-0055) the single button's meaning turned ambiguous: it fired during a live latch yet dealt a random board, so a player expecting the challenge board again got an unmarked different one.

**Decision.** The overlay carries two replay actions. "Play again" replays the game just played — by its seed when the game has one (every menu game has `game.seed` set: random deals draw 6 chars from the unambiguous alphabet, latched games carry the user's 1–6 char code), or by the captured opening board for a game started from a shared link. "New game" deals a fresh random board in the same mode and ignores the latch: the overlay speaks for the game just played, the latch owns the menu entries. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** A single "Play again" that consumes the latch — rejected: the button replays the game just played, not the menu's latch state; HUD shows a seed in both cases, so the mismatch was invisible. Leaving "Play again" always-random — rejected: it denies same-board replay for every game, seeded or not.

**Consequences.** A board-override game's opening board is snapshotted at game start for the replay path; such games still carry no seed and show none. The board snapshot is a copy, not a reference — `createGame` stores a passed board by reference.
