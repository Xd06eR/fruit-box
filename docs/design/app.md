# App shell design

The app shell: how Fruit Box's screens switch, boot, and persist user settings.

## Screens and boot

- Screens: menu, game, result, settings, help. View switching replaces the `#app` subtree; there is no router and no modal. The result screen also serves the `/r/` route ([sharing.md §Result route](sharing.md#result-route)).
- Boot order: a result link renders the result screen; otherwise a first run (`helpSeen` false) lands on the help screen; otherwise the menu.

## Settings store

- localStorage `fruit-box.settings.v1`, validated per field with defaults, applied at boot before the first screen renders. Storage tokens: `motion` is `'auto' | 'on' | 'off'` where `'on'` means Reduced and `'off'` means Full; `colors` is `'normal' | 'light' | 'high'`; `zoom` is the percent number; `helpSeen` is a boolean, the first-run flag, defaulting false on stores that predate it. The current shape is the only standard: parsing is tolerant (recognized fields apply, unknown or legacy fields fall to defaults) and settings never carry migration code.

## Settings screen

- Its own screen, never a modal; a Settings button fixed at the menu's top-right corner enters, Back returns to the menu. The controls and their visual presentation live in [DESIGN.md §Settings](../../DESIGN.md#settings).

## Help screen

- Entry: the menu's How to play button (fixed at the menu's top-right corner, left of Settings), plus the first-run boot above. Back returns to the menu and marks `helpSeen`; the mark is idempotent — Back on a menu-entered visit re-marks a flag already set.
- Content: seven sections in teaching order — The goal, The drag, The release, Gaps are fine, Scoring, Modes and tools (a Mode/Time/Undo/Hint table carrying the menu cards' quotas, plus the Hint and stuck rules), Seeds. Scope is the core mechanic plus what the game adds over the official (modes, Undo/Hint quotas, seeds); Settings options are excluded — they carry their own hint lines.
- Scene data: the three figure specs live in `src/app/helpScenes.ts` as pure data, locked by contract tests: the enclosed digits sum to exactly 10 exactly when the scene's beat is red; the target keeps a one-cell margin from the grid edge (the band's pad and the pointer stay clear of the scene's clip); the band hugs the apples' bounding box — every boundary row and column of the target holds at least one apple, while interior lines may be fully cleared. The figures' visual form and playback live in [DESIGN.md §Help](../../DESIGN.md#help).
