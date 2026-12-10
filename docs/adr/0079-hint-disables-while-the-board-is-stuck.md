# 0079 — Hint disables while the board is stuck

**Status:** accepted

**Context.** On a stuck board the HUD's Hint button stayed lit, and a press did nothing: no box, no sound, no announcement, and no quota spent, because no valid box exists to hint. The alert named Undo and End as the exits, but the button itself read broken.

**Decision.** On a stuck board the Hint button dims and disables — the spent-quota and game-over treatment, in every mode — and its slot keeps the true remaining quota; an undo that gives the board a move again re-enables it. The button's state and the engine's answer to a press read one rule, so a lit button always gives something. Canonical spec: [game.md §Undo and Hint](../design/game.md#undo-and-hint), [game.md §Stuck handling](../design/game.md#stuck-handling).

**Considered options.** The invalid-release sound as the answer (rejected: the player did nothing wrong, and the button still reads usable); a banner flash or a toast (rejected: new feedback for a state the alert already names).

**Consequences.** On a stuck board the lit actions are Undo, while undos remain, and End. A non-zero numeral beside a dimmed button reads as nothing to hint, not as spent.
