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
- Q3: Settings `Music` slider release preview (raised during #7 Q10, deferred to the BGM session): whether releasing the slider above `0%` starts a looping BGM preview that plays until Back or mute, or plays a fixed-length snippet, so the SFX/Music mix can be tuned without starting a game; live mock sits in preview Section 3

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses

## 7. End-of-game and button sound revision

**Status:** 🟢 RULED

**Context:** The user wants to revise the end-of-game sounds and button sounds after the board-SFX revision. Shipped `finish()` calls `playEndStinger(kind, isNewBest)` once as the end overlay opens ([game.md §Sound](docs/design/game.md#sound)): three ending kinds (`perfect`, `over`, `stuck`) plus one shared `New best!` sparkle layer (`score > 0`), giving four audio elements and six audible combinations. Reopening via `Results` plays only `paperBtn`; post-game self-test drags stay silent; the mid-game stuck ribbon uses `playStuckCue()` (D4 → C4 triangle). Buttons currently use eight material families (`playButtonVoice`) plus Undo/Hint tails (`playToolVoice`). Measured official references (local scratch only, production stays 100% WebAudio): `gSofisFo/4.mp3` is one shared ~1.2 s chiptune C-major fanfare (`C → F → G → C → F → C`, padded to 3.0 s) for every ending; `gSofisFo/1.mp3` is a 104.5 ms wooden double-clack ("ka-tak"): a low-mid wooden body (~120–180 Hz plus a soft ~2.5 kHz edge) peaking at 6 ms, then a lighter 2.5–6 kHz tick peaking at +56 ms. Side-by-side bench: `.scratch/design-previews/design-system-preview.html`.

- R1 (end scope, Q1): Revise all three ending stingers (`perfect`, `over`, `stuck`) and the `New best!` sparkle together as one coherent pass.
- R2 (New best layer, Q3): Keep `New best!` as a separate delayed crown layered on top of any of the three endings when `score > 0` (same trigger rule as shipped, retuned to match the new stinger timbre).
- R3 (`over` trigger, Q4): Keep one shared `over` stinger for both timer-up and voluntary HUD `End`.
- R4 (end mood): `over` and `stuck` must be warmly congratulatory like the official (celebrating the run, not a sad descending minor third); `perfect` is a super rare achievement (170/170) and must feel much more awarding and grand than the regular endings.
- R5 (button scope): Revise button sounds alongside the end sounds, taking the official `1.mp3` double-clack as the reference for the button voices (`playButtonVoice` families and the `paperBtn` base under Undo/Hint).
- R6 (end recipe, Q5): Adopt Candidate A (Orchard congratulatory) for all four end elements: `over` and `stuck` share the same warm rising mallet phrase; `perfect` plays a grand extended ascent over a C-major chord ring; `New best!` plays a delayed mallet crown after a clean gap.
- R7 (button press timing, Q7): The entire double-clack (first "ka" plus the +48 ms second "tak") is one synthesized press sound fired on `pointerdown` (keyboard/AT `click` once), synchronized with `:active`; release, drag-off cancel, and pointer `click` never replay or split it.
- R8 (wood-only buttons, Q6): Only `primaryWood`, `woodPill`, and `cardTarget` adopt the `1.mp3`-inspired double-clack (`cardTarget` covers both the wood Classic hero card and the paper Blitz/Zen rows); `heroDisc` (paper Play disc), `paperBtn` (Undo/Hint/End/New game/Back), `iconBtn`, `ghostPill`, and `selectRow` stay 100% shipped.
- R9 (agent fine-tuning v2, measured via `OfflineAudioContext` at 100% SFX volume through the shipped compressor):
  - Shared mallet voice: `6` ms bandpass (`Q 0.9`) noise tick `3200 → 2200` Hz (gain `0.014 × voiceScale`) + triangle `f` (`dur`, gain `vol`) + sine `f` (`1.1 × dur`, gain `0.72 × vol`, attack `8` ms) + triangle `2f` (`0.45 × dur`, gain `0.18 × vol`), all with `6` ms attack.
  - `over` / `stuck`: `G4 → C5 → E5 → G5` at `0 / 0.09 / 0.18 / 0.28` s (gains `0.085`, final `G5` `0.10`, duration `0.16` s, final `0.28` s, tick scale `0.875`) + `C5` (`0.038`, `0.26` s, tick scale `0.3`) and `C4` (`0.030`, `0.28` s, no tick) at `0.28` s. Measured: peak `-19.3` dBFS, active RMS `-36.2` dBFS (shipped `over`: `-22.5` / `-38.5`), ends `450` ms.
  - `perfect`: `C5 → F5 → G5 → C6 → E6 → G6 → C7` at `0 / 0.10 / 0.20 / 0.30 / 0.42 / 0.52 / 0.62` s (gains `0.09`, final `C7` `0.11`, duration `0.18` s, final `0.34` s, tick scale `0.875`) + `C5 / E5 / G5` chord at `0.62` s (`0.042` each, `0.34` s, tick scale `0.3`) + `0.28` s bandpass shimmer `2600 → 5200` Hz at `0.62` s (gain `0.014`). Measured: peak `-16.2` dBFS, active RMS `-35.2` dBFS (shipped `perfect`: `-21.7` / `-36.9`), ends `845` ms.
  - `New best!` crown (R2): `E6–G6–C7–E7` (`1318.51`, `1567.98`, `2093`, `2637` Hz) mallet notes, `0.22` s each, gain `0.058`, `0.065` s apart, tick scale `0.5`, starting at `+0.88` s after `perfect` and `+0.50` s after `over`/`stuck` so the crown sits in clean air after the base tail (measured `40`–`60` dB gap before crown entry; combined ends `815` ms / `1195` ms).
  - Wooden button double-clack (`primaryWood` / `woodPill` / `cardTarget`): Pulse 1 ("ka") at `0` s = triangle `1.40 → 0.85 × bodyF` (`0.042` s, gain `bodyVol`, attack `4` ms) + sine `0.75 × bodyF` (`0.050` s, gain `0.85 × bodyVol`, attack `5` ms) + bandpass (`Q 0.9`) noise `snapF → 0.6 × snapF` (`0.014` s, gain `snapVol`). Pulse 2 ("tak") at `+0.048` s = bandpass (`Q 0.9`) noise `1.35 → 0.85 × snapF` (`0.022` s, gain `0.85 × snapVol`) + triangle `1.20 → 0.80 × bodyF` (`0.028` s, gain `0.38 × bodyVol`, attack `3` ms). Specs (`bodyF` Hz / `snapF` Hz / `bodyVol` / `snapVol`): `primaryWood` `155 / 2500 / 0.15 / 0.058`; `woodPill` `170 / 2500 / 0.14 / 0.052`; `cardTarget` `130 / 2200 / 0.15 / 0.052` (keeps its E5 `659.25` Hz sine chime at `+0.04` s, `0.162` s, gain `0.047`). Measured: `primaryWood` peak `-33.5` dBFS / RMS `-44.8` dBFS (shipped `-35.1` / `-47.0`), pulse 1 peak `10` ms, pulse 2 peak `52` ms (`3` dB below pulse 1), silent by `80` ms; `woodPill` `-34.2` / `-45.5`; `cardTarget` `-35.2` / `-45.6`.
- R10 (final listening approval, Q8): User reviewed all v2 end stingers and wooden double-clacks in the preview page and approved them as-is for `/build-feature`.
- R11 (Settings SFX slider demo, Q9): Releasing the Settings `Sound` volume slider above `0%` plays the pure `Perfect!` fanfare (`playSfxPreview()`, no `New best!` crown) instead of `selectRow`, calibrating volume against the game's peak and letting players hear the rare full-clear fanfare. A dedicated preview bus fades out any in-flight Settings preview over ~25 ms and replaces it on rapid re-release so fanfares never stack. Releasing at `0%` or while muted stays silent; the mute toggle keeps its shipped behavior (`iconBtn` on unmute, silent on mute).
- R12 (in-flight preview on mute / `0%`, bake Step 2 F3 → (a)): Clicking Mute or dragging the Settings `Sound` slider to `0%` while a preview is playing immediately applies the zero-gain gate to `masterGain` and fades out any in-flight `previewBus` (`setTargetAtTime(0.0001, currentTime, 0.004)`, disconnected after `50` ms) via `stopSfxPreview()`, so muting goes silent at once without creating an `AudioContext` when none exists yet. Leaving Settings via Back lets the in-flight preview finish naturally.

**Open:** None. Build `cbedb43` landed; R12 is the bake-gate mute-silence fix landing before the `#7` bake commit.

