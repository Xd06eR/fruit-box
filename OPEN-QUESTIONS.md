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
- Q3: Settings `Music` slider release preview (deferred from the SFX revision): whether releasing the slider above `0%` starts a looping BGM preview that plays until Back or mute, or plays a fixed-length snippet, so the SFX/Music mix can be tuned without starting a game; live mock sits in preview Section 3

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses

