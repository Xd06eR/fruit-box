# 0118 — Button press sounds fire on pointerdown while actions commit on click

**Status:** accepted

**Context.** Every button in the app played its sound inside `click`, which fires on pointer release. Holding a mouse button or finger down for 100–200 ms therefore produced silence until lift-off, making even short, snappy synth tails feel sluggish and disconnecting the sound from the physical `:active` press.

**Decision.** Primary (`button === 0`) mouse, touch, and pen presses on `<button>` elements play their family voice on `pointerdown` (`!button.disabled`), synchronized with the physical `:active` press, while the action itself still commits on `click` so drag-off cancels. Pointer-generated `click` (`detail >= 1`) never replays the voice; keyboard and assistive-technology `click` (`detail === 0`) plays it once. Scoped exceptions keep outcome and native-control semantics intact: Share buttons play on clipboard promise resolution per ADR-0059, the Settings Sound mute toggle commits on `click` (playing `iconBtn` after unmuting) so touch scroll and drag-off cancel, non-button whole-card menu targets sound on `click`, and native radio / `<select>` / range inputs sound on `change`. Canonical spec: [game.md §Sound](../design/game.md#sound).

**Considered options.** Keeping all button sounds on `click` (rejected: leaves the full hold duration silent and weakens perceived responsiveness). Moving actions as well as sounds to `pointerdown` (rejected: breaks drag-off cancellation and turns a touch scroll starting on a button — such as the Settings mute toggle — into an unintended state change). Applying the `pointerdown` rule uniformly to Share and native form controls (rejected: Share's click confirms an asynchronous clipboard outcome per ADR-0059, and native inputs already fire `change` on commit).

**Consequences.** Every wired `<button>` in menu, first-run prompt, HUD, end overlay, Settings, Help, and result screens gets press-instant audio through one shared helper (`wireButtonSound`), with disabled buttons silent and zero double-play on release.
