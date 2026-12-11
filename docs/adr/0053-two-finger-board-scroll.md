# 0053 — Two-finger touch scrolls the board's page

**Status:** accepted

**Context.** The zoom setting magnifies the game screen until it outgrows the viewport (ADR-0038's Second Amendment), so the page scrolls vertically mid-game. The board's cloth is `touch-action: none` — one finger drives the drag selection — so a touch user mid-board had no way to scroll: the HUD and margins were the only scrollable strip, and on a zoomed phone the board fills the screen.

**Decision.** On the board, one finger still draws the selection; a second finger down cancels any in-progress selection without committing and switches to page scroll — the scroll follows the moving centroid of the tracked touch pointers until fewer than two remain. Mouse and wheel scrolling are untouched, as is every surface outside the cloth. The gesture is documented in the help screen's The-drag section: "On a touchscreen, one finger draws the box; two fingers scroll the page." Canonical spec: [app.md §Help screen](../design/app.md#help-screen), [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** `touch-action: pan-y` on the cloth (rejected: the browser then takes one-finger vertical drags for scrolling, killing vertical drag-selection — the game's core interaction); accepting the no-scroll dead end (rejected: at high zoom the board fills the screen and the page strands, timer running).

**Consequences.** Scroll mode never commits a selection — the cancel drops the in-progress rectangle, and a remaining single finger does not resume selection until a fresh pointerdown. Pointer capture is per-pointer, so both fingers' moves keep reaching the handler. The one documented edge: page-level pinch-zoom, where the meta viewport allows it, nudges the scroll alongside the scale change.

**Amendment.** ADR-0087 merges the help screen's The-drag section into The move and rewords the instruction quoted in the Decision to "On a touch screen, one finger draws and two fingers scroll." The two-finger scroll gesture, its cancel-without-commit rule, and the rest of the Decision stand. Current spec: [app.md §Help screen](../design/app.md#help-screen).
