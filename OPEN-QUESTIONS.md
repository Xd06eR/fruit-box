# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (visual design → `DESIGN.md`, system design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Background music (BGM)

**Status:** 🟡 OPEN

**Context:** The sound-effects pass (voice families, press timing, Settings Sound group) shipped and baked; BGM was explicitly deferred by the user to its own session. The official game ([Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/)) loops one BGM track only while `flPlaying` and stops it at game over for an end jingle.

- R1: BGM plays **in-game only, like the official** — menu stays quiet, BGM starts on Play, and stops when the end overlay opens so the end stinger lands cleanly; rejected: no BGM at all (user wants in-game music like the official) and menu + in-game playback
- R2: When BGM ships, Settings' `Sound` fieldset gains a second icon+slider `Music` row (music-note mute button + slider + readout, no extra text labels) below the effects row, each channel independently mutable with its own session restore memory; audio-graph routing for BGM is decided in that session

**Open:** Q1 — choose BGM musical style and synth recipe (candidates drafted during the audio review: a 76 BPM music-box / marimba loop on a C–Am–F–G 8-bar progression (~25 s loop), a 92 BPM plucked picnic loop (~21 s loop), or a new direction), loop length/arrangement, and handoff to the end stinger

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses
