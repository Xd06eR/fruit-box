# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 1. Board transpose threshold

**Status:** 🟢 RULED

**Context:** The portrait transpose fires only at viewport aspect (width ÷ height) ≤ 3/5 (`PORTRAIT_MQ` in `boardOrientation.ts`). In the 0.6–1.0 band (a narrowed PC tab, a tablet in portrait) the board stays horizontal 17×10 with cells = width ÷ 17 (measured 38–47px across the common band), too small to play comfortably; the user wants the threshold raised so those windows transpose.

- R1: The change applies to the portrait transpose only — taller-than-wide windows; landscape windows (phones, wide tabs) keep the horizontal board. A landscape transpose was never on the table: the transposed board is 1.7× as tall as wide, so a landscape phone would scroll roughly 900px. The trigger stays the zoom-invariant viewport aspect (the `data-board` attribute), never a width or cell-size rule.
- R2: The raised threshold inherits the standing transpose behavior — the board stays full-width and the vertical scroll is accepted. Scroll-on-transpose is already the doctrine at the current 3/5 boundary (ADR-0039's width-wins, ADR-0040), just extended upward; no new behavior was ruled.
- R3: The threshold is 7/10 — the transpose fires at viewport aspect ≤ 0.7. The user's narrowed-tab band (cells 38–44px there) transposes to cells 65–82px; the value was live-tuned in the running app before ruling.
- Rejected: capping the transposed board's height to bound scroll — already rejected as the height-fit model in ADR-0039 (smaller cells for a no-scroll gain, plus a second board state); not re-opened.
- Rejected: 4/5 and 1/1 as threshold values — 4/5 pulls near-square windows into ~0.45×width scroll for a marginal cell gain, and 1/1 makes square windows scroll ~0.7×width (unplayable).

**Open:** none — entry ruled; bakes with the next bake run.

## 2. Mobile zoom semantics: leave as-is

**Status:** 🟢 RULED

**Context:** The magnify zoom model (ADR-0038: the board grows 1:1 with the zoom setting until it overflows and scrolls) was verified only on desktop, where CSS zoom shrinks the layout viewport. On mobile viewports the same setting produces the opposite. Measured in device emulation at 390×844 with settings correctly applied (storage key `fruit-box.settings.v1`, zoom as 50–200 numbers): zoom 100/150/200 yields a board 370/360/350px wide (629/612/595 tall) with page overflow 0/145/228px — the larger the setting, the smaller the apples, plus scroll the user never asked for. User-confirmed on a real Android phone: "in small screen, the larger the zoom the smaller the apples." The first "no-op" diagnosis was a harness bug (wrong storage key and zoom-as-fraction), not app behavior.

**Verified matrix (corrected harness, zero console errors):**
- Desktop 1280×800: board 1105 → 1211 → 1193px wide across zoom 100/150/200, overflow 0 → 88 → 229px — magnify holds.
- Mobile 390×844: board 370 → 360 → 350px wide across zoom 100/150/200 (zoom 75 gives 375px, slightly larger), overflow 0 → 0 → 145px — fit semantics, inverted above 100%.
- Full-app matrix (emulation, zoom 75/100/150/200): desktop magnifies every screen — the menu flips to its single column at 200% (local viewport 640 < 641), help/settings hold their rem caps and magnify, the game HUD grows 52 → 239px tall and pages take growing vertical scroll. Mobile keeps every element's screen size roughly constant above 100% (menu 340px-wide column throughout, help 340 → 322px) while pages grow vertically (menu overflow 0 → 1420px, phone HUD 118 → 556px tall as the narrower local width wraps it) — fit semantics hold app-wide on mobile, not only on the board; the menu never changes column count on the phone. At 200% the phone's layout viewport expands (innerWidth 390 → 414), the bake-#2 expansion behavior.

- R1: Leave the zoom behavior as-is on both desktop and mobile. The setting serves users with a large screen who want a bigger UI (zoom > 100% magnifies on desktop) and users who want a smaller UI (zoom < 100% shrinks; on mobile the same fit semantics also let a small-screen user go below 100% for a slightly larger board). The platform-dependent semantics are accepted, not a defect. — the user's ruling
- Rejected: hiding the zoom setting on mobile viewports — removes the sub-100% enlargement path and the user's chosen flexibility.
- Rejected: building a mobile magnify mechanism — a second zoom model for no demanded gain.

**Open:** none — bakes as a context amendment to ADR-0038/0039 (mobile viewport semantics differ from desktop and are accepted).

## 3. Timer track thickness

**Status:** 🟢 RULED

**Context:** The user wanted the game timer track "a little bit thicker". The old track was `clamp(8px, 1.2cqw, 14px)` on both the vertical track's width and the compact horizontal track's height.

- R1: The timer track is `clamp(10px, 1.45cqw, 15px)` on both axes. Floor 10px guarantees small-screen visibility, 1.45cqw scales with the board cloth container, cap 15px bounds fullscreen. Live-verified on the running app before ruling: a 957×771 window renders 12.3px (the cqw band, unchanged in behavior), a 390px phone renders the 10px floor, a 1920×945 fullscreen renders the capped 15px.
- Rejected: 17px cap — the user judged it too thick at fullscreen. The pre-change track (8px floor, 1.2cqw, 14px cap) — the thinness the complaint targeted.

**Open:** none — bakes into DESIGN.md's timer spec and the compact-state clause.
