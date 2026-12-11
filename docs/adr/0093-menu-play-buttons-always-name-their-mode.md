# 0093 — Menu Play buttons always name their mode

**Status:** accepted

**Context.** On the menu, Classic's play disc carried `aria-label="Play Classic"`, but the Blitz and Zen rows rendered identical visible "Play" pills whose `aria-label` was set only while a seed was latched. Without a seed, assistive technology announced two indistinguishable "Play" buttons.

**Decision.** Every mode entry's Play button carries its mode name in its accessible name: "Play Classic", "Play Blitz", and "Play Zen" when unseeded, and "Play <Mode> with seed <code>" when a seed is latched. The visible pill text stays "Play". Canonical spec: [app.md §Menu screen](../design/app.md#menu-screen).

**Considered options.** Setting `aria-label` only when a seed is latched (rejected: WCAG 4.1.2 / 2.4.6 duplicate accessible names leave screen-reader users unable to tell Blitz from Zen); putting the mode name visibly inside each Play pill (rejected: the row and card already display the mode name prominently, duplicating it inside the button adds visual noise).

**Consequences.** Screen-reader button lists expose three distinct play actions in both seeded and unseeded states; sighted layout is unchanged.
