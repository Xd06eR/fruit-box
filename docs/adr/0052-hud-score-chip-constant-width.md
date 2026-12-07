# 0052 — The HUD score chip holds a constant width

**Status:** accepted

**Context.** The score chip's text (`Score <score>/170`) grew with the digit count, resizing the chip and shifting the HUD's other elements on every score change.

**Decision.** The chip splits the constant `Score ` label from a numeric span whose `min-width` is `7ch` — the widest case `170/170` — so digit growth never resizes the chip or shifts its neighbors. Nunito's digits are equal-advance, so no tabular numerals are needed. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Restructuring the HUD so the chip's growth eats slack (rejected: the chip itself still slides); accepting the shift (rejected: the movement was the complaint).

**Consequences.** The chip width is constant from `0/170` through `170/170`; the live region's announcement is unchanged.
