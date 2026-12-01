# 0013 — UI zoom via CSS zoom on body

**Status:** accepted

**Context.** The App size setting needed one knob that scales the whole app, board included. The board sizes in container-query units and viewport units with px clamps, so a root font-size percentage would scale only the rem-based parts and leave the board untouched.

**Decision.** App size applies CSS `zoom` to `<body>` — 50% to 200% in steps of 10, default 100% which applies no zoom. `#app` divides its `100dvh` min-height by the zoom factor so the app stays exactly viewport-height at any zoom. Canonical spec: [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** Root font-size scaling (rejected: misses cqw, vw, and px sizes — the board would not scale); `transform: scale()` (rejected: does not reflow layout, so scroll geometry and hit areas diverge from what is drawn).

**Consequences.** Above 100% the page scrolls, the same behavior as browser zoom. Drag math is unaffected because pointer coordinates and `getBoundingClientRect` share the zoomed coordinate space (verified live at 170%).
