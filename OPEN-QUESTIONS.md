# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (visual design → `DESIGN.md`, system design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Background music (BGM)

**Status:** 🟡 OPEN

**Context:** The sound-effects pass (voice families, press timing, Settings Sound group) shipped and baked; BGM was explicitly deferred by the user to its own session. The official game ([Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/)) loops one BGM track only while `flPlaying` and stops it at game over for an end jingle.

- R1: BGM plays **in-game only, like the official** — menu stays quiet, BGM starts on Play, and stops when the end overlay opens so the end stinger lands cleanly; rejected: no BGM at all (user wants in-game music like the official) and menu + in-game playback
- R2: When BGM ships, Settings' `Sound` fieldset gains a second icon+slider `Music` row (music-note mute button + slider + readout, no extra text labels) below the effects row, each channel independently mutable with its own session restore memory; audio-graph routing for BGM is decided in that session

**Open:**
- Q1: Choose BGM musical style and synth recipe among three zero-asset WebAudio candidates modeled on the measured official BGM (`gSofisFo/3.mp3`: G major, 134 BPM felt as a 67 BPM half-time lilt, 12 bars of 4/4 ≈ 21.5 s, progression `D | G–C | D | C–Am | D | G–C | D | C–G | D | G–C | Em–C | D`, no drums) — Candidate A: G-major parlor keyboard (134 BPM, 12-bar official form, ~21.5 s); Candidate B: C-major music-box waltz (3/4 at 144 BPM, 16 bars ≈ 20 s); Candidate C: sunny G-major marimba and plucked bass (112 BPM, 8 bars ≈ 17.1 s); plus loop length and handoff to the end stinger
- Q2: Audio-graph routing for BGM (separate `musicGain` driven by `musicVolume` / `musicMuted` alongside `sfxGain`, both feeding the shared `DynamicsCompressorNode`, with BGM low-passed around 2.6–3 kHz so it sits under the board SFX)

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses

## 7. Board sound effects revision

**Status:** 🟢 RULED

**Context:** The user wants to revise in-game board sound effects shipped in #4 (invalid release, valid clear, and mid-game stuck cue; sum-10 lock retired in R4). `playInvalid()` is currently shared between an invalid board release and a failed Share clipboard write (ADR-0059). Canonical baseline: [game.md §Sound](docs/design/game.md#sound).

