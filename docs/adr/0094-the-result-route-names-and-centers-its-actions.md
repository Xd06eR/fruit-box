# 0094 — The result route names and centers its actions

**Status:** accepted

**Context.** On a shared result link, the primary button read "Play Fruit Box" but started a fresh random board in the shared link's mode, right beside "Play this board" — easy for a first-time recipient to misread as playing the shared game. Its left-aligned action row also left "Menu" orphaned on a second line at 360px and hugged the left edge beneath a wide board on desktop.

**Decision.** The result route's three actions read New random board (a fresh random board in the shared mode), Play this board (the shared exact opening board), and Menu, laid out in a centered wrapping row beneath the board. Canonical spec: [sharing.md §Result route](../design/sharing.md#result-route).

**Considered options.** Keeping the label "Play Fruit Box" (rejected: ambiguous beside "Play this board" about which board starts); keeping the action row left-aligned (rejected: wraps "Menu" onto an orphaned left-aligned line at 360px and leaves the desktop row off-center under the board).

**Consequences.** First-time recipients can distinguish a random board from the friend's board before tapping; wrapped and wide layouts keep the actions visually anchored under the replay board.
