# docs/design/ — canonical design docs

Settled, user-approved design lives here. Determined-only: no open or provisional markers (opens belong to `OPEN-QUESTIONS.md`). A contract, constant, or enumeration has exactly one writable home across the doc set; every other doc that touches it links to that home instead of copying it. Design content lands only with explicit user approval; mechanical fixes (typos, dead links) edit directly. Derived digests (summaries, overviews, reference cards) are not design docs: never baked, never written here. When the user asks for one, it lives outside this folder as an external convenience doc.

Index the folder's docs in this file as they land: a `| Doc | Scope |` table, one row per doc.

| Doc | Scope |
|-----|-------|
| [app.md](app.md) | Screens and boot, menu screen, settings store, settings screen, help screen |
| [game.md](game.md) | Game rules, modes, seeds, stuck handling, undo and hint, hint and reveal, end of game, board generation, non-goals |
| [sharing.md](sharing.md) | Records, share payload codec, copy toast, site metadata, result route, OG preview renderer |
