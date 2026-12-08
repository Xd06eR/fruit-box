# 0058 — The copy toast's lifecycle

**Status:** accepted

**Context.** The copy toast died hard at 1600ms with an enter-only animation: no exit, so the pill vanished mid-read, and a rapid re-share stacked a second pill exactly on top of the first. The motions also had to read clearly at a glance.

**Decision.** The toast enters in 180ms (16px rise, fade-in), dwells 3000ms, exits in 160ms (8px drop, fade-out), and is removed when the exit ends — the removal timer matches the exit duration. A new share replaces any live toast instantly, so only one toast exists at a time. Canonical spec: [sharing.md §Share payload](../design/sharing.md#share-payload).

**Considered options.** Leaving the hard cut at 1600ms — rejected: the enter had motion and the exit none, so the pill died abruptly. The weaker timing set (120ms enter, 8px rise, 4px drop) — rejected: both motions read too faintly. The stronger set (240ms enter, 24px rise, 200ms exit, 12px drop) — rejected: it dragged for a confirmation pill. 2400ms and 4000ms dwells — rejected: the first still felt fast, the second lingered. Stacking toasts or leaving the overlap — rejected: identical pills landing in the same spot read as a glitch, and a confirmation states the latest fact, so one live toast is the honest model.

**Consequences.** The removal timer and the CSS exit duration are a coupled pair; changing one without the other leaves the element parked invisible or cut early.
