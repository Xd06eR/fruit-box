# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 10. Layout adaptation to zoom and screen size (zoom shrinks apples; narrow screens break)

**Status:** 🟢 RULED

**Context:** as the zoom rises, the apples render smaller while the cloth stays the same visual size; on narrow screens the layout breaks outright (user report). Measured live at 1280×800: cell visual size 56.9px at 100% → 59.1 at 150% → 53.9 at 200%, cloth visual roughly constant, cloth padding a constant 30.72 local px at every level. The mechanism: viewport units (vw/dvh) are visual-anchored under CSS zoom while px and % are local, and the board's layout formulas mix both systems — the max-width `min(1220px, 100%, (100dvh - 150px) * 1.7)` falls back to the local `100%` term as zoom rises (local viewport shrinks) while the padding `clamp(22px, 2.4vw, 36px)` holds its visual-anchored local size and eats a growing share of the shrinking cloth, so cells shrink faster than the cloth. DESIGN.md §Settings' zoom premise that "px, rem, cqw, and vw all scale uniformly" is empirically false for vw and dvh (styles.css already compensates `#app` min-height for dvh; the board formulas never got the same treatment).

- R1: one adaptation design covers both zoom and screen size — the flexible-screen question folds into this entry (user ruling at grill start, 2026-12-05); the board formulas are shared, so two entries would grill the same lines twice
- R2: one space-driven adaptation mechanism — all board sizing in local-anchored units (px, %, cqw, container queries), vw/dvh exit the board formulas; zoom then acts as a local-viewport shrink, so screen size and zoom share one behavior, and per-level adaptation lives inside it as space-keyed layout states — media queries are blind to zoom (matchMedia '(max-width: 700px)' still false at 200% on a 1280 screen, probed 2026-12-05), so container queries are the only zoom-aware keying; the rejected alternative was two mechanisms (viewport-anchored formulas kept with --zoom compensation, plus a separate responsive layer), which keeps the mixed-semantics structure that caused the defect; user motivation: the look must stay coherent at very different screen sizes, and phone play must work
- R3: narrow-width verification scope is all screens (structural work expected on the game screen only; menu/settings/help/result are centered columns, verify-only), and the 44px tap-target floor stays controls-only — apple cells are exempt (DESIGN.md's floor names interactive controls; 17 × 44px = 748px would force horizontal scroll on every phone; official mobile cells are small)

- R4: the whole 17×10 stays visible at every size — fit to width, vertical scroll allowed, horizontal scroll never (user, 2026-12-05): whole-field scanning is the core play pattern and hidden columns break it, sideways scroll fights the drag gesture on touch, and the official keeps the full board visible; verified live that the app never h-scrolls today (desktop 100-200%, phone both orientations)

- R5: board width formula is visibility-first with a playability floor — min(1220px cap, 100% available, max(fit-height term, floor% × available width)), all local-anchored (the fit-height term via the existing 100dvh / var(--zoom) compensation precedent); fit-height keeps HUD+board on one screen where possible (desktop, high zoom — cells stop growing but never shrink, and the non-monotonic wobble dies), the floor takes over where fit-height would strangle (landscape phones — the board uses its width and the height overflow scrolls vertically); consequence accepted: at 200% zoom on desktop, cells hold at the ~100% size rather than growing — zoom's growth lands on chrome/text/HUD (user, 2026-12-05)
- R6: the HUD gets a designed compact state — a container query at a tuned width breakpoint switches to a deliberate two-row arrangement (row 1: mode/seed/score chips; row 2: Undo/Hint/End), replacing today's accidental flex-wrap; the 44px tap-target floor holds (user, 2026-12-05)
- R7: in the compact state the timer becomes a horizontal drain track below the HUD and above the board — the vertical track's ~34px width tax (−11% cell size on a 390px phone) goes to zero; the vertical right-margin track stays in the regular state (user, 2026-12-05)
- R8: unit conversion scope is the game screen only — cloth padding, gaps, and HUD spacing move from vw clamps to cqw clamps (container = the game screen's outer wrapper; continuous, no state-boundary popping); the other screens' vw type clamps keep their px floors/ceilings, untouched (no measured defect; R3 holds those screens verify-only) (user, 2026-12-05)
- R9: the board transposes to 10 columns × 17 rows on portrait-shaped containers, adopted into #10's scope (user, 2026-12-05): portrait phones get ~36px cells instead of ~19 (+85%) and use their tall screens; the trigger is space-keyed per R2 (container shape, never device detection); the display transposes in CSS (grid flow), and the drag mapping (boardView dragRect), the hint/reveal percent marks, and the host aspect-ratio follow; zoom alone never triggers it (both axes shrink together — the aspect is zoom-invariant)
- R10: the transpose is presentation-only — the puzzle, the numbers, and the scores are entirely the same across orientations; only the view changes, to make the game easier to see and play (user, 2026-12-05); no copy documents the difference
- R11: the board-width floor is 75% — on short screens the board is never narrower than 75% of the available width, and the height overflow scrolls vertically (user picked from the live floor demo, 2026-12-05: a wider board wins on phones, and scrolling there is acceptable); rejected in the demo: 65% (smaller board, less scroll) and 85% (bigger board, more scroll)
- R12: the HUD stays coupled to the board width — no full-width decoupling (user, 2026-12-05): a HUD wider than the board frame reads as separated and not good-looking; the landscape-phone two-row compact HUD stands per R6, its height cost absorbed by the floor/scroll design; rejected: full-width HUD (visual separation), sidebar HUD for short-wide screens (an extra structural state)
- R13: the transpose trigger is container aspect (width ÷ height) below ~0.6 — clearly-taller-than-wide screens transpose, tablet portrait (0.75) keeps the fit-width landscape board, and zoom can never trigger it (the aspect is zoom-invariant); the exact value tunes live in build within 0.55–0.7 (user, 2026-12-05)
- R14: the remaining tuned values confirmed as a set (user, 2026-12-05): height reserve 150px; HUD compact breakpoint 800px container width; cloth padding/gap clamp(12px, 2.6cqw, 36px); frame padding clamp(6px, 1.2cqw, 16px); game gap clamp(8px, 1.2cqw, 16px); timer thickness clamp(8px, 1.2cqw, 14px); compact chip compression (padding 8px 12px, letter-spacing 0.1em) — all verified in the live matrix (1280×800 at 100/150/200%, 1920×1080, 768×1024, 390×844, 844×390, 360×800, 800×360, 320×568; zero horizontal overflow anywhere)

**Open:**
- Q1 — RESOLVED → R2
- Q2 — RESOLVED → R1 (fold confirmed by the user at grill start, 2026-12-05)
- Q3 — RESOLVED → R4
- Q4 — RESOLVED → R3
- Q5 — RESOLVED → R5
- Q6 — RESOLVED → R6
- Q7 — RESOLVED → R7
- Q8 — RESOLVED → R8
- Q9 — RESOLVED → R11 (floor 75%), R14 (the remaining values)
- Q10 — RESOLVED → R13
- Q11 — RESOLVED → R10
- Q12 — RESOLVED → R12

**Interaction:** #08 baked the zoom control as seven fixed levels (ADR-0013 Amendment); this entry's fix likely lands inside the per-level layout adaptation that fixed-level decision was made to bound.

## 11. Phone gameplay lag (performance, undiagnosed)

**Status:** 🟡 OPEN

**Context:** user report (2026-12-05): playing on a phone is very laggy; the cause is unknown. Distinct from #10 — that entry owns layout adaptation; this one owns runtime performance.

**Open:**
- Q1 — diagnose the lag on a real phone or throttled emulation (suspects to profile first: the throw's per-apple WAAPI flights, per-cell inline SVG repaint cost, the timer's continuous drain repaint, touch pointermove handling)

## 12. Throw visual revision (pop removal, launch-speed model)

**Status:** 🟡 OPEN

**Context:** user directive (2026-12-05): revise the throw's feel. The current model lives in DESIGN.md §Motion: a 90ms pop (scale 1 → 1.15) opens every flight, launch speeds are reference px/s at cloth width 512 (vertical uniform 100–800 sampled first, a 45° minimum launch angle capping horizontal at the vertical speed, horizontal bands 20/60/20 over [50, cap]), gravity 2000 × cloth width/512 px/s², flight clamp 0.35s–4s pop-included, spin 34° × (h/50)^0.5.

- R1: the pop is removed — no 90ms scale beat; the parabola starts at the clear (user, 2026-12-05)

**Open:**
- Q1 — the revised xy speed and range: direction and values tuned live in the running app before ruling (vertical range, horizontal bands, gravity scale, and whether the 0.35s–4s flight clamp keeps its pop-included shape)

**Interaction:** launch speeds and gravity scale with cloth width, so #10's size adaptation flows through automatically; the throw's WAAPI flights are a suspect in #11's lag diagnosis, so revisions here change what #11 profiles. The Settings Motion showcase previews the real throw model and follows any revision.
