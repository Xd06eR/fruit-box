# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per #2 R6, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 5. HUD Undo/Hint quota visual + stuck alert placement

**Status:** 🟢 RULED

**Context:** The HUD's Undo/Hint buttons carry the remaining quota as inert parenthesized text (`Undo (3)`) in chrome shared with the End exit; the spent state is the generic dim plus a `(0)` label. Reviewed live in `.scratch/design-previews/design-system-preview.html`. Folded in: the stuck alert renders below the board (`.banner` appends to the game screen after the board host) and can sit out of view on short windows.

- R1: the spent state empties the counter and keeps the generic disabled dim — the emptiness is the signal
- R2: the counter treatment scopes to the HUD pair only; ~~the stuck banner's Undo stays a plain label~~ SUPERSEDED → R6
- R3: the visible labels stay singular — `Undo` / `Hint`; a button names the action, the menu slots stay "3 hints"
- R4: the quota form is the inset counter slot — the numeral in a recessed dark-wood slot beside the label (draft: 24px slot, 13px cream digit); Zen carries ∞ inside the slot
- R5: the stuck alert rides the board frame's top edge as a ribbon, straddling the border instead of sitting below the board; the slot-at-0 read is the numeral running to 0 with the button dimmed per R1
- R6: the ribbon carries no actions — the stuck alert is signal-only and the HUD owns the stuck exits (Undo, else End); the alert text keeps the player guided since the HUD Undo may itself be dimmed
- Rejected: badge count (wood disc) and styled inline count — utilitarian, still text to read; dots (pips), apple stock, segmented meter, stacked two-line button — all rejected at live review in favor of the slot; for the alert: the below-board placement (status quo — out of view on short windows), the centered paper panel, the in-cloth strip, the ribbon carrying a guidance sub-line, and the message pill — all rejected at live review in favor of the bare top-edge ribbon

**Open:** ~~Q1 — the quota's form~~ → R4; ~~Q2 — the stuck alert's placement~~ → R5. Live-tuning landed at review: the slot runs 24px / 14px numeral / 1px 5px 0 padding / 8px radius, the spent read is the numeral at 0 with the dim, and the ribbon is signal-only at 8px 18px padding, 18px text, `translate(-50%, -44%)` riding the frame edge — the HUD's geometry stays untouched.

## 6. Stuck alert double-announces to assistive technology

**Status:** 🟢 RULED

**Context:** `showBanner` (src/app/main.ts) both unhid a `role="alert"` banner and wrote "No moves left" into the `aria-live="polite"` region, so screen readers could announce the stuck state twice. The pattern pre-dated the signal-only rework (bake 9); surfaced by the bake's soundness gate as an observation outside its probes.

- R1: the alert announces through `role="alert"` alone — the banner announces on unhide, and the aria-live write is dropped; the `announce()` helper and its live region remain for the other call sites ("Not a ten")
