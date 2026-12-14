/-
  FruitBoxGenerator.lean
  Formal model and correctness proofs for Fruit Box guaranteed full-clear board generation.

  Self-contained: uses only Lean 4 core (no Mathlib / external packages).
  Paste into https://live.lean-lang.org/ or run with `lean FruitBoxGenerator.lean`.

  The generator builds a board by forward pair-chain growth. Each step seals a group
  of at least two unassigned cells whose digits sum to 10 and whose bounding box
  contains no other unassigned cell. Steps pair complementary digits `(a, 10 - a)`,
  and when no partner within the span cap has a clear bounding box, the fallback
  pairs the top-left-most unassigned cell with its `(Chebyshev, Manhattan)`-nearest
  unassigned cell. Sealing groups in this order makes the sealing order itself a
  legal full-clear sequence: cells of earlier groups inside a later rectangle have
  already become zero-valued gaps.

  What is proved here (kernel-checked with only Lean 4 core axioms
  (`propext`, `Classical.choice`, `Quot.sound`); no `sorry` or custom axioms):
  1. `FullClearable` and `certificate_sound`: full-clearability is defined as a
     `playAll` replay ending with every `univ` cell cleared (enclosed live cells
     sum to 10 with at least 2 live cells, and gaps count as 0 and never block);
     `certificate_sound` packages any replayed witness into `FullClearable`.
  2. `partition_growth_full_clear`: any forward partition sequence satisfying
     `SeqOK` (`StepOK` at every step: each rectangle encloses at least 2 cells of
     its own group, sums to 10, and encloses no cell of any later group) is
     `FullClearable`.
  3. `complement_pair`: every digit `a` in `1..9` has a complement `10 - a` in `1..9`.
  4. `reachable_unassigned_ne_one`: the remainder guards on multi-cell steps (each
     step leaves 0 or at least 2 cells, and 3 remaining cells seal together as one
     triple) ensure the unassigned count never reaches 1.
  5. `pair_bbox_free_of_third_party` and `pickNearest_bbox_free`: the unassigned
     partner minimizing `(Chebyshev, Manhattan)` distance from an anchor has a
     bounding box containing no third unassigned cell.
  6. `nearest_pair_chain_stepOK`: pairing an unassigned anchor with `pickNearest`
     and complementary digits `(a, 10 - a)` satisfies `StepOK` (with bounding-box
     index duplicate-freeness discharged by `bboxRect_17_nodup`), so the fallback
     step always extends a valid full-clear certificate without deadlocking.
     Section 5's `pairChainDemoSteps` and `pairChainDemoBoard` execute an 85-step
     nearest-neighbor pair chain over all 170 cells and replay it to an empty
     board via `#eval`.

  Scope boundaries:
  - Not every player move order preserves full-clearability; multiple viable routes
    and in-game recovery tools cover play.
  - Randomized anchor draws, weighted span-6 partner pools, digit-mix heuristics
    (neighbor-dodging, nearby complement sharing, and natural-frequency-weighted
    3-8 apple sets), and the candidate-selection gate choose among certified boards
    without changing the `StepOK` invariant proved here. `nearest_pair_chain_stepOK`
    proves the `pickNearest` fallback for any unassigned anchor; Section 5's `#eval`
    demo anchors at `free[0]` with formulaic digits rather than running the live
    `generateBoard(seed)` pipeline. Statistical digit texture and perceptual scan
    difficulty are empirical properties, not kernel-proved claims.
-/

namespace FruitBox

/-- Inclusive axis-aligned rectangle in logical board coordinates.
    Callers maintain `r1 ≤ r2` and `c1 ≤ c2`. -/
structure Rect where
  r1 : Nat
  c1 : Nat
  r2 : Nat
  c2 : Nat
  deriving Repr, BEq, DecidableEq

/-- Row-major board: index `r * cols + c` holds `some digit` (1..9) or `none` (cleared gap). -/
abbrev Board := Nat → Option Nat

def cellSum (b : Board) (i : Nat) : Nat :=
  (b i).getD 0

/-- Boolean list membership (local so proofs use only structural induction). -/
def memB (x : Nat) : List Nat → Bool
  | [] => false
  | y :: ys => (x == y) || memB x ys

theorem memB_nil (x : Nat) : memB x [] = false := rfl
theorem memB_cons (x y : Nat) (ys : List Nat) : memB x (y :: ys) = ((x == y) || memB x ys) := rfl

theorem memB_iff (x : Nat) (l : List Nat) : memB x l = true ↔ x ∈ l := by
  induction l with
  | nil =>
    constructor
    · intro h
      rw [memB_nil] at h
      exact Bool.noConfusion h
    · intro h
      cases h
  | cons y ys ih =>
    rw [memB_cons, Bool.or_eq_true, List.mem_cons]
    constructor
    · rintro (h | h)
      · exact Or.inl (beq_iff_eq.mp h)
      · exact Or.inr (ih.mp h)
    · rintro (h | h)
      · exact Or.inl (beq_iff_eq.mpr h)
      · exact Or.inr (ih.mpr h)

/-- Structural boolean filter. -/
def filterB (p : Nat → Bool) : List Nat → List Nat
  | [] => []
  | i :: is => if p i then i :: filterB p is else filterB p is

theorem filterB_nil (p : Nat → Bool) : filterB p [] = [] := rfl

theorem filterB_cons (p : Nat → Bool) (i : Nat) (is : List Nat) :
    filterB p (i :: is) = (if p i then i :: filterB p is else filterB p is) := rfl

/-- Indices enclosed by `r` (row-major). -/
def rectIndices (cols : Nat) (r : Rect) : List Nat :=
  (List.range (r.r2 - r.r1 + 1)).flatMap fun dr =>
    (List.range (r.c2 - r.c1 + 1)).map fun dc =>
      (r.r1 + dr) * cols + (r.c1 + dc)

def inRectB (cols : Nat) (r : Rect) (i : Nat) : Bool :=
  memB i (rectIndices cols r)

def natSum : List Nat → Nat
  | [] => 0
  | x :: xs => x + natSum xs

theorem natSum_nil : natSum [] = 0 := rfl

theorem natSum_cons (x : Nat) (xs : List Nat) : natSum (x :: xs) = x + natSum xs := rfl

def digitSum (b : Board) (l : List Nat) : Nat :=
  natSum (l.map (cellSum b))

theorem digitSum_nil (b : Board) : digitSum b [] = 0 := rfl

theorem digitSum_cons (b : Board) (i : Nat) (is : List Nat) :
    digitSum b (i :: is) = cellSum b i + digitSum b is := rfl

def liveList (b : Board) (l : List Nat) : List Nat :=
  filterB (fun i => (b i).isSome) l

theorem liveList_nil (b : Board) : liveList b [] = [] := rfl

theorem liveList_cons (b : Board) (i : Nat) (is : List Nat) :
    liveList b (i :: is) = (if (b i).isSome then i :: liveList b is else liveList b is) := rfl

def countLive (b : Board) (l : List Nat) : Nat :=
  (liveList b l).length

theorem countLive_nil (b : Board) : countLive b [] = 0 := rfl

theorem countLive_cons (b : Board) (i : Nat) (is : List Nat) :
    countLive b (i :: is) = (if (b i).isSome then 1 else 0) + countLive b is := by
  rw [countLive, liveList_cons]
  by_cases hb : (b i).isSome = true
  · rw [if_pos hb, if_pos hb, List.length_cons]
    exact Nat.add_comm _ _
  · rw [if_neg hb, if_neg hb, Nat.zero_add]
    rfl

