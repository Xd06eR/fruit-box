# 0011 — Colors as one three-state choice (Normal / Light colors / High contrast)

**Status:** accepted

**Context.** Two display options were drafted as independent toggles: Light colors (paler apples, for eye comfort) and High contrast (darker text and stronger lines, for legibility). Their purposes contradict — one lowers contrast, the other raises it — so both-on is a meaningless combination that would still need a precedence rule.

**Decision.** One radio trio — Normal / Light colors / High contrast — makes the contradiction impossible by construction; the settings model holds a single `colors` field (`'normal' | 'light' | 'high'`). Light colors lightens apples only, following the official's Light Colors semantics (canvas-sampled: apple body `#fd3333 → #fd6554`; cloth, frame, and digit unchanged), with the gradient ramp derived from that anchor. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** Independent checkboxes plus a precedence rule (rejected: an explicit legibility intent silently overridden — or silently winning — is worse than making the combination unselectable); recoloring cloth, frame, or digit in Light colors (rejected: the official lightens apples only); a mild darkening pass for High contrast (rejected in a live side-by-side against the maximum-strength candidate: it read as too light to be high contrast at all).

**Consequences.** A future fourth state joins the same radio. Settings storage follows the latest-shape-is-the-standard rule: the parser validates per field and ignores anything the current shape does not recognize, so a stale payload from an older shape yields defaults for the missing fields and no migration code ever exists.

**Amendment.** The storage-shape rule now lives in [app.md §Settings store](../design/app.md#settings-store). The `colors` token record now lives in the same section. The radio-trio decision and the palettes still live in [DESIGN.md §Color](../../DESIGN.md#color) and [DESIGN.md §Settings](../../DESIGN.md#settings), and both stand.
