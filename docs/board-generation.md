# Guaranteed full-clear board generation

How Fruit Box generates 17×10 boards that always admit at least one full clear, keep a near-uniform 1–9 digit texture, and stall blind top-to-bottom sweeps, using bounded forward pair-chain construction with no unbounded retries.

## The problem: random boards are almost never full-clearable

A move clears an axis-aligned rectangle of apples when at least two live (uncleared) apples are enclosed and their digits sum to exactly **10**. Cleared cells become gaps: they count as 0 and never block later rectangles.

Because gaps never block, a set of live apples `G` can be cleared together **if and only if**:

1. `sum(G) = 10` with `|G| ≥ 2`, and
2. the **axis-aligned bounding box** `bbox(G)` (the smallest axis-aligned rectangle covering `G`) contains no other live apple.

A necessary condition for clearing all 170 apples is that the board's total digit sum is a multiple of 10. It is far from sufficient. Three uniform digits `[8, 8, 4]` already total 20, yet no subset sums to 10 (`8+8=16`, `8+4=12`, `8+8+4=20`). Geometry tightens the constraint further: on a fresh board with no gaps, every clearable set must be a **completely filled `h×w` rectangle**, because any extra live apple inside its bounding box blocks the clear. L-shapes, corner pairs, and gap-spanning sets only become possible after earlier clears open gaps.

Measuring 10,000 uniformly random 17×10 boards (digits 1–9) shows how rare full-clearable boards are:

| Metric (10,000 uniformly random boards) | Result |
|---|---|
| Total digit sum divisible by 10 | 977 / 10,000 (9.77%) |
| Full clears found by beam search (width 30) + exact endgame solver on all 977 | **0 / 977** (best run: 132 / 170) |
| Full clears under a blind top-to-bottom sweep | 0 / 10,000 (average 108.4 / 170 cleared) |
| Full clears under 5 random rollouts per board | 0 / 50,000 |

## Official generator baseline

