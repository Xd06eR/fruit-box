# 0018 — Selected apples: yellow edge with outer hairline

**Status:** accepted

**Context.** Enclosed apples need a per-apple marker on top of the rubber band's fill; the official wraps selected apples in a yellow edge with a very thin dark outer line.

**Decision.** Selected apples get a yellow edge with a black hairline on its outer rim only; the apple's own dark-red body stroke is removed while selected, so the yellow sits directly on the red body. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Do's and Don'ts](../../DESIGN.md#dos-and-donts).

**Considered options.** Keeping the body stroke under the edge (rejected: the dark line between body and edge muddies the yellow).
