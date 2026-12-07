# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 1. Throw band probability rebalance

**Status:** 🟢 RULED

**Context:** Fast throws feel too common on phone. The banded sampling (three equal-width percentile bands, 20/60/20, uniform within a band — ADR-0046) puts ~45% of throws above vy 450 and ~32% above vx 300, because the vy ramp's middle segment is its steepest (+170 per third vs +80 at the top), so the middle band's top (vy 450–520) is already fast. Goal: fast throws rarer without changing any individual throw's feel.

- R1: The lever is band probability only — ramp points and band boundaries untouched, every individual throw's shape unchanged — the complaint is frequency, not feel, so the smallest diff wins. Side effect accepted: mass shifting down lowers apexes too (mean h ~75→65px at the new split), part of the gentler feel.
- R2: Split becomes 30/60/10 — the 10 points come off the high band (20→10), low rises 20→30, mid holds 60. Buys vy>450: 44.7%→34.7%, vx>300: 31.7%→21.7% (exact coverage math from the ramps). Confirmed live in the throw lab at real cloth size against 40/50/10 and 50/40/10 — the ~10-point drop in fast throws already reads as a clear reduction.
- R3: One shared split for both axes (u for h↔vy, w for vx) — the status quo: both draws already run through the same `bandedPercentile`, so nothing structural changes, only the two thresholds move.
- Rejected: lowering the ramp top points (600/450) or narrowing the upper band's percentile range — both change what a fast throw IS, not how often it happens; re-propose only if the ceiling itself becomes the complaint.

**Open:** Q1 → R1 · Q2 → R2 · Q3 → R3 (all settled)
