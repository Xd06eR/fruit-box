# 0091 — Score readouts use tabular numerals

**Status:** accepted

**Context.** Baloo 2's default figures are proportional: at 32px, `11111` measured 62.89px wide against `88888` at 89.61px, so shared result scores varied widely in width with their digits, while the live HUD score pill shifted horizontally in place as digits changed. ADR-0052's frozen Decision had also recorded that no tabular numerals were needed.

**Decision.** Score readouts — the live HUD score pill (`.hud-score`) and the result score (`.result-score`) — set `font-variant-numeric: tabular-nums`. In Baloo 2 this pins `11111` and `88888` to the same advance (96.97px at 32px); on the Nunito HUD pill it makes Nunito's native equal advance explicit. Canonical spec: [DESIGN.md §Typography](../../DESIGN.md#typography).

**Considered options.** Leaving proportional figures on the result score (rejected: a 26.7px width swing between all-1s and all-8s gives shared scores inconsistent visual weight); relying on Nunito's default without the declaration (rejected: an explicit `tabular-nums` also holds if fallback fonts render the HUD pill).

**Consequences.** ADR-0052's Decision clause that no tabular numerals are needed is amended; its Second Amendment ruling that the number-only HUD pill hugs its readout while the grid absorbs digit-count growth stands, and digit-identity changes no longer jitter the pill or vary result-score advance.
