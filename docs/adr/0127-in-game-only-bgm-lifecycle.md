# 0127 — In-game-only background music lifecycle

**Status:** accepted

**Context.** Fruit Box's timed modes are competitive countdown score-attack runs, and the official game loops one background track only while a run is active before stopping it for the end jingle. Early preview drafts also let up to 0.35 s of lookahead-scheduled notes ring over the end stinger, and a Settings snippet could keep playing after returning to the menu.

**Decision.** Background music plays only during an active run: `startGame` calls `startBgm()` from bar 1 when the new game's status is `playing` (including Play again and New game), and the menu, Settings, Help, and result screens stay quiet. `finish()` calls `stopBgm()` before firing the end stinger, dismissing the end overlay leaves BGM stopped, and leaving Settings via Back stops any in-flight BGM preview. `stopBgm()` clears the lookahead timer and fades the run's `dry` and `send` buses toward `0.0001` with `setTargetAtTime(..., currentTime, 0.008)` (silent within 25 ms) before disposing the run after `90` ms; calling it while idle never creates an `AudioContext`. Playback has no `visibilitychange` pause, matching the countdown timer. Exact lifecycle and fade rules live in [game.md §Sound](../design/game.md#sound).

**Considered options.** Menu and in-game playback (rejected: the menu is a quiet cover, and looping music in Settings would fight one-shot previews). Shipping without BGM (rejected: the user wanted in-game music with the official's forward drive). Letting scheduled lookahead notes finish over the end stinger (rejected: up to 0.35 s of music masked the stinger's attack). Pausing BGM on `visibilitychange` (rejected: the countdown timer does not pause on tab hide).

**Consequences.** Every exit from gameplay or Settings preview shares one idempotent stop path, so the end stinger always lands in clean air. Any future in-game pause feature must gate both the countdown timer and `stopBgm()` together.
