# 0063 — The end overlay's five controls

**Status:** accepted

**Context.** The overlay carried six word buttons in one column — six labels to read at game end, which the user judged too much reading for a minigame. The bar: an action goes icon-only when its glyph reads at a glance. A preview-page blind test settled which glyphs pass.

**Decision.** The six word buttons become five controls. The replay pair — Play again and New game — stand side by side as full base-paper buttons with a leading icon (a circular arrow; a dice). Beneath them an icon row carries Share result, Reveal solution, and Menu as icon-only buttons with accessible names, in that order; the icon-only buttons and the × close carry the menu share button's soft chrome (2px wood border, soft 2px shadow, no hard shadow), and the replay pair keeps the base-button chrome. View board is gone: a × close at the panel's top-right dismisses the dialog — dismissing is the view — and reopening stays on the HUD's relabeled Results. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** All six actions as icon-only (rejected: the replay pair's distinction — replay the same board vs deal a fresh one — is semantic; two near-identical glyphs for them confuse). Icon + text for Reveal solution and the old View board (rejected: the bare-icon test failed for both glyphs; the lightbulb carries "the answer" at a glance, and a dialog's × is the universal dismiss affordance — the user proposed both). Wood-pill chrome for the replay pair (rejected: two more heavy wood masses beside the wood title; with only two labels left, material hierarchy buys nothing).

**Consequences.** Icon-only buttons live on accessible names; the HUD's Results button is the only reopen path. The reveal half of this layout is a toggle, per ADR-0064, and ADR-0031's View board mechanism is amended there.

**Amendment.** The clause "the replay pair keeps the base-button chrome" and the rejection of wood chrome for the replay pair are reversed for Play again: Play again takes the result card's wood-gradient primary chrome to establish one primary action beside New game, which keeps the base-button chrome (ADR-0107, [DESIGN.md §Layout](../../DESIGN.md#layout)). The five-control structure, the leading icons, the icon row, the × close, and the soft chrome on the icon-only buttons and × close stand. Current spec: [game.md §End of game](../design/game.md#end-of-game).
