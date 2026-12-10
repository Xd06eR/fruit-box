# 0080 — Undo disables while no clear stands to be undone

**Status:** accepted

**Context.** Undo carried its quota as available from the first frame, though nothing stood to be undone until the first clear, and again once every clear had been undone; a press in those states did nothing.

**Decision.** Undo dims and disables while no clear stands to be undone — on the opening board and once every clear has been undone — and once its quota is spent; it lights at the next clear, and its slot keeps the true remaining quota, in every mode. Canonical spec: [game.md §Undo and Hint](../design/game.md#undo-and-hint).

**Considered options.** Leaving Undo lit on the opening board so the tool reads as available (rejected: a lit button that does nothing reads broken).

**Consequences.** A non-zero numeral beside a dimmed Undo reads as nothing to undo, not as spent.
