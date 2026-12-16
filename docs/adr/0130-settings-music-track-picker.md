# 0130 — Settings Music fieldset with plain-voice track radio trio

**Status:** accepted

**Context.** Shipping three BGM tracks needed a Settings picker that matched the existing Display and Motion controls and the game's plain menu voice, without crowding the icon-only Sound sliders.

**Decision.** Settings adds a `Music` fieldset ordered Display → Motion → Sound → Music → Zoom, reusing the Display/Motion `choiceRow` radio rows (bold title plus one concise hint line, whole row clickable, zero new CSS components): Sunny Picnic (`'picnic-dash'`, default; `Warm and sunny folk`), Orchard Hop (`'orchard-hop'`; `Bouncy and playful`), and Music Box Parade (`'music-box-parade'`; `Twinkling toy bells`). `bgmTrack` persists in `fruit-box.settings.v1` with tolerant fallback to `'picnic-dash'` for missing or unrecognized tokens. Selecting or re-selecting a row stores `bgmTrack` and requests a one-shot preview when Music is unmuted above `0%`; when Music is muted or at `0%`, no BGM preview is requested while the row's `selectRow` click still sounds on the Effects channel unless Effects is muted. Exact row and storage contracts live in [app.md §Settings screen](../design/app.md#settings-screen) and [app.md §Settings store](../design/app.md#settings-store); visual presentation lives in [DESIGN.md §Settings](../../DESIGN.md#settings).

**Considered options.** A `<select>` dropdown row inside the Sound fieldset (rejected: mixes content selection into the icon-only volume rows and hides the track hints). BPM or genre-jargon labels and long descriptive sentences (rejected: the user asked for real music names and concise 3–4 word theme hints). Keeping the working titles Orchard Picnic Dash, Orchard Rush Pop, and Sunny Orchard Rush (rejected: repeated Orchard and Rush words made the three rows hard to tell apart).

**Consequences.** Amends ADR-0119's four-fieldset order by inserting Music above Zoom. ADR-0030's showcase stage continues to preview Display and Motion only; Music rows preview audio only.
