# 0089 — The Zoom dropdown matches app chrome and wraps in narrow containers

**Status:** accepted

**Context.** The App size control was an unstyled native `<select>` about 26px tall — below the app's 44px tap-target floor — with browser-default chrome that clashed with the paper-and-wood cards. Styling it to 44px made it wider, and on a narrow window at 150%–200% CSS zoom the single-line Zoom row exceeded the card's inner width and pushed the Settings screen into horizontal overflow.

**Decision.** The Zoom dropdown keeps the native `<select>` of seven fixed levels and wears the app's control chrome: 44px minimum height, 2px `--wood-line` border, 14px input radius, paper gradient with a soft 2px shadow, a custom chevron, and the 3px `--focus` ring on `:focus-visible`. When the `#app` container is 270px or narrower, fieldset side padding tightens from 20px to 12px, `.settings-group` and `.settings-text` carry `min-width: 0`, and the Zoom row wraps so the dropdown sits right-aligned on its own line without horizontal overflow. Canonical spec: [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** Leaving the native `<select>` unstyled (rejected: 26px height breaks the 44px tap-target floor and the browser-default box clashes with the app's chrome); replacing the dropdown with a − / + stepper (rejected: overturns ADR-0013's dropdown choice and crowds narrow rows when styling and wrapping the select fixes both defects).

**Consequences.** Keyboard and assistive-technology behavior stays native to `<select>`; desktop and wide containers keep the single-line Zoom row, and narrow or high-zoom containers wrap without horizontal overflow.
