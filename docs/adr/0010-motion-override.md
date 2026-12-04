# 0010 — Motion preference: three-state override resolved onto data-motion

**Status:** accepted

**Context.** Reduced motion was gated directly on the OS `prefers-reduced-motion` media query, so the app could not be tuned either way: a user who wanted reduced motion here only, or full motion despite the OS setting, had no control.

**Decision.** The Settings Motion option is a three-state: Auto follows the OS, Reduced and Full override it. The resolved value lands on `html[data-motion]`; CSS transitions and the throw gate on that attribute, never on the media query directly. An OS-level change re-resolves only while Auto is selected. Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion), [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** Media query only, no override (rejected: OS settings are global — a user may want reduced motion system-wide but full motion in a game, or the reverse); a boolean toggle (rejected: no way to express "follow the OS", which must stay the default so unaware reduced-motion users are protected).

**Consequences.** The stored tokens are `'auto' | 'on' | 'off'` where `'on'` means Reduced and `'off'` means Full — recorded because the mapping is not guessable from the token names. Every future animation gates on the resolved attribute, so the override covers it automatically.

**Amendment.** The stored-token record now lives in [app.md §Settings store](../design/app.md#settings-store); the resolution rule still lives in [DESIGN.md §Motion](../../DESIGN.md#motion), the option list in [DESIGN.md §Settings](../../DESIGN.md#settings), and the three-state decision stands.
