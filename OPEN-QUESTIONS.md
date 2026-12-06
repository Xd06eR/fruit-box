# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 11. Phone gameplay lag (performance, undiagnosed)

**Status:** 🟡 OPEN

**Context:** user report (2026-12-05): playing on a phone is very laggy; the cause is unknown. Distinct from the layout adaptation baked as ADR-0038/0039/0040; this entry owns runtime performance.

**Open:**
- Q1 — diagnose the lag on a real phone or throttled emulation (suspects to profile first: the throw's per-apple WAAPI flights, per-cell inline SVG repaint cost, the timer's continuous drain repaint, touch pointermove handling)

## 13. Throw distribution shaping (banded h/w sampling)

**Status:** 🟢 RULED

**Context:** user directive (2026-12-06), post-#12: revisit the throw's randomness. The #12 model samples the shared h↔vy percentile and the width w uniformly. The user wants the retired 20/60/20 band shape back — applied to the distance intents h and w, not to speeds. Topic map for the round: the vy↔h link, the vx↔w √ map, the h/w distributions, the 45° cap's bite frequency under the new distributions, the spin inheriting vx, and the rise-time distribution.

- R1: h and w sample banded, not uniform — three equal-width bands over each range, 20% / 60% / 20%, uniform within a band (the retired speed bands' shape, applied to the distance intents); the motivation: uniform sampling strings extreme throws together, and the medium throw is the good one (user, 2026-12-06)
- R2: the link is preserved — the shared percentile is what samples banded, so h and vy are both band-distributed with the identical 20/60/20 shape, and the h↔vy percentile and the w draw are independent; the 45° cap still truncates the high-w + low-vy combination (≈11% of throws under the final ramps). ~~vy through the linear map; vx inherits the same 20/60/20 probability split through the monotone √ map, as unequal-width speed bands (≈45–260 / 260–366 / 366–447 px/s at reference); cap bite measured 8%~~ SUPERSEDED → R4/R5 (the ramps replaced the linear map and the √ map; the statistic was re-measured under them) (user, 2026-12-06)
- ~~R3: vy range 300–600 (vyMin raised from 250) — vyMin only pairs with the invisible h≈0.5 end, and the low band (h ≈ 10–50) should climb brisker; the +50 smooths the low end~~ SUPERSEDED → R4 (the range became a four-point ramp) (user, 2026-12-06)
- R4: the vy ramp is four control points — vy = 200 at u=0, 350 at u=1/3, 520 at u=2/3, 600 at u=1 — piecewise linear between them (the u^p exponent family was dropped: one parameter could not hit three targets; the control points speak the band language and make each segment's slope independent) (user, 2026-12-06)
- R5: the vx ramp is four control points — vx = 50 / 155 / 335 / 450 at w = 0.5 / 17 / 33.5 / 50 — the vy ramp's log-proportional shape over the 50–450 range as the starting point (exact log-matched values ≈50/153/338/449), the user picking the base-5 grid values; the √ map retires, w stays as the sampled distance intent (the distance-first symmetry: "farther is faster and closer is slower, same LOGIC TO VY"); rejected: dropping w for a bare unitless percentile — it breaks that symmetry; the 45° cap stays on top (user, 2026-12-06)

Topic-map dispositions: items 1–3 ruled (R2, R5, R1); items 4–6 closed as derived — no decision needed (the cap interaction is R2's re-measured statistic; the spin and rise-time distributions follow the ruled ramps).

**Open:**
- ~~Q1 — the link consequence~~ RESOLVED → R2 (band the shared percentile; the link holds)
- ~~Q2 — the vy ramp shape and floor~~ RESOLVED → R4 (four control points, 200/350/520/600)
- ~~Q3 — the vx ramp~~ RESOLVED → R5 (four control points, 50/155/335/450; √ map retired, w kept)

