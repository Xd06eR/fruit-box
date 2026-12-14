# 0114 — The end-overlay medallion shows only the score numeral

**Status:** accepted

**Context.** ADR-0107 placed an inline `N / 170` lockup inside the 44% apple medallion (`N` at `24cqi` beside `/ 170` at `9.5cqi`). At three digits (`170 / 170`) the lockup spanned 64.1% of the medallion on desktop and 68.7% on a 360px phone, leaving 0.9px to the apple's curved outline on desktop and overlapping it by 2.9px on phone while the upper and lower body sat empty.

**Decision.** The end-overlay medallion displays only the real score `N` (Baloo 2 800, `#fff`, `var(--digit-shadow)`), dropping the visible `/ 170` suffix and its `.overlay-medal-of` rule. A visually hidden `Score ` prefix and ` of 170` suffix keep the accessible text `Score N of 170`. The numeral centers horizontally and sits at `margin-top: 9%` (`54.5%` optical center between the `#apple` notches at `27%` and `82%`). Canonical spec: [DESIGN.md §Typography](../../DESIGN.md#typography), [DESIGN.md §Color](../../DESIGN.md#color); [game.md §End of game](../design/game.md#end-of-game).

**Considered options.** Stacking `N` over `/ 170` in two lines at `27cqi` / `10.5cqi` (rejected: a single numeral at `29cqi` is larger and clears the curved outline by more, 11.1px vs 9.9px on desktop and 7.3px vs 5.3px on phone, and the total is already known at payoff); keeping one line and shrinking both parts (rejected: shrinks the payoff numeral and leaves the upper and lower apple unused); sizing the single numeral at `33cqi` (rejected: `170` narrows the curved-edge margin to 1.5px); widening the medallion to 48% (rejected: adds ~18px panel overhang on short landscape windows against ADR-0107's 44% cap); dropping the hidden ` of 170` suffix so screen readers announce `Score N` only (rejected: conceals the denominator from players who cannot see the board or HUD).

**Consequences.** `.overlay-medal-of` and its Light-colors `text-shadow` override are removed. The 44% medallion width, panel top padding, and card height are unchanged. Amends ADR-0107's inline `N / 170` lockup clause and ADR-0065's visible `/170` denominator clause.
