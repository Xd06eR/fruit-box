# 0129 — Three original acoustic dance BGM tracks with restrained percussion

**Status:** accepted

**Context.** Transcribing the official `3.mp3` score onto a different synth timbre sounded odd, slowing drafts to 96–110 BPM with a 1 & 3 folk kick felt too chilling for a competitive countdown game, and dense 16th-note shaker, hat, and tambourine layers produced a fatiguing "ta-ta-ta-ta" wash.

**Decision.** Ship three original 4/4 dance loops in `BGM_TRACK_MODULES`, all built on a four-on-the-floor kick with an even-bar `4&` push, off-beat hats, a 2 & 4 snare backbeat, a pumping eighth-note bass, and a lead melody 2.1–2.7 dB above the accompaniment, with no 16th-note hat, shaker, or tambourine layers: Sunny Picnic (`picnic-dash`, G major, 134 BPM, 12 bars), Orchard Hop (`orchard-hop`, F major, 130 BPM, 8 bars), and Music Box Parade (`music-box-parade`, F major, 132 BPM, 8 bars). Every track wraps `stepIndex` modulo its total steps so loop 2 and beyond repeat loop 1 identically. The official `3.mp3` is an energy and loudness reference only; its melody and chord progression are never transcribed. Exact progressions, voicings, and groove rules live in [game.md §Sound](../design/game.md#sound).

**Considered options.** Shipping only Sunny Picnic (rejected: all three passed final review, share one toolkit and scheduler, and add only source code with zero audio assets). Transcribing the official `3.mp3` score (rejected: copying its D-major score onto a different timbre sounded mismatched). Laid-back 96–110 BPM tempos or a 1 & 3 folk kick (rejected: not danceful enough for a speed-chasing puzzle). Frequent 16th-note shaker, hat, and tambourine layers (rejected: disturbing over repeated loops).

**Consequences.** The three tracks cover folk-pop, nu-disco pop, and toy-disco celesta moods inside one Orchard band. Adding a fourth track requires a new `BgmTrackId` token, a track module, and a Settings radio row.
