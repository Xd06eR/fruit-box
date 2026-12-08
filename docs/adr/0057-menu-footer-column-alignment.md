# 0057 — The wide footer rides the menu grid

**Status:** accepted

**Context.** In the wide layout the menu is a two-column grid, but the footer was a separate centered row whose edges had no relationship to the columns. A first alignment attempt gave the footer its own grid with the menu's track formula — and the two grids resolved their `fr` tracks against different content minima, so the seed card drifted 22px off the hero card's right edge at mid window widths (measured live; the mode rows' no-break hint slots push their column wider than the footer's content does).

**Decision.** In the wide layout the footer's children join the menu grid itself: the wrapper generates no box, so the seed card and the pills take the menu's own two tracks and cannot drift from them. The seed card keeps its content width but right-aligns, so its right edge sits flush with the hero card's right edge; its `max-width: 100%` caps it at the column and the input shrinks, so the ✕ appearing grows the card leftward without moving the seam. How to play and Settings left-align to start exactly where the mode rows start, keep their own height, and never stretch to the card's. The narrow single-column footer stays a wrapping centered row. Canonical spec: [app.md §Menu screen](../design/app.md#menu-screen).

**Considered options.** A separate footer grid repeating the menu's track formula — rejected: `fr` tracks resolve against each grid's own content minima, which differ between the menu and the footer, so the seams diverged (measured 22px at mid widths). Stretching the seed card to fill the column — rejected in favor of content width with a pinned right edge, which is what the ruling asked the seam to pin.

**Consequences.** None beyond the CSS: no markup change was needed, and the narrow layout is untouched.
