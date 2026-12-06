# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 11. Phone gameplay lag (performance, undiagnosed)

**Status:** 🟡 OPEN

**Context:** user report (2026-12-05): playing on a phone is very laggy; the cause is unknown. Distinct from the layout adaptation baked as ADR-0038/0039/0040; this entry owns runtime performance.

**Open:**
- Q1 — diagnose the lag on a real phone or throttled emulation (suspects to profile first: the throw's per-apple WAAPI flights, per-cell inline SVG repaint cost, the timer's continuous drain repaint, touch pointermove handling)
