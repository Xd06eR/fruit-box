# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 01. Pop duration in the throw

**Status:** 🟡 OPEN

**Context:** the throw's pop (scale 1 → 1.15) spans the first 8% of the flight, so its duration scales with flight time — a 4s flight pops for 0.32s before the apple moves. Flagged as a likely defect during the throw-motion redesign (a fixed 90–120ms was proposed) but never ruled.

**Open:** Q1 — keep the proportional 8% pop, or switch to a fixed duration (candidate 90–120ms)? Recorded per the bake's write-down rule; decide in the preview Motion lab or rule directly. The change touches the `flyAway` keyframes in `boardView.ts` and [DESIGN.md §Motion](DESIGN.md#motion).

## 04. Site metadata leftovers (SEO)

**Status:** 🟡 OPEN

**Context:** the accessibility baseline audit (Lighthouse) also flagged non-accessibility items nobody scoped: the app shell has no meta description, robots.txt reported invalid, llms.txt nonstandard (SEO score 82). The `/r/:code` result routes already get a per-result description injected server-side, so any shell-level meta description must not duplicate onto those pages. Recorded per the write-down rule for out-of-scope findings.

**Open:** Q1 — add a meta description to the app shell (excluding `/r/` routes) and decide whether robots.txt / llms.txt are worth serving, or rule all three out of scope.
