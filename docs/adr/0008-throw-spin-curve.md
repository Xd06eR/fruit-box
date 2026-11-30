# 0008 — Throw spin: diminishing power curve matched to travel

**Status:** accepted

**Context.** The original spin drew a random total rotation per speed tier (up to ±540°) in a random direction, so a fast apple could spin one and a half turns against its own travel. Under the redesigned speed range, a linear speed-proportional spin would still reach 338° at the top end, which read as too much.

**Decision.** Spin follows a diminishing power curve — total rotation = 34° × (horizontal launch speed/50)^0.5 over the flight, anchored so the slowest apple spins exactly 34° — and its direction always matches the direction of travel (rightward = clockwise). Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Linear speed-proportional spin (rejected: 338° at the 500 px/s ceiling, too much rotation); a milder exponent of 0.70 (rejected in favor of 0.50, which flattens the top end to 107.5°); random spin direction per apple (rejected: spin following travel reads like a real tossed object).

**Consequences.** Spin has no independent cap; it is bounded implicitly by the horizontal speed range (34°–107.5° at reference scale). The exponent is the single tuning knob if the curve is revisited.
