# 0073 — The stuck alert announces through role=alert alone

**Status:** accepted

**Context.** Showing the stuck alert both unhid a `role="alert"` banner and wrote "No moves left" into the `aria-live="polite"` region, so screen readers could announce the stuck state twice.

**Decision.** The alert announces through `role="alert"` alone: the banner announces on unhide, and the separate live-region write is dropped. The `announce()` helper and its live region remain for the other call sites. Canonical spec: [game.md §Stuck handling](../design/game.md#stuck-handling).

**Considered options.** Keeping both channels — rejected as the double-announcement defect itself; belt-and-braces across assistive-technology variance did not justify saying the alert twice.

**Consequences.** Screen readers hear the alert once; the other `announce()` callers (the invalid-release notice) are unchanged.
