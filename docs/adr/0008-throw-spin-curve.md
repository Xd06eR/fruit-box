# 0008 — Throw spin: diminishing power curve matched to travel

**Status:** accepted

**Context.** The original spin drew a random total rotation per speed tier (up to ±540°) in a random direction, so a fast apple could spin one and a half turns against its own travel. Under the redesigned speed range, a linear speed-proportional spin would still reach 338° at the top end, which read as too much.

**Decision.** Spin follows a diminishing power curve — total rotation = 34° × (horizontal launch speed/50)^0.5 over the flight, anchored so the slowest apple spins exactly 34° — and its direction always matches the direction of travel (rightward = clockwise). Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Linear speed-proportional spin (rejected: 338° at the 500 px/s ceiling, too much rotation); a milder exponent of 0.70 (rejected in favor of 0.50, which flattens the top end to 107.5°); random spin direction per apple (rejected: spin following travel reads like a real tossed object).

**Consequences.** Spin has no independent cap; it is bounded implicitly by the horizontal speed range (34°–107.5° at reference scale). The exponent is the single tuning knob if the curve is revisited.

**Amendment.** The anchor clause and the bounded range drifted under the two-phase throw model (ADR-0041): the reference horizontal launch speed now spans ≈44.7–447.2 px/s (width sampling under the 45° cap), so the slowest apple spins ≈32.2° and the top end ≈101.7°. The curve stands — 34° × (reference vx/50)^0.5 over the flight, direction matching travel — and the exponent remains the single tuning knob.

**Second Amendment.** The figures above drifted again under the four-point vx ramp (ADR-0047): the reference horizontal launch speed now spans 50–450 px/s, so the spin spans 34°–102°. The anchor holds again — the ramp's floor is exactly the 50 px/s anchor, so the slowest apple spins exactly 34° once more. The curve and the exponent knob stand.
