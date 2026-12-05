# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 10. Zoom breaks the board layout (apples shrink as zoom grows)

**Status:** 🟡 OPEN

**Context:** as the zoom rises, the apples render smaller while the cloth stays the same visual size; on narrow screens the layout breaks outright (user report). Measured live at 1280×800: cell visual size 56.9px at 100% → 59.1 at 150% → 53.9 at 200%, cloth visual roughly constant, cloth padding a constant 30.72 local px at every level. The mechanism: viewport units (vw/dvh) are visual-anchored under CSS zoom while px and % are local, and the board's layout formulas mix both systems — the max-width `min(1220px, 100%, (100dvh - 150px) * 1.7)` falls back to the local `100%` term as zoom rises (local viewport shrinks) while the padding `clamp(22px, 2.4vw, 36px)` holds its visual-anchored local size and eats a growing share of the shrinking cloth, so cells shrink faster than the cloth. DESIGN.md §Settings' zoom premise that "px, rem, cqw, and vw all scale uniformly" is empirically false for vw and dvh (styles.css already compensates `#app` min-height for dvh; the board formulas never got the same treatment).

**Open:**
- Q1 — fix direction for the board layout formulas under zoom (unit-consistent formulas vs folding into per-level adaptation)

**Interaction:** #08 baked the zoom control as seven fixed levels (ADR-0013 Amendment); this entry's fix likely lands inside the per-level layout adaptation that fixed-level decision was made to bound.
