# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 11. Phone gameplay lag (performance, undiagnosed)

**Status:** 🟡 OPEN

**Context:** user report (2026-12-05): playing on a phone is very laggy; the cause is unknown. Distinct from the layout adaptation baked as ADR-0038/0039/0040; this entry owns runtime performance.

**Open:**
- Q1 — diagnose the lag on a real phone or throttled emulation (suspects to profile first: the throw's per-apple WAAPI flights, per-cell inline SVG repaint cost, the timer's continuous drain repaint, touch pointermove handling)

## 12. Throw visual revision (pop removal, launch-speed model)

**Status:** 🟢 RULED

**Context:** user directive (2026-12-05): revise the throw's feel. The current model lives in DESIGN.md §Motion: a 90ms pop (scale 1 → 1.15) opens every flight, launch speeds are reference px/s at cloth width 512 (vertical uniform 100–800 sampled first, a 45° minimum launch angle capping horizontal at the vertical speed, horizontal bands 20/60/20 over [50, cap]), gravity 2000 × cloth width/512 px/s², flight clamp 0.35s–4s pop-included, spin 34° × (h/50)^0.5.

- R1: the pop is removed — no 90ms scale beat; the flight starts at the clear; kills ADR-0023 (the fixed 90ms pop), whose supersession lands at this bake (user, 2026-12-05)
- R2: the speed/range complaint is parameter-level, felt on desktop — tuning runs on desktop in a lag-free context (user, 2026-12-05)
- R3: scope is the physics parameters (vy range, vx bands/cap, gravity, clamp); the spin curve, exit/margin rules, and the WAAPI per-apple flight mechanism are unchanged — mechanism and perf belong to #11 (user, 2026-12-05)
- R4: direction — the throw reads too fast and rushed: airtime is too short (longer, floatier flights wanted) while distances and spread are right; ~~so the revision slows the tempo at fixed trajectory geometry; spread width and variety unchanged; band ratios unchanged~~ SUPERSEDED → R6/R10/R11 (the tempo approach gave way to the structural fix; the bands retire; the ranges and the direction pairing re-rule variety) (user, 2026-12-05)
- R5: the height↔launch-speed coupling is rejected as a system property — under one fixed gravity, a high arc forces a fast launch (vy = √(2gh)), and capping vy just caps the height (user's live evidence: vy 800 = rocket, vy 500 = too low). ~~The model must let high arcs launch gently; the mechanism is open (shared soft gravity vs per-apple gravity)~~ SUPERSEDED → R7 (user, 2026-12-05)
- R6: structure — distance-first sampling with one shared gravity (route A; per-apple gravity rejected — it amplifies the speed inconsistency the revision exists to kill): each throw samples an apex height h ∈ [hMin, hMax] and a horizontal width w ∈ [wMin, wMax]; ~~launch speeds derive through the shared gravity with a diminishing √ map — vy = √(2gh),~~ SUPERSEDED → R10 (vy is a free primitive under the two-phase model); vx = √(2g·w) capped at vy (the 45° min launch angle stays as the guard; low arcs truncate their width) — so short throws are slow, long throws only modestly faster, and every apple falls alike. The 20/60/20 speed bands retire (user, 2026-12-05)
- ~~R7: real-world physics confirmed — one shared gravity, true parabola, the v² = 2gh coupling accepted as physics, not fought~~ SUPERSEDED → R10: the user rejected the coupling after all — height is a primitive, gravity owns only the drop (user, 2026-12-05)
- R8: gravity = 2000 (reference px/s² at cloth width 512, scaling with the cloth as before) — the pre-existing value, re-tested live and confirmed good; under R10's two-phase model it governs the fall only (user, 2026-12-05)
- R9: throw directions pair up within one clear — a 2-apple clear always splits one left / one right; for n apples, ⌊n/2⌋ opposite pairs and the odd leftover's direction is random; within a pair the left/right assignment is also random; rejected: position-outward assignment (the left apple flies left) (user, 2026-12-06)
- R10: two-phase motion — the rise is scripted: height h and launch speed vy are primitives, the rise decelerating uniformly from vy to 0 over t_rise = 2h/vy; real shared gravity owns only the fall. "Height is just the height; gravity only controls the drop." hMax = 150 and hMin = 0.5 ruled (0.5 beat 1 in the final live test) (user, 2026-12-06)
- R11: values — h↔vy sample LINKED: one percentile drives both linearly across the two ranges (low h pairs with a gentle vy, high h with a brisk one — no mismatch extremes; rejected: independent sampling, which allows the 3s balloon climb and the twitch hop; the accepted cost: the high-and-gentle combination never occurs); vy range 250–600; width range 0.5–50; all #12 values are reference px at cloth width 512, scaling with the cloth (user, 2026-12-06)
- R12: the flight-time clamp is removed entirely — no floor, no ceiling: flight time is purely the sampled physics (the rise's 2h/vy plus the gravity fall to the exit edge). The 0.35s floor existed only to fit the 90ms pop (dead with R1) and never changed visible motion — positions are time-invariant, so it extended only the invisible off-screen tail; the 4s ceiling was mathematically unreachable (max ≈1.9s). The 0.75×cell removal margin stays as the anti-culling mechanism (user, 2026-12-06)

**Open:**
- ~~Q1 — the revised xy speed and range~~ RESOLVED → R6 (distance-first structure, bands retired), R8 (gravity 2000), R9 (direction pairing), R10 (two-phase motion, h range), R11 (linked sampling, vy 250–600, width 0.5–50), R12 (flight-time clamp removed). Session narrative kept for the bake's Considered-options: ~~direction and values tuned live in the running app before ruling (vertical range, horizontal bands, gravity scale, and whether the 0.35s–4s flight clamp keeps its pop-included shape). Direction so far (R4): slower overall tempo, live candidates 0.6–0.9 via a TEMP hook. New irritant surfaced mid-tuning: speed inconsistency — some clears crawl, some "rocket"; the user proposed removing the flight-time limit, but the limit is not the cause (vx is sampled over a 10× range 50–500; distance is the outcome; the only live clamp is the 0.35s floor). Lever choice (VX_MAX / VY_MAX / band rebalance vs tempo) is being felt live. Tuning venue (user, 2026-12-05): the design-preview page's throw lab — side-by-side baseline vs candidate boards, pop-less per R1, same-apples throw button; the in-app console hooks were reverted, throw.ts is back at the committed state. Early evidence: vy 800 reads rocket-fast, vy 500 at gravity 2000 flies too low — the user wants high arcs without the fast launch, which under constant gravity forces lower gravity (the height/launch-speed/airtime triangle)~~

**Interaction:** launch speeds and gravity scale with cloth width, so the baked layout adaptation (ADR-0038) flows through automatically; the throw's WAAPI flights are a suspect in #11's lag diagnosis, so revisions here change what #11 profiles. The Settings Motion showcase previews the real throw model and follows any revision.
