# Open questions

The live register of design questions still in flight. Rulings land here as they are made; entries leave at bake (visual design → `DESIGN.md`, system design → `docs/design/`, context → `docs/adr/`).

Entry statuses: 🟡 OPEN · 🟢 RULED · ⛔ BLOCKED. Per-ruling marker: ⚠️ PROVISIONAL — depends on #NN Q#.

## 4. Audio review

**Status:** 🟡 OPEN

**Context:** The user wants to review every sound in the game. Current inventory (all WebAudio oscillator blips, `src/app/sound.ts`): `playClick` (320→260Hz sine, 40ms, vol 0.05) on every button; `playClear` (520 + 40×count → 180Hz sine, 90ms, vol 0.12) on a clear, pitch rising with the wave's count; `playInvalid` (160→110Hz triangle, 70ms, vol 0.06) on an invalid drag — and, per ADR-0059, on share failure. WebAudio unlocks on first pointer interaction ([game.md §Sound](docs/design/game.md#sound)); no mute or volume control exists in Settings today.

**Open:** Q1 — the user reviews each sound's presence, tone, and volume event by event (start with `/grill-with-docs #4` when picked)

## 6. README intro copy alignment

**Status:** 🟡 OPEN

**Context:** `README.md:5` still describes the rule as `drag a rectangle around apples whose digits total exactly 10 to clear them`, while user-facing copy standardized on the plain menu voice in #5 R3/R6. Developer-facing only; the user explicitly deferred this to a separate session.

**Open:** Q1 — align the README intro sentence (`README.md:5`) with the plain-voice rule wording (e.g. `drag a box around apples that add up to 10 to clear them`), and while there check whether the sharing/OG summary (`README.md:7,42`) needs a light refresh for `og:image:alt` and the hardened 500 responses

## 7. Parked UI and ADR-hygiene observations

**Status:** 🟢 RULED

**Context:** Three parked observations were reviewed together. Fresh verification at HEAD:
1. Menu `Use seed` stays lit on an empty input and silently does nothing (`src/app/main.ts:430-444`). The `input` and `compositionend` handlers (`src/app/main.ts:453-460`) already sanitize via `normalizeSeedCode` to A–Z minus I/L/O and digits 2–9, capped at 6 chars. A successful commit shows seed chips on the mode cards, a `✕` clear button, and the click sound.
2. Canonical link lists join sections of one doc with `, ` and sections of different docs with `; `. Cross-doc `, ` joins occurred at 19 sites across 16 ADR files (`0029`, `0032`, `0034`, `0035`, `0051`, `0053`, `0067`, `0069`, `0071`, `0072`, `0078`, `0106`, `0107`, `0108`, `0109`, `0110`), plus 2 rows in `docs/adr/README.md` (`0029`, `0106`).
3. Settings' fixed 172px showcase stage (ADR-0030, `DESIGN.md §Settings`) overflows a 320px window at 200% CSS zoom.

- R1: Review all three items in one batch — owner call at Q1
- R2: Keep `Use seed` always lit (item 1, no code or doc change) — a successful latch already surfaces seed chips on the mode cards, the `✕` clear button, and the click sound, and the input already filters to valid seed characters; an empty input doing nothing follows `game.md §Seeds`. Rejected: Option 1A (dim on empty) and Option 1B (dim on empty or unchanged) — no extra signal needed on the menu, and 1B dims beside a valid latched code
- R3: Drop the Settings showcase 320px / 200%-zoom overflow (item 3, no visual or code change) — narrow window plus 200% App size is an unintended extreme configuration the project does not target; the fixed 172px stage in ADR-0030 stands. Rejected: fluid and narrow-tier stage adaptations (Options A/B/C). The same ruling drops the two out-of-scope defects seen only in that configuration (`Settings` title 2.6rem floor exceeding 122px, and Chrome `<fieldset>` text spill under CSS `zoom`); no follow-up entry opened
- R4: Approved Q3(a) — owner explicitly authorizes a mechanical frozen-body formatting pass replacing cross-doc `, ` with `; ` at all 19 joins across the 16 ADR files and the 2 rows in `docs/adr/README.md` (`0029`, `0106`), leaving same-doc `, ` lists and all decision text, Status fields, and Amendment paragraphs untouched (applied and byte-verified against HEAD across all 115 ADR/index files)

**Open:**
- Q1 — settled by R1 (all three reviewed together)
- Q2 — settled by R2 (item 1 keeps current behavior)
- Q3 — settled by R4 (item 2 mechanical pass approved)
- Q4 — settled by R3 (item 3 dropped as an unintended extreme case)
- Q5 — settled by R3 (same unsupported zoom configuration; not tracked)
