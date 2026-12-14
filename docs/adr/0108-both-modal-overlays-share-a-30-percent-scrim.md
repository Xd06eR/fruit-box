# 0108 — Both modal overlays share a 30% warm-brown scrim

**Status:** accepted

**Context.** The shared `.overlay` backdrop sat at 50% warm brown, which dulled the remaining apples and Reveal marks behind the end overlay. Lightening only the end overlay would have left two modal scrim levels in one app, while Game Saien's nearly transparent backdrop gave the pale cream card no separation from the board.

**Decision.** Both modal overlays (the end-of-game overlay on `.game-screen` and the first-run prompt on `#app`) share a 30% warm-brown scrim `rgba(74,42,16,0.30)` on the base `.overlay` rule, while keeping their own panel chrome and motion. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout), [app.md §Help screen](../design/app.md#help-screen).

**Considered options.** Keeping 50% brown (rejected: muddies the finished board for self-test and Reveal inspection, and darkens the menu heavily). Dropping below 10% (rejected: the pale cream panel and the Light-colors medallion blend into the pale mint cloth). Setting 30% on the end overlay only while leaving the first-run prompt at 50% (rejected: inconsistent modal depth across one app).

**Consequences.** Only the backdrop scrim is shared between the two dialogs; the first-run prompt keeps its thicker paper panel without the end overlay's medallion, chips, or motion.
