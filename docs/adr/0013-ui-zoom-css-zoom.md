# 0013 — UI zoom via CSS zoom on body

**Status:** accepted

**Context.** The App size setting needed one knob that scales the whole app, board included. The board sizes in container-query units and viewport units with px clamps, so a root font-size percentage would scale only the rem-based parts and leave the board untouched.

**Decision.** App size applies CSS `zoom` to `<body>` — 50% to 200% in steps of 10, default 100% which applies no zoom. `#app` divides its `100dvh` min-height by the zoom factor so the app stays exactly viewport-height at any zoom. Canonical spec: [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** Root font-size scaling (rejected: misses cqw, vw, and px sizes — the board would not scale); `transform: scale()` (rejected: does not reflow layout, so scroll geometry and hit areas diverge from what is drawn).

**Consequences.** Above 100% the page scrolls, the same behavior as browser zoom. Drag math is unaffected because pointer coordinates and `getBoundingClientRect` share the zoomed coordinate space (verified live at 170%).

**Amendment.** The Consequences sentence 'Drag math is unaffected because pointer coordinates and `getBoundingClientRect` share the zoomed coordinate space (verified live at 170%)' no longer holds: the drag band measured post-zoom px but wrote local px, so under zoom the band rendered at the wrong geometry and the throw flew wrong distances, while the selection math stayed correct through internal consistency. Board geometry is now measured in local px with the applied factor derived live (`rect.width ÷ offsetWidth`), never read from the stored setting; the rejected alternatives were converting only at the write sites (two coordinate spaces persist, the original defect's shape) and dividing by the stored setting (the stored value can drift from the applied zoom). Canonical spec: [app.md §Settings store](../design/app.md#settings-store). The zoom application itself — CSS `zoom` on `<body>`, the 100% no-op, the `#app` min-height compensation, and the page-scrolls consequence — stands.
