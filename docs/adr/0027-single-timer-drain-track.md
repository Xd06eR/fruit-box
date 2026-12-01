# 0027 — Single timer: the drain track replaces the numeric chip

**Status:** accepted

**Context.** The in-game timer was shown twice: a numeric time chip in the HUD and the vertical drain track in the cloth's right margin. The user plays glance-based — the bar is the timer they actually read — so the chip was the duplicate, and the trim removes it. A bar alone can raise pressure when the exact remaining time is unreadable, so the track first had to carry honest relative time on its own (ADR-0028).

**Decision.** The drain track is the single in-game timer; the HUD time chip is removed. The track carries relative time only: no low-time warn state, no over-limit treatment. Its thickness is 12px. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keep the chip and remove the track (rejected: the user reads the bar, not the digits; the chip was the redundant element). A merged control — a numeric readout on the track, or a mini-bar inside the chip (rejected: adds a component against the trim goal). A low-time warn color and an over-limit color or pulse treatment (rejected: the track carries relative time only). Track thickness 10px, 14px, or 16px (rejected in a live side-by-side for 12px).

**Consequences.** Zen shows no timer element; the mode chip already reads "Zen". The HUD loses one chip. The track carries no accessible time value, and the removed chip was never announced either (a plain span with no live region), so assistive technology loses nothing it had.
