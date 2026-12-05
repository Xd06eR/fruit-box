# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 10. Zoom breaks the board layout (apples shrink as zoom grows)

**Status:** 🟡 OPEN

**Context:** as the zoom rises, the apples render smaller while the cloth stays the same visual size; on narrow screens the layout breaks outright (user report). Measured live at 1280×800: cell visual size 56.9px at 100% → 59.1 at 150% → 53.9 at 200%, cloth visual roughly constant, cloth padding a constant 30.72 local px at every level. The mechanism: viewport units (vw/dvh) are visual-anchored under CSS zoom while px and % are local, and the board's layout formulas mix both systems — the max-width `min(1220px, 100%, (100dvh - 150px) * 1.7)` falls back to the local `100%` term as zoom rises (local viewport shrinks) while the padding `clamp(22px, 2.4vw, 36px)` holds its visual-anchored local size and eats a growing share of the shrinking cloth, so cells shrink faster than the cloth. DESIGN.md §Settings' zoom premise that "px, rem, cqw, and vw all scale uniformly" is empirically false for vw and dvh (styles.css already compensates `#app` min-height for dvh; the board formulas never got the same treatment).

**Open:**
- Q1 — fix direction for the board layout formulas under zoom (unit-consistent formulas vs folding into per-level adaptation)

**Interaction:** #08 owns the zoom control shape and the per-level adaptation plan; this entry's fix likely lands inside that adaptation work.

## 08. Zoom as fixed levels

**Status:** 🟢 RULED

**Context:** the Settings Zoom control is a 50–200% slider in steps of 10. The app is weird at arbitrary sizes (user report) and a per-size layout adaptation is planned; fixed levels (50/75/100/125/150/175/200) are the game-standard shape and bound the adaptation surface to seven known scales.

- R1: Stored off-level values fall to the default 100 — the store's standing rule (unknown or legacy fields fall to defaults) wins over snap-to-nearest, which would be migration code by another name.
- R2: Scope is the control change only; per-level layout adaptation is separate work — the defect half already lives in #10, whose Q1 owns the fork between unit-consistent formulas and per-level tuning.
- R3: The control is a dropdown — seven fixed levels (50/75/100/125/150/175/200) as explicit options; discreteness is visible upfront (a slider's snap is discoverable only by dragging), the dropdown is the game-standard scale picker, and the native `<select>` stays inside the settings screen's native-labeled-input vocabulary. The slider and its live output retire; storage stays the percent number.
- R4: Presentation — the dropdown sits right-aligned in the row at natural height; the row is not a hit area: only the select opens the menu (the "App size" text is a plain span, the select named by `aria-labelledby`, not a `for` label), and the hint drops the range framing ("Make everything bigger or smaller"). The 44px stretched select, the whole-row pointer cursor, and the label activation all read as wrong feedback (user report); the radio rows keep whole-row activation because their row IS the label.

**Open:**
- Q1 → settled by R3
- Q2 → settled by R1
- Q3 → settled by R2
