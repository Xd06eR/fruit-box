# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 2. Copy-toast visual and motion

**Status:** 🟢 RULED

**Context:** The user wants to grill the toast's visual and motion — the pill popup that confirms "Link copied to clipboard" (and "Share failed") after a share action. Raised mid-discussion of #1; grilled after #1 closes.

Baseline at grill start: `toast()` appends a wood pill at body level, fixed bottom-center; enter-only animation (120ms rise + fade); hard removal at 1600ms; success and failure share one visual; a rapid re-share overlaps the first toast in place.

- R1: The enter rises 16px and fades in over 180ms; the exit fades out with an 8px drop over 160ms, quieter than the enter, and the removal timer fires only after the exit completes.
- R2: The failure variant is the semantic warn `#d9481f` pill with cream text — the full-fill treatment, chosen over a wood pill with a warn edge.
- R3: The host stays body-level, exactly as now — the toast survives screen transitions and lives out its full dwell wherever the user has moved to.
- R4: The dwell is 3000ms before the exit begins.
- R5: A new toast replaces any live one — the previous toast is removed the moment a new share fires, so only one toast exists at a time.
- R6: Failure reuses the existing `playInvalid` blip; no new audio asset.

**Open:** —

## 3. Seed input alphabet

**Status:** 🟢 RULED

**Context:** The seed input caps at 6 chars; its alphabet was unruled — the engine hashes any string, so a Chinese seed played deterministically, but the 31-char alphabet exists to keep codes unambiguous and retypable (it skips 0/O and 1/I/L), and #1 ruled length, not alphabet.

- R1: The seed input accepts only the unambiguous alphabet (lowercase letters type but normalize to uppercase); length stays flexible at 1–6 chars.

- R2: The filter runs at entry — every input (typing and paste) is sanitized to the alphabet as it lands, so no invalid character ever exists in the field and there is no failure path; an emptied field keeps the existing no-op.

**Open:** —

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per #2 R6, on share failure.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event
