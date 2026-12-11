# 0096 — Leaving a shared result for a new game or menu resets the URL

**Status:** accepted

**Context.** The app has no router, so opening a shared link at `/r/<code>` and then tapping Menu, Back to menu, or New board left `/r/<code>` in the address bar while the screen showed the menu or a different board. Copying the address bar shared the stale result, and reloading returned to the old result instead of the current screen. The same leak survived `Play this board` → End → `New game` or `Menu` in the end-of-game overlay.

**Decision.** Route matching (`matchResultPath`) accepts any single path segment after `/r/` and passes it to `decodeShareCode`, so malformed codes such as `/r/!!!` render the invalid-link card and still reset on exit. Leaving `/r/<code>` for the menu or a fresh random board calls `history.replaceState(null, '', '/')`: on the result screen's `Menu`, `Back to menu`, and `New board`, and on the end-of-game overlay's `New game` and `Menu` after `Play this board`. Playing the shared board (`Play this board`) or replaying it (`Play again`) keeps `/r/<code>` because the URL still names the board being played. Canonical spec: [app.md §Screens and boot](../design/app.md#screens-and-boot).

**Considered options.** Leaving the URL untouched on exit (rejected: the address bar lies about what is on screen, so copying or reloading restores the wrong board); a full History API router with `pushState` and `popstate` (rejected: adds routing and mid-game abandonment complexity to an app designed without a router); clearing `/r/<code>` even on `Play this board` (rejected: while playing that exact board, the link still lets a friend open and play the same board).

**Consequences.** The address bar always names what the screen shows; Back-button behavior is unchanged because exits replace rather than push history entries; reload after leaving a shared result lands on a matching screen.
