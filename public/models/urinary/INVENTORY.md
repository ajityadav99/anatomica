# Urinary System — Inventory

Built by `tools/preprocess-urinary.mjs` from `tools/.cache/visceral.glb`
(`Urinary system.g`). 8 anatomical leaves across 3 Draco-compressed GLBs.

## kidneys.glb (~30 KB)

| Leaf mesh (raw) | Slug | Kind | Source verts |
|---|---|---|---|
| Kidney.l | `kidney_l` | kidney_parenchyma | 1493 |
| Kidney.r | `kidney_r` | kidney_parenchyma | 1163 |
| Renal pelvis.l | `renal_pelvis_l` | renal_pelvis | 732 |
| Renal pelvis.r | `renal_pelvis_r` | renal_pelvis | 638 |

bbox (m, Z-Anatomy frame): x[−0.088 .. 0.090] y[1.042 .. 1.165] z[−0.039 .. 0.014]

## ureters.glb (~18 KB)

| Leaf mesh (raw) | Slug | Kind | Source verts |
|---|---|---|---|
| Ureter.l | `ureter_l` | ureter | 1573 |
| Ureter.r | `ureter_r` | ureter | 1729 |

bbox (m, Z-Anatomy frame): x[−0.041 .. 0.046] y[0.870 .. 1.111] z[−0.036 .. 0.021]

## bladder.glb (~20 KB)

| Leaf mesh (raw) | Slug | Kind | Source verts |
|---|---|---|---|
| Urinary bladder | `urinary_bladder` | bladder | 1520 |
| Urethra | `urethra` | urethra | 1573 |

bbox (m, Z-Anatomy frame): x[−0.037 .. 0.038] y[0.745 .. 0.881] z[−0.041 .. 0.088]

## Notes

- **Dropped:** 12 `.t` / `.j` label-leader probes (24 verts each) — kidney
  surface/border/pole markers, bladder apex/body/fundus markers, and the
  top-level `Urinary system.j` probe. Filtered by the ≤ 64-vert
  annotation-marker threshold in the preprocessor.
- **DoubleSide materials:** `bladder` and `renal_pelvis` are hollow
  Z-Anatomy shells — `UrinarySystem.tsx` renders them with
  `THREE.DoubleSide` so the open back wall doesn't read as a hole.
  `kidney_parenchyma`, `ureter`, and `urethra` are solid/closed and use
  `THREE.FrontSide`.
- **Ureteric peristalsis:** `ureters.glb` leaves pulse with a slow ~3/min
  uniform-scale wave (≤ 0.8 % amplitude) when `ureterPeristalsisEnabled`
  is set. Left/right ureters are offset half a cycle so they don't pulse
  in lockstep.
- Metadata catalogue: `src/data/urinaryMetadata.ts` — 8 / 8 leaves curated
  (100 %), each with an anatomical description and NEET / exam hooks.
