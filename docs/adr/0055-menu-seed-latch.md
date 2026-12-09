# 0055 — The menu seed card is a latch

**Status:** accepted

**Context.** The menu's "Play seed" input always started a Classic game: a friend's seed could be challenged in exactly one mode, and the card mixed two jobs — entering a code and choosing where it plays. The mode entries above it already own the mode choice.

**Decision.** The seed card is a latch. "Use seed" commits the typed code (Enter commits too; an empty input does nothing), and while a latch is set every mode entry — the hero card and the two mode rows — plays that board in its own mode; a ✕ inside the card clears the latch and empties the input. The latch is sticky until cleared, survives returning to the menu after a game, and resets on reload; it is session memory, not a stored setting. The menu accepts 1–6 char codes. While a latch is set, every mode name carries the seed code in a small paper chip at `0.8rem`, and the play affordances' accessible names name the seed ("Play Blitz with seed BTPDFY"). Canonical spec: [game.md §Seeds](../design/game.md#seeds); [app.md §Menu screen](../design/app.md#menu-screen).

**Considered options.** A mode selector inside the seed card — rejected: it duplicates the mode choice the entries already own. A two-step chooser dialog — rejected: an extra click, and the dialog pattern is reserved for the first-run prompt. One-shot auto-clear after each game — rejected: it breaks playing one board across modes, the flow the latch exists for. Enforcing exactly 6 chars — rejected: a failure path for no real gain; the engine accepts any string and a short code is a legitimate private practice board. Feedback only in the footer's input, with nothing on the entries — rejected: a forgotten sticky latch would grind every record on one board, and those records count (ADR-0054).

**Consequences.** Seeded games in every mode update that mode's best (ADR-0054). The end overlay's replay actions speak for the game just played and never read the latch (ADR-0056).

**Amendment.** The chip is 0.85rem, not the `0.8rem` the Decision states; the latch mechanism above is unchanged. Current spec: [app.md §Menu screen](../design/app.md#menu-screen).
