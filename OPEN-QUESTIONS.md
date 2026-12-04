# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 06. Board drag band mispositioned under UI zoom

**Status:** 🟡 OPEN

**Context:** with the Settings zoom at anything but 100%, the in-game rubber band draws at the wrong position and size: the drag handlers measure with `getBoundingClientRect()` (post-zoom px) but write `style.left/width` (local px), so at zoom 200% the band renders at twice the pointer's geometry (verified live with real mouse input during the settings-showcase pre-commit review; the selection logic itself is correct — only the band visual is off). The throw's flight geometry (`boardView.flyAway` reads rects for its bounds) shares the mixed-unit pattern. The Settings showcase had the same defect and fixed it with `offset*` local measurements; the board fix follows the same direction. Deferred to a future session (user call).

**Open:**
- Q1 — fix the drag band (and audit the throw geometry) in local px, mirroring the showcase's `offset*` approach

## 07. First-run intro prompt

**Status:** 🟢 RULED

**Context:** the baked first-run behavior (ADR-0036) boots straight into the How-to-play screen — a sudden page switch the owner finds weird and confusing. Normal games ask first: a dialog on first boot asking whether the player is new — new players click through to the help page, players who already know the game skip it.

- R1: Form = a dialog on the end-of-game overlay's pattern (dimmed backdrop + centered paper panel), shown over the rendered menu — no blank intermediate screen, no third screen
- R2: Copy = heading "First time playing Fruit Box?" with two buttons: "How to play" (enters the help screen) and "I know how to play" (closes the dialog onto the menu); no dismiss without choosing — no close button, backdrop and Esc inert — so an unanswered dismiss never leaves the flag ambiguous
- R3: Marking = both choices set `helpSeen` true (skip answers "not new", entering help answers "new" — the dialog's job is done either way); it never reappears once answered, and clearing storage resets it like any new install; the help screen's own Back keeps marking too (idempotent)
- R4: Trigger = whenever the menu renders while `helpSeen` is false — the plain boot path, or returning to the menu from the result screen (the result page itself never shows the dialog; a shared link keeps its precedence, and the prompt waits until the new player actually heads to the menu)
- R5: The dialog is not a screen — the never-a-modal rule (ADR-0009) governs screens (Settings), while overlays over a live screen are the app's established dialog form (the end-of-game overlay)
