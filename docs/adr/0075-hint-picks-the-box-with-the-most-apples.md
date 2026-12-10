# 0075 — The hint picks the box with the most apples

**Status:** accepted

**Context.** The Hint picked the valid rectangle of the largest area, and area counts cleared cells. After a clear, a two-apple pair spanning gaps could out-area a four-apple run, so the hint showed a 3-point box while a 4-point one stood beside it. A tie between equally large rectangles was settled by the order the engine listed them.

**Decision.** The Hint marks the valid box holding the most apples, since a clear scores one point per apple. Ties go to the top-most box, then the left-most, then the one whose bottom edge is higher, then the one whose right edge is further left. The order is total, so every build picks the same box. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal).

**Considered options.** The largest-area rectangle (rejected: empty cells count toward the area, so a two-apple box spanning many gaps can beat one holding more apples). Ties read on the rectangle before it is hugged (rejected: a box whose rectangle reaches empty cells above it would win a tie that it visibly loses).

**Consequences.** The pick is deterministic, which one hint at a time (ADR-0076) relies on. The Help screen's Hint sentence states the same rule.
