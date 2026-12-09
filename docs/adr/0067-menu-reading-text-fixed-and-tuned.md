# 0067 — The menu's reading text is fixed, tuned one step up

**Status:** accepted

**Context.** The whole-app audit that found the wordmark's discontinuity also swept every other text size. The menu's secondary type — row names, hint and best lines, the "More ways to play" label, the seed chip, the Play and ghost pills — plus the settings and help screens were fixed at every size, with no discontinuity to fix; the open question became whether the reading layer should track the screen the way display type now does.

**Decision.** Reading text stays fixed, and every surface took one half-step up from its long-standing value: row mode names 1.7rem, hint and best lines 0.9rem (the hero's hint 1rem on wood), the label and seed chip 0.85rem, the Play pill 1rem, the ghost pills 0.95rem, settings legends and choice labels 1.05rem with hints 0.9rem, help section titles 1.1rem with paragraphs 1.05rem. The split is the house rule: display type tracks the screen, reading text holds its size for readability. Canonical spec: [app.md §Menu screen](../design/app.md#menu-screen), [DESIGN.md §Settings](../../DESIGN.md#settings), [app.md §Help screen](../design/app.md#help-screen).

**Considered options.** Extending the end overlay's full relative package to these surfaces (rejected: the overlay scales because its panel does; reading surfaces have no such panel, and body text that grows with the window trades readability for uniformity). The larger candidate at each surface (rejected in live A/B/C comparisons: the rows stopped reading thin, the Zen hint wrapped a third line at 360px, and the settings hints closed on their labels).

**Consequences.** Future tunings of these sizes pick from live A/B/C comparisons on a rendered menu; a ruling that changes one of them changes only that value, none of the others.
