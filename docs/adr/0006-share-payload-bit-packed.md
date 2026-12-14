# 0006 — Share payload is bit-packed into a base64url code

**Status:** accepted

**Context.** The result link carries the whole game payload inside the URL itself (no backend, nothing stored server-side). A plain JSON encoding of `{mode, score, digits[170], cleared[170]}` runs to several hundred characters — unwieldy to paste into chat, and the URL is the only share artifact.

**Decision.** Bit-pack the payload: 2 bits mode, 8 bits score, 170 x 4 bits digits, 170 x 1 bit cleared = 860 bits, padded to 108 bytes, base64url-encoded into a fixed 144-char code. Canonical spec: [sharing.md §Share payload](../design/sharing.md#share-payload).

**Considered options.** Plain JSON + base64url (rejected: several hundred chars per link); a short ID backed by server-side storage (rejected: it reintroduces the backend the design rules out).

**Consequences.** The wire format is frozen by every link already shared, so a golden-vector test pins it and both ends validate at the boundary. Fixed-length codes make truncation detectable (a wrong-length code is rejected outright).

**Amendment.** ADR-0112 keeps the 860-bit prefix and 108-byte (144-char) layout byte-identical and appends an optional 2-byte big-endian `timeTenths` trailer at bytes 108–109 on timed perfect shares, producing 110-byte codes encoded unpadded at 147 chars (148 with one trailing `=`). Decoding accepts 144, 147, and 148 chars and rejects other lengths: the fixed-length format now spans 144, 147, and 148 chars, while wrong-length rejection rejects codes outside those three lengths; the frozen prefix, golden vector, and zod boundary validation stand ([sharing.md §Share payload](../design/sharing.md#share-payload)).
