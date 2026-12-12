# 0099 — The generic OG card is a two-apple Picnic Crate key art

**Status:** accepted

**Context.** The generic OG card is the site's front door in chat unfurls. A dense 17x10 board read as a UI screenshot rather than an invitation, a lone digit-less apple did not show a number game, and hand-coded SVG perspective crates looked fake beside the game's flat 2D apple artwork.

**Decision.** The generic card leads with brand key art: the `Fruit Box` wordmark, `Clear them all!`, and the rule sentence beside a compact `-3°` wooden Picnic Crate holding two 236px hero apples (`3` and `7`) on a fine `14px` gingham weave, with no board or selection overlay. All three OG card states share the same Baloo 2 `Fruit Box` wordmark. Canonical spec: [sharing.md §OG preview image](../design/sharing.md#og-preview-image).

**Considered options.** A full 17x10 demo board with a sum-10 rubber band (rejected: dense and confusing to first-time viewers); a rubber band or selection overlay on the key art (rejected: gameplay UI clutter); crate-less centered emblem, poster, or sticker compositions (rejected: cluttered or lost the compact crate's picnic identity); a wider ~54px gap between the two apples (rejected: lost the Cozy Gap pair's visual connection); a single hero apple `7` (rejected: `3` and `7` hint at `3 + 7 = 10` without UI overlay and fill the horizontal crate evenly); 4–7 apple piles and upright rows or grids (rejected: cluttered or lifelessly listed); scaling the gingham weave to `0.186×` apple diameter like the Settings Showcase (rejected: the 236px apples need a fine weave to stay visually balanced); hand-coded perspective SVG crates (rejected: unreal and fake beside flat 2D apples).

**Consequences.** Result and perfect cards keep the 17x10 board redraw while sharing the generic card's wordmark; hero digits use a `3.5px` hard shadow plus soft halo rather than scaling the board's shadow proportionally.