- R1: Scope covers the in-game board voices only (valid clear, invalid release, mid-game stuck cue; sum-10 lock retired in R4); Undo, Hint, HUD End, end-of-game stingers, button families, and Settings Sound group stay as shipped
- R2: Preview parity is enforced structurally in `.scratch/design-previews/design-system-preview.html` — baked #4 SFX sections are pruned (only live #7 board-SFX tuning and the parked #4 BGM studio remain), every shipped voice is played by importing `src/app/sound.ts` live from the Vite dev server rather than copying synth numbers into the preview, and an on-page parity check fails loudly if any exported `play*` function in `sound.ts` lacks a registered preview trigger or explicit out-of-scope entry
- ~~R3: Valid clear moves to a bright, crisp rising-tick voice modeled on the official game's clear sound and the shipped sum-10 lock timbre (`880 → 1174.66 Hz` A5→D6 rising sine tick + 2.4 kHz highpass snap), replacing the downward pop + airy whoosh; exact duration, brightness, and count scaling are tuned in the preview~~ SUPERSEDED → R5
- R4: Sum-10 lock (`playSum10Lock`) is removed, narrowing R1 to 3 board voices (valid clear, invalid release, mid-game stuck cue) — drag red flip and post-game self-test turn visual-only, and `BoardView.onSum10Change` is removed as unused; release-only verdict keeps the board quieter and rejected keeping a drag lock tick
- ~~R5: Valid clear uses a short, percussive "clip" voice (crisp click/snap transient plus a short rising chirp), superseding R3's pure sine rising tick and replacing the downward pop + airy whoosh; exact transient snap, pitch, duration, and count scaling are tuned among the clip candidates in the preview~~ SUPERSEDED → R10
- R6: Invalid release keeps sharing `playInvalid()` with Share clipboard failure (Q2 → a); one gentle failure voice across board and Share stands per ADR-0059, rejected splitting into two voices
- R7: Revised voices stay in the current C-major material palette (Q3 → a) so pitched board cues layer cleanly with future #4 BGM, rejected moving to a new key
- R8: Invalid release keeps the shipped `playInvalid()` voice unchanged (low wood knock + phone edge); mid-game stuck cue (`playStuckCue`) changes to step-down D4 (`293.66 Hz`, triangle, `0.10` s, gain `0.07`) → C4 (`261.63 Hz`, triangle, `0.20` s at `+0.11` s, gain `0.075`) so it no longer shares the end-of-game stuck stinger's descending minor-third shape
- R9: Invalid release fires on every drag release during `status === 'playing'` that does not clear apples (Q7 → b), including zero-cell margin and outside-board releases (`rect === null`); post-game self-test releases, two-finger scroll, `pointercancel`, and window blur stay silent
- ~~R10: Valid clear (`playClear(count)`) adopts Candidate B — Orchard wood double-clip (G6 → C7) at unity tuning, inspired by the official's 0 ms / +30 ms two-pip clear (`gSofisFo/2.mp3`) but voiced in our warm wooden C-major palette rather than cloning the sample (rejected: pure-sine official A6 → C7 clone, official-pitch clickSynth variant C, and E6 → C7 variant D). Pip 1 at `0` s: bandpass (`Q 0.9`) noise `3400 → 2200` Hz over `0.006` s at gain `0.042`, triangle `1567.98 → 1420` Hz over `0.020` s at gain `0.065` (attack `0.002` s), and sine `1567.98` Hz over `0.022` s at gain `0.055` (attack `0.002` s). Pip 2 at `+0.030` s: bandpass (`Q 0.9`) noise `3800 → 2500` Hz over `0.006` s at gain `0.042`, triangle `2093 → 1880` Hz over `0.030` s at gain `0.065` (attack `0.002` s), and sine `2093` Hz over `0.034` s at gain `0.060` (attack `0.002` s). When `count >= 4`, a sine E7 (`2637` Hz) lift plays at `+0.045` s over `0.050` s at gain `0.022` (attack `0.003` s)~~ SUPERSEDED → R11
- R11: Valid clear drops all count-based variation (`playClear()` takes no `count` argument; rejected both the R10 4+ apple E7 lift and tiered per-count timbres, which make the audio language inconsistent and reward greedy big boxes that lead to stuck boards). Agent fine-tuned Orchard wood double-clip (G6 → C7) plays identically on every valid clear: pip 1 at `0` s layers bandpass (`Q 0.9`) noise `3400 → 2200` Hz over `0.007` s at gain `0.048`, triangle `1567.98 → 1460` Hz over `0.038` s at gain `0.105` (attack `0.002` s), and sine `1567.98` Hz over `0.040` s at gain `0.075` (attack `0.002` s); pip 2 at `+0.032` s layers bandpass (`Q 0.9`) noise `3800 → 2500` Hz over `0.007` s at gain `0.048`, triangle `2093 → 1920` Hz over `0.055` s at gain `0.110` (attack `0.002` s), and sine `2093` Hz over `0.058` s at gain `0.080` (attack `0.002` s). Envelope lengths match the official `2.mp3` RMS decay (~4–5 ms half-life under exponential ramp to `0.0001`). Mid-game stuck cue (`playStuckCue`, R8) is fine-tuned to triangle D4 (`293.66` Hz, `0.11` s, gain `0.085`, attack `0.008` s) at `0` s → triangle C4 (`261.63` Hz, `0.22` s, gain `0.090`, attack `0.008` s) at `+0.12` s; `playInvalid()` stays byte-identical to shipped (R8)
- R12: Plain clicks/taps on the board never play invalid (or any sound): `BoardView` treats pointer travel up to `8` CSS px (`TAP_SLOP_PX`) as a tap and skips `onCommit`, latching `dragged = true` once travel exceeds `8` CSS px so a real drag released back at its origin still commits. Valid clears require at least 2 enclosed cell centers, which an 8 px tap cannot span; real drags (including R9 margin and outside-board drags) still commit and play `playInvalid()` when nothing clears

**Open:** None — all sub-questions ruled and agent fine-tuned (R1–R12); ready for `/bake-design` after the build commit
