# 0041 — Two-phase throw model: scripted rise, real-gravity fall

**Status:** accepted
**Supersedes:** 0007

**Context.** The banded launch model (ADR-0007) coupled apex height to launch speed through one shared gravity: at g=2000 a 160px apex forced an 800 px/s launch (read as a rocket), while capping the launch at 500 px/s capped the apex at 62px (too low) — live-tuning evidence that the coupling itself was the defect. The throw also read as too fast and rushed overall, and its 10× horizontal speed range produced crawl-and-rocket inconsistency within one clear.

**Decision.** Each cleared apple flies a two-phase arc: a scripted rise — apex height h ∈ 0.5–150 and launch speed vy ∈ 250–600 reference px/s sampled as primitives, decelerating at a constant rate to zero at the apex over t = 2h/vy — then a real-gravity fall at 2000 × cloth width/512 px/s² (the pre-existing gravity value, reconfirmed, now governing the fall only). A sampled width w ∈ 0.5–50 maps to a horizontal launch speed vx = √(2·2000·w), capped at vy (the 45° rule retained as the guard). Canonical spec: [DESIGN.md §Motion](../../DESIGN.md#motion).

**Considered options.** Deriving vy from h through the shared gravity, vy = √(2gh) — adopted mid-discussion as the distance-first form, then reversed: the coupling itself was the defect (the rocket/too-low evidence above). Shared soft gravity (the moon route) — rejected: it softens but keeps the coupling; the ruling was that height must be a primitive. Tempo scaling at fixed trajectory geometry — rejected: it cannot decouple height from launch speed. Per-apple gravity — rejected: it amplifies the speed inconsistency the revision exists to kill. Caps-only tuning of the banded model — rejected: the same evidence (vy 800 rocket, vy 500 too low).

**Consequences.** The 20/60/20 speed bands retire; the √ map plus the 45° cap does their job. The flight is no longer a true parabola end to end — the fall alone is real projectile motion. The "asymmetric gravity" lever recorded as unadopted in ADR-0007 is adopted here in scripted form. The Settings Motion showcase plays the same model at its reduced reference scale.

**Amendment.** Two Decision clauses drifted under ADR-0046/0047: "launch speed vy ∈ 250–600 reference px/s sampled as primitives" is now the four-point vy ramp (200/350/520/600 at the band edges), and "vx = √(2·2000·w)" is now the four-point vx ramp (50/155/335/450 at w = 0.5/17/33.5/50), the 45° cap unchanged on top. The Consequences sentence "the √ map plus the 45° cap does their job" no longer holds — the vx ramp plus the cap does it. The two-phase structure, h ∈ 0.5–150, and the shared fall gravity stand.
