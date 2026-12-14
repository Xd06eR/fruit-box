# 0109 — Timed perfect clears show elapsed time from granted minus remaining time

**Status:** accepted

**Context.** Once a player reaches 170/170, clear speed is the only differentiator between perfect runs. Game Saien prints `Time: <0.1>s` on perfect clears only; porting that readout by subtracting remaining time from a fixed mode limit would count Blitz's +1s clear refunds as elapsed time.

**Decision.** On `Perfect!` in timed modes (Classic and Blitz), the overlay leads its chip row with a clock-icon `Time <t>s` chip computed as `Math.max(0, Math.floor((timeGranted - timeLeft) / 100))` tenths rendered `(tenths / 10).toFixed(1)`. Zen and non-perfect endings omit the chip, and `endSummary.ts` derives it from existing `GameState` fields with zero engine changes. Canonical spec: [game.md §End of game](../design/game.md#end-of-game), [DESIGN.md §Layout](../../DESIGN.md#layout).

**Considered options.** Omitting elapsed time (rejected: loses the perfect-clear brag stat). Showing time remaining (rejected: official behavior and player intuition read clear speed as time used). Adding an `elapsedMs` field to the engine (rejected: Blitz refunds add equally to `timeLeft` and `timeGranted`, and Undo touches neither, so `timeGranted - timeLeft` is already exact). Computing `120_000 - timeLeft` (rejected: counts Blitz refunds as elapsed time). Rounding with `Math.round` (rejected: official truncates to 0.1s). Showing elapsed time on non-perfect or Zen endings (rejected: adds clutter on losses and untimed play).

**Consequences.** ADR-0065's stat enumeration gains the Perfect-only `Time <t>s` chip while keeping the ban on a duplicate apples-cleared figure; `New best!` remains score-only.

**Amendment.** ADR-0111 reverses the Consequences clause "`New best!` remains score-only": a timed 170/170 now earns `New best!` when it sets the first `timeTenths` baseline on a legacy 170/170 record or beats the stored `timeTenths`; the Perfect-only `Time <t>s` chip, Zen and non-perfect omissions, and the `timeGranted - timeLeft` formula now shared from `src/features/records/clearTime.ts` stand ([sharing.md §Records](../design/sharing.md#records-own-record-only-no-backend); [game.md §End of game](../design/game.md#end-of-game)).
