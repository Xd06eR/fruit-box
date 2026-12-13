# 0002 — Board generated as uniform random digits

**Status:** superseded by 0105

**Context.** The first generator placed constructive pieces, each a ready-made adjacent sum-10 group, so every nearby apple was a solution and the game had no difficulty. Transcribing two official boards (340 cells) matched plain uniform random 1-9 within sampling noise: the official's difficulty comes from randomness itself. Any two adjacent cells sum to 10 with probability 9/81 (~11%), so a 170-cell board holds dozens of valid rectangles spread thin (about one adjacent pair per row) — the player searches instead of collecting freebies.

**Decision.** `generateBoard` draws uniform random digits 1-9 per cell from the seeded PRNG, regenerating until at least 10 valid rectangles exist (capped at 100 attempts). Full-clear is not guaranteed. Canonical spec: [game.md §Board generation](../design/game.md#board-generation).

**Considered options.** Constructive pieces with a full-clear guarantee (rejected: pre-seeded answers made the game trivial; guaranteeing full-clear was the root cause of the shallowness).

**Consequences.** "Perfect!" becomes a rare achievement, matching the official game. The reveal button cannot lean on a construction set, so `solution` is a greedy non-overlapping sample of the valid rectangles (smallest first).

**Amendment.** The `solution` sample no longer exists: Reveal draws every valid box of the board as it stands, and the sample left with the field it fed (ADR-0078). The uniform-random decision and its consequence that "Perfect!" is a rare achievement stand. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).
