# 0122 — Mid-game stuck cue steps down D4 to C4 to stay distinct from the stuck end stinger

**Status:** accepted

**Context.** The mid-game stuck cue (`G4 → Eb4`, pure sine) used the same descending minor-third shape and waveform as the end-of-game `stuck` stinger (`E4 → C4`, pure sine), transposed up three semitones and shortened, so hearing the ribbon appear mid-run could be mistaken for the game ending.

**Decision.** `playStuckCue()` becomes a soft triangle whole-step descent from D4 (`293.66` Hz) to C4 (`261.63` Hz) with an `8` ms mallet attack, playing once when the `No moves left` ribbon unhides during a continuing run. Exact durations and gains live in [game.md §Sound](../design/game.md#sound).

**Considered options.** Keeping the shipped `G4 → Eb4` sine descent (rejected: sharing the end-of-game stinger's minor-third fingerprint risked sounding like game over while the run was still playable). A hollow double-knock or an open-fifth `G4 → C5` chime (rejected in side-by-side listening in favor of the gentle whole-step pause into the C-major root).

**Consequences.** The mid-game cue stays in the C-major material palette while leaving the `stuck` end-of-game stinger (`E4 → C4` sine minor third, plus any New best sparkle) untouched. It still fires only on the ribbon's hidden-to-visible edge ([game.md §Sound](../design/game.md#sound)). Amends ADR-0117's mid-game stuck descent clause.

**Amendment.** ADR-0124 replaces the `stuck` end-of-game stinger (`E4 → C4` sine minor third) and New best sparkle cited in Consequences with a rising `G4 → C5 → E5 → G5` mallet phrase and delayed `E6–G6–C7–E7` crown. What still stands: `playStuckCue()`'s triangle `D4 → C4` whole-step descent, its hidden-to-visible ribbon trigger ([game.md §Sound](../design/game.md#sound)), and its distinction from the ending stinger.
