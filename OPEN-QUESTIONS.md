# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 03. Introduction and help pages

**Status:** 🟢 RULED

**Context:** the game has no introduction anywhere — a new player lands on the menu with no explanation of the rules. The official's help (read 2026-12-04: EN page inline text + JP guide page, saved in `.scratch/guide-utf8.html`) covers only the core mechanic — drag to enclose a sum of 10, the rectangle turns red at 10 so release, gaps between apples don't matter, 120s limit, 1 point per apple, Light Colors — each point paired with one static board screenshot (a frozen rubber band around two apples, `zu01.png`/`hanare.png` in `.scratch/`). Our game adds what the official never explains: three modes, Undo/Hint quotas, seeds. The rubber-band-ghost visual rejected as the hint visual (ADR-0032) matches the official's own help-image language. The menu tagline ("Drag a box around apples that total exactly 10.") already acts as a one-line intro.

- R1: Scope = core mechanic + our additions (modes, Undo/Hint quotas, seeds) — the extras are undiscoverable otherwise (Blitz refunds misread without explanation); Settings excluded, its options carry their own hint lines
- R2: Form = one dedicated How-to-play screen in the app's view switching, text + ~~static images~~ live staged scenes (R9) in the official's frozen-band language — one page over per-context tips (less state, less surface); interactive tutorial deferred
- R3: Entry = both a permanent menu button and a first-run auto-show (localStorage flag) — new players never click help unprompted, returning players need a permanent path
- ~~R4: Images are real in-game captures (staged boards screenshotted from the live app), identical to what the player sees — never redrawn mocks (the preview's H1 mock is reference only, not the image source); the official's own help images are real board screenshots~~ SUPERSEDED → R9
- R5: Content = seven sections in the official's teaching order, our additions appended: The goal → The drag → The release → Gaps are fine → Scoring → Modes and tools (modes table + Undo/Hint quotas) → Seeds
- ~~R6: Three images, one per gesture beat: mid-drag (yellow fill), at-ten (red fill), gaps-are-fine (non-contiguous apples inside a red band); enclosed apples carry the yellow edge in every capture, matching real drag behavior (R4); Modes and Seeds sections stay text-only~~ SUPERSEDED → R10
- R7: Menu button labeled "How to play", fixed top-right beside Settings
- R8: First-run lands directly on the help screen on first ever boot (before the menu); Back returns to the menu and marks seen; flag `helpSeen` folded into the existing `fruit-box.settings.v1` store (tolerant parsing defaults it false on old installs)
- R9: Figures are live staged scenes built from the real game components (`.cell` + apple SVG + `.selection` band on a cloth scrap, the settings-showcase technique) — identical to the in-game look by construction, never drawn illustrations (the official's drawn yellow box is explicitly not the model) and no image files; each scene is an 8×5 grid with fluid cells (the 64px reference, shrinking with the column so small screens never overflow) in a mid-game state (some cells already cleared), aria-hidden with the section text carrying the same information
- R10: Three scenes, one per gesture beat, with varied sum-10 combinations (not only pairs, digits beyond 3/7): The drag = a non-10 selection, frozen yellow; The release = a 3-apple sum-10 combination, frozen red; Gaps are fine = a 4-apple sum-10 combination spanning already-cleared cells, frozen red; Modes and Seeds sections stay text-only
- R11: Playback = a showcase-style sweep per scene (a simulated cursor drags the band from the rectangle's top-left to its bottom-right, the fill taking its state color as the sweep lands), freezing at the end beat — apples are never cleared or removed; each scene auto-plays once when it enters the viewport, a per-scene replay button re-plays it, and under Reduced motion the scene is the static end frame with no replay button

## 06. Board drag band mispositioned under UI zoom

**Status:** 🟡 OPEN

**Context:** with the Settings zoom at anything but 100%, the in-game rubber band draws at the wrong position and size: the drag handlers measure with `getBoundingClientRect()` (post-zoom px) but write `style.left/width` (local px), so at zoom 200% the band renders at twice the pointer's geometry (verified live with real mouse input during the settings-showcase pre-commit review; the selection logic itself is correct — only the band visual is off). The throw's flight geometry (`boardView.flyAway` reads rects for its bounds) shares the mixed-unit pattern. The Settings showcase had the same defect and fixed it with `offset*` local measurements; the board fix follows the same direction. Deferred to a future session (user call).

**Open:**
- Q1 — fix the drag band (and audit the throw geometry) in local px, mirroring the showcase's `offset*` approach
