# 0090 — Normal muted ink meets WCAG AA on paper

**Status:** accepted

**Context.** Secondary text — Settings hints, menu tagline and mode hints, "No record yet", and the end overlay's seed line — used `#96774f` in Normal mode. Against the paper surfaces it measured 4.08:1 on `#fffdf4`, 3.49:1 on the card gradient's `#ffe9bd` stop, and 3.36:1 on the button gradient's `#ffe4b0` stop, below the 4.5:1 WCAG AA floor for small text; High contrast already overrode it to `#33200a`.

**Decision.** Normal-mode secondary ink (`--muted`) is `#82623e`, on the same hue line between the former `#96774f` and primary ink `#5b3a1e`: 4.51:1 on `#ffe4b0` and 5.47:1 on `#fffdf4`. Light colors leaves it unchanged and High contrast keeps its `#33200a` override. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color).

**Considered options.** Leaving `--muted` at `#96774f` (rejected: 3.36:1–4.08:1 on paper surfaces fails WCAG AA for small hint text); reusing primary ink `#5b3a1e` for hints (rejected: 9.96:1 erases the hierarchy between option labels and their hints when `#82623e` already clears AA).

**Consequences.** Every surface reading `--muted` clears 4.5:1 on the lightest and darkest paper stops in Normal mode without changing layout or weight.
