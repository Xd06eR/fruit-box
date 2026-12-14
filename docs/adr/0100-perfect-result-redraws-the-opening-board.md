# 0100 — Perfect result redraws the opening board when score and cleared cells agree

**Status:** accepted

**Context.** At 170/170 every cell is cleared, so drawing the cleared bitmap left the OG card's right side as an empty cloth that read like a broken image. On crafted share codes, score and cleared bitmap travel as independent fields and can disagree.

**Decision.** A perfect result — score 170 with every cell cleared (`isPerfect`) — redraws the full opening board on the OG card, and the same predicate gates both the OG `Perfect!` call to action and the `/r/` perfect meta description. Canonical spec: [sharing.md §Result route](../design/sharing.md#result-route), [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** Rendering the empty cleared cloth at 170/170 (rejected: read as a broken or unloaded image); keying perfect copy and board redraw on `score === 170` alone (rejected: crafted payloads could show `Perfect!` over a partial board); keying board redraw on `cleared.every(Boolean)` alone (rejected: split board and copy predicates on crafted payloads).

**Consequences.** Amends ADR-0095's `170/170` copy split so perfect copy and board redraw always agree; non-perfect result cards continue to draw live remaining apples.

**Amendment.** ADR-0112 extends the opening-board redraw from the OG card to `/r/:code`'s browser result card via `boardFromPayload` (`src/features/records/sharePayload.ts`), which returns the full opening board whenever `isPerfect` holds so the card no longer shows an empty cloth beside `170 / 170` and matches Play this board; `boardFromPayload` stays client-only because `sharePayload.ts` uses extensionless imports, while from `src/features/records/`, `api/` shares the `isPerfect` predicate from `shareCode.js` ([sharing.md §Result route](../design/sharing.md#result-route)). Non-perfect shares and the crafted-payload agreement rule stand.
