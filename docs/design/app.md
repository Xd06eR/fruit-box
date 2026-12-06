# App shell design

The app shell: how Fruit Box's screens switch, boot, and persist user settings.

## Screens and boot

- Screens: menu, game, result, settings, help. View switching replaces the `#app` subtree; there is no router and no modal. The result screen also serves the `/r/` route ([sharing.md §Result route](sharing.md#result-route)).
- Boot order: a result link renders the result screen; otherwise the menu renders. While `helpSeen` is false the menu carries the first-run prompt ([§Help screen](#help-screen)).
- Boot also resolves the board orientation and keeps it live: `#app` carries `data-board="portrait"` while the viewport aspect (width ÷ height) is 3/5 or below, re-evaluated on change. The aspect is zoom-invariant — both axes scale together — so the zoom setting never flips it. The attribute is the single source of truth for the portrait transpose ([DESIGN.md §Layout](../../DESIGN.md#layout)): the CSS grid flip keys off it and the drag math reads it, so display and mapping never disagree.

## Settings store

- localStorage `fruit-box.settings.v1`, validated per field with defaults, applied at boot before the first screen renders. Storage tokens: `motion` is `'auto' | 'on' | 'off'` where `'on'` means Reduced and `'off'` means Full; `colors` is `'normal' | 'light' | 'high'`; `zoom` is the percent number, one of the seven fixed levels 50, 75, 100, 125, 150, 175, 200 (a stored value off the levels falls to the default 100 at parse); `helpSeen` is a boolean, the first-run flag, defaulting false on stores that predate it, and clearing storage resets it like any new install. The current shape is the only standard: parsing is tolerant (recognized fields apply, unknown or legacy fields fall to defaults) and settings never carry migration code.
- Under CSS `zoom` on `<body>`, measurement APIs report two coordinate spaces: `getBoundingClientRect` and `clientX/Y` give post-zoom px, while `style`, WAAPI, and `offset*` use local px. Board geometry is measured in local px, never read from the stored setting; the applied factor (`rect.width ÷ offsetWidth`) is derived live per event for the drag mapping, while the drag band's transform and the throw flight's launch and bounds read a snapshot taken at drag start, so the commit path never forces a layout. Under the portrait transpose the drag mapping and the hint/reveal marks exchange the row/column axes, reading the same `data-board` attribute (`dragRectCells` and `markGeometry` in `boardGeometry.ts`). The timer fill's axis is CSS-switched: the JS sets a `--fill` percentage and the CSS consumes it as height on the vertical track or width on the horizontal one, so the JS stays orientation-agnostic.

## Settings screen

- Its own screen, never a modal; a Settings button fixed at the menu's top-right corner enters, Back returns to the menu. The controls and their visual presentation live in [DESIGN.md §Settings](../../DESIGN.md#settings).

## Help screen

- Entry: the menu's How to play button (fixed at the menu's top-right corner, left of Settings), or the first-run prompt's How to play choice. Back returns to the menu and marks `helpSeen`; the mark is idempotent — a Back on an already-marked visit re-marks it.
- First-run prompt: while `helpSeen` is false, every menu render carries a dialog on the end-of-game overlay's pattern (dimmed backdrop, centered paper panel) asking "First time playing Fruit Box?" with two choices — How to play enters the help screen, I know how to play closes onto the menu. Both choices mark `helpSeen`, and there is no dismiss without choosing: no close button, backdrop and Esc inert, and the menu goes inert while the prompt is up, so it can only leave via an answer. The result page never shows it — a shared link keeps its precedence and the prompt waits until the new player reaches the menu.
- Content: seven sections in teaching order — The goal, The drag, The release, Gaps are fine, Scoring, Modes and tools (a Mode/Time/Undo/Hint table carrying the menu cards' quotas, plus the Hint and stuck rules), Seeds. Scope is the core mechanic plus what the game adds over the official (modes, Undo/Hint quotas, seeds); Settings options are excluded — they carry their own hint lines.
- Scene data: the three figure specs live in `src/app/helpScenes.ts` as pure data, locked by contract tests: the enclosed digits sum to exactly 10 exactly when the scene's beat is red; the target keeps a one-cell margin from the grid edge (the band's pad and the pointer stay clear of the scene's clip); the band hugs the apples' bounding box — every boundary row and column of the target holds at least one apple, while interior lines may be fully cleared. The figures' visual form and playback live in [DESIGN.md §Help](../../DESIGN.md#help).
