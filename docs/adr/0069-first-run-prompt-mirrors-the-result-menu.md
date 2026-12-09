# 0069 — The first-run prompt mirrors the result menu

**Status:** accepted

**Context.** The first-run prompt was the one surface still on the base overlay pattern while the end overlay sized with its screen; the prompt's title was fixed, its panel capped at 22rem, and a live tuning pass found 32px too large at desktop widths. The wording read odd beside the two choices.

**Decision.** The prompt takes the result menu's clamp family, scoped to `#app` where the end overlay resolves against the game screen: the same title clamp `clamp(1.5rem, 2.4cqw, 1.85rem)`, the same padding and gap clamps, and its own thicker panel `clamp(16rem, 32cqw, 26rem)` yielding to `max-width: 100%` on the smallest screens. Both dialogs' buttons floor at 14px and cap at 17px against their own screens; ADR-0062 carries an Amendment for its original 13px floor. The wording is "New to Fruit Box?" with choices How to play and Skip. The base `.overlay-title` 1.7rem remains the fallback for any third overlay. Canonical spec: [app.md §Help screen](../design/app.md#help-screen), [game.md §End of game](../design/game.md#end-of-game), [DESIGN.md §Typography](../../DESIGN.md#typography).

**Considered options.** Fixed title candidates 27.2 / 29.6 / 32px (rejected: a fixed size cannot be right-sized on a phone and present on a desktop at once, and the largest read heavy in the panel). The result menu's exact panel `clamp(20rem, 44cqw, 34rem)` (rejected: the user ruled the prompt a thick rectangle — its height-to-width ratio larger than the result menu's). Keeping "First time playing Fruit Box?" and "I know how to play" (rejected: the wording read odd; Skip is the standard dismiss word and matches the dialog's answer-only exit).

**Consequences.** ADR-0037 and ADR-0062 each carry an Amendment for their drifted clauses. Any new overlay picks a scoped clamp family over the base panel; the two dialogs are one design, and a change to either's internals lands in both.
