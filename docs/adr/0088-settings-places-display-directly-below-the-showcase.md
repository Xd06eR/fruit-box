# 0088 — Settings places Display directly below the showcase

**Status:** accepted

**Context.** Settings stacked Motion above Display below the shared apple showcase. Display re-skins the stage instantly with no animation, while Motion plays a one-shot preview; at high CSS zoom the stage scrolled far above Display, weakening the cause-and-effect of tapping a color option. Three option hints also drifted from what the controls do: Reduced named only the throw although it gates every animation, and two hints wrapped to a single orphan word on narrow screens.

**Decision.** Settings orders its fieldsets Display, Motion, Zoom below the shared showcase, so the instant color re-skin sits directly under the stage and Motion previews play on the same stage below it. Option hints read: Auto "Follow your device's setting", Reduced "No animations — apples vanish instantly", Full "Play all animations"; Normal "The standard look", Light colors "Paler, softer apples that are easier on the eyes", High contrast "Darker text, bolder outlines"; App size "Make everything bigger or smaller". Canonical spec: [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings screen](../design/app.md#settings-screen).

**Considered options.** Keeping Motion above Display (rejected: Display needs no playback to evaluate, so placing it directly under the stage keeps the live re-skin in view at more zoom levels while Motion still previews on the same stage); keeping the throw-only Reduced hint (rejected: Reduced also stills the hint's march and transitions, and "No animations" mirrors Full's "Play all animations").

**Consequences.** ADR-0030's single shared stage and one-shot Motion preview are unchanged; selecting any Display option still re-skins the stage and the whole app instantly.

**Amendment.** ADR-0119 inserts a Sound fieldset in third position, so Settings orders its fieldsets Display, Motion, Sound, Zoom below the shared showcase, moving Zoom from third to fourth. Display directly below the showcase and Motion previews on the same stage still stand, as do all option-hint copy rulings; placing Sound below Zoom was rejected so the three non-layout-shifting sensory controls stay grouped above the geometry-rescaling Zoom control. Current spec: [DESIGN.md §Settings](../../DESIGN.md#settings); [app.md §Settings screen](../design/app.md#settings-screen).
