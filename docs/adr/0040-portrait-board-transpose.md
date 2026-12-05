# 0040 — Portrait board transpose

**Status:** accepted

**Context.** A portrait phone is tall and narrow: the 17×10 landscape board fit to its width leaves 15.9px cells (measured at 390×844), unplayable, while the screen's height goes unused.

**Decision.** On clearly-taller-than-wide viewports (aspect 3/5 or below) the board displays transposed: 10 visual columns × 17 visual rows, laid out by `grid-auto-flow: column` over the row-major cells, the frame's aspect-ratio flipped to 10/17, and the gingham tile rescaled to hold its ratio. The trigger is the `data-board="portrait"` attribute on `#app`, set from the viewport aspect — the viewport's, not a container's: the game screen's height is content-driven, so a container-aspect key would be circular, and the viewport aspect is zoom-invariant (ADR-0038). The CSS flip and the drag math (`dragRectCells`, `markGeometry`) read the same attribute, so display and mapping never disagree; the marks' axis exchange and the timer fill's axis switch live in [app.md §Settings store](../design/app.md#settings-store). The transpose is presentation-only: the logical grid, the seeds, and the scores are identical across orientations. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout); [app.md §Screens and boot](../design/app.md#screens-and-boot), [app.md §Settings store](../design/app.md#settings-store).

**Considered options.** Keying the transpose on the HUD's compact breakpoint (rejected: that breakpoint also fires on landscape phones and zoomed desktops, where a 17-row board is wrong); device detection (rejected per ADR-0038).

**Consequences.** Hint and reveal marks placed before a rotation keep the old orientation's percents until the next action replaces them — cosmetic and self-healing. The result screen's replay board keeps the landscape presentation (the transpose selectors are scoped to the game screen). Tablet portrait (aspect 0.75) does not transpose: fit-width already serves it without scrolling.
