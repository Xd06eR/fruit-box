# 0009 — Settings as its own screen with localStorage persistence

**Status:** accepted

**Context.** The game had no user-facing display options; the accessibility pass (scoped to perception, not input methods) called for motion, colors, and zoom controls reachable from the cover screen. The surface needed a shape — modal dialog or its own screen — and a persistence model.

**Decision.** Settings is its own screen, never a modal: a Settings button fixed at the menu's top-right corner enters, Back returns. Controls are native labeled inputs grouped in fieldsets, each option a short bold label plus one small inline hint line. Settings persist in localStorage under `fruit-box.settings.v1`, validated per field with defaults, and are applied at boot before the first screen renders. Canonical spec: [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** A modal dialog (rejected: it needs focus-trap machinery that the app's existing view switching makes unnecessary); info icons with tooltips carrying the explanations (rejected: hidden until interaction — the hints are short enough to stay visible inline at zero interaction cost).

**Consequences.** Every future user option lands in the same screen and the same persistence path. The storage shape is versioned by its key; migrations between shapes happen at parse time, never by abandoning stored user choices.
