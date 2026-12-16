# 0131 — One-shot Settings BGM preview with SFX and Music mutual exclusion

**Status:** accepted

**Context.** Players needed to audition Music volume and compare tracks in Settings without looping BGM forever in the menu, and simultaneous SFX and Music previews would mask loudness judgments.

**Decision.** Releasing the Music slider above `0%` while unmuted, or picking or re-picking a track while Music is audible, calls `playBgmPreview()`, which stops any in-flight BGM run and any in-flight SFX preview and plays only the selected track's resolving second half once: Sunny Picnic bars 7–12 (≈ 10.75 s), Orchard Hop bars 5–8 (≈ 7.38 s), and Music Box Parade bars 5–8 (≈ 7.27 s). When the final bar boundary passes, the timer clears and the run fades out after a `0.35` s ring-out with time constant `0.12` s before disposal. Rapid re-releases or track switches fade the previous run out within 25 ms; `playSfxPreview()` calls `stopBgm()` before playing; muting Music or dragging to `0%` silences within 25 ms; and Back stops any in-flight BGM snippet while an SFX preview finishes naturally unless a Music preview or Effects mute/`0%` stops it first. Exact scheduling, fade constants, and silence gates live in [game.md §Sound](../design/game.md#sound); Settings triggers live in [app.md §Settings screen](../design/app.md#settings-screen).

**Considered options.** Looping the BGM in Settings (rejected: BGM belongs to gameplay, and Settings previews should mirror the one-shot SFX preview). Starting the snippet on bar 1 (rejected: the resolving second half delivers a complete lifted phrase and natural dominant cadence). Allowing SFX and Music previews to overlap (rejected: stacked fanfares and music make loudness impossible to judge). Letting a BGM snippet ring out after Back (rejected: the menu must stay quiet).

**Consequences.** Amends ADR-0126's Back clause for BGM previews and adds mutual exclusion between `previewBus` and `bgmRun`, while keeping `previewBus` separate from gameplay stingers.
