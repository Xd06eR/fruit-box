# 0060 — The copy toast's body-level host

**Status:** accepted

**Context.** A transient confirmation announces a clipboard result, and that result can be followed by an immediate screen change; a toast owned by its triggering surface dies with that surface.

**Decision.** The toast lives at body level, fixed to the viewport's bottom edge, so it survives screen transitions and finishes its dwell on whatever screen the user has moved to. Canonical spec: [sharing.md §Share payload](../design/sharing.md#share-payload).

**Considered options.** Hosting inside the end overlay — rejected: closing the overlay (Menu, Play again) kills the toast mid-dwell; the confirmation belongs to the action, not the surface.

**Consequences.** The toast renders above every screen, including the end overlay; no screen owns its lifetime.
