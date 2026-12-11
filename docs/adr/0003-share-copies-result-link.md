# 0003 — Share copies a result link to the clipboard

**Status:** accepted

**Context.** Sharing must work with no backend and no account, so the payload travels inside the URL itself (bit-packed, base64url, fixed 144 chars). The share artifact is a link, not an image: a link carries the interactive result page and the OG preview card both.

**Decision.** The share button copies `https://<host>/r/<code>` to the clipboard, with a toast confirming the copy or reporting failure. Canonical spec: [sharing.md §Share payload](../design/sharing.md#share-payload).

**Considered options.** The Web Share API sheet (rejected: the OS share popup is unwanted on every device, desktop and phone alike); a hash route (`#/r/<code>`) (rejected: crawlers never see hash fragments, so per-result OG meta must be injected server-side at a real path); sharing an image (rejected: the earlier canvas download/clipboard-image flow was removed in favor of the link).

**Consequences.** Links are permanent — nothing is stored server-side, so nothing expires — but a link is only as reachable as the origin that issued it (localhost links resolve only on that machine). The clipboard is the single share channel, so clipboard failure is the only failure mode and surfaces as a toast.

**Amendment.** Prepending a challenge sentence above the shared URL was rejected because chat unfurls already render title, description, and preview image, and pasted prose pollutes plain-URL fields; copying `https://<host>/r/<code>` alone and the clipboard-failure toast stand. Current spec: [sharing.md §Share payload](../design/sharing.md#share-payload).