Inspection of the official [Game Saien Fruit Box](https://en.gamesaien.com/game/fruit_box/) client (`fruit_box_a_006_o.js`, the `Cl_mm` MovieClip's `frame_1` timeline handler) and a 10-board browser sample identified a three-step generator:

1. Draw the first **169** apples independently and uniformly from `1..9`.
2. Set apple **#170** (bottom-right) to `10 − (sum of first 169 mod 10)`.
3. If that value is `10`, discard the board and re-roll so every cell stays in `1..9`.

All **10 / 10** sampled boards summed to a multiple of 10 (`800` to `910`), and all **10 / 10** bottom-right apples matched the formula. Across 1,700 apples, each digit appeared 175–199 times (expected 188.9), with an average of 53.8 opening valid boxes (valid rectangles hugged to their live apples) and 33.6 adjacent pairs. Yet **0 / 10** of those official boards could be fully cleared by search (best 122 / 170).

The official game achieves its scan texture through pure uniform randomness plus a one-cell sum correction, and accepts that most boards cannot be finished. This project instead requires **every** board to admit a full clear so that score reflects scanning speed and visual search skill, not draw luck.

## Rejected alternatives

| Approach | Why it fails |
|---|---|
| **Non-overlapping reverse tiling** (fill empty sum-10 rectangles one by one) | Every placed tile is already a valid opening clear, leaving excessive ready-made answers across the board. Overwriting earlier cells to create dependencies changes their sum away from 10 and silently breaks the witness. |
| **Hole-weighted group placement** (as in [`weizixiao/fruit-box-game`](https://github.com/weizixiao/fruit-box-game/blob/main/docs/ALGORITHM.md)) | Places ~72–82 pre-summed groups into empty rectangles weighted toward existing holes. Certifies a single forced clear order in which one early deviation prevents a full clear, leaves 62.6 opening adjacent pairs, and can throw after 40 failed attempts. |
| **Pre-summed polyomino scaffold** (tiling strips with dominoes, L/I-trominoes, and quads, then merging) | Every scaffold piece sums to 10, so 100% of cells sit inside 120–152 ready-made opening boxes. A strategy-free top-to-bottom bot full-cleared 50–85% of boards (average 167–169 / 170), failing the pacing requirement. |
| **Quad-heavy fault tolerance** | Floods the board with 1s and 2s. By the **digit-mean identity** below, many 4-cell groups pull the average digit far below the official 5.0. |
| **Extra 3–4 apple fallback sets over pair-chain growth** | Random play still achieved 0% full clears (only +5 apples cleared on average), while opening boxes rose from ~54 to ~60 and the digit mean dropped from 4.86 to 4.70. |

**Digit-mean identity.** Every cleared group sums to 10. If a full-clear witness partitions 170 cells into `m` groups, the board's digit mean is exactly:

```
board digit mean = (10 × m) / 170 = 10 / (average group size)
```

Uniform 1–9 digits have mean **5.0**, which requires an average witness group size near **2.0**, meaning mostly pairs. Quad-heavy boards (average size ~3.8) land near **2.6**, flooding the grid with low digits. Any generator that keeps the official texture must therefore build its hidden witness mostly out of 2-cell pairs.

## Design requirements

```mermaid
flowchart TD
    subgraph R["Pure uniform random"]
        direction TB
        R1["Mean 5.0, ~54 opening boxes<br/>Official-like scan texture"]
        R2["0 / 977 sum-divisible boards solved<br/>Almost never full-clearable"]
    end
    subgraph T["Pre-summed constructive tiling"]
        direction TB
        T1["Always admits a full-clear witness"]
        T2["120–152 opening boxes (trivial sweep)<br/>or single forced trail (early trap)"]
    end
    subgraph P["Pair-chain generator"]
        direction TB
        P1["Mean ~4.86, ~54 opening boxes"]
        P2["Certified full clear on every board<br/>Multi-path survival measured empirically"]
        P3["Blind top-to-bottom bot stalls at ~140 / 170"]
    end
```

*Figure 1: Three design points compared. Pure uniform random matches official scan texture but almost never solves; pre-summed tiling always has a witness but either plays trivially under a blind sweep or forces a single clear trail. The pair-chain generator combines official-like texture, a certified full clear on every board, and resistance to blind top-to-bottom sweeps.*

Three requirements pull against each other:

1. **Official digit texture:** a near-uniform 1–9 digit mix, mean near 5.0, no missing digits or extreme clumps.
2. **Guaranteed, multi-path full clear:** every board has a certified 170/170 clear order, and a substantial share of opening moves retain a full-clear continuation (measured empirically rather than guaranteed per board).
3. **Pure visual-search challenge:** opening valid boxes stay near the official ~54, and a blind top-to-bottom sweep stalls partway so the player must jump between regions and spot gap-spanning unlocks.

## The pair-chain generator

The generator constructs a full-clear witness **in forward clear order**, filling unassigned cells as it seals each group.

### 1. Forward partition growth

Cells start unassigned. Each step seals one group `G` of unassigned cells and fills their digits so `sum(G) = 10`, under one geometric rule:

> `bbox(G)` may contain already-sealed cells (which will already be gaps when `G` clears), but **no other unassigned cell**.

Because every sealed group satisfies this rule at the moment it is sealed, replaying the sealing order from start to finish is always a legal full-clear sequence. There is no separate solver and no stored `solution` field on the board.

### 2. Bridged pairs and why acyclicity matters

A **pair** is two cells assigned complementary digits `(a, 10 − a)`. If the two cells are adjacent, `bbox` is just those two cells, so the pair can clear immediately. If other unassigned cells sit between them, those cells must be sealed first, creating a dependency arrow `earlier group → later bridged pair`.

```mermaid
flowchart LR
    subgraph Grid["1×6 strip example (digit sum = 30)"]
        direction TB
        G0["1. Opening board: 3, 1, 9, 5, 5, 7<br/>bbox(3, 7) spans cols 0–5 with 4 live blockers"]
        G1["2. After clearing 1+9 and 5+5:<br/>3, ·, ·, ·, ·, 7 (middle cells are gaps)"]
        G2["3. Bridged clear:<br/>bbox(3, 7) holds only 3 and 7, sum = 10"]
        G0 --> G1 --> G2
    end
    subgraph Dag["Unlock dependencies (DAG)"]
        direction TB
        P1["Clear pair 1+9<br/>(cols 1–2)"]
        P2["Clear pair 5+5<br/>(cols 3–4)"]
        BR["Clear bridged pair 3+7<br/>(cols 0–5)"]
        P1 --> BR
        P2 --> BR
    end
```

*Figure 2: In `[3][1][9][5][5][7]`, `3+7` totals 10 but its bounding box encloses four live apples. Clearing `1+9` (cols 1–2) and `5+5` (cols 3–4) turns the middle into zero-valued gaps (`·`), unlocking `3+7` across cols 0–5. Dependencies always point from earlier clears to later unlocks, so the graph is acyclic.*

### 3. Planting pairs without clumping the histogram

For each pair, drawing `a` uniformly from `1..9` treats `a` and `10 − a` symmetrically, so an unweighted complementary draw preserves a uniform 1–9 marginal mix while introducing only the pair-sum correlation. Two heuristics then shape scanability and recovery:

- **Neighbor-dodging choice of `a`:** prefer values of `a` that minimize accidental orthogonal sum-10 edges between the placed pair digits and already-filled orthogonal neighbors outside the pair.
- **Local complement sharing:** with probability 0.6, scan the 7×7 neighborhood of `u` and `v` and apply a 0.6 score bonus to candidate values of `a` when `a` or `10 − a` already appears among sealed cells nearby (for example pairing another `3` with another `7`), favoring interchangeable local matches without forcing them.

Together with natural-weighted 3–8 apple sets and gate selection, these heuristics produce a **near-official** mix rather than exact uniform per-cell marginals. Neither construction nor the gate filters on the digit histogram: in a 3,000-board sample (510,000 cells), the mean was **4.86**, per-digit shares stayed within **10.2%–12.2%** (versus 11.11% for exact uniform), and every sampled board contained all nine digits 1–9 (an empirical population observation, not a per-board guarantee).

An **adjacent-pair budget** (once 20 adjacent pairs are planted, distance-1 partners are skipped whenever a distance-2-to-6 partner exists) and a **span cap** (Chebyshev distance ≤ 6) bound ready-made opening dominoes and avoid fragile long-span pairs that collapse when intermediate cells clear.

### 4. Natural-probability 3–8 apple sets

Across all digits `1..9`, there are **41 multisets** of size `k = 2..10` that sum to 10 (511 ordered tuples). For example, `1+2+3+4` has 24 distinct permutations while `1+1+1+7` has only 4, a 6:1 natural ratio.

The generator bounds opportunistic multi-apple placements to 14 cells per board (at most 4 groups of 3–8 cells); the mandatory final 3-cell seal can bring the total to at most 16 cells (5 groups). Planted sets of size 3–8 draw from the **34 multisets (492 ordered tuples)** in that size range, weighted by exact ordered-tuple count, then shuffle the digits onto the cells. Once at most 110 cells remain unassigned, it can also seal a 5–8 apple set from the unassigned cells inside a 2–4 by 2–3 window near `u`. All other natural sum-10 combinations still arise spontaneously across the remaining pair-sealed cells.

### 5. Deadlock-free totality (no retries, no throws)

At each step, let `free` be the unassigned cells:

- **`|free| = 2`:** seal the final complementary pair.
- **`|free| = 3`:** seal all three as one natural sum-10 triple (for example `1+2+7`). Sealing all three together prevents an odd-sized set from leaving a single orphan cell.
- **`|free| ≥ 4`:** pick `u ∈ free` uniformly at random and draw a partner `v ∈ free` within Chebyshev distance 6 whose bounding box holds no other unassigned cell, weighted by Chebyshev distance band: **2** for distance 1, **4** for distance 2–3, and **3** for distance 4–6 (subject to the adjacent-pair budget). If no partner qualifies for that `u`, fall back to `u = free[0]` (the top-left-most unassigned cell) and its **nearest unassigned cell `v` by `(Chebyshev, Manhattan)` distance**.

**Nearest-neighbor totality lemma.** For any cell `u`, let `v` minimize `(chebyshev(u, w), manhattan(u, w))` lexicographically over all other unassigned cells `w`. Then `bbox(u, v)` contains no third unassigned cell.

*Proof sketch.* Any `w ∈ bbox(u, v)` has row and column distances from `u` no greater than `v`'s, so `chebyshev(u, w) ≤ chebyshev(u, v)`. If the Chebyshev distances are equal and `w ≠ v`, at least one of `w`'s row or column distances must be strictly smaller; otherwise both equal distances force `w` to the same corner as `v` inside `bbox(u, v)`. A strictly smaller non-negative component makes `manhattan(u, w) < manhattan(u, v)`, contradicting the choice of `v`. ∎

A valid pair therefore always exists, construction never deadlocks, and `generateBoard` never retries an unbounded loop or throws.

### 6. The bounded texture and fault-tolerance gate

Construction alone guarantees a full clear, but does not by itself guarantee good pacing. `generateBoard(seed)` evaluates up to **2 deterministic sub-seed candidates** (`<seed>#0`, `<seed>#1`) and scores each with:

1. **3 allocation-free packed rollouts:** random playouts over raw valid rectangles (including gap-padded bounds) using 2D prefix sums (summed-area tables) in flat typed arrays and 32-bit packed corner cell indices (two 9-bit linear indices `r * 17 + c ∈ 0..169` per rectangle). Texture counts use deduplicated valid boxes: `open` counts all opening valid boxes, and `adj` counts opening `1×2` and `2×1` boxes.
2. **Opening texture band:** valid boxes in `[40, 70]` (centered near the official ~54) and opening adjacent pairs `≤ 44`.
3. **Blind top-to-bottom bot:** when the texture band holds, an allocation-free strategy-free sweep repeatedly clears the valid box with the smallest `(top-left cell index, area)` key. Any candidate this bot can full-clear receives a hard `−100,000` penalty (ranked strictly below any soft texture miss at `−1,000`), and candidates stalling above 132 / 170 take a `1.2 × (bot − 132)` penalty.

Each candidate's score is `0.4 × randSum + 20 × fulls − 0.8 × abs(open − 54) − 1.5 × max(0, adj − 38) − botPenalty`, where `randSum` is the total apples cleared across the 3 rollouts and `fulls` is the number of rollout full clears. A candidate that reaches at least one rollout full clear with 44–64 opening boxes, ≤ 38 adjacent pairs, and a bot stall at ≤ 132 / 170 is accepted immediately. Otherwise a second candidate is built from `<seed>#1` and the higher-scoring candidate wins (ties keep `<seed>#0`). Only the best board's 170 digits are returned; the witness is discarded.

```mermaid
flowchart TD
    S["seed string"] --> A0["Attempt 0:<br/>mulberry32(hashSeed(seed + '#0'))<br/>rollouts: mulberry32(hashSeed(seed + '#mc0'))"]
    A0 --> G["Forward pair-chain growth<br/>bbox-free rule + nearest-neighbor fallback"]
    G --> R["3 packed random rollouts (randSum, fulls)<br/>+ valid-box counts (open, adj)"]
    R --> T{"Texture band:<br/>40 ≤ open ≤ 70 and adj ≤ 44?"}
    T -->|no| P["botPenalty = 1,000<br/>(bot sweep skipped)"]
    T -->|yes| B["Blind top-to-bottom sweep (bot):<br/>100,000 if bot = 170,<br/>else 1.2 × max(0, bot − 132)"]
    P --> K["Candidate score =<br/>0.4 × randSum + 20 × fulls − 0.8 × abs(open − 54)<br/>− 1.5 × max(0, adj − 38) − botPenalty"]
    B --> K
    K --> O{"Early-accept: fulls ≥ 1,<br/>44 ≤ open ≤ 64, adj ≤ 38,<br/>and bot sweep ran with bot ≤ 132?"}
    O -->|yes| Out["Return 17×10 Board of digits 1–9<br/>(witness discarded)"]
    O -->|"no: run attempt 1<br/>(seed#1, rollouts seed#mc1)"| G1["Attempt 1: same construction<br/>and scoring pipeline"]
    G1 --> C["Keep higher-scoring candidate<br/>(ties keep attempt 0)"]
    C --> Out
```

*Figure 3: Generation runs synchronously on the main thread in a few milliseconds. Construction and scoring run on attempt 0; if its early-accept bands all hold, that board is returned immediately. Otherwise attempt 1 runs from `<seed>#1` (rollouts `<seed>#mc1`), and the higher-scoring candidate wins with ties kept at attempt 0. Bounded attempt and rollout counts keep one seed equal to one board across Classic, Blitz, Zen, New game, Play again, and Use seed.*

## Measured results and verification

Across 20 seeds in desktop Chrome:

| Metric | Pair-chain generator (20 seeds) | Official reference (10 live boards) |
|---|---|---|
| Witness replay to 170 / 170 | **20 / 20** | 0 / 10 solvable by beam search (width 30) + exact endgame solver |
| Mean digit (official uniform ≈ 5.0) | **4.86** | 4.99 |
| Opening valid boxes | **53.9** | 53.8 |
| Opening adjacent pairs | **32.5** | 33.6 |
| Blind top-to-bottom bot | **139.6 / 170 avg, 0 / 20 full clears** | 108.4 / 170 avg, 0 / 10 full clears |
| Opening moves that preserve a full clear | **~33%** in an indicative sample of 12 opening boxes per board under bounded DFS; a separate 5-seed bounded-search check ranged from 0/50 to 50/65 boxes (bounded search can report false negatives on narrow boards) | n/a (boards unsolvable) |
| Generation + gate time | **~8.7 ms warm Chrome** (max ~11.6 ms) | — |

The repo's test suite ([boardGenerator.test.ts](../src/features/game/boardGenerator.test.ts), plus cross-mode seed identity in [engine.test.ts](../src/features/game/engine.test.ts)) checks the public contract without access to any internal witness:

- 17×10 board of digits 1–9 with no gaps; deterministic per seed (`boardGenerator.test.ts`); identical boards across Classic, Zen, and Blitz (`engine.test.ts`).
- Total digit sum divisible by 10; reference seeds assert digit mean in `[4.6, 5.2]` and every digit 1–9 present.
- Opening valid boxes in `[36, 75]`, adjacent pairs in `[18, 48]`, and a blind top-to-bottom sweep stalling before 170 / 170.
- A bounded backtracking search over public valid boxes finds a full 170/170 clear on six pinned reference seeds covering pairs, 3–4 apple sets, 5/7/8-apple bridged windows, and long-span fallback (Chebyshev distance 8 on the returned attempt).
- Stratified across all nine 3×3 macro-zones, four reference seeds assert that every zone holds an opening box and that at least 4 of the 9 zone-representative opening moves on each multi-path reference seed still admit a full clear (guarding against single-trail regressions). Organic 5+ apple opening boxes also appear across the reference seeds.

## Formal verification in Lean 4

[FruitBoxGenerator.lean](./lean/FruitBoxGenerator.lean) (core-only Lean 4, no external packages and no `sorry`) formalizes the mathematical guarantees:

- **`certificate_sound`:** any clear sequence accepted by `playAll` that ends with zero live cells establishes `FullClearable` under the exact gap rules.
- **`partition_growth_full_clear` (+ `seqOK_cons`):** any forward partition sequence satisfying `SeqOK` (`StepOK` at every step: each rectangle encloses no later group's cells and sums to 10 over at least 2 group cells) is provably `FullClearable`.
- **`complement_pair`:** every digit `a ∈ 1..9` has a complement `10 − a ∈ 1..9` summing to 10.
- **`reachable_unassigned_ne_one`:** under the remainder guards (`RemStep`: each step seals at least 2 cells, leaves 0 or at least 2 unassigned cells, and seals all 3 together when 3 remain), the unassigned count can never reach 1.
- **Pair-chain nearest-neighbor totality (`pair_bbox_free_of_third_party`, `pickNearest_spec`, `pickNearest_bbox_free`):** the `(Chebyshev, Manhattan)`-nearest unassigned partner's bounding box encloses no third unassigned cell, so the fallback step never blocks on a rival inside its box.
- **`pair_chain_stepOK` and `nearest_pair_chain_stepOK`:** connect a bbox-free complementary pair (and specifically the `pickNearest` fallback pair) to the `StepOK` invariant on the 17-column board, proving that the fallback step always extends a valid full-clear certificate without deadlocking (`bboxRect_17_nodup` discharges bounding-box index duplicate-freeness internally).
- **Executable check (`pairChainDemoSteps`, `pairChainDemoBoard`):** `#eval` builds an 85-step nearest-neighbor pair chain over all 170 cells and replays it through `playAll` to an empty board (printing `true`, `85`, `true`, and `103` opening valid rectangles). All proofs check with only Lean 4's standard core axioms (`propext`, `Classical.choice`, `Quot.sound`).

**Scope boundary.** The proofs guarantee that a full-clear partition exists and that construction cannot deadlock. The executable demo exercises only the deterministic `free[0]` + `pickNearest` fallback chain with formulaic digits, not the randomized anchor and weighted partner pools, opportunistic multi-apple placement, complement-digit heuristics, candidate gate, or `generateBoard(seed)` outputs. The proofs do **not** claim that every arbitrary player move order preserves full-clearability (traps exist; Undo, Hint, and Reveal cover recovery), nor do they prove perceptual difficulty, which is measured empirically by rollouts, opening-box counts, and human playtesting.

## Related

- [boardGenerator.ts](../src/features/game/boardGenerator.ts): live TypeScript implementation of pair-chain construction and the candidate gate (`generateBoard`).
- [game.md §Board generation](design/game.md#board-generation): canonical system contract for board generation.
- [ADR-0105](adr/0105-guaranteed-full-clear-board-generation.md): decision record for guaranteed full-clear board generation.
