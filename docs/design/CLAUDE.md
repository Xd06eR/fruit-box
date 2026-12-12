# docs/design/ — system design docs

Settled, user-approved system design lives here. Determined-only: no open or provisional markers (opens belong to `OPEN-QUESTIONS.md`). A contract, constant, or enumeration has exactly one writable home across the doc set; every other doc that touches it links to that home instead of copying it. Design content lands only with explicit user approval; mechanical fixes (typos, dead links) edit directly. Visual design (color values, gradients, shadows, typography sizes and clamps, spacing, radii, component sizing, responsive and container-query layout tiers, artwork tuning, OG card composition, and presentation motion timings) lives only in [DESIGN.md](../../DESIGN.md) — never write it here. This folder holds system design only (screens, boot, routing, storage, game rules, state predicates, copy, accessible names, URL/HTTP/cache contracts, and renderer/coordinate-space mechanisms) and links to the owning `DESIGN.md` section for presentation. Keep existing section headings stable: frozen ADRs link to them by name, so a section that forwards visual specs to `DESIGN.md` keeps its heading and system contract rather than being deleted. Derived digests (summaries, overviews, reference cards) are not design docs: never baked, never written here. When the user asks for one, it lives outside this folder as an external convenience doc.

Index the folder's docs in this file as they land: a `| Doc | Scope |` table, one row per doc.

| Doc | Scope |
|-----|-------|
| [app.md](app.md) | Screens and boot, menu screen, settings store, settings screen, help screen |
| [game.md](game.md) | Game rules, modes, seeds, stuck handling, undo and hint, hint and reveal, end of game, board generation, sound, non-goals |
| [sharing.md](sharing.md) | Records, share payload codec, copy toast, site metadata, result route, OG preview renderer |
