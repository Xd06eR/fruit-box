# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 11. Phone gameplay lag (performance, undiagnosed)

**Status:** 🟡 OPEN

**Context:** user report (2026-12-05): playing on a phone is very laggy; the cause is unknown. Distinct from the layout adaptation baked as ADR-0038/0039/0040; this entry owns runtime performance.

**Open:**
- Q1 — diagnose the lag on a real phone or throttled emulation (suspects to profile first: the throw's per-apple WAAPI flights, per-cell inline SVG repaint cost, the timer's continuous drain repaint, touch pointermove handling)

## 12. Throw visual revision (pop removal, launch-speed model)

**Status:** 🟡 OPEN

**Context:** user directive (2026-12-05): revise the throw's feel. The current model lives in DESIGN.md §Motion: a 90ms pop (scale 1 → 1.15) opens every flight, launch speeds are reference px/s at cloth width 512 (vertical uniform 100–800 sampled first, a 45° minimum launch angle capping horizontal at the vertical speed, horizontal bands 20/60/20 over [50, cap]), gravity 2000 × cloth width/512 px/s², flight clamp 0.35s–4s pop-included, spin 34° × (h/50)^0.5.

- R1: the pop is removed — no 90ms scale beat; the parabola starts at the clear (user, 2026-12-05)

**Open:**
- Q1 — the revised xy speed and range: direction and values tuned live in the running app before ruling (vertical range, horizontal bands, gravity scale, and whether the 0.35s–4s flight clamp keeps its pop-included shape)

**Interaction:** launch speeds and gravity scale with cloth width, so the baked layout adaptation (ADR-0038) flows through automatically; the throw's WAAPI flights are a suspect in #11's lag diagnosis, so revisions here change what #11 profiles. The Settings Motion showcase previews the real throw model and follows any revision.
