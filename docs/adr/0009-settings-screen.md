# 0009 — Settings as its own screen with localStorage persistence

**Status:** accepted

**Context.** The game had no user-facing display options; the accessibility pass (scoped to perception, not input methods) called for motion, colors, and zoom controls reachable from the cover screen. The surface needed a shape — modal dialog or its own screen — and a persistence model.

**Decision.** Settings is its own screen, never a modal: a Settings button fixed at the menu's top-right corner enters, Back returns. Controls are native labeled inputs grouped in fieldsets, each option a short bold label plus one small inline hint line. Settings persist in localStorage under `fruit-box.settings.v1`, validated per field with defaults, and are applied at boot before the first screen renders. Canonical spec: [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** A modal dialog (rejected: it needs focus-trap machinery that the app's existing view switching makes unnecessary); info icons with tooltips carrying the explanations (rejected: hidden until interaction — the hints are short enough to stay visible inline at zero interaction cost).

**Consequences.** Every future user option lands in the same screen and the same persistence path. The storage shape is versioned by its key; migrations between shapes happen at parse time, never by abandoning stored user choices.

**Amendment.** The screen-shape clause (its own screen, never a modal) and the navigation clause (the top-right Settings button, Back returning) now live in [app.md §Settings screen](../design/app.md#settings-screen). The persistence clause now lives in [app.md §Settings store](../design/app.md#settings-store). The controls' visual presentation still lives in [DESIGN.md §Settings](../../DESIGN.md#settings), and every decision recorded above stands.

**Second Amendment.** The Settings button's placement is replaced: it sits in the menu's in-flow footer row, right of How to play ([app.md §Menu screen](../design/app.md#menu-screen)); the fixed top-right corner is gone. Rejected at the rebuild: keeping the fixed corner and reserving the top strip beneath it. Everything else stands: the screen-not-modal shape, the controls, and the persistence clauses.

**Third Amendment.** ADR-0119 adds the Sound group as a single icon-mute + range-slider + readout row without a visible text label or per-option hint line, so the clause "each option a short bold label plus one small inline hint line" now scopes to the radio-row options (Display and Motion) and the Zoom row; the screen-not-modal shape, native labeled inputs, fieldset grouping, and localStorage persistence model stand. Current spec: [app.md §Settings screen](../design/app.md#settings-screen); [DESIGN.md §Settings](../../DESIGN.md#settings).
