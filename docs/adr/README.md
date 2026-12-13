# ADRs

| ADR | Title | Status | Canonical touched |
|---|---|---|---|
| [0001](0001-og-card-satori-resvg.md) | OG card rendered by satori + resvg-wasm | accepted | [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0002](0002-uniform-random-board.md) | Board generated as uniform random digits | superseded by 0105 | [game.md §Board generation](../design/game.md#board-generation), [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0003](0003-share-copies-result-link.md) | Share copies a result link to the clipboard | accepted | [sharing.md §Share payload](../design/sharing.md#share-payload) |
| [0004](0004-og-card-landscape-two-column.md) | OG card is a 1200x630 two-column landscape | accepted | [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0005](0005-self-hosted-fonts.md) | Fonts self-hosted, no third-party requests | accepted | [DESIGN.md §Typography](../../DESIGN.md#typography); [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0006](0006-share-payload-bit-packed.md) | Share payload is bit-packed into a fixed 144-char code | accepted | [sharing.md §Share payload](../design/sharing.md#share-payload) |
| [0007](0007-throw-launch-model.md) | Throw launch model: banded speeds under a minimum launch angle | superseded by 0041 | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0008](0008-throw-spin-curve.md) | Throw spin: diminishing power curve matched to travel | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0009](0009-settings-screen.md) | Settings as its own screen with localStorage persistence | accepted | [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings screen](../design/app.md#settings-screen), [app.md §Settings store](../design/app.md#settings-store), [app.md §Menu screen](../design/app.md#menu-screen) |
| [0010](0010-motion-override.md) | Motion preference: three-state override resolved onto data-motion | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion), [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings store](../design/app.md#settings-store) |
| [0011](0011-three-state-colors.md) | Colors as one three-state choice (Normal / Light colors / High contrast) | accepted | [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings store](../design/app.md#settings-store) |
| [0012](0012-digit-shadow-per-colors-state.md) | Board digit shadow per Colors state | accepted | [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Do's and Don'ts](../../DESIGN.md#dos-and-donts) |
| [0013](0013-ui-zoom-css-zoom.md) | UI zoom via CSS zoom on body | accepted | [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings store](../design/app.md#settings-store); [DESIGN.md §Layout](../../DESIGN.md#layout) |
| [0014](0014-pointer-only-interaction.md) | Interaction is pointer-only by design | accepted | [game.md §Non-goals](../design/game.md#non-goals) |
| [0015](0015-no-grid-cloth-board.md) | One continuous cloth, no per-cell tiles | accepted | [DESIGN.md §Aesthetic Direction](../../DESIGN.md#aesthetic-direction), [DESIGN.md §Do's and Don'ts](../../DESIGN.md#dos-and-donts) |
| [0016](0016-gingham-isolated-squares.md) | Gingham drawn as isolated squares | accepted | [DESIGN.md §Color](../../DESIGN.md#color) |
| [0017](0017-rubber-band-states.md) | Rubber band: constant cyan border, fill carries the state | accepted | [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0018](0018-selected-apple-edge.md) | Selected apples: yellow edge with outer hairline | accepted | [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Do's and Don'ts](../../DESIGN.md#dos-and-donts) |
| [0019](0019-throw-replaces-pluck.md) | The throw replaces the pluck | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0020](0020-vertical-timer-cloth-margin.md) | Timer drain track: vertical in the cloth's right margin, horizontal in the compact state | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0021](0021-single-color-wordmark.md) | Single-color wood wordmark | accepted | [DESIGN.md §Typography](../../DESIGN.md#typography) |
| [0022](0022-light-only-theme.md) | Light theme only | accepted | [DESIGN.md §Aesthetic Direction](../../DESIGN.md#aesthetic-direction) |
| [0023](0023-pop-fixed-90ms.md) | Pop duration fixed at 90ms | superseded by 0042 | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0024](0024-shell-meta-description.md) | Shell meta description with marker-replaced result meta | accepted | [sharing.md §Site metadata](../design/sharing.md#site-metadata), [sharing.md §Result route](../design/sharing.md#result-route) |
| [0025](0025-shell-og-tags.md) | Shell OG tags with the production origin hardcoded | accepted | [sharing.md §Site metadata](../design/sharing.md#site-metadata) |
| [0026](0026-robots-txt-allow-all.md) | robots.txt served allow-all; no llms.txt | accepted | [sharing.md §Site metadata](../design/sharing.md#site-metadata) |
| [0027](0027-single-timer-drain-track.md) | Single timer: the drain track replaces the numeric chip | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0028](0028-total-granted-timer-scale.md) | Total-granted timer scale | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0029](0029-end-single-in-game-exit.md) | End is the single in-game exit | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout), [game.md §End of game](../design/game.md#end-of-game) |
| [0030](0030-settings-showcase.md) | Settings showcase: one shared stage for Display and Motion previews | accepted | [DESIGN.md §Settings](../../DESIGN.md#settings), [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0031](0031-end-overlay-hides.md) | The end overlay hides: dismiss to inspect, Reveal with marks, and the state-labeled exit | accepted | [game.md §End of game](../design/game.md#end-of-game) |
| [0032](0032-hint-reveal-marks.md) | Hint and reveal speak rectangle: marching ants and solution outlines | accepted | [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Motion](../../DESIGN.md#motion); [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0033](0033-cloth-relative-gingham.md) | Gingham tile is cloth-relative: the child-layer fix and the constant ratio | accepted | [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Settings](../../DESIGN.md#settings) |
| [0034](0034-help-screen.md) | The help screen: one dedicated How-to-play page | accepted | [app.md §Help screen](../design/app.md#help-screen); [DESIGN.md §Help](../../DESIGN.md#help) |
| [0035](0035-help-figures-staged-scenes.md) | Help figures are live staged scenes with one-shot sweep playback | accepted | [DESIGN.md §Help](../../DESIGN.md#help); [app.md §Help screen](../design/app.md#help-screen) |
| [0036](0036-help-entry-first-run.md) | Help entry: menu button plus first-run prompt | accepted | [app.md §Help screen](../design/app.md#help-screen), [app.md §Screens and boot](../design/app.md#screens-and-boot), [app.md §Settings store](../design/app.md#settings-store), [app.md §Menu screen](../design/app.md#menu-screen) |
| [0037](0037-first-run-intro-prompt.md) | The first-run intro prompt | accepted | [app.md §Help screen](../design/app.md#help-screen), [app.md §Screens and boot](../design/app.md#screens-and-boot), [app.md §Settings store](../design/app.md#settings-store) |
| [0038](0038-space-driven-layout-adaptation.md) | Space-driven layout adaptation | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout); [app.md §Screens and boot](../design/app.md#screens-and-boot), [app.md §Menu screen](../design/app.md#menu-screen); [DESIGN.md §Settings](../../DESIGN.md#settings) |
| [0039](0039-board-width-visibility-floor.md) | Board width: visibility-first with a playability floor | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Spacing](../../DESIGN.md#spacing) |
| [0040](0040-portrait-board-transpose.md) | Portrait board transpose | accepted | [app.md §Settings store](../design/app.md#settings-store); [DESIGN.md §Layout](../../DESIGN.md#layout); [app.md §Screens and boot](../design/app.md#screens-and-boot); [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0041](0041-two-phase-throw-model.md) | Two-phase throw model: scripted rise, real-gravity fall | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0042](0042-throw-pop-removed.md) | Throw pop removed: the flight starts at the clear | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0043](0043-linked-h-vy-sampling.md) | Linked h↔vy sampling: one percentile drives both | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0044](0044-throw-direction-pairing.md) | Throw directions pair up within a clear | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0045](0045-flight-time-clamp-removed.md) | Flight-time clamp removed | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0046](0046-banded-throw-sampling.md) | Throw sampling is banded | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0047](0047-four-point-speed-ramps.md) | Launch speeds ride four-point control-point ramps | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0048](0048-drag-band-canvas-overlay.md) | The drag band is a canvas overlay | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion), [DESIGN.md §Color](../../DESIGN.md#color) |
| [0049](0049-clear-commit-never-forces-layout.md) | The clear commit never forces a layout | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion); [app.md §Settings store](../design/app.md#settings-store) |
| [0050](0050-flight-removal-batch-sweeper.md) | Flight removals sweep in one batch per clear wave | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0051](0051-menu-cover-composition.md) | The menu cover composition | accepted | [app.md §Menu screen](../design/app.md#menu-screen); [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Color](../../DESIGN.md#color); [app.md §Help screen](../design/app.md#help-screen) |
| [0052](0052-hud-score-pill-moves-alone.md) | The HUD score pill moves alone | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Typography](../../DESIGN.md#typography) |
| [0053](0053-two-finger-board-scroll.md) | Two-finger touch scrolls the board's page | accepted | [app.md §Help screen](../design/app.md#help-screen); [DESIGN.md §Layout](../../DESIGN.md#layout) |
| [0054](0054-seeded-games-count-toward-best.md) | Seeded games count toward the mode's best | accepted | [sharing.md §Records](../design/sharing.md#records-own-record-only-no-backend) |
| [0055](0055-menu-seed-latch.md) | The menu seed card is a latch | accepted | [game.md §Seeds](../design/game.md#seeds); [app.md §Menu screen](../design/app.md#menu-screen) |
| [0056](0056-overlay-replay-pair.md) | The end overlay's replay pair | accepted | [game.md §End of game](../design/game.md#end-of-game) |
| [0057](0057-menu-footer-column-alignment.md) | The wide footer rides the menu grid | accepted | [app.md §Menu screen](../design/app.md#menu-screen) |
| [0058](0058-copy-toast-lifecycle.md) | The copy toast's lifecycle | accepted | [sharing.md §Share payload](../design/sharing.md#share-payload) |
| [0059](0059-copy-toast-failure-feedback.md) | The copy toast's failure feedback | accepted | [sharing.md §Share payload](../design/sharing.md#share-payload); [DESIGN.md §Color](../../DESIGN.md#color) |
| [0060](0060-toast-body-level-host.md) | The copy toast's body-level host | accepted | [sharing.md §Share payload](../design/sharing.md#share-payload) |
| [0061](0061-seed-input-alphabet-filter.md) | The menu seed input filters to the alphabet | accepted | [game.md §Seeds](../design/game.md#seeds) |
| [0062](0062-end-overlay-relative-sizing.md) | The end overlay sizes with the game screen | accepted | [DESIGN.md §Typography](../../DESIGN.md#typography); [game.md §End of game](../design/game.md#end-of-game) |
| [0063](0063-end-overlay-five-controls.md) | The end overlay's five controls | accepted | [game.md §End of game](../design/game.md#end-of-game) |
| [0064](0064-reveal-solution-toggle.md) | Reveal solution is a toggle | accepted | [game.md §End of game](../design/game.md#end-of-game) |
| [0065](0065-overlay-score-only-stats.md) | The end overlay shows the score only | accepted | [game.md §End of game](../design/game.md#end-of-game) |
| [0066](0066-menu-display-type-tracks-the-screen.md) | Menu display type tracks the screen across the layout switch | accepted | [app.md §Menu screen](../design/app.md#menu-screen) |
| [0067](0067-menu-reading-text-fixed-and-tuned.md) | The menu's reading text is fixed, tuned one step up | accepted | [app.md §Menu screen](../design/app.md#menu-screen); [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Help screen](../design/app.md#help-screen) |
| [0068](0068-latched-chip-stays-on-the-name.md) | A latched chip never leaves its mode name's line | accepted | [app.md §Menu screen](../design/app.md#menu-screen) |
| [0069](0069-first-run-prompt-mirrors-the-result-menu.md) | The first-run prompt mirrors the result menu | accepted | [app.md §Help screen](../design/app.md#help-screen); [game.md §End of game](../design/game.md#end-of-game); [DESIGN.md §Typography](../../DESIGN.md#typography) |
| [0070](0070-hud-quota-counter-is-an-inset-slot.md) | The HUD quota counter is an inset slot | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout); [DESIGN.md §Typography](../../DESIGN.md#typography) |
| [0071](0071-stuck-alert-rides-the-frame-edge.md) | The stuck alert rides the board frame's top edge | accepted | [game.md §Stuck handling](../design/game.md#stuck-handling); [DESIGN.md §Layout](../../DESIGN.md#layout) |
| [0072](0072-stuck-alert-is-signal-only.md) | The stuck alert is signal-only | accepted | [game.md §Stuck handling](../design/game.md#stuck-handling); [DESIGN.md §Layout](../../DESIGN.md#layout) |
| [0073](0073-stuck-alert-announces-via-role-alert.md) | The stuck alert announces through role=alert alone | accepted | [game.md §Stuck handling](../design/game.md#stuck-handling) |
| [0074](0074-a-valid-box-hugs-its-apples.md) | A valid box hugs its apples | accepted | [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0075](0075-hint-picks-the-box-with-the-most-apples.md) | The hint picks the box with the most apples | accepted | [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0076](0076-one-hint-at-a-time.md) | One hint at a time | accepted | [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0077](0077-hint-stays-while-it-is-a-valid-clear.md) | A hint stays on the board while it is a valid clear | accepted | [game.md §Hint and Reveal](../design/game.md#hint-and-reveal); [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0078](0078-reveal-draws-every-valid-box.md) | Reveal draws every valid box of the board as it stands | accepted | [game.md §Hint and Reveal](../design/game.md#hint-and-reveal); [game.md §End of game](../design/game.md#end-of-game); [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0079](0079-hint-disables-while-the-board-is-stuck.md) | Hint disables while the board is stuck | accepted | [game.md §Undo and Hint](../design/game.md#undo-and-hint), [game.md §Stuck handling](../design/game.md#stuck-handling) |
| [0080](0080-undo-disables-while-no-clear-stands-to-be-undone.md) | Undo disables while no clear stands to be undone | accepted | [game.md §Undo and Hint](../design/game.md#undo-and-hint) |
| [0081](0081-hint-disables-while-a-hint-is-on-the-board.md) | Hint disables while a hint is on the board | accepted | [game.md §Undo and Hint](../design/game.md#undo-and-hint), [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0082](0082-a-game-checks-for-a-stuck-board-when-it-starts.md) | A game checks for a stuck board when it starts | accepted | [game.md §Stuck handling](../design/game.md#stuck-handling), [game.md §Undo and Hint](../design/game.md#undo-and-hint) |
| [0083](0083-marks-follow-the-board-transpose.md) | Marks follow the board's transpose | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion); [app.md §Settings store](../design/app.md#settings-store), [app.md §Screens and boot](../design/app.md#screens-and-boot) |
| [0084](0084-reveal-solution-disables-when-no-valid-box-remains.md) | Reveal solution disables when no valid box remains | accepted | [game.md §End of game](../design/game.md#end-of-game), [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0085](0085-a-stuck-ended-game-titles-the-end-overlay-no-moves-left.md) | A stuck-ended game titles the end overlay No moves left | accepted | [game.md §End of game](../design/game.md#end-of-game), [game.md §Stuck handling](../design/game.md#stuck-handling) |
| [0086](0086-end-overlay-accessible-name-matches-visible-title.md) | The end overlay's accessible name matches its visible title | accepted | [game.md §End of game](../design/game.md#end-of-game) |
| [0087](0087-how-to-play-is-a-two-section-quick-look-reference.md) | How to play is a two-section quick-look reference | accepted | [app.md §Help screen](../design/app.md#help-screen); [DESIGN.md §Help](../../DESIGN.md#help) |
| [0088](0088-settings-places-display-directly-below-the-showcase.md) | Settings places Display directly below the showcase | accepted | [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings screen](../design/app.md#settings-screen) |
| [0089](0089-the-zoom-dropdown-matches-app-chrome-and-wraps-in-narrow-containers.md) | The Zoom dropdown matches app chrome and wraps in narrow containers | accepted | [DESIGN.md §Settings](../../DESIGN.md#settings) |
| [0090](0090-normal-muted-ink-meets-wcag-aa-on-paper.md) | Normal muted ink meets WCAG AA on paper | accepted | [DESIGN.md §Color](../../DESIGN.md#color) |
| [0091](0091-score-readouts-use-tabular-numerals.md) | Score readouts use tabular numerals | accepted | [DESIGN.md §Typography](../../DESIGN.md#typography) |
| [0092](0092-hover-effects-gate-behind-hover-capable-pointers.md) | Hover effects gate behind hover-capable pointers | accepted | [DESIGN.md §Motion](../../DESIGN.md#motion) |
| [0093](0093-menu-play-buttons-always-name-their-mode.md) | Menu Play buttons always name their mode | accepted | [app.md §Menu screen](../design/app.md#menu-screen) |
| [0094](0094-the-result-route-names-and-centers-its-actions.md) | The result route names and centers its actions | accepted | [sharing.md §Result route](../design/sharing.md#result-route); [DESIGN.md §Layout](../../DESIGN.md#layout) |
| [0095](0095-social-and-assistive-copy-uses-the-plain-menu-voice.md) | Social and assistive copy uses the plain menu voice | accepted | [sharing.md §Site metadata](../design/sharing.md#site-metadata), [sharing.md §Result route](../design/sharing.md#result-route), [sharing.md §OG preview image](../design/sharing.md#og-preview-image); [game.md §Non-goals](../design/game.md#non-goals) |
| [0096](0096-leaving-a-shared-result-for-a-new-game-or-menu-resets-the-url.md) | Leaving a shared result for a new game or menu resets the URL | accepted | [app.md §Screens and boot](../design/app.md#screens-and-boot) |
| [0097](0097-transient-server-500s-are-uncached-and-serve-a-static-error-page.md) | Transient server 500s are uncached and serve a static error page | accepted | [sharing.md §Result route](../design/sharing.md#result-route), [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0098](0098-the-result-card-anchors-responsive-sizing-to-its-own-container.md) | The result card anchors responsive sizing to its own container | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout), [DESIGN.md §Typography](../../DESIGN.md#typography) |
| [0099](0099-the-generic-og-card-is-a-two-apple-picnic-crate-key-art.md) | The generic OG card is a two-apple Picnic Crate key art | accepted | [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0100](0100-perfect-result-redraws-the-opening-board.md) | Perfect result redraws the opening board when score and cleared cells agree | accepted | [sharing.md §Result route](../design/sharing.md#result-route), [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0101](0101-og-card-keeps-the-170-cell-grid-outside-satori-filter-subtrees.md) | OG card keeps the 170-cell grid outside satori filter subtrees | accepted | [sharing.md §OG preview image](../design/sharing.md#og-preview-image) |
| [0102](0102-the-site-favicon-is-a-tab-tuned-apple-svg-with-a-32px-png-fallback.md) | The site favicon is a tab-tuned apple SVG with a 32px PNG fallback | accepted | [sharing.md §Site metadata](../design/sharing.md#site-metadata), [sharing.md §Result route](../design/sharing.md#result-route) |
| [0103](0103-the-result-routes-secondary-actions-use-the-base-button-paper-gradient.md) | The result route's secondary actions use the base-button paper gradient | accepted | [DESIGN.md §Layout](../../DESIGN.md#layout) |
| [0104](0104-visual-design-specs-live-only-in-design-md.md) | Visual design specs live only in DESIGN.md | accepted | [DESIGN.md §Product Context](../../DESIGN.md#product-context) |
| [0105](0105-guaranteed-full-clear-board-generation.md) | Guaranteed full-clear board generation | accepted | [game.md §Board generation](../design/game.md#board-generation), [game.md §Seeds](../design/game.md#seeds), [game.md §Stuck handling](../design/game.md#stuck-handling), [game.md §Hint and Reveal](../design/game.md#hint-and-reveal) |
| [0106](0106-timer-compositor-drain-and-dirty-hud-sync.md) | Timer drains on the compositor and the HUD syncs only changed fields | accepted | [app.md §Settings store](../design/app.md#settings-store), [game.md §Undo and Hint](../design/game.md#undo-and-hint) |
