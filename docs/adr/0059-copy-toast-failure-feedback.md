# 0059 — The copy toast's failure feedback

**Status:** accepted

**Context.** Success and failure shared one wood pill; the only difference was the words, so a failure carried the same visual weight as a success and was easy to miss.

**Decision.** The failure pill is the warn fill; success stays the wood edge fill; cream text either way. Failure plays the invalid-move blip; success keeps the click blip. No new audio asset. Canonical spec: [sharing.md §Share payload](../design/sharing.md#share-payload); the warn color lives in [DESIGN.md §Color](../../DESIGN.md#color).

**Considered options.** A wood pill with a warn inset edge — rejected: too subtle; the fill reads as failure at a glance. Silence on failure — rejected: the sound is half the signal. A new failure sound — rejected: the invalid-move blip is already the game's "something went wrong" voice, and a second one would divide it.

**Consequences.** The failure feedback shares one blip with the invalid-drag path; a future sound redesign must serve both call sites.
