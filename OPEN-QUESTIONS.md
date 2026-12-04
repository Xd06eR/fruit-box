# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 06. Board drag band mispositioned under UI zoom

**Status:** 🟢 RULED

**Context:** with the Settings zoom at anything but 100%, the in-game rubber band draws at the wrong position and size: the drag handlers measure with `getBoundingClientRect()` (post-zoom px) but write `style.left/width` (local px), so at zoom 200% the band renders at twice the pointer's geometry (verified live with real mouse input during the settings-showcase pre-commit review; the selection logic itself is correct — only the band visual is off). The throw's flight geometry (`boardView.flyAway` reads rects for its bounds) shares the mixed-unit pattern. The Settings showcase had the same defect and fixed it with `offset*` local measurements; the board fix follows the same direction.

- R1: One fix covers the drag band and the throw flight — same defect class (post-zoom px measured, local px consumed); at 50% zoom the throw mis-culls and apples vanish mid-air, violating DESIGN.md §Do's and Don'ts.
- R2: All board geometry in local px, converted once at the boundary — `toLocal` divides by the live-derived factor (grid rect width ÷ `offsetWidth`), `dragRect`'s cell size switches to `offset*`, `flyAway` measures in local px. Mirrors the showcase's established pattern; the derived factor measures the applied zoom, never the stored setting; at 100% the factor is 1, so behavior there is unchanged.
- R3: Verified live at 50/70/100/130/150/170/200% — synthetic PointerEvent drags asserting the band's local-px geometry against the pointer's, plus throw keyframes asserted within local-px bounds; the layout defect is invisible to the node-environment suite (no layout engine), so no new unit tests.

**Open:** Q1 → settled by R1–R3

## 09. Margin drag selects edge apples

**Status:** 🟢 RULED

**Context:** a drag may start anywhere on the board frame (DESIGN.md §Motion), but `dragRect` clamps its computed cell indices into the grid, so a drag entirely on the margin (cloth padding or wood) is manufactured into the nearest edge row or column and selects those apples — verified live: a drag in the cloth margin below the grid selected 3 bottom-row apples, and such a drag can even clear them when the edge sum hits 10 (user report: "it should not be that").

- R1: A drag encloses only cells whose centers fall inside the pixel rect — `dragRect` intersects its computed range with the grid instead of clamping each endpoint, so a fully-outside drag returns null: no selection, no clear. The band still draws and the frame stays grabbable (the frame-drag ruling stands); a margin drag simply commits nothing.

**Open:** none

## 10. Zoom breaks the board layout (apples shrink as zoom grows)

**Status:** 🟡 OPEN

**Context:** as the zoom rises, the apples render smaller while the cloth stays the same visual size; on narrow screens the layout breaks outright (user report). Measured live at 1280×800: cell visual size 56.9px at 100% → 59.1 at 150% → 53.9 at 200%, cloth visual roughly constant, cloth padding a constant 30.72 local px at every level. The mechanism: viewport units (vw/dvh) are visual-anchored under CSS zoom while px and % are local, and the board's layout formulas mix both systems — the max-width `min(1220px, 100%, (100dvh - 150px) * 1.7)` falls back to the local `100%` term as zoom rises (local viewport shrinks) while the padding `clamp(22px, 2.4vw, 36px)` holds its visual-anchored local size and eats a growing share of the shrinking cloth, so cells shrink faster than the cloth. DESIGN.md §Settings' zoom premise that "px, rem, cqw, and vw all scale uniformly" is empirically false for vw and dvh (styles.css already compensates `#app` min-height for dvh; the board formulas never got the same treatment).

**Open:**
- Q1 — fix direction for the board layout formulas under zoom (unit-consistent formulas vs folding into per-level adaptation)

**Interaction:** #08 owns the zoom control shape and the per-level adaptation plan; this entry's fix likely lands inside that adaptation work.

## 08. Zoom as fixed levels

**Status:** 🟡 OPEN

**Context:** the Settings Zoom control is a 50–200% slider in steps of 10. The app is weird at arbitrary sizes (user report) and a per-size layout adaptation is planned; fixed levels (50/75/100/125/150/175/200) are the game-standard shape and bound the adaptation surface to seven known scales.

**Open:**
- Q1 — control shape at fixed levels: stepped slider vs segmented buttons vs radio group
- Q2 — stored off-level values (e.g. 130): snap to nearest level vs fall to default 100
- Q3 — scope: control change only vs including per-level layout adaptation (the weirdness catalog is pending — to be captured at the level set this entry confirms)