def rectSum (b : Board) (cols : Nat) (r : Rect) : Nat :=
  digitSum b (rectIndices cols r)

def rectLive (b : Board) (cols : Nat) (r : Rect) : Nat :=
  countLive b (rectIndices cols r)

/-- Game rule: a clear encloses at least 2 live apples whose digits total exactly 10. -/
def isValidClear (b : Board) (cols : Nat) (r : Rect) : Bool :=
  decide (2 ≤ rectLive b cols r) && (rectSum b cols r == 10)

/-- Clearing sets every enclosed cell to a gap (`none`); gaps count as 0 and never block. -/
def applyClear (b : Board) (cols : Nat) (r : Rect) : Board :=
  fun i => if inRectB cols r i then none else b i

/-- Replay a sequence of clears; `none` if any step is not a legal sum-10 clear. -/
def playAll (b : Board) (cols : Nat) : List Rect → Option Board
  | [] => some b
  | r :: rs =>
    if isValidClear b cols r then
      playAll (applyClear b cols r) cols rs
    else
      none

def allCleared (b : Board) (univ : List Nat) : Bool :=
  univ.all fun i => (b i).isNone

def FullClearable (b : Board) (cols : Nat) (univ : List Nat) : Prop :=
  ∃ (steps : List Rect) (final : Board),
    playAll b cols steps = some final ∧ allCleared final univ = true

/- -------------------------------------------------------------------------
   1. Certificate soundness
   ------------------------------------------------------------------------- -/

theorem certificate_sound (b : Board) (cols : Nat) (univ : List Nat)
    (steps : List Rect) (final : Board)
    (hplay : playAll b cols steps = some final)
    (hclear : allCleared final univ = true) :
    FullClearable b cols univ :=
  ⟨steps, final, hplay, hclear⟩

/- -------------------------------------------------------------------------
   2. Forward partition-growth soundness
   ------------------------------------------------------------------------- -/

/-- Sum of `values i` over the cells of `l` selected by boolean predicate `p`. -/
def sumValues (values : Nat → Nat) (p : Nat → Bool) : List Nat → Nat
  | [] => 0
  | i :: is => (if p i then values i else 0) + sumValues values p is

theorem sumValues_nil (f : Nat → Nat) (p : Nat → Bool) : sumValues f p [] = 0 := rfl

theorem sumValues_cons (f : Nat → Nat) (p : Nat → Bool) (i : Nat) (is : List Nat) :
    sumValues f p (i :: is) = (if p i then f i else 0) + sumValues f p is := rfl

def countWhere (p : Nat → Bool) : List Nat → Nat
  | [] => 0
  | i :: is => (if p i then 1 else 0) + countWhere p is

theorem countWhere_nil (p : Nat → Bool) : countWhere p [] = 0 := rfl

theorem countWhere_cons (p : Nat → Bool) (i : Nat) (is : List Nat) :
    countWhere p (i :: is) = (if p i then 1 else 0) + countWhere p is := rfl

theorem countWhere_congr (p q : Nat → Bool) (l : List Nat)
    (h : ∀ i, memB i l = true → (p i = true ↔ q i = true)) :
    countWhere p l = countWhere q l := by
  induction l with
  | nil => rw [countWhere_nil, countWhere_nil]
  | cons i is ih =>
    have hi : p i = true ↔ q i = true := h i ((memB_iff i _).mpr List.mem_cons_self)
    have iht := ih (fun j hj => h j ((memB_iff j _).mpr (List.mem_cons_of_mem i ((memB_iff j is).mp hj))))
    rw [countWhere_cons, countWhere_cons]
    by_cases hp : p i = true
    · rw [if_pos hp, if_pos (hi.mp hp), iht]
    · have hq : q i = false := by
        cases hqi : q i with
        | false => rfl
        | true => exact absurd (hi.mpr hqi) hp
      rw [if_neg hp, if_neg (by rw [hq]; exact Bool.noConfusion), iht]

theorem countLive_eq_countWhere (b : Board) (l : List Nat) :
    countLive b l = countWhere (fun i => (b i).isSome) l := by
  induction l with
  | nil => rw [countLive_nil, countWhere_nil]
  | cons i is ih =>
    rw [countLive_cons, countWhere_cons, ih]

theorem digitSum_eq_sumValues (b : Board) (l : List Nat) :
    digitSum b l = sumValues (cellSum b) (fun i => (b i).isSome) l := by
  induction l with
  | nil => rw [digitSum_nil, sumValues_nil]
  | cons i is ih =>
    rw [digitSum_cons, sumValues_cons, ih]
    cases hb : b i <;> simp [cellSum, hb]

theorem sumValues_congr (f g : Nat → Nat) (p q : Nat → Bool) (l : List Nat)
    (hlive : ∀ i, memB i l = true → (p i = true ↔ q i = true))
    (hval : ∀ i, memB i l = true → p i = true → f i = g i) :
    sumValues f p l = sumValues g q l := by
  induction l with
  | nil => rw [sumValues_nil, sumValues_nil]
  | cons i is ih =>
    have himem : memB i (i :: is) = true := (memB_iff i _).mpr List.mem_cons_self
    have hi : p i = true ↔ q i = true := hlive i himem
    have iht := ih (fun j hj => hlive j ((memB_iff j _).mpr (List.mem_cons_of_mem i ((memB_iff j is).mp hj))))
      (fun j hj => hval j ((memB_iff j _).mpr (List.mem_cons_of_mem i ((memB_iff j is).mp hj))))
    rw [sumValues_cons, sumValues_cons]
    by_cases hp : p i = true
    · rw [if_pos hp, if_pos (hi.mp hp), hval i himem hp, iht]
    · have hq : q i = false := by
        cases hqi : q i with
        | false => rfl
        | true => exact absurd (hi.mpr hqi) hp
      rw [if_neg hp, if_neg (by rw [hq]; exact Bool.noConfusion), iht]

theorem sumValues_pred_congr (values : Nat → Nat) (p q : Nat → Bool) (l : List Nat)
    (h : ∀ i, memB i l = true → (p i = true ↔ q i = true)) :
    sumValues values p l = sumValues values q l :=
  sumValues_congr values values p q l h (fun _ _ _ => rfl)

theorem sumValues_eq_zero_of_not_mem (values : Nat → Nat) (g : Nat → Bool) (l : List Nat)
    (h : ∀ i, memB i l = true → g i = false) : sumValues values g l = 0 := by
  induction l with
  | nil => rw [sumValues_nil]
  | cons x xs ih =>
    have hx := h x ((memB_iff x _).mpr List.mem_cons_self)
    have hxs := ih (fun i hi => h i ((memB_iff i _).mpr (List.mem_cons_of_mem x ((memB_iff i xs).mp hi))))
    rw [sumValues_cons, hx, hxs]
    rfl

