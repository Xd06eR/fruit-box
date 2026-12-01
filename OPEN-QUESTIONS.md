# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 01. Timer display duplication

**Status:** 🟢 RULED

**Context:** The in-game timer is shown twice: the numeric time chip in the HUD and the vertical drain track in the cloth's right margin. The user wants the in-game UI trimmed for conciseness, starting with the timer; showing time only via the drain track can raise pressure because the exact remaining time is unreadable.

Facts gathered: Blitz refunds (+1s per clear) can push time past the 60s limit — the track clamps at full, so over-limit seconds are not visible on the track. The track exists only in timed modes (Zen has no track). The numeric chip is constantly warn-colored (#d9481f); no low-time state change exists anywhere. The track sits in the cloth's right margin with the grid↔timer gap equal to the cloth padding.

- R1: Remove the numeric time chip from the HUD; the drain track becomes the single timer — the user plays glance-based and prefers the bar; the chip is the duplicate. Consequences: Zen shows no timer element (the mode chip already reads "Zen"); the HUD loses one chip.
- R2: No low-time warn state on the track — the near-empty bar is the only low-time signal; nothing added. (settles Q2)
- R3: The track shows relative time only, total-granted scale: fill = timeLeft ÷ (mode limit + total refund seconds earned this game). User's example: Blitz 60s limit, drain to 50s → 50/60; clear (+1s) → 51/61. The denominator grows with every refund, so timeLeft never exceeds it (no clamp needed, no pin-at-full) and late-game bar movement is damped (each second ≈ 1% of the track at 90s granted). Classic is unaffected (no refunds; denominator stays at the limit). No over-limit color/pulse treatment. (settles Q3)
- Rejected: peak-relative scale (full mark tracks the highest timeLeft held) — the user's 51/61 example defines total-granted instead.
- Rejected: low-time warn color and over-limit color/pulse treatment — the user wants the bar to carry relative time only.
- R4: Track thickness 12px (was 10px) — picked live from the 10/12/14/16px side-by-side in the preview page. (settles Q4)
- R5: Undo does not roll back the Blitz refund or the grant, and re-clearing after an undo grants +1s again — accepted: 1s per cycle, bounded by the 3-undo quota (+3s worst case), no exploit. Matches the pre-existing timeLeft semantics; timeGranted mirrors them.

**Open:** none — Q1 → R1, Q2 → R2, Q3 → R3, Q4 → R4. Ready to bake.

## 02. HUD Menu button

**Status:** 🟢 RULED

**Context:** The in-game HUD carries four buttons: Undo, Hint, End, Menu. The user wants to trim the Menu button: End should be the exit button, and the menu is reached from the end-of-game overlay ("the menu is there to click").

Facts gathered: the two buttons have different semantics today. End calls endGame + finish — the game ends, the score is recorded (best saved when beaten), and the overlay shows (Share / Reveal / Play again / Menu). Menu calls renderMenu directly — a silent abandon: no overlay, no record. Neither has a confirmation step. The stuck banner's "End game" matches End's semantics.

- R1: Remove the Menu button from the HUD; End becomes the single in-game exit — every exit goes through the end-of-game overlay, whose Menu button is the path to the menu. Consequence: the silent-abandon path disappears; every exit records the score and shows the overlay (menu is two clicks away instead of one).

- R2: The button keeps the label "End" — it ends the game and shows the overlay; "Exit" would promise an immediate exit. (settles Q1)

**Open:** none — Q1 → R2. Ready to bake.
