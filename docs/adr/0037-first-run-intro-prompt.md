# 0037 — The first-run intro prompt

**Status:** accepted

**Context.** The help screen's first-run entry (ADR-0036) booted straight into the How-to-play screen — a sudden page switch on first launch that read as weird and confusing. Normal games ask first.

**Decision.** While `helpSeen` is false, every menu render carries a dialog on the end-of-game overlay's pattern (dimmed backdrop, centered paper panel): "First time playing Fruit Box?" with How to play (enters the help screen) and I know how to play (closes onto the menu). Both choices mark `helpSeen`; there is no dismiss without choosing — no close button, backdrop and Esc inert, and the menu goes inert while the prompt is up. The result page never shows it: a shared link keeps its precedence and the prompt waits until the new player reaches the menu. Canonical spec: [app.md §Help screen](../design/app.md#help-screen), [app.md §Screens and boot](../design/app.md#screens-and-boot), [app.md §Settings store](../design/app.md#settings-store).

**Considered options.** The direct boot-to-help transit (rejected: a sudden page switch the player never chose); a banner prompt on the menu (rejected: too easy to miss for a one-shot question); a dedicated first-run screen (rejected: a third screen duplicating the menu's job); a dismissible dialog (rejected: an unanswered dismiss leaves the flag ambiguous — every exit must be an answer); leaving the menu live behind the dialog (rejected: keyboard focus could escape to the live menu and navigate off without answering — the inert menu makes the no-dismiss rule hold for every input path).

**Consequences.** Existing installs (the flag defaults false on their stored shape) see the prompt once on their next menu render, then never again unless they clear storage. The end-game overlay keeps its own exposure with no inert background — its background is a finished game, so the escape is benign there; the prompt's inert menu is the stricter standard for a live background.

**Amendment.** The prompt's wording is "New to Fruit Box?" with choices How to play and Skip, per ADR-0069; the decision above — the no-dismiss dialog on the end-overlay pattern, both choices marking `helpSeen` — still stands. Its sizing is no longer the base panel's: the prompt takes the result menu's clamp family scoped to `#app` with its own thicker panel, per ADR-0069 and [app.md §Help screen](../design/app.md#help-screen).
