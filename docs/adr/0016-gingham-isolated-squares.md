# 0016 — Gingham drawn as isolated squares

**Status:** accepted

**Context.** Stripe-cross gingham patterns compound alpha at the crossings and read heavy; the official's cloth is square dots with consistent gaps.

**Decision.** The cloth's gingham is isolated squares (square:gap = 3:1, an SVG tile that scales with the board), never stripes and never a 1:1 checkerboard. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color).

**Considered options.** Stripe-cross gingham (rejected: compounded alpha at crossings reads heavy); a 1:1 checkerboard (rejected: reads as a grid and fights the scattered-apples look).
