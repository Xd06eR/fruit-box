# 0004 — OG card is a 1200x630 two-column landscape

**Status:** accepted

**Context.** Chat apps and social platforms center-crop link preview images to fit their own aspect ratios, so anything near the top or bottom edge of a tall card can be cut off.

**Decision.** The OG card is a 1200x630 landscape PNG in two columns: a left panel (wordmark, mode chip, score, call to action) and the wood-framed board on the right. Canonical spec: [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** A portrait near-square card (rejected: platform center-crops would cut the header and footer).

**Consequences.** All card content must survive a center crop; the two-column layout keeps the panel and the board inside the safe area.
