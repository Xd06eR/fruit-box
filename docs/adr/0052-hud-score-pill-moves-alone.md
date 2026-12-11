# 0052 — The HUD score pill moves alone

**Status:** accepted

**Context.** The score chip's text (`Score <score>/170`) grew with the digit count, resizing the chip and shifting the HUD's other elements on every score change.

**Decision.** The chip splits the constant `Score ` label from a numeric span whose `min-width` is `7ch` — the widest case `170/170` — so digit growth never resizes the chip or shifts its neighbors. Nunito's digits are equal-advance, so no tabular numerals are needed. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Restructuring the HUD so the chip's growth eats slack (rejected: the chip itself still slides); accepting the shift (rejected: the movement was the complaint).

**Consequences.** The chip width is constant from `0/170` through `170/170`; the live region's announcement is unchanged.

**Second Amendment.** The constant-width ruling is replaced: the chip is a number-only pill that hugs its readout and grows when digits arrive, and the HUD's `1fr auto 1fr` grid banks the spare space between the center column and the sides, so the growth moves nothing else — the Considered-option rejection of restructuring the HUD so the chip's growth eats slack no longer holds, its reason (the chip itself still slides) gone with the constant width. The reservation had been built four ways — left-aligned, right-aligned, digits-only with a pinned suffix, and an invisible sizer — and each parked the reserved space in a visible gap; the alternatives also include eight container and prominence treatments (paper pill with label, bare text, number only, quiet pill, display digits, headline center, progress stat, on-board floating), all rejected live, and a board-palette color matrix abandoned untested when the direction reversed. The Consequences clause that the chip's width is constant no longer holds; the live-region announcement stands, with the label now visually hidden inside the pill. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Third Amendment.** ADR-0091 sets `font-variant-numeric: tabular-nums` on both the HUD score pill and the result score, so the Decision clause "Nunito's digits are equal-advance, so no tabular numerals are needed." no longer stands as a reason to omit the declaration: it is now set explicitly (matching Nunito's native equal advance on the pill and pinning Baloo 2's proportional digits on the result score). The Second Amendment's number-only hugging pill and grid-centered layout stand. Current spec: [DESIGN.md §Typography](../../DESIGN.md#typography), [DESIGN.md §Layout](../../DESIGN.md#layout).
