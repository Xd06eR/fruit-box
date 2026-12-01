# 0014 — Interaction is pointer-only by design

**Status:** accepted

**Context.** The accessibility pass could have grown into full alternative-input support — keyboard rectangle selection, per-cell screen-reader board semantics. The product call: the game is for mouse and touch players; accessibility effort targets perception, and input-method work must not reshape the game.

**Decision.** Play is pointer-driven (mouse or touch). Keyboard gameplay, per-cell screen-reader board semantics, and deep focus management are non-goals; the board is announced as a summary image. Accessibility work targets perception: contrast, motion, zoom, and accessible names. Canonical spec: [game.md §Non-goals](../design/game.md#non-goals).

**Considered options.** Keyboard rectangle selection with arrow keys and an anchor key (rejected: significant interaction design for an audience the product does not target); full per-cell board semantics for screen readers (rejected: the summary announcement covers state; per-cell semantics is a parallel interface to build and maintain).

**Consequences.** Menus and Settings stay natively keyboard-operable (real buttons, radios, and inputs) at zero cost. Any future input-method work starts from a new decision, not by extending this one.
