# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event

## 5. Copy and link-preview refinement

**Status:** 🟡 OPEN

**Context:** The user wants to review and refine all user-facing copy (menu, HUD, overlays, result route, Settings, Help, toasts, accessible names), site/result metadata (`index.html`, `api/result.ts`), the clipboard share payload (`src/app/shareLink.ts`), and the OG preview card's copy and visual design (`api/ogCard.ts`). Rendered baseline cards are in `.scratch/og-review/` (`current-generic.png`, `current-result.png`). Spotted drift: `api/ogCard.ts:20` still hardcodes the pre-0090 muted ink `#96774f` for `/ 170`; external copy (`rectangle`, `total exactly 10`) diverges from the ruled plain menu voice (`box`, `add up to 10`). Also spotted: leaving `/r/<code>` for the menu or a new random game leaves the stale result URL in the address bar (`src/app/main.ts:1142-1212`).

- R1: Whole-app copy + metadata + share format + OG card run in one walk, ordered copy standardization → user line-by-line review → URL fix → OG card visual last — settles Q1 and Q4's ordering.
- R2: Clipboard payload stays the bare result URL (`https://<host>/r/<code>`), with no prepended challenge text — chat unfurls already carry title, description, and image; settles Q2.
- R3: User-facing copy standardizes on the plain menu/Help voice ("box", "add up to 10", "clear them all"), retiring "rectangle" / "total exactly 10" from external and assistive strings — settles Q3's direction; individual lines C1–C8 await the user's line-by-line review.
- R4: Leaving `/r/<code>` for `Menu`, `Back to menu`, or `New random board` calls `history.replaceState(null, '', '/')`; `Play this board` keeps `/r/<code>` because the URL still names the board being played — settles Q5 (a), no router or `popstate` handler.
- R5: Scope lock confirmed with the user — Menu, in-game board/HUD, end-of-game overlay, copy toast and bare-URL payload, How to play, and Settings are already curated and closed to further changes in this walk (their only in-scope neighbor is the invisible invalid-release live-region string). Remaining review covers shell/result metadata, OG card copy, the invalid-link state, `og:image:alt`, the invalid-release announcement, and the `::selection` tint.
- R6: Remaining copy approved line-by-line (R-A through R-E, built): shell description `Drag a box around apples that add up to 10. Can you clear them all?` + `og:image:alt`; result description `<score> < 170`: `I cleared <score> of 170 apples in <Mode>. Can you clear them all?`, `score = 170`: `I cleared all 170 apples in <Mode>! Can you do it too?`, plus result `og:image:alt`; generic OG card `Clear them all!` / `Drag a box around apples that add up to 10.`; result OG subline `Can you clear them all?` (or `Perfect! Can you do it too?` at 170/170); invalid-link message `This result link isn't valid.`; invalid-release live-region announcement `Doesn't add up to 10`.
- R7: Keep the #6 warm-yellow `::selection` tint `rgba(255, 200, 40, 0.45)` unchanged — settles Q7 (a).
- R8: End-of-game overlay `New game` and `Menu` also call `clearResultUrl()` (`src/app/main.ts` `finish()`), so leaving a `Play this board` game for a fresh random board or the menu clears `/r/<code>` to `/`; `Play again` on the shared board keeps `/r/<code>` — settles Q8 (a).
- R9: Harden the two server 500 responses (`api/result.ts`, `api/og.ts`) — `cache-control: no-store` on both; `api/result.ts` returns a minimal self-contained HTML 500 page (`noindex`, plain-voice retry message, link back to `/`) instead of bare text; `api/og.ts` keeps its JSON `{ error: 'Failed to render preview image' }` contract. First-run prompt (`New to Fruit Box?` / `How to play` / `Skip`) explicitly confirmed curated and locked.

**Open:**
- Q4 — OG card visual direction (generic card teaching the game vs decorative apple; result card hierarchy and `#96774f` muted-ink alignment; favicon; line-wrap widows on the OG card): deferred to the final step after the copy build

