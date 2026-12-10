# 0032 — Hint and reveal speak rectangle: marching ants and solution outlines

**Status:** accepted

**Context.** Hint and reveal shared one visual language — per-apple drop-shadow glows differing only in hue (blue for hint, green for reveal): a color-only distinction with no connection to the game's rectangle vocabulary, and weak enough that the user called both bad.

**Decision.** Both marks become rectangle-level, echoing the game's core gesture. The hint is marching ants around the suggested rectangle — a 2px dashed outline with a light fill, marching on a 0.9s loop so motion draws the eye; under Reduced motion the dashes stand still. The reveal draws one static green outline per surviving solution rectangle. Both sit 2px inside their rectangle's boundary, so edge-adjacent marks keep a 4px gap and never touch. Hint and reveal are distinguished by shape and behavior — animated versus static, one rectangle versus the answer key — not by hue alone. Canonical spec: [DESIGN.md §Color](../../DESIGN.md#color), [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Keeping the hue-only glows (rejected: the distinction rides on color alone and the glow connects to nothing in the game's world); a frozen rubber-band ghost for the hint (rejected: it reads as an in-progress drag; kept as a candidate for future help imagery); corner brackets (rejected: a camera-focus metaphor foreign to the game); dimming the non-solution apples behind the reveal (rejected: the board stays undimmed); a quiet green band for the reveal (rejected: it drifts back toward band = drag).

**Consequences.** The per-cell glow filters and their CSS are gone; marks are positioned in percent so they track board resizes. The hint hue `#2b7fff` and reveal hue `#1e9e38` carry over from the glows to the outlines. The hint ants use square corners because a stretched SVG would distort rounded ones.

**Amendment.** The reveal draws one static outline per valid box of the board as it stands, each hugged to its apples, and outlines of boxes that share an apple cross one another (ADR-0078, ADR-0074). The clause that marks never touch holds for outlines that share no apple. The rectangle form of both marks, the ants' dash and loop, and both hues stand. Canonical spec: [game.md §Hint and Reveal](../design/game.md#hint-and-reveal), [DESIGN.md §Motion](../../DESIGN.md#motion).
