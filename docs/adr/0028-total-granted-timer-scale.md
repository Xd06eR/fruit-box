# 0028 — Total-granted timer scale

**Status:** accepted

**Context.** The drain track's fill was time left ÷ mode limit, clamped at full. In Blitz, +1s refunds per clear can push time past the 60s limit, and the clamp pinned the track at full exactly when the player was doing well — the track showed nothing. With the track as the single timer (ADR-0027), the scale had to stay honest above the limit.

**Decision.** The fill shows relative time on a total-granted scale: time left ÷ (mode limit + total refund seconds granted this game). A refund grows the denominator with the numerator, so time left never exceeds granted and the track never pins. Undo does not revoke a grant, and re-clearing after an undo grants again. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Limit-relative with a clamp at full (rejected: the pin hides over-limit time). Peak-relative, the full mark tracking the highest time left held (rejected: the user's example arithmetic — 60s limit, drain to 50s, clear → 51/61 — defines the denominator as limit plus refunds, not the peak). An over-limit color or pulse treatment (rejected: the track carries relative time only).

**Consequences.** Late in a long Blitz run the track moves slowly — each second is ≈1% of the track at 90s granted — the accepted anti-pressure trade. Classic has no refunds, so its denominator stays at the limit and its behavior is unchanged. Undo farming is bounded by the 3-undo quota (+3s worst case): no exploit.
