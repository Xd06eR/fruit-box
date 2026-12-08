# 0062 — The end overlay sizes with the game screen

**Status:** accepted

**Context.** The end overlay's internals sat on fixed px while the base button font clamp was vw-anchored — on small screens the text shrank but the button shells did not, and the panel capped at 22rem never changed with the window. The user asked for the whole overlay relative in size, larger in fullscreen, with buttons and text scaling together.

**Decision.** Every overlay internal — title ([DESIGN.md §Typography](../../DESIGN.md#typography) carries its clamp), stats, gaps, button height and padding, icon size, and the panel itself — takes a per-property clamp against the game screen's container. The panel spans `clamp(20rem, 44cqw, 34rem)`, yielding to the viewport below its floor; the button height floors at the 44px tap target and the caps rise to 54px on height, 17px on button text, 26px on icons, with panel padding running 16px to 24px. The sizing is scoped to the end overlay: the menu's first-run prompt, built on the same panel pattern, keeps the base panel's sizes. Canonical spec: [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** A single-knob model — one font-size clamp on the panel with everything else in em/cqi (rejected: no em-based internals exist anywhere in the codebase; the house mechanism is per-property px/cqw clamps). Capping internals at the long-standing px values (rejected: the panel keeps growing to 34rem, so internals capped at old px wrap inside the grown panel — seen live at fullscreen). Holding the 22rem panel cap (rejected: the user ruled the overlay grows with the screen; "it is intended to be larger in full screen").

**Consequences.** Below a 320px viewport the panel yields to the viewport and the pair's labels wrap instead of the panel clipping. At the game screen's 1220px container ceiling the height and padding caps bind just above reachable range, leaving under 1px of unrealized growth — accepted as residue. Any new overlay internal must join the same clamp family.
