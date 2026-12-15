# 0123 — BoardView skips commit for taps within an 8px slop

**Status:** accepted

**Context.** `BoardView.handleUp` committed every `pointerup` regardless of pointer travel, so a plain click or touch tap on an apple enclosed one cell and played `playInvalid()`; once zero-cell drag releases gained the invalid cue (ADR-0121), a plain tap on a gap or the board margin also played it.

**Decision.** `BoardView` tracks pointer travel in viewport CSS px from an active `pointerdown` (`TAP_SLOP_PX = 8`), latches `dragged = true` once travel exceeds `8` CSS px (checking both `pointermove` and final `pointerup` displacement), resets `downClient` and `dragged` on `pointerup` and `dropSelection()`, and calls `onCommit(rect)` only for real drags. Canonical spec: [game.md §Sound](../design/game.md#sound).

**Considered options.** Committing taps as one-cell or zero-cell invalid selections (rejected: a plain click or touch tap is not a drag, and firing a failure cue on every tap made the board noisy). Classifying taps by enclosed cell count instead of travel distance (rejected: a tap on a gap or margin encloses zero cell centers just like a real margin drag, so viewport CSS px travel is the signal that separates a tap from a drag regardless of zoom or board transpose).

**Consequences.** A valid clear requires at least two enclosed cell centers ([game.md §Faithful core](../design/game.md#faithful-core)), which an `8` CSS px box cannot span at any supported viewport width or zoom level, so suppressing taps never swallows a valid clear. A drag that travels past `8` CSS px and returns to its origin before release still commits. Two-finger scroll, `pointercancel`, and window blur reset the gesture through `dropSelection()` without committing.
