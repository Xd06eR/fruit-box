# 0066 — Menu display type tracks the screen across the layout switch

**Status:** accepted

**Context.** The menu wordmark carried two independent per-layout clamps. At the 641px container switch the narrow side exited capped at 67.2px while the wide side entered floored at 51.2px, so the brand shrank the moment the window widened into the wide layout, then grew again — the measured curve read big, small, big. The hero mode name and the tagline belonged to the same discontinuity family: the name jumped between two fixed values at the switch, and the tagline was fixed on one layout only.

**Decision.** Display type is monotonic across the switch. The wordmark keeps its narrow clamp `clamp(2.8rem, 13cqw, 4.2rem)` and the wide layout continues from the narrow cap with `clamp(4.2rem, 10.5cqw, 4.8rem)`, so the two formulas meet at the switch with no step. The hero mode name and the tagline each become one clamp for both layouts — `clamp(2.1rem, 5.4cqw, 2.6rem)` and `clamp(1.05rem, 2.75cqw, 1.15rem)` — their old per-layout values becoming the clamp's floor and cap. Canonical spec: [app.md §Menu screen](../design/app.md#menu-screen).

**Considered options.** Keeping the wide formula `clamp(3.2rem, 5.8cqw, 4.8rem)` (rejected: a 16px step down at the switch — the defect this bake exists for). One `clamp(2.8rem, 13cqw, 4.2rem)` everywhere (rejected: the wordmark stops growing past 67.2px and the wide cover loses its larger desktop presence). Dual fixed values for the hero name (rejected: same discontinuity class as the wordmark's).

**Consequences.** Any new menu display type must be continuous across the layout switch; a two-formula join has to meet or overlap at the breakpoint, never step. The tagline floor reads 16.8px on phones, replacing the inherited 16px.
