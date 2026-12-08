# 0061 — The menu seed input filters to the alphabet

**Status:** accepted

**Context.** The seed input filtered nothing: any character latched and the engine hashed it, so a Chinese seed played deterministically, but a code outside the alphabet cannot be retyped from a screenshot or read aloud, which is how a seed travels. The unambiguous alphabet exists to keep codes retypable; length flexibility is ruled (ADR-0055); the character set was not.

**Decision.** The menu input filters to the unambiguous alphabet at entry — every input, typing and paste, is sanitized as it lands; lowercase normalizes to uppercase; an IME composition is sanitized when it commits; the cap of 6 runs after the filter; and the sanitized value is what latches, so there is no failure path and an emptied field keeps the no-op. Canonical spec: [game.md §Seeds](../design/game.md#seeds).

**Considered options.** Accepting any string — rejected: a code outside the alphabet cannot be retyped from a screenshot or read aloud, which is the seed's purpose. Restricting at commit with an error message — rejected: it adds a failure path for no gain; filtering at entry means no invalid character ever needs rejecting.

**Consequences.** The engine still accepts any string; only the menu input is restricted. The commit path re-sanitizes, so an IME edge case cannot latch characters the field would have dropped.
