# 0094 — The result route names and centers its actions

**Status:** accepted

**Context.** On a shared result link, the primary button read "Play Fruit Box" but started a fresh random board in the shared link's mode, right beside "Play this board" — easy for a first-time recipient to misread as playing the shared game. Its left-aligned action row also left "Menu" orphaned on a second line at 360px and hugged the left edge beneath a wide board on desktop.

**Decision.** The result route's three actions read New random board (a fresh random board in the shared mode), Play this board (the shared exact opening board), and Menu, laid out in a centered wrapping row beneath the board. Canonical spec: [sharing.md §Result route](../design/sharing.md#result-route).

**Considered options.** Keeping the label "Play Fruit Box" (rejected: ambiguous beside "Play this board" about which board starts); keeping the action row left-aligned (rejected: wraps "Menu" onto an orphaned left-aligned line at 360px and leaves the desktop row off-center under the board).

**Consequences.** First-time recipients can distinguish a random board from the friend's board before tapping; wrapped and wide layouts keep the actions visually anchored under the replay board.

**Second Amendment.** ADR-0098 and ADR-0095 refine the action row and its presentation: `Play this board` now leads as the primary wood pill and initial focus, `New random board` is renamed `New board` (beside `Play this board`, "this board" vs "new board" already contrasts the shared board with a fresh random board, and dropping "random" removes a technical term absent from the rest of the UI), and `Menu` follows as a flat paper pill; all three share one 16px/800 geometry with a `0 4px 0` hard bottom lip inside the centered paper card, stacking on three natural-width centered rows when the card's content width is 640px or narrower. Rejected alternatives: a borderless text-like `Menu` button (no touch affordance), a home-icon `Menu` pill, a wide primary plus 2-up secondary row (wrapped at 320px and stretched buttons too wide), an equal-width play pair, a soft ghost-lip `Menu` variant (kept two visuals instead), and a `New game` label (less direct beside `Play this board`); the centered action group and the unambiguous distinction between the shared board and a fresh board stand. Current spec: [sharing.md §Result route](../design/sharing.md#result-route); [DESIGN.md §Layout](../../DESIGN.md#layout).

**Third Amendment.** ADR-0103 replaces "a flat paper pill" in the Second Amendment: `New board` and `Menu` now use the base-button paper-to-cream gradient (`linear-gradient(180deg, var(--paper), #ffe4b0)`); the action names, `Play this board` as primary wood pill and initial focus, the shared `0 4px 0` hard lip, and the centered wrapping and ≤640px stacked layouts stand. Current spec: [sharing.md §Result route](../design/sharing.md#result-route); [DESIGN.md §Layout](../../DESIGN.md#layout).
