# 0006 — Share payload is bit-packed into a fixed 144-char code

**Status:** accepted

**Context.** The result link carries the whole game payload inside the URL itself (no backend, nothing stored server-side). A plain JSON encoding of `{mode, score, digits[170], cleared[170]}` runs to several hundred characters — unwieldy to paste into chat, and the URL is the only share artifact.

**Decision.** Bit-pack the payload: 2 bits mode, 8 bits score, 170 x 4 bits digits, 170 x 1 bit cleared = 860 bits, padded to 108 bytes, base64url-encoded into a fixed 144-char code. Canonical spec: [sharing.md §Share payload](../design/sharing.md#share-payload).

**Considered options.** Plain JSON + base64url (rejected: several hundred chars per link); a short ID backed by server-side storage (rejected: it reintroduces the backend the design rules out).

**Consequences.** The wire format is frozen by every link already shared, so a golden-vector test pins it and both ends validate at the boundary. Fixed-length codes make truncation detectable (a wrong-length code is rejected outright).
