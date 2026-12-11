# 0034 — The help screen: one dedicated How-to-play page

**Status:** accepted

**Context.** The game had no introduction anywhere — a new player landed on the menu with no explanation of the rules. The official's help covers only the core mechanic (drag to enclose a sum of 10, the rectangle turns red at 10 so release, gaps between apples don't matter, 120 seconds, 1 point per apple, Light Colors), each point paired with a static board screenshot. Our game adds what the official never explains: three modes, Undo/Hint quotas, and seeds.

**Decision.** The introduction is one dedicated How-to-play screen in the app's view switching. Its content is seven sections in the official's teaching order — The goal, The drag, The release, Gaps are fine, Scoring, Modes and tools, Seeds — scoped to the core mechanic plus the game's additions (modes, Undo/Hint quotas, seeds); Settings options are excluded because they carry their own hint lines. Canonical spec: [app.md §Help screen](../design/app.md#help-screen), [DESIGN.md §Help](../../DESIGN.md#help).

**Considered options.** Per-context tips (rejected: more state and more surface for the same teaching, and the game screen is already dense); an interactive tutorial on the live board (deferred: the largest build of the candidates, and the staged scenes carry the gesture teaching without it); the official's minimal scope (rejected: the game's additions are undiscoverable otherwise — a Blitz refund misreads without explanation).

**Consequences.** The screen's figures are live staged scenes (ADR-0035) and its entry model is ADR-0036. The menu tagline remains the one-line intro.

**Amendment.** ADR-0087 narrows the Decision's seven sections to two — The move and Seeds — dropping Scoring, Modes and tools, and Gaps are fine and merging The goal, The drag, and The release into The move; the rejection of the official's minimal scope in Considered options no longer stands, because menu hint lines, the HUD, and the end overlay already carry mode quotas and scoring. The dedicated How-to-play screen, its entry model (ADR-0036), and the menu tagline stand; Current spec: [app.md §Help screen](../design/app.md#help-screen); [DESIGN.md §Help](../../DESIGN.md#help).
