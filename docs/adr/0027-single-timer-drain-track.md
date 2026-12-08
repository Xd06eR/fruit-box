# 0027 — Single timer: the drain track replaces the numeric chip

**Status:** accepted

**Context.** The in-game timer was shown twice: a numeric time chip in the HUD and the vertical drain track in the cloth's right margin. The user plays glance-based — the bar is the timer they actually read — so the chip was the duplicate, and the trim removes it. A bar alone can raise pressure when the exact remaining time is unreadable, so the track first had to carry honest relative time on its own (ADR-0028).

**Decision.** The drain track is the single in-game timer; the HUD time chip is removed. The track carries relative time only: no low-time warn state, no over-limit treatment. Its thickness is 12px. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keep the chip and remove the track (rejected: the user reads the bar, not the digits; the chip was the redundant element). A merged control — a numeric readout on the track, or a mini-bar inside the chip (rejected: adds a component against the trim goal). A low-time warn color and an over-limit color or pulse treatment (rejected: the track carries relative time only). Track thickness 10px, 14px, or 16px (rejected in a live side-by-side for 12px).

**Consequences.** Zen shows no timer element; the mode chip already reads "Zen". The HUD loses one chip. The track carries no accessible time value, and the removed chip was never announced either (a plain span with no live region), so assistive technology loses nothing it had.

**Amendment.** The Decision clause 'Its thickness is 12px' no longer holds: the track's thickness is board-relative, `clamp(8px, 1.2cqw, 14px)` — ≈12px at the 1280px desktop board as before (measured 12.2px), up to ≈13.4px at the 1220px board cap; the rejected 14px returns as the clamp's ceiling (the rejection was of 14px as a fixed thickness at every board size, not of the value at wide boards). The compact state's horizontal track takes the same clamp as its height. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Second Amendment.** The Amendment above's clamp no longer holds: the track's thickness is now `clamp(10px, 1.45cqw, 15px)` on both the vertical track's width and the compact horizontal track's height — a 10px floor, 1.45cqw of the board cloth container, and a 15px cap, live-verified at 12.3px on a 957px window, the 10px floor on a 390px phone, and the capped 15px at a 1920px fullscreen. What stands: the board-relative thickness, the compact state's sharing the same clamp, and the relative-time drain. Rejected alternatives: a 17px cap (judged too thick at fullscreen) and the previous `clamp(8px, 1.2cqw, 14px)` (the thinness the change targeted). Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).
