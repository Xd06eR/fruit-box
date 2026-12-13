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

**Status:** 🟡 OPEN

**Context:** Three observations surfaced during earlier walks and were parked awaiting the user's call (none is scheduled work yet):
1. Menu `Use seed` stays lit on an empty input and silently does nothing (`src/app/main.ts:437-441`; `game.md §Seeds` rules "an empty input does nothing", so the question is whether the button should dim/disable like the HUD tools).
2. Pre-0079 ADR bodies use `, ` where two docs meet in canonical link lists (noted as 15 records in earlier audits); a repo-wide mechanical pass over frozen bodies needs owner approval.
3. Settings' fixed 172px showcase stage (ADR-0030) overflows a 320px window at 200% CSS zoom (160px local width).

**Open:** Q1 — the user decides whether any of the three parked items becomes scheduled work

## 10. Human-facing algorithm walkthrough and in-repo Lean proof

**Status:** 🟡 OPEN

**Context:** Split from ADR-0105's documentation deferral. Dial D1 (guaranteed full-clear pair-chain generator) is settled and built; the owner wants a shareable human-reading article similar in spirit to `weizixiao/fruit-box-game`'s `docs/ALGORITHM.md`, plus the Lean 4 proof inside the repo so readers can inspect it. Both files must be reviewed and curated by the owner in a dedicated next session before either is committed.

- R1 (staging at workspace root, naming, deferral): Both artifacts are written at the workspace root first — `E:\Projects\Fruit Box\board-generation.md` and `E:\Projects\Fruit Box\FruitBoxGenerator.lean` — outside `fruit-box/` so no bake or git add can accidentally include them. After owner review, curation, and web Lean compilation next session, move them to `fruit-box/docs/board-generation.md` (lowercase kebab-case matching `docs/design/` and `docs/adr/`; H1 `Guaranteed full-clear board generation`, with 2-3 Mermaid diagrams: generation pipeline flowchart, bridged-pair dependency DAG + grid example, design trade-off diagram, each paired with a plain-text caption) and `fruit-box/docs/lean/FruitBoxGenerator.lean`, then link from `README.md` and `docs/design/game.md §Board generation` and commit manually.
- R2 (Lean-to-live alignment): `FruitBoxGenerator.lean` originally proved the abstract forward partition theorem (`partition_growth_full_clear` over `SeqOK`/`StepOK`), `fillSum_spec`, complement/quad totality, and `pickMinRank_is_ready` over an abstract ranked graph, with a 59-step quad/pair strip `demoSteps` `#eval`. Section 5b (`pair_bbox_free_of_third_party`, `pickNearest_bbox_free`, `pair_chain_stepOK`) and an 85-step nearest-neighbor `d1Demo` `#eval` have since been drafted at the workspace root (uncompiled). Boundary: `d1Demo` anchors every step at `free[0]` with formulaic digits; it proves the nearest-neighbor fallback totality rule, NOT the randomized `u` draw, weighted partner pool, `tryMulti`/`NATURAL_SETS`, `pickComplement`, or the TypeScript gate. The owner compiles in web Lean next session; if compilation or the totality proof exposes a genuine math flaw, fix `boardGenerator.ts` and `boardGenerator.test.ts` in lockstep rather than weakening the proof with `sorry`.

**Open:** Q1 — next session: owner compiles workspace-root `FruitBoxGenerator.lean` in web Lean, reviews and curates it alongside workspace-root `board-generation.md` (qualify `board-generation.md:176`'s `~33%` opening-move figure as an indicative pre-build 12-box bounded-DFS sample rather than a general floor, state `board-generation.md:115`'s "every digit 1–9 appears on every board" as a population observation rather than a construction guarantee, and note in the article's Lean section that `d1Demo` covers only the deterministic `free[0]` + `pickNearest` fallback chain), then moves both into `fruit-box/docs/board-generation.md` and `fruit-box/docs/lean/FruitBoxGenerator.lean`, links from `README.md` and `docs/design/game.md §Board generation`, and commits manually.
