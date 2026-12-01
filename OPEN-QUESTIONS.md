# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 03. Introduction and help pages

**Status:** 🟡 OPEN

**Context:** the game has no introduction anywhere — a new player lands on the menu with no explanation of the rules. The rubber-band-ghost visual rejected as the hint visual (ADR-0032) is a candidate for help images: it shows the drag gesture frozen.

**Open:**
- Q1 — scope and form: what the intro/help covers (rules, gesture, modes, seeds) and whether it is one page or per-context tips
- Q2 — entry point: a menu button, a first-run prompt, or both

## 06. Board drag band mispositioned under UI zoom

**Status:** 🟡 OPEN

**Context:** with the Settings zoom at anything but 100%, the in-game rubber band draws at the wrong position and size: the drag handlers measure with `getBoundingClientRect()` (post-zoom px) but write `style.left/width` (local px), so at zoom 200% the band renders at twice the pointer's geometry (verified live with real mouse input during the settings-showcase pre-commit review; the selection logic itself is correct — only the band visual is off). The throw's flight geometry (`boardView.flyAway` reads rects for its bounds) shares the mixed-unit pattern. The Settings showcase had the same defect and fixed it with `offset*` local measurements; the board fix follows the same direction. Deferred to a future session (user call).

**Open:**
- Q1 — fix the drag band (and audit the throw geometry) in local px, mirroring the showcase's `offset*` approach
