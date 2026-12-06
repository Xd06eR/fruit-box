# 0047 — Launch speeds ride four-point control-point ramps

**Status:** accepted

**Context.** The two-phase throw model derived vy linearly from the shared percentile and vx from the width through a fixed √ map. Live tuning showed the linear vy ramp could not hit three targets at once (low throws slow, the mid↔high transition smooth, the top fast) and the √ map's shape was fixed. The design's spine is distance-first symmetry: sample a distance intent, derive the speed — "farther is faster and closer is slower, same LOGIC TO VY".

**Decision.** Each axis's launch speed rides a four-point control-point ramp over its distance intent's position, linear between points: vy = 200 / 350 / 520 / 600 px/s at u = 0 / ⅓ / ⅔ / 1; vx = 50 / 155 / 335 / 450 px/s at w = 0.5 / 17 / 33.5 / 50 (the vy ramp's shape log-proportioned over the 50–450 range, rounded to the base-5 grid). The 45° cap applies at sampling. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** A power-family curve vy = vyMin + Δ·u^p (rejected: one parameter could not hit three targets); a linear ramp with a raised floor (vyMin 300 — a mid-discussion candidate, dropped when the ramp form won; it never shipped); the fixed √ map for vx (rejected: its shape was not tunable); dropping w for a bare unitless percentile (rejected: it breaks the distance-first symmetry).

**Consequences.** The 45° cap moved into sampling — the flight function receives vx pre-capped. The segment gaps are the curve: retuning a speed shape is editing four numbers per axis. The band-edge control points make each band's speed range explicit (vy 200–350 / 350–520 / 520–600; vx 50–155 / 155–335 / 335–450).
