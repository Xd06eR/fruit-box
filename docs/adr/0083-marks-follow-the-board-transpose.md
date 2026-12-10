# 0083 — Marks follow the board's transpose

**Status:** accepted

**Context.** A hint or reveal box was placed in percentages of the grid for the orientation of that moment, so a board transposed under it left the box framing other cells. With a hint staying on the board while it is a valid clear (ADR-0077), a misplaced hint persisted until the board changed.

**Decision.** When the board transposes, every hint and reveal mark moves to the same cells in the same instant the board flips, keeping its element so the hint's march runs on unbroken. The orientation switch (`data-board` on `#app`) notifies the board view as it changes, and the view re-places its own marks. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion); [app.md §Settings store](../design/app.md#settings-store), [app.md §Screens and boot](../design/app.md#screens-and-boot).

**Considered options.** Making the marks grid items of the board so the flip carries them unaided (rejected: no script, but a second grid layer, a new placement rule, and a replacement for the percent placement and its tests, for the same visible result). Cancelling an in-progress drag when the board transposes (rejected: a rotation with the pointer held down is not normal play).

**Consequences.** The marks clause of ADR-0040's Consequences and the transposed-board clause of ADR-0077's Consequences no longer hold. An in-progress drag is left as it was: a rotation with the pointer held down can commit a rectangle the player never drew, accepted because it does not occur in normal play. Apples still in flight at a transpose finish the flight they started, measured against the layout it began in, and the sweeper removes them on schedule.
