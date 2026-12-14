# 0113 — Result-card action rows stack below 400px of card content width

**Status:** accepted

**Context.** The result card's height-first width formula shrinks the card on wide, short PC windows so header, board, and actions fit one viewport height. Inside `@container (max-width: 640px)`, `.result-card` queries `#app` while `.result-actions` queries the card's own content box, so a 1280×720 window (628px or 553px card content) stacked the three buttons even though they measure 393px side by side. Stacking raised the action block from 44px to 152px (+108px) and pushed a 1280×650 timed-perfect card past the viewport bottom.

**Decision.** Keep `.result-card { width: 92cqw; gap: 14px; padding: 16px; }` inside `@container (max-width: 640px)` (keyed on `#app`), and move `.result-actions { flex-direction: column; width: 100%; }` into `@container (max-width: 400px)` against `.result-card`'s content box, placed immediately after it and before `.result-card-invalid`. Above 400px content width the buttons stay in the centered `flex-wrap: wrap` row; the card width formula and `--result-reserve` are unchanged. Canonical spec: [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Keeping the 640px action stack (rejected: misfires on short, wide PC windows and adds 108px of vertical height, causing overflow at 1280×650); stacking below 440px (rejected: still forces three rows across the 401–440px band where the 393px row already fits); dropping the forced column and relying on `flex-wrap: wrap` alone (rejected: narrow cards would place two buttons on row one and orphan `Menu` on row two instead of the symmetric three-row phone stack); shrinking `--result-reserve` to widen short-window cards (rejected: changes board sizing to solve a button-breakpoint bug).

**Consequences.** At 1280×720 and 1280×650 the timed-perfect card stays one row and fits with room to spare; on `#app <= 640px` (16px card padding), card content width drops below 393px at `#app < 466px`, so phones keep the three-row stack. Amends ADR-0094's ≤640px stack clauses and ADR-0098's narrow-tier action rule.
