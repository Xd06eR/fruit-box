# 0036 — Help entry: menu button plus first-run auto-show

**Status:** accepted

**Context.** The help screen needed entry points. New players — the audience the screen exists for — never click a help button unprompted, while returning players need a permanent path back to it.

**Decision.** Two entries: a How to play button fixed at the menu's top-right corner (left of Settings), and a first-run auto-show — the boot order is result link, then first-run help, then menu, so a shared result link keeps precedence. Back returns to the menu and marks the flag; the flag `helpSeen` folds into the existing `fruit-box.settings.v1` store, defaulting false on stores that predate it. Canonical spec: [app.md §Help screen](../design/app.md#help-screen), [app.md §Screens and boot](../design/app.md#screens-and-boot), [app.md §Settings store](../design/app.md#settings-store).

**Considered options.** A menu button only (rejected: new players never find it unprompted); first-run only (rejected: no permanent path back); a separate storage key for the flag (rejected: the settings store's tolerant parsing already defaults missing fields, so a new key buys nothing and adds a second persistence path).

**Consequences.** Existing installs see the help screen once on their next boot (the flag defaults false on their stored shape), then never again unless they choose it. The Back mark is idempotent, so menu-entered visits re-mark a flag already set.
