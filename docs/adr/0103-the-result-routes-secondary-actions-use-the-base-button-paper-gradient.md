# 0103 — The result route's secondary actions use the base-button paper gradient

**Status:** accepted

**Context.** ADR-0098 gave the result route's two secondary actions (`New board` and `Menu`) a flat `var(--paper)` (`#fffdf4`) fill, while the end-of-game overlay's `Play again` and `New game` buttons use the base-button paper-to-cream gradient. Beside the in-game overlay, the result route's flat secondary pills read as plain white rather than the same warm paper material.

**Decision.** On `/r/<code>`, `New board` and `Menu` use the base-button paper-to-cream gradient (`linear-gradient(180deg, var(--paper), #ffe4b0)`) instead of a flat `var(--paper)` fill, keeping the shared 999px pill geometry of all three result actions. `Play this board` remains the sole wood-gradient primary action. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Keeping the flat `var(--paper)` (`#fffdf4`) secondary fill (rejected: read as plain white rather than the warm paper-to-cream material of the overlay's replay buttons); putting all three actions on the paper-to-cream gradient (rejected: removed the primary/secondary color distinction for `Play this board`); putting `New board` and `Menu` on the dark wood gradient (rejected: flattened the primary/secondary color distinction for `Play this board`); adopting the overlay's 16px rounded-rectangle radius on the secondary actions (rejected: mixed 999px and 16px radii in one action row, breaking the shared pill geometry with the result mode pill).

**Consequences.** `.result-actions button` carries its own copy of the base button's `linear-gradient(180deg, var(--paper), #ffe4b0)` declaration rather than inheriting it from the `button` rule, so a future base-button fill change must update `.result-actions button` as well.