theorem sumValues_beq_single_of_nodup (values : Nat → Nat) (a : Nat) (l : List Nat)
    (hnodup : l.Nodup) (ha : memB a l = true) :
    sumValues values (fun j => j == a) l = values a := by
  induction l with
  | nil => rw [memB_nil] at ha; exact Bool.noConfusion ha
  | cons x xs ih =>
    have hnd := List.nodup_cons.mp hnodup
    rw [sumValues_cons]
    by_cases hxa : x = a
    · have hnot : ¬ memB a xs = true := by
        intro hmem
        have hin : a ∈ xs := (memB_iff a xs).mp hmem
        rw [← hxa] at hin
        exact hnd.1 hin
      have hzero : sumValues values (fun j => j == a) xs = 0 := by
        apply sumValues_eq_zero_of_not_mem
        intro i hi
        have hia : i ≠ a := by
          intro h
          rw [h] at hi
          exact hnot hi
        exact beq_eq_false_iff_ne.mpr hia
      rw [if_pos (beq_iff_eq.mpr hxa), hzero, Nat.add_zero]
      exact congrArg values hxa
    · have ha' : memB a xs = true := by
        rcases List.mem_cons.mp (memB_iff a _ |>.mp ha) with h | h
        · exact absurd h.symm hxa
        · exact (memB_iff a xs).mpr h
      rw [if_neg (fun h => hxa (beq_iff_eq.mp h)), Nat.zero_add, ih hnd.2 ha']

theorem sumValues_pair_of_nodup (values : Nat → Nat) (u v : Nat) (l : List Nat)
    (hnodup : l.Nodup) (hu : memB u l = true) (hv : memB v l = true) (hne : u ≠ v) :
    sumValues values (fun j => j == u || j == v) l = values u + values v := by
  induction l with
  | nil => rw [memB_nil] at hu; exact Bool.noConfusion hu
  | cons x xs ih =>
    have hnd := List.nodup_cons.mp hnodup
    have hmem_u : u ∈ x :: xs := (memB_iff u _).mp hu
    have hmem_v : v ∈ x :: xs := (memB_iff v _).mp hv
    rw [sumValues_cons]
    by_cases hxu : x = u
    · rw [hxu] at hnd ⊢
      have hvs : v ∈ xs := by
        rcases List.mem_cons.mp hmem_v with h | h
        · rw [hxu] at h
          exact absurd h.symm hne
        · exact h
      have hunot : ¬ memB u xs = true := by
        intro hmem
        exact hnd.1 ((memB_iff u xs).mp hmem)
      have hpred : sumValues values (fun j => j == u || j == v) xs =
          sumValues values (fun j => j == v) xs := by
        apply sumValues_pred_congr
        intro i hi
        rw [Bool.or_eq_true]
        constructor
        · rintro (h | h)
          · have hiu : i = u := beq_iff_eq.mp h
            rw [hiu] at hi
            exact absurd hi hunot
          · exact h
        · intro h
          exact Or.inr h
      have hsingle : sumValues values (fun j => j == v) xs = values v :=
        sumValues_beq_single_of_nodup values v xs hnd.2 ((memB_iff v xs).mpr hvs)
      rw [if_pos (by rw [Bool.or_eq_true]; exact Or.inl (beq_iff_eq.mpr rfl)), hpred, hsingle]
    · by_cases hxv : x = v
      · rw [hxv] at hnd ⊢
        have hus : u ∈ xs := by
          rcases List.mem_cons.mp hmem_u with h | h
          · rw [hxv] at h
            exact absurd h hne
          · exact h
        have hvnot : ¬ memB v xs = true := by
          intro hmem
          exact hnd.1 ((memB_iff v xs).mp hmem)
        have hpred : sumValues values (fun j => j == u || j == v) xs =
            sumValues values (fun j => j == u) xs := by
          apply sumValues_pred_congr
          intro i hi
          rw [Bool.or_eq_true]
          constructor
          · rintro (h | h)
            · exact h
            · have hiv : i = v := beq_iff_eq.mp h
              rw [hiv] at hi
              exact absurd hi hvnot
          · intro h
            exact Or.inl h
        have hsingle : sumValues values (fun j => j == u) xs = values u :=
          sumValues_beq_single_of_nodup values u xs hnd.2 ((memB_iff u xs).mpr hus)
        rw [if_pos (by rw [Bool.or_eq_true]; exact Or.inr (beq_iff_eq.mpr rfl)), hpred, hsingle]
        exact Nat.add_comm _ _
      · have hus : u ∈ xs := by
          rcases List.mem_cons.mp hmem_u with h | h
          · exact absurd h.symm hxu
          · exact h
        have hvs : v ∈ xs := by
          rcases List.mem_cons.mp hmem_v with h | h
          · exact absurd h.symm hxv
          · exact h
        have hif : (if (x == u || x == v) = true then values x else 0) = 0 := by
          rw [if_neg]
          rw [Bool.or_eq_true]
          rintro (h | h)
          · exact hxu (beq_iff_eq.mp h)
          · exact hxv (beq_iff_eq.mp h)
        rw [hif, ih hnd.2 ((memB_iff u xs).mpr hus) ((memB_iff v xs).mpr hvs), Nat.zero_add]

def groupsOf (steps : List ((Nat → Bool) × Rect)) : List (Nat → Bool) :=
  steps.map Prod.fst

def anyOf : List (Nat → Bool) → Nat → Bool
  | [] => fun _ => false
  | g :: gs => fun i => g i || anyOf gs i

theorem anyOf_cons (g : Nat → Bool) (gs : List (Nat → Bool)) (i : Nat) :
    anyOf (g :: gs) i = (g i || anyOf gs i) := rfl

/-- Invariant for one forward partition-growth step on board `b`:
    - every live digit equals `values i`;
    - live cells are exactly the union of remaining groups inside `univ`;
    - group `g` sits inside `univ` and inside its clear rectangle `R`;
    - `R` stays inside `univ` and encloses NO cell of any later group;
    - `g` has at least 2 cells inside `R`, summing to 10 under `values`.
    `StepOK` itself does not bound `values` to `1..9`; pair steps supply `1 ≤ a ≤ 9`
    via `complement_pair`, and multi-cell constructors must supply digit bounds. -/
def StepOK (cols : Nat) (univ : List Nat) (values : Nat → Nat)
    (b : Board) (g : Nat → Bool) (R : Rect) (rest : List ((Nat → Bool) × Rect)) : Prop :=
  (∀ i d, b i = some d → d = values i) ∧
  (∀ i, (b i).isSome = true ↔ (memB i univ = true ∧ anyOf (g :: groupsOf rest) i = true)) ∧
  (∀ i, g i = true → memB i univ = true) ∧
  (∀ i, g i = true → memB i (rectIndices cols R) = true) ∧
  (∀ i, memB i (rectIndices cols R) = true → memB i univ = true) ∧
  (∀ i, memB i (rectIndices cols R) = true → anyOf (groupsOf rest) i = false) ∧
  2 ≤ countWhere g (rectIndices cols R) ∧
  sumValues values g (rectIndices cols R) = 10

def SeqOK (cols : Nat) (univ : List Nat) (values : Nat → Nat) :
    Board → List ((Nat → Bool) × Rect) → Prop
  | b, [] => ∀ i, b i = none
  | b, (g, R) :: rest =>
    StepOK cols univ values b g R rest ∧
    SeqOK cols univ values (applyClear b cols R) rest

theorem step_isValid (cols : Nat) (univ : List Nat) (values : Nat → Nat)
    (b : Board) (g : Nat → Bool) (R : Rect) (rest : List ((Nat → Bool) × Rect))
    (h : StepOK cols univ values b g R rest) :
    isValidClear b cols R = true := by
  unfold StepOK at h
  obtain ⟨hval, hlive, _hinUniv, _hinRect, hrb, hnoLater, hcnt, hsum⟩ := h
  have hiff : ∀ i, memB i (rectIndices cols R) = true → ((b i).isSome = true ↔ g i = true) := by
    intro i hi
    have hu := hrb i hi
    have hn := hnoLater i hi
    rw [hlive i, anyOf_cons, hu, hn, Bool.or_false]
    exact ⟨And.right, fun hgi => ⟨Eq.refl true, hgi⟩⟩
  have hcount : rectLive b cols R = countWhere g (rectIndices cols R) := by
    rw [rectLive, countLive_eq_countWhere]
    exact countWhere_congr _ _ _ hiff
  have hsumEq : rectSum b cols R = 10 := by
    rw [rectSum, digitSum_eq_sumValues]
    have heq : sumValues (cellSum b) (fun i => (b i).isSome) (rectIndices cols R) =
        sumValues values g (rectIndices cols R) := by
      apply sumValues_congr
      · exact hiff
      · intro i _ hpi
        cases hb : b i with
        | none => rw [hb] at hpi; exact Bool.noConfusion hpi
        | some d =>
          have hd := hval i d hb
          rw [cellSum, hb, Option.getD_some, hd]
    rw [heq]
    exact hsum
  unfold isValidClear
  rw [hcount, hsumEq]
  exact Bool.and_eq_true_iff.mpr ⟨decide_eq_true hcnt, beq_self_eq_true 10⟩

theorem step_live_after (cols : Nat) (univ : List Nat) (values : Nat → Nat)
    (b : Board) (g : Nat → Bool) (R : Rect) (rest : List ((Nat → Bool) × Rect))
    (h : StepOK cols univ values b g R rest) :
    ∀ i, (applyClear b cols R i).isSome = true ↔
      (memB i univ = true ∧ anyOf (groupsOf rest) i = true) := by
  unfold StepOK at h
  obtain ⟨_, hlive, _, hinRect, _, hnoLater, _, _⟩ := h
  intro i
  by_cases hmem : inRectB cols R i = true
  · have hnotLater : anyOf (groupsOf rest) i = false :=
      hnoLater i hmem
    rw [applyClear, if_pos hmem]
    refine ⟨fun h => Bool.noConfusion h, ?_⟩
    intro h
    have hfalse : ¬ anyOf (groupsOf rest) i = true := by rw [hnotLater]; exact Bool.noConfusion
    exact absurd h.2 hfalse
  · have hgi : g i = false := by
      cases hg : g i with
      | false => rfl
      | true => exact (hmem (hinRect i hg)).elim
    rw [applyClear, if_neg hmem]
    have hiff := hlive i
    rw [anyOf_cons, hgi, Bool.false_or] at hiff
    exact hiff

theorem seqOK_playAll (cols : Nat) (univ : List Nat) (values : Nat → Nat) :
    ∀ (steps : List ((Nat → Bool) × Rect)) (b : Board),
    SeqOK cols univ values b steps →
    ∃ final, playAll b cols (steps.map Prod.snd) = some final ∧ ∀ i, final i = none := by
  intro steps
  induction steps with
  | nil =>
    intro b hb
    exact ⟨b, rfl, hb⟩
  | cons gr rest ih =>
    intro b hb
    obtain ⟨g, R⟩ := gr
    obtain ⟨hstep, hrest⟩ := hb
    have hvalid := step_isValid cols univ values b g R rest hstep
    obtain ⟨final, hplay, hclear⟩ := ih (applyClear b cols R) hrest
    refine ⟨final, ?_, hclear⟩
    simp [playAll, hvalid]
    exact hplay

/-- Main theorem: any board and step list satisfying the forward partition-growth
    invariant `SeqOK` is provably full-clearable. -/
theorem partition_growth_full_clear (cols : Nat) (univ : List Nat) (values : Nat → Nat)
    (steps : List ((Nat → Bool) × Rect)) (b₀ : Board)
    (hseq : SeqOK cols univ values b₀ steps) :
    FullClearable b₀ cols univ := by
  obtain ⟨final, hplay, hclear⟩ := seqOK_playAll cols univ values steps b₀ hseq
  refine ⟨steps.map Prod.snd, final, hplay, ?_⟩
  simp [allCleared, hclear]

/-- Convenience constructor for extending a valid sequence by one group. -/
theorem seqOK_cons (cols : Nat) (univ : List Nat) (values : Nat → Nat)
    (b : Board) (g : Nat → Bool) (R : Rect) (rest : List ((Nat → Bool) × Rect))
    (hstep : StepOK cols univ values b g R rest)
    (hrest : SeqOK cols univ values (applyClear b cols R) rest) :
    SeqOK cols univ values b ((g, R) :: rest) :=
  ⟨hstep, hrest⟩

/- -------------------------------------------------------------------------
   3. Complementary pairs and remainder totality
   ------------------------------------------------------------------------- -/

/-- Any digit `a` in `1..9` has a complement `10 - a` in `1..9` summing to 10. -/
theorem complement_pair (a : Nat) (h1 : 1 ≤ a) (h2 : a ≤ 9) :
    1 ≤ 10 - a ∧ 10 - a ≤ 9 ∧ a + (10 - a) = 10 := by
  omega

/-- One step of the pair-chain loop sealing `m` of `n` unassigned cells:
    at least 2 cells are sealed (`m ≥ 2`, and `m = n` at the `n = 2` remainder),
    3 remaining cells always seal together (`n = 3 → m = 3`), and multi-cell
    branches only fire when they leave 0 or at least 2 cells. -/
def RemStep (n m : Nat) : Prop :=
  2 ≤ m ∧ m ≤ n ∧ (n = 3 → m = 3) ∧ (n - m = 0 ∨ 2 ≤ n - m)

theorem remStep_no_one (n m : Nat) (h : RemStep n m) : n ≠ 1 ∧ n - m ≠ 1 := by
  unfold RemStep at h
  omega

/-- Starting from any unassigned count other than 1, no sequence of guarded steps
    (`seq (k + 1) = seq k - ms k`) can ever reach an unassigned count of 1. -/
theorem reachable_unassigned_ne_one (fuel : Nat) (seq ms : Nat → Nat)
    (h0 : seq 0 ≠ 1)
    (hstep : ∀ k, k < fuel → seq (k + 1) = seq k - ms k ∧ RemStep (seq k) (ms k)) :
    ∀ k, k ≤ fuel → seq k ≠ 1 := by
  intro k
  induction k with
  | zero =>
    intro _
    exact h0
  | succ k' _ =>
    intro hk
    have hlt : k' < fuel := by omega
    obtain ⟨heq, hrem⟩ := hstep k' hlt
    rw [heq]
    exact (remStep_no_one (seq k') (ms k') hrem).2

/- -------------------------------------------------------------------------
   4. Pair-chain nearest-neighbor totality
   ------------------------------------------------------------------------- -/

/-- Absolute difference on naturals: `natDist a b = |a - b|`. -/
def natDist (a b : Nat) : Nat := a - b + (b - a)

theorem natDist_comm (a b : Nat) : natDist a b = natDist b a := by
  unfold natDist
  omega

/-- Row and column of a row-major cell index on a board of width `cols`. -/
def rowOf (cols i : Nat) : Nat := i / cols

def colOf (cols i : Nat) : Nat := i % cols

def chebDist (cols u v : Nat) : Nat :=
  max (natDist (rowOf cols u) (rowOf cols v)) (natDist (colOf cols u) (colOf cols v))

def manhattanDist (cols u v : Nat) : Nat :=
  natDist (rowOf cols u) (rowOf cols v) + natDist (colOf cols u) (colOf cols v)

/-- Lexicographic (Chebyshev, Manhattan) strict order from anchor `u`: `w` is nearer than `v`. -/
def nearer (cols u v w : Nat) : Prop :=
  chebDist cols u w < chebDist cols u v ∨
    (chebDist cols u w = chebDist cols u v ∧ manhattanDist cols u w < manhattanDist cols u v)

instance (cols u v w : Nat) : Decidable (nearer cols u v w) := by
  unfold nearer
  infer_instance

/-- Cell `w` lies inside the inclusive axis-aligned bounding box of `u` and `v`. -/
def inBBox (cols u v w : Nat) : Prop :=
  min (rowOf cols u) (rowOf cols v) ≤ rowOf cols w ∧
    rowOf cols w ≤ max (rowOf cols u) (rowOf cols v) ∧
    min (colOf cols u) (colOf cols v) ≤ colOf cols w ∧
    colOf cols w ≤ max (colOf cols u) (colOf cols v)

theorem inBBox_self_left (cols u v : Nat) : inBBox cols u v u :=
  ⟨Nat.min_le_left _ _, Nat.le_max_left _ _, Nat.min_le_left _ _, Nat.le_max_left _ _⟩

theorem inBBox_self_right (cols u v : Nat) : inBBox cols u v v :=
  ⟨Nat.min_le_right _ _, Nat.le_max_right _ _, Nat.min_le_right _ _, Nat.le_max_right _ _⟩

theorem cell_eq_of_row_col (cols u v : Nat) (_hc : 0 < cols)
    (hr : rowOf cols u = rowOf cols v) (hcol : colOf cols u = colOf cols v) : u = v := by
  unfold rowOf at hr
  unfold colOf at hcol
  have hu := Nat.div_add_mod u cols
  have hv := Nat.div_add_mod v cols
  rw [hr, hcol] at hu
  exact hu.symm.trans hv

theorem natDist_le_of_mem_interval {a b x : Nat} (h1 : min a b ≤ x) (h2 : x ≤ max a b) :
    natDist x a ≤ natDist b a := by
  rcases Nat.le_total a b with h | h
  · rw [Nat.min_eq_left h] at h1
    rw [Nat.max_eq_right h] at h2
    unfold natDist
    omega
  · rw [Nat.min_eq_right h] at h1
    rw [Nat.max_eq_left h] at h2
    unfold natDist
    omega

theorem eq_right_of_natDist_eq_of_mem_interval {a b x : Nat}
    (h1 : min a b ≤ x) (h2 : x ≤ max a b)
    (hd : natDist x a = natDist b a) : x = b := by
  rcases Nat.le_total a b with h | h
  · rw [Nat.min_eq_left h] at h1
    rw [Nat.max_eq_right h] at h2
    unfold natDist at hd
    omega
  · rw [Nat.min_eq_right h] at h1
    rw [Nat.max_eq_left h] at h2
    unfold natDist at hd
    omega

theorem dist_row_le_of_inBBox (cols u v w : Nat) (h : inBBox cols u v w) :
    natDist (rowOf cols w) (rowOf cols u) ≤ natDist (rowOf cols v) (rowOf cols u) :=
  natDist_le_of_mem_interval h.1 h.2.1

theorem dist_col_le_of_inBBox (cols u v w : Nat) (h : inBBox cols u v w) :
    natDist (colOf cols w) (colOf cols u) ≤ natDist (colOf cols v) (colOf cols u) :=
  natDist_le_of_mem_interval h.2.2.1 h.2.2.2

/-- Any third cell `w` inside `bbox(u, v)` has Manhattan distance strictly smaller than `v`'s:
    if both coordinate distances tied `v`'s, `w` would sit on `v`'s exact corner. -/
theorem manhattan_lt_of_inBBox_of_ne (cols u v w : Nat) (hc : 0 < cols)
    (hbox : inBBox cols u v w) (hne : w ≠ v) :
    manhattanDist cols u w < manhattanDist cols u v := by
  have hdr := dist_row_le_of_inBBox cols u v w hbox
  have hdc := dist_col_le_of_inBBox cols u v w hbox
  unfold manhattanDist
  rw [natDist_comm (rowOf cols u) (rowOf cols w), natDist_comm (colOf cols u) (colOf cols w),
      natDist_comm (rowOf cols u) (rowOf cols v), natDist_comm (colOf cols u) (colOf cols v)]
  rcases Nat.lt_or_ge (natDist (rowOf cols w) (rowOf cols u) + natDist (colOf cols w) (colOf cols u))
    (natDist (rowOf cols v) (rowOf cols u) + natDist (colOf cols v) (colOf cols u)) with hlt | hge
  · exact hlt
  · have hr_eq : natDist (rowOf cols w) (rowOf cols u) = natDist (rowOf cols v) (rowOf cols u) := by
      omega
    have hc_eq : natDist (colOf cols w) (colOf cols u) = natDist (colOf cols v) (colOf cols u) := by
      omega
    have hrw : rowOf cols w = rowOf cols v :=
      eq_right_of_natDist_eq_of_mem_interval hbox.1 hbox.2.1 hr_eq
    have hcw : colOf cols w = colOf cols v :=
      eq_right_of_natDist_eq_of_mem_interval hbox.2.2.1 hbox.2.2.2 hc_eq
    exact absurd (cell_eq_of_row_col cols w v hc hrw hcw) hne

/-- Nearest-neighbor totality lemma: if `v` has no strictly nearer rival among unassigned
    cells, then `bbox(u, v)` contains no third unassigned cell `w ≠ v`. -/
theorem pair_bbox_free_of_third_party (cols u v w : Nat) (hc : 0 < cols)
    (hwv : w ≠ v) (hmin : ¬ nearer cols u v w) :
    ¬ inBBox cols u v w := by
  intro hbox
  have hdr := dist_row_le_of_inBBox cols u v w hbox
  have hdc := dist_col_le_of_inBBox cols u v w hbox
  have hle : chebDist cols u w ≤ chebDist cols u v := by
    unfold chebDist
    rw [natDist_comm (rowOf cols u) (rowOf cols w), natDist_comm (colOf cols u) (colOf cols w),
        natDist_comm (rowOf cols u) (rowOf cols v), natDist_comm (colOf cols u) (colOf cols v)]
    omega
  have hman : manhattanDist cols u w < manhattanDist cols u v :=
    manhattan_lt_of_inBBox_of_ne cols u v w hc hbox hwv
  rcases Nat.lt_or_ge (chebDist cols u w) (chebDist cols u v) with hlt | hge
  · exact hmin (Or.inl hlt)
  · have heq : chebDist cols u w = chebDist cols u v := Nat.le_antisymm hle hge
    exact hmin (Or.inr ⟨heq, hman⟩)

theorem not_nearer_self (cols u v : Nat) : ¬ nearer cols u v v := by
  intro h
  unfold nearer at h
  rcases h with h | ⟨_, h⟩
  · exact Nat.lt_irrefl _ h
  · exact Nat.lt_irrefl _ h

theorem nearer_trans (cols u a b c : Nat)
    (hab : nearer cols u a b) (hbc : nearer cols u b c) : nearer cols u a c := by
  unfold nearer at hab hbc ⊢
  rcases hab with hab | ⟨hab1, hab2⟩
  · rcases hbc with hbc | ⟨hbc1, _⟩
    · exact Or.inl (Nat.lt_trans hbc hab)
    · exact Or.inl (by rw [hbc1]; exact hab)
  · rcases hbc with hbc | ⟨hbc1, hbc2⟩
    · exact Or.inl (by rw [← hab1]; exact hbc)
    · exact Or.inr ⟨hbc1.trans hab1, Nat.lt_trans hbc2 hab2⟩

/-- Selects the unassigned cell minimizing `(Chebyshev, Manhattan)` distance from
    anchor `u`, skipping `u` itself; returns `none` when no other cell remains. -/
def pickNearest (cols u : Nat) : List Nat → Option Nat
  | [] => none
  | x :: xs =>
    if x = u then pickNearest cols u xs
    else
      match pickNearest cols u xs with
      | none => some x
      | some best => if nearer cols u best x then some x else some best

theorem pickNearest_none_all_eq (cols u : Nat) (l : List Nat) (p : Nat)
    (hnone : pickNearest cols u l = none) (hmem : p ∈ l) : p = u := by
  induction l with
  | nil => simp at hmem
  | cons x xs ih =>
    simp only [pickNearest] at hnone
    by_cases hx : x = u
    · rw [if_pos hx] at hnone
      rcases List.mem_cons.mp hmem with h | h
      · exact h.trans hx
      · exact ih hnone h
    · rw [if_neg hx] at hnone
      cases hrec : pickNearest cols u xs with
      | none =>
        simp only [hrec] at hnone
        simp at hnone
      | some best =>
        simp only [hrec] at hnone
        by_cases hn : nearer cols u best x <;>
          simp [hn] at hnone

theorem pickNearest_spec (cols u : Nat) (l : List Nat) (v : Nat)
    (hpick : pickNearest cols u l = some v) :
    v ∈ l ∧ v ≠ u ∧ ∀ w ∈ l, w ≠ u → ¬ nearer cols u v w := by
  induction l generalizing v with
  | nil => simp [pickNearest] at hpick
  | cons x xs ih =>
    simp only [pickNearest] at hpick
    by_cases hx : x = u
    · rw [if_pos hx] at hpick
      obtain ⟨hmem, hne, hmin⟩ := ih v hpick
      refine ⟨List.mem_cons_of_mem x hmem, hne, ?_⟩
      intro w hw hwu
      rcases List.mem_cons.mp hw with h | h
      · exact absurd (h.trans hx) hwu
      · exact hmin w h hwu
    · rw [if_neg hx] at hpick
      cases hrec : pickNearest cols u xs with
      | none =>
        simp only [hrec] at hpick
        simp at hpick
        subst hpick
        refine ⟨List.mem_cons_self, hx, ?_⟩
        intro w hw hwu
        rcases List.mem_cons.mp hw with h | h
        · rw [h]
          exact not_nearer_self cols u x
        · exact absurd (pickNearest_none_all_eq cols u xs w hrec h) hwu
      | some best =>
        simp only [hrec] at hpick
        obtain ⟨hbmem, hbne, hbmin⟩ := ih best hrec
        by_cases hn : nearer cols u best x
        · rw [if_pos hn] at hpick
          simp at hpick
          subst hpick
          refine ⟨List.mem_cons_self, hx, ?_⟩
          intro w hw hwu
          rcases List.mem_cons.mp hw with h | h
          · rw [h]
            exact not_nearer_self cols u x
          · intro hwx
            exact hbmin w h hwu (nearer_trans cols u best x w hn hwx)
        · rw [if_neg hn] at hpick
          simp at hpick
          subst hpick
          refine ⟨List.mem_cons_of_mem x hbmem, hbne, ?_⟩
          intro w hw hwu
          rcases List.mem_cons.mp hw with h | h
          · subst h
            exact hn
          · exact hbmin w h hwu

/-- End-to-end fallback contract: whenever at least two unassigned cells remain,
    `pickNearest` returns an unassigned partner `v ≠ u` such that every other
    unassigned cell lies outside `bbox(u, v)`. -/
theorem pickNearest_bbox_free (cols u v : Nat) (l : List Nat) (hc : 0 < cols)
    (hpick : pickNearest cols u l = some v) :
    v ∈ l ∧ v ≠ u ∧ ∀ w ∈ l, w ≠ u → w ≠ v → ¬ inBBox cols u v w := by
  obtain ⟨hmem, hne, hmin⟩ := pickNearest_spec cols u l v hpick
  refine ⟨hmem, hne, ?_⟩
  intro w hwl hwu hwv
  exact pair_bbox_free_of_third_party cols u v w hc hwv (hmin w hwl hwu)

/-- Bounding box rectangle of two cells on a `cols`-wide board. -/
def bboxRect (cols u v : Nat) : Rect :=
  { r1 := min (rowOf cols u) (rowOf cols v),
    c1 := min (colOf cols u) (colOf cols v),
    r2 := max (rowOf cols u) (rowOf cols v),
    c2 := max (colOf cols u) (colOf cols v) }

/-- On the 17-column game board, membership in `bboxRect`'s index list is exactly `inBBox`. -/
theorem mem_bboxRect_17 (u v w : Nat) :
    memB w (rectIndices 17 (bboxRect 17 u v)) = true ↔ inBBox 17 u v w := by
  rw [memB_iff]
  unfold rectIndices bboxRect inBBox rowOf colOf
  simp only [List.mem_flatMap, List.mem_range, List.mem_map]
  rcases Nat.le_total (u / 17) (v / 17) with hr | hr <;>
    rcases Nat.le_total (u % 17) (v % 17) with hc | hc
  · rw [Nat.min_eq_left hr, Nat.max_eq_right hr, Nat.min_eq_left hc, Nat.max_eq_right hc]
    constructor
    · rintro ⟨dr, hdr, dc, hdc, heq⟩
      rw [← heq]
      omega
    · rintro ⟨h1, h2, h3, h4⟩
      exact ⟨w / 17 - u / 17, by omega, w % 17 - u % 17, by omega, by omega⟩
  · rw [Nat.min_eq_left hr, Nat.max_eq_right hr, Nat.min_eq_right hc, Nat.max_eq_left hc]
    constructor
    · rintro ⟨dr, hdr, dc, hdc, heq⟩
      rw [← heq]
      omega
    · rintro ⟨h1, h2, h3, h4⟩
      exact ⟨w / 17 - u / 17, by omega, w % 17 - v % 17, by omega, by omega⟩
  · rw [Nat.min_eq_right hr, Nat.max_eq_left hr, Nat.min_eq_left hc, Nat.max_eq_right hc]
    constructor
    · rintro ⟨dr, hdr, dc, hdc, heq⟩
      rw [← heq]
      omega
    · rintro ⟨h1, h2, h3, h4⟩
      exact ⟨w / 17 - v / 17, by omega, w % 17 - u % 17, by omega, by omega⟩
  · rw [Nat.min_eq_right hr, Nat.max_eq_left hr, Nat.min_eq_right hc, Nat.max_eq_left hc]
    constructor
    · rintro ⟨dr, hdr, dc, hdc, heq⟩
      rw [← heq]
      omega
    · rintro ⟨h1, h2, h3, h4⟩
      exact ⟨w / 17 - v / 17, by omega, w % 17 - v % 17, by omega, by omega⟩

/-- On the 17-column grid, `bboxRect`'s index list has no duplicates for any `u v`:
    each row segment has length `c2 - c1 + 1 ≤ 17`, so row segments sit in disjoint
    17-cell strides and are injective within each row. -/
theorem bboxRect_17_nodup (u v : Nat) : (rectIndices 17 (bboxRect 17 u v)).Nodup := by
  have hc : max (u % 17) (v % 17) - min (u % 17) (v % 17) + 1 ≤ 17 := by
    have h1 := Nat.mod_lt u (by decide : 0 < 17)
    have h2 := Nat.mod_lt v (by decide : 0 < 17)
    omega
  unfold rectIndices bboxRect rowOf colOf
  rw [List.Nodup, List.pairwise_flatMap]
  constructor
  · intro dr _
    rw [List.pairwise_map]
    exact List.pairwise_lt_range.imp (fun hlt => by omega)
  · exact List.pairwise_lt_range.imp (fun hlt => by
      intro x hx y hy
      simp only [List.mem_map, List.mem_range] at hx hy
      obtain ⟨dcx, hdcx, rfl⟩ := hx
      obtain ⟨dcy, hdcy, rfl⟩ := hy
      omega)

theorem one_le_countWhere_of_mem {g : Nat → Bool} {l : List Nat} {v : Nat}
    (hv : memB v l = true) (hg : g v = true) : 1 ≤ countWhere g l := by
  induction l with
  | nil => rw [memB_nil] at hv; exact Bool.noConfusion hv
  | cons x xs ih =>
    rw [countWhere_cons]
    rcases List.mem_cons.mp (memB_iff v _ |>.mp hv) with hxy | h
    · rw [hxy] at hg
      rw [if_pos hg]
      exact Nat.le_add_right 1 _
    · have h1 := ih ((memB_iff v xs).mpr h)
      omega

theorem two_le_countWhere_of_mem {g : Nat → Bool} {l : List Nat} {u v : Nat}
    (hu : memB u l = true) (hv : memB v l = true) (hne : u ≠ v)
    (hgu : g u = true) (hgv : g v = true) : 2 ≤ countWhere g l := by
  induction l with
  | nil => rw [memB_nil] at hu; exact Bool.noConfusion hu
  | cons x xs ih =>
    rw [countWhere_cons]
    have hmem_u : u ∈ x :: xs := (memB_iff u _).mp hu
    have hmem_v : v ∈ x :: xs := (memB_iff v _).mp hv
    by_cases hxu : x = u
    · have hgx : g x = true := by rw [hxu]; exact hgu
      have hvs : v ∈ xs := by
        rcases List.mem_cons.mp hmem_v with h | h
        · rw [hxu] at h
          exact absurd h.symm hne
        · exact h
      have h1 := one_le_countWhere_of_mem ((memB_iff v xs).mpr hvs) hgv
      rw [if_pos hgx]
      omega
    by_cases hxv : x = v
    · have hgx : g x = true := by rw [hxv]; exact hgv
      have hus : u ∈ xs := by
        rcases List.mem_cons.mp hmem_u with h | h
        · rw [hxv] at h
          exact absurd h hne
        · exact h
      have h1 := one_le_countWhere_of_mem ((memB_iff u xs).mpr hus) hgu
      rw [if_pos hgx]
      omega
    have hus : u ∈ xs := by
      rcases List.mem_cons.mp hmem_u with h | h
      · exact absurd h.symm hxu
      · exact h
    have hvs : v ∈ xs := by
      rcases List.mem_cons.mp hmem_v with h | h
      · exact absurd h.symm hxv
      · exact h
    have h2 := ih ((memB_iff u xs).mpr hus) ((memB_iff v xs).mpr hvs)
    omega

/-- A forward pair step on the 17-column board satisfies `StepOK`.
    `free` lists the still-unassigned cells, partitioned into the pair `(u, v)` and
    the later groups `rest`; every cell of `bbox(u, v)` belongs to the board
    universe `univ`, and no cell of `bbox(u, v)` outside `{u, v}` is still in `free`
    (`hbbox`, supplied by either the span-capped primary filter or `pickNearest`). -/
theorem pair_chain_stepOK (univ free : List Nat) (values : Nat → Nat) (b : Board) (u v : Nat)
    (rest : List ((Nat → Bool) × Rect))
    (hne : u ≠ v)
    (hu : memB u free = true) (hv : memB v free = true)
    (hfree_sub : ∀ w, memB w free = true → memB w univ = true)
    (hR : ∀ w, memB w (rectIndices 17 (bboxRect 17 u v)) = true → memB w univ = true)
    (hgroups : ∀ w, memB w free = true ↔ (w = u ∨ w = v ∨ anyOf (groupsOf rest) w = true))
    (hdisj : ∀ w, anyOf (groupsOf rest) w = true → w ≠ u ∧ w ≠ v)
    (hb_live : ∀ w, memB w free = true → b w = some (values w))
    (hb_gaps : ∀ w, memB w free = false → b w = none)
    (hbbox : ∀ w, memB w (rectIndices 17 (bboxRect 17 u v)) = true → w ≠ u → w ≠ v → memB w free = false)
    (hsum : sumValues values (fun j => j == u || j == v) (rectIndices 17 (bboxRect 17 u v)) = 10) :
    StepOK 17 univ values b (fun j => j == u || j == v) (bboxRect 17 u v) rest := by
  have hval : ∀ i d, b i = some d → d = values i := by
    intro i d hd
    cases hmem : memB i free with
    | true =>
      rw [hb_live i hmem] at hd
      exact (Option.some.inj hd).symm
    | false =>
      rw [hb_gaps i hmem] at hd
      contradiction
  have hlive : ∀ i, (b i).isSome = true ↔
      (memB i univ = true ∧ anyOf ((fun j => j == u || j == v) :: groupsOf rest) i = true) := by
    intro i
    constructor
    · intro hbi
      have hfi : memB i free = true := by
        cases hmem : memB i free with
        | true => rfl
        | false =>
          rw [hb_gaps i hmem] at hbi
          contradiction
      refine ⟨hfree_sub i hfi, ?_⟩
      rw [anyOf_cons, Bool.or_eq_true]
      rcases (hgroups i).mp hfi with h | h | h
      · subst h
        exact Or.inl (by simp)
      · subst h
        exact Or.inl (by simp)
      · exact Or.inr h
    · intro hconj
      obtain ⟨_huniv, hany⟩ := hconj
      have hfi : memB i free = true := by
        apply (hgroups i).mpr
        rw [anyOf_cons, Bool.or_eq_true] at hany
        rcases hany with h | h
        · rcases (by simpa using h : i = u ∨ i = v) with h | h
          · exact Or.inl h
          · exact Or.inr (Or.inl h)
        · exact Or.inr (Or.inr h)
      simp [hb_live i hfi]
  refine ⟨hval, hlive, ?_, ?_, hR, ?_, ?_, hsum⟩
  · intro i hi
    rcases (by simpa using hi : i = u ∨ i = v) with h | h
    · rw [h]; exact hfree_sub u hu
    · rw [h]; exact hfree_sub v hv
  · intro i hi
    rcases (by simpa using hi : i = u ∨ i = v) with h | h
    · rw [h]; exact (mem_bboxRect_17 u v u).mpr (inBBox_self_left 17 u v)
    · rw [h]; exact (mem_bboxRect_17 u v v).mpr (inBBox_self_right 17 u v)
  · intro w hwR
    cases hrest : anyOf (groupsOf rest) w with
    | false => rfl
    | true =>
      have hwu := (hdisj w hrest).1
      have hwv := (hdisj w hrest).2
      have hwfree : memB w free = true := (hgroups w).mpr (Or.inr (Or.inr hrest))
      have hnot : memB w free = false := hbbox w hwR hwu hwv
      rw [hwfree] at hnot
      contradiction
  · have huR : memB u (rectIndices 17 (bboxRect 17 u v)) = true :=
      (mem_bboxRect_17 u v u).mpr (inBBox_self_left 17 u v)
    have hvR : memB v (rectIndices 17 (bboxRect 17 u v)) = true :=
      (mem_bboxRect_17 u v v).mpr (inBBox_self_right 17 u v)
    exact two_le_countWhere_of_mem huR hvR hne
      (by rw [Bool.or_eq_true]; exact Or.inl (beq_iff_eq.mpr rfl))
      (by rw [Bool.or_eq_true]; exact Or.inr (beq_iff_eq.mpr rfl))

/-- The nearest-neighbor fallback step satisfies `StepOK`: pairing an unassigned
    anchor `u` with `pickNearest 17 u free` and complementary digits `(a, 10 - a)`
    places every other unassigned cell outside `bbox(u, v)`, so the fallback step
    always extends the full-clear certificate. Bounding-box index duplicate-freeness
    is discharged internally by `bboxRect_17_nodup`. -/
theorem nearest_pair_chain_stepOK (univ free : List Nat) (values : Nat → Nat) (b : Board) (u v : Nat)
    (rest : List ((Nat → Bool) × Rect))
    (hu : memB u free = true)
    (hpick : pickNearest 17 u free = some v)
    (hfree_sub : ∀ w, memB w free = true → memB w univ = true)
    (hR : ∀ w, memB w (rectIndices 17 (bboxRect 17 u v)) = true → memB w univ = true)
    (hgroups : ∀ w, memB w free = true ↔ (w = u ∨ w = v ∨ anyOf (groupsOf rest) w = true))
    (hdisj : ∀ w, anyOf (groupsOf rest) w = true → w ≠ u ∧ w ≠ v)
    (hb_live : ∀ w, memB w free = true → b w = some (values w))
    (hb_gaps : ∀ w, memB w free = false → b w = none)
    (a : Nat) (ha1 : 1 ≤ a) (ha2 : a ≤ 9)
    (hval_u : values u = a) (hval_v : values v = 10 - a) :
    StepOK 17 univ values b (fun j => j == u || j == v) (bboxRect 17 u v) rest := by
  obtain ⟨hv_mem, hvu, hmin⟩ := pickNearest_spec 17 u free v hpick
  have hne : u ≠ v := Ne.symm hvu
  have hv : memB v free = true := (memB_iff v free).mpr hv_mem
  refine pair_chain_stepOK univ free values b u v rest hne hu hv hfree_sub hR hgroups hdisj
    hb_live hb_gaps ?_ ?_
  · intro w hwR hwu hwv
    rw [mem_bboxRect_17] at hwR
    cases hmem : memB w free with
    | true => exact absurd hwR (pair_bbox_free_of_third_party 17 u v w (by decide)
        hwv (hmin w ((memB_iff w free).mp hmem) hwu))
    | false => rfl
  · have huv : values u + values v = 10 := by
      rw [hval_u, hval_v]
      exact (complement_pair a ha1 ha2).2.2
    rw [sumValues_pair_of_nodup values u v _ (bboxRect_17_nodup u v)
      ((mem_bboxRect_17 u v u).mpr (inBBox_self_left 17 u v))
      ((mem_bboxRect_17 u v v).mpr (inBBox_self_right 17 u v)) hne]
    exact huv

/- -------------------------------------------------------------------------
   5. Executable 170-cell pair-chain check
   ------------------------------------------------------------------------- -/

/-- Executable pair-chain builder exercising the fallback rule at every step:
    takes the first unassigned cell `u` and seals it with `pickNearest 17 u free`,
    filling complementary digits `(a, 10 - a)`. 85 pair steps cover all 170 cells. -/
def buildPairChainDemo (fuel : Nat) (used : Nat → Bool) (step : Nat) :
    List Rect × (Nat → Nat) :=
  match fuel with
  | 0 => ([], fun _ => 1)
  | fuel' + 1 =>
    let free := (List.range 170).filter (fun i => !used i)
    match free with
    | [] => ([], fun _ => 1)
    | u :: _ =>
      match pickNearest 17 u free with
      | none => ([], fun _ => 1)
      | some v =>
        let a := 1 + (step * 5) % 9
        let R := bboxRect 17 u v
        let used' := fun i => used i || i == u || i == v
        match buildPairChainDemo fuel' used' (step + 1) with
        | (rest, valsRest) =>
          (R :: rest, fun i => if i == u then a else if i == v then 10 - a else valsRest i)

def pairChainDemoSteps : List Rect := (buildPairChainDemo 85 (fun _ => false) 0).1

def pairChainDemoBoard : Board :=
  let vals := (buildPairChainDemo 85 (fun _ => false) 0).2
  fun i => some (vals i)

/-- Sums one row segment of `arr` (`w` cells starting at column `c`), accumulating `(sum, liveCount)`. -/
def rectColLoop (arr : Array (Option Nat)) (cols r : Nat) (c : Nat) (w s l : Nat) : Nat × Nat :=
  match w with
  | 0 => (s, l)
  | w' + 1 =>
    let cell := arr.getD (r * cols + c) none
    rectColLoop arr cols r (c + 1) w' (s + cell.getD 0) (l + if cell.isSome then 1 else 0)

/-- Sums `h` row segments of `arr` starting at row `r`, accumulating `(sum, liveCount)`. -/
def rectRowLoop (arr : Array (Option Nat)) (cols c1 c2 : Nat) (r : Nat) (h s l : Nat) : Nat × Nat :=
  match h with
  | 0 => (s, l)
  | h' + 1 =>
    let (s', l') := rectColLoop arr cols r c1 (c2 - c1 + 1) s l
    rectRowLoop arr cols c1 c2 (r + 1) h' s' l'

/-- Counts valid rectangles on a fresh board (sum 10 with at least 2 live cells).
    Snapshots `b` into an array and walks rows in tail position so `#eval` avoids
    repeated list construction and linear function-chain lookups in the interpreter. -/
def countOpeningRectangles (b : Board) (rows cols : Nat) : Nat :=
  let arr := (List.range (rows * cols)).map b |>.toArray
  let ids := List.range (rows * cols)
  (ids.flatMap fun i =>
    (ids.filter fun j =>
      let r1 := i / cols
      let c1 := i % cols
      let r2 := j / cols
      let c2 := j % cols
      if r1 ≤ r2 && c1 ≤ c2 then
        let (s, live) := rectRowLoop arr cols c1 c2 r1 (r2 - r1 + 1) 0 0
        s == 10 && decide (2 ≤ live)
      else false)).length

-- All 170 cells start live with digits in 1..9:
#eval (List.range 170).all fun i =>
  match pairChainDemoBoard i with
  | some d => decide (1 ≤ d ∧ d ≤ 9)
  | none => false

-- The nearest-neighbor pair chain seals all 85 pairs (170 cells):
#eval pairChainDemoSteps.length

-- Replaying the 85-step pair-chain witness clears all 170 cells:
#eval match playAll pairChainDemoBoard 17 pairChainDemoSteps with
  | some final => allCleared final (List.range 170)
  | none => false

-- Opening valid rectangle count on the pair-chain demo board:
#eval countOpeningRectangles pairChainDemoBoard 10 17

end FruitBox
