# 0104 — Visual design specs live only in DESIGN.md

**Status:** accepted

**Context.** `CLAUDE.md` assigned visual design to `DESIGN.md` and system design to `docs/design/`, but `docs/design/CLAUDE.md` described its folder simply as settled design. Successive bakes wrote menu type clamps, latched-row tiers, end-overlay sizing, toast styling and timings, favicon stroke tuning, static 500 page styling, and the OG card's full visual composition into `app.md`, `game.md`, and `sharing.md`. That left `DESIGN.md` incomplete as the visual reference and split each surface's presentation from its system contract without a routing rule to stop the drift.

**Decision.** `DESIGN.md` is the single writable home for all visual design specs: colors, gradients, shadows, typography sizes and clamps, spacing, radii, component sizing, responsive and container-query layout tiers, artwork tuning, OG card composition, and presentation motion timings. `docs/design/` holds system design only — screens, boot, routing, storage, game rules, state predicates, copy, accessible names, URL/meta/HTTP/cache contracts, and renderer/coordinate-space mechanisms — and links to the owning `DESIGN.md` section for presentation. Existing `docs/design/` section headings stay in place so frozen ADR links keep resolving. Canonical spec: [DESIGN.md §Product Context](../../DESIGN.md#product-context).

**Considered options.** Leaving visual specs in `docs/design/` beside system contracts (rejected: kept `DESIGN.md` incomplete and let visual values drift into system docs); folding `docs/design/` wholesale into `DESIGN.md` (rejected: would mix storage schemas, routing, game rules, and renderer constraints into a visual system reference); rewriting earlier frozen ADR bodies to re-point moved links (rejected: values did not change, and keeping each `docs/design/` heading live with a pointer to `DESIGN.md` preserves every inbound link without process narration in frozen logs).

**Consequences.** Future bakes must place visual values in `DESIGN.md` and keep `docs/design/` on system contracts; a visual value found in `docs/design/` is relocated rather than copied.
