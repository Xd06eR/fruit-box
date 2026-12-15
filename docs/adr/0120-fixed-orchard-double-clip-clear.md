# 0120 — Valid clears play a fixed Orchard wood double-clip regardless of apple count

**Status:** accepted

**Context.** The shipped clear voice (`playClear(count)`) was a downward sine pop with an upward air whoosh whose pitch scaled with apple count and added a lift at four or more apples. The user wanted a crisper, official-like clear sound that still belongs to the app's warm wooden C-major palette rather than a heavy throw whoosh or a copied audio sample.

**Decision.** `playClear()` drops its `count` parameter and plays one fixed two-pip wooden clip on every valid clear: a bandpass noise snap plus triangle and sine layers at G6 (`1567.98` Hz) at `0` s, followed `32` ms later by the same layers at C7 (`2093` Hz) resolving into the C-major root. Exact frequencies, envelopes, and gains live in [game.md §Sound](../design/game.md#sound).

**Considered options.** Keeping the count-scaled downward pop and air whoosh (rejected: the user wanted a crisp, percussive clip closer to the official game's clear character). Scaling pitch with count, adding a four-or-more apple E7 lift, or switching timbres by cleared count (rejected: climbing or swapping sounds makes the audio language inconsistent and rewards greedy large boxes that strand digits and lead to stuck boards; the official plays one fixed clear sound for every count). Cloning the official's pure-sine A6 → C7 double-pip, voicing the official pitches in a button-style `clickSynth`, or starting on E6 → C7 (rejected in side-by-side listening: the pure-sine version sounded thin and electronic next to the wooden controls, and the user asked for an app-style refinement rather than a copy).

**Consequences.** Blitz's `+1s` clear refund ([game.md §Modes](../design/game.md#modes)) keeps riding on the single clear voice with no separate cue ([game.md §Sound](../design/game.md#sound)). Because the base pitch never climbs with count, large clears never turn shrill on phone speakers. Amends ADR-0117's clear-voice clause.
