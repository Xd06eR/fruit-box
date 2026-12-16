# 0132 — Balanced Tactile SFX loudness ladder under prominent reward voices

**Status:** accepted

**Context.** Before BGM shipped, the game felt too quiet mainly because Clear (-19.8 dBFS peak) and end stingers (-19.3 dBFS peak) lacked presence. The first calibration pass matched official MP3 transient peaks across every voice, boosting dry 40 ms tactile clicks and wood clacks by +19 to +23 dB (`wood ×9.0`, `click ×10.4`); at 100% the user found those tactile sounds painfully loud, acceptable only at 15% volume, which made Clear and the end stingers too quiet.

**Decision.** At 100% (`masterGain` scale `0.8`), keep reward voices prominent (`clear ×3.2` → -10.3 dBFS peak; `stinger ×1.05` → -10.7 dBFS peak) while scaling tactile and UI voices to a comfortable level: `wood ×2.6` (-24.7 dBFS), `click ×3.0` (-24.4 dBFS), `tool ×2.2` (Undo -24.5 dBFS, Hint -24.0 dBFS), `stuck ×1.0` (-21.6 dBFS), and `invalid ×2.4` (-25.0 dBFS), with `cardTarget`'s E5 chime unscaled at `0.047`. BGM runs at `MUSIC_SCALE = 0.34` (≈ -32 dBFS RMS) so reward voices stay clearly on top and tactile feedback remains audible without harshness. Exact per-voice recipes and multipliers live in [game.md §Sound](../design/game.md#sound).

**Considered options.** Official-MP3 peak parity on all voices (rejected: short broadband UI transients at ≈ -14 dBFS peak were harsh at 100%). Soft UI profile (`wood ×1.4`, `click ×1.6` at ≈ -30 dBFS, `MUSIC_SCALE = 0.30` — rejected: tactile feedback became nearly inaudible under the music). Keeping the pre-BGM `0.5` master scale (rejected: Clear and end stingers stayed too quiet).

**Consequences.** Amends ADR-0117's gain calibration while preserving its material voice families. `200%` yields +6 dB across all voices into the shared compressor's headroom.
