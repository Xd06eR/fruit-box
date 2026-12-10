# 0070 — The HUD quota counter is an inset slot

**Status:** accepted

**Context.** The HUD's Undo and Hint buttons carried the remaining quota as inert parenthesized text (`Undo (3)`) in chrome shared with the End exit, so the resource read no different from a navigation button, and the spent state was the generic dim plus an odd `(0)` label. The menu slots describe the quota in words ("3 hints"); the buttons name the action.

**Decision.** The Undo and Hint buttons carry the remaining quota in an inset counter slot: the numeral sits in a recessed dark-wood box (24px, `1px 5px 0` padding, 8px radius, cream on `#6b411f → #4f2d12`) beside the singular label (`Undo`, `Hint`); the slot text runs 14px. Zen carries ∞ inside the slot. At zero the numeral reads 0 and that button dims and disables — the emptiness is the signal, and the spent state is per button, not paired. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Typography](../../DESIGN.md#typography).

**Considered options.** Badge count in a wood disc — rejected: utilitarian, app-like against the toy direction. Styled inline count — rejected: the count still reads as part of the label text. Dots (pips), apple stock, segmented meter, stacked two-line button — each rejected at live review in favor of the slot. Plural labels (`Undos`, `Hints`) — rejected: a button names the action; the menu slots stay "3 hints".

**Consequences.** The counter treatment scopes to the HUD pair only; the stuck alert and End never carry one. The menu hint slots, the modes table, and the help text keep their existing wording.

**Amendment.** The unlimited slot pads `0.5px 5px` in place of the digit slot's `1px 5px 0`: the ∞ is the OS font's glyph, whose ink center rests about 0.55px below a Nunito digit's at 14px, so the lift seats the mark where a digit sits, about 0.4px above the slot's geometric center for both (measured). Rejected: a 1px lift, which reads a hair high. The glyph belongs to the OS font, so the seat is measured on Windows and another OS's ∞ may rest at another height. Digit slots keep their padding and do not move, the menu's hint slots are untouched, and the slot with its counter treatment stand. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).
