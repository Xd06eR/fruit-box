# 0054 — Seeded games count toward the mode's best

**Status:** accepted

**Context.** The menu seed card made every seeded game a Classic game, so records never had to say whether a seeded game counts. When seeds became playable in every mode, the records rule had to be decided: does a seeded game update the mode's best?

**Decision.** Any game of a mode can hold that mode's best; records never separate seeded games from unseeded ones. Canonical spec: [sharing.md §Records](../design/sharing.md#records-own-record-only-no-backend).

**Considered options.** Excluding seeded games from Best — rejected: it marks seeded games as a separate class and denies the friend challenge its score comparison, for no fairness gain (the board is identical for both players anyway).

**Consequences.** A practiced board can yield a best; that is accepted, because comparing scores on the identical board is the point of playing a seed (ADR-0055). The records schema gains no seeded flag and keeps a single entry per mode.
