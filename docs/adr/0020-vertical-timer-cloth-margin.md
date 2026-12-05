# 0020 — Timer drain track: vertical in the cloth's right margin, horizontal in the compact state

**Status:** accepted

**Context.** The countdown needed a home that neither crowds the HUD nor narrows the board; the official places a vertical drain in the cloth's right margin.

**Decision.** The timer appears twice: a numeric time chip in the HUD (reads "Zen" when untimed) and a vertical drain track in the cloth's right margin, the official's placement. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** A horizontal bar under the HUD (rejected: adds a row and steals board width).

**Amendment.** The numeric time chip recorded above as the timer's second display has since been removed — the drain track is the single timer (ADR-0027) on a total-granted scale (ADR-0028); the vertical placement in the cloth's right margin stands. The Decision clause 'a vertical drain track in the cloth's right margin' no longer holds unconditionally: in the compact state (the game container at 800px or narrower, ADR-0038) the timer is a horizontal track above the grid, draining from the right — the Considered-options rejection of 'a horizontal bar under the HUD' is reversed there: 'steals board width' inverts exactly where the board can least afford it, and the added row costs the axis the compact state already scrolls. The vertical track in the cloth's right margin stands in the regular state. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Motion](../../DESIGN.md#motion).
