# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 01. Pop duration in the throw

**Status:** 🟡 OPEN

**Context:** the throw's pop (scale 1 → 1.15) spans the first 8% of the flight, so its duration scales with flight time — a 4s flight pops for 0.32s before the apple moves. Flagged as a likely defect during the throw-motion redesign (a fixed 90–120ms was proposed) but never ruled.

**Open:** Q1 — keep the proportional 8% pop, or switch to a fixed duration (candidate 90–120ms)? Recorded per the bake's write-down rule; decide in the preview Motion lab or rule directly. The change touches the `flyAway` keyframes in `boardView.ts` and [DESIGN.md §Motion](DESIGN.md#motion).

## 02. Settings screen: wording clarity and light-mode digit

**Status:** 🟢 RULED

**Context:** the Settings screen (Motion / Display / Zoom) shipped with bare labels some users find vague, and Light colors lightens the apple body while the digit keeps its heavy dark-red text-shadow. Sampled fact: the official game's digit is plain white with no shadow in BOTH modes (body `#fd3333` normal, `#fd6554` light); our dark-red digit shadow is our own addition.

**Design principle (user-ruled):** only game rules and experience follow the official (apples play, selection feedback, etc.); visuals are judged purely on whether they look good — no official fidelity required.

- R1: Wording fix uses the mode-card pattern — short bold label + one small inline hint line per setting; no info icons or tooltips — hints stay visible at zero interaction cost and reuse an existing visual pattern.
- R2: Light mode drops the digit's text-shadow entirely (official-consistent lightness); if the live look fails, fall back to a softened shadow (lighter warm tone, lower opacity).
- R3: Normal mode keeps the digit shadow — our apple is a gradient whose highlight (`#ffb3a0`) sits under the digit's top half, so the shadow is a real legibility need there, not decoration.
- R4: The wording set (Q1 settled): Motion radios Auto / Reduced / Full with hints "Follows your device's motion setting" / "No throw animation — apples vanish instantly" / "Play all animations"; Display items Light colors / High contrast with hints "Paler, softer apples that are easier on the eyes" / "Darker text and stronger outlines"; Zoom label "App size" with hint "Make everything bigger or smaller (50%–200%)". Group legends Motion / Display / Zoom unchanged.
- R5: Light colors and High contrast merge into one three-state Colors radio (Normal / Light colors / High contrast) — their purposes contradict (one lowers contrast for eye comfort, the other raises it for legibility), so mutual exclusivity is enforced by construction and the precedence question dissolves. The settings model folds `contrast` into `colors: 'normal'|'light'|'high'`.

**Open:** none.

## 03. Settings visuals: live confirmation

**Status:** 🟢 RULED

**Context:** the Light colors palette shipped as starting values derived from the official's sampled lightening (body `#fd3333 → #fd6554`); candidates A (official-anchored), B (softer), and C (pastel) were compared live in the preview page. High contrast first shipped as a mild darkening pass, which read as too light for what high contrast means; two aggression levels were then compared side by side in the preview page.

- R1: Ramp A confirmed (Q1 settled) — body ramp `#ffd0c4 → #fd8a76 → #fd6554 → #e2574f`, outline `#cf5a52`, shade `#b8564f`; the `~` markers are removed from DESIGN.md.
- R2: The digit shadow is dropped in Light colors (Q2 settled) — ramp A with no shadow won the live comparison, so #02 R2 stands as designed and its softened-shadow fallback is not needed.
- R3: High contrast goes to the maximum-strength candidate (Q3 settled): ink `#0d0600`, muted `#33200a`, paper `#ffffff`, wood hi/mid/lo `#a06a35 / #6b3f18 / #46280e`, line `#120801`, edge `#0a0400`, apple outline `#3d0409`, digit shadow `rgba(0,0,0,0.95)/0.9`, selection fill yellow 0.62 / red 0.75. The milder passes lost because they did not read as high contrast at all.

**Open:** none.

## 04. Site metadata leftovers (SEO)

**Status:** 🟡 OPEN

**Context:** the accessibility baseline audit (Lighthouse) also flagged non-accessibility items nobody scoped: the app shell has no meta description, robots.txt reported invalid, llms.txt nonstandard (SEO score 82). The `/r/:code` result routes already get a per-result description injected server-side, so any shell-level meta description must not duplicate onto those pages. Recorded per the write-down rule for out-of-scope findings.

**Open:** Q1 — add a meta description to the app shell (excluding `/r/` routes) and decide whether robots.txt / llms.txt are worth serving, or rule all three out of scope.
