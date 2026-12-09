# 0068 — A latched chip never leaves its mode name's line

**Status:** accepted

**Context.** While a seed latch is set, every mode name carries the code in a small paper chip beside it. At narrow widths the pair no longer fits: the wide layout's right column runs under 320px from the 641px grid switch through mid-size windows, and there the chip wrapped under the name. A wrapped chip exposed a second defect — an optical lift that corrects Baloo's high line-box center made a chip sitting alone on its own line float.

**Decision.** The chip stays on the mode name's line at every width. `.menu-rows` is its own inline-size container with two tiers: below a 420px column the rows tighten (8px gaps, 12px side padding, a 40px share button, a tighter Play pill); below 320px the share button and Play pill drop to their own right-aligned line, giving the name and chip the full width. Every chip rides 2px above its line's vertical center, hero and rows alike. Canonical spec: [app.md §Menu screen](../design/app.md#menu-screen).

**Considered options.** Accepting the wrap (rejected: the user ruled the chip belongs beside the name — it is the latch's readout at the decision point). `white-space: nowrap` on the name (rejected: the pair overflows into the Play pill; at no size can a 260px column hold name, chip, share, and pill on one line). Hiding the share button at narrow widths (rejected: a feature silently disappearing by width).

**Consequences.** The 40px-wide share button under the 420px tier is 4px under the 44px touch-target width; the height holds 44px — the accepted cost of the room. The seed card joined the same tightening family under a 400px `#app` tier, its input padding giving way so the widest 6-glyph codes stay visible, and a latched card's min-content can never pin the wide grid's left track (`min-width: 0`, so the documented `max-width: 100%` cap is what engages). Both fixes, and the 300-to-320 tier raise, came out of the bake's adversarial soundness gate.
