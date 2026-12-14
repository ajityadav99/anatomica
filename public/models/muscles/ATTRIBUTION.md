# Muscle Mesh Attribution

The muscle GLB files in `public/models/regions/` are derived from two
upstream anatomical projects, both licensed CC BY-SA 4.0.

## Sources

### 1. AnatomyTOOL Open3DModel  *(upper-limb, lower-limb, trunk)*

- **Project:** AnatomyTOOL Open3DModel
- **URL:** https://anatomytool.org/open3dmodel-create
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0)
- **License URL:** https://creativecommons.org/licenses/by-sa/4.0/

### 2. Z-Anatomy *(head-neck, hand, foot)*

- **Project:** Z-Anatomy (open-source real-scale 3D anatomical atlas)
- **Upstream:** https://www.z-anatomy.com/ · https://github.com/LluisV/Z-Anatomy
- **File used:** `Resources/Models/FBX/MuscularSystem100.fbx` from the
  PC-Version branch of [LluisV/Z-Anatomy](https://github.com/LluisV/Z-Anatomy)
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0)

## What was modified

The upstream regional GLB archive (`upper-limb-glb.zip`) contains a combined
scene with bones, muscles, nerves, vessels, ligaments, cartilages, and
bursae organized as a single glTF document. For Anatomica we:

1. Read the combined GLB with [glTF-Transform](https://gltf-transform.dev/).
2. Walked the scene graph and selected only nodes whose parent group name
   ends with `- muscles` (e.g. *Arm - muscles*, *Pectoral girdle - muscles*).
3. Exported each muscle node as a standalone GLB, with its world transform
   reset to identity and buffers repacked.
4. Recorded the resulting files in `index.json` with region + side + bbox.

See `recon/split-muscles.mjs` in the repository for the splitting pipeline.

## Regions currently covered

As of this build the regional GLBs in `public/models/regions/` are:

- `upper-limb.glb` — 89 pectoral girdle + arm + forearm + hand/wrist muscles,
  derived from AnatomyTOOL's *Upper limb* model.
- `lower-limb.glb` — 71 hip + thigh + leg + foot muscles, derived from
  AnatomyTOOL's *Lower limb* model.
- `trunk.glb` — 43 thorax + abdomen + back muscles, derived from
  AnatomyTOOL's *Muscles of thorax, abdomen and back* model. Non-muscle
  groups (bones, fascia, articular system) and duplicate upper-limb muscle
  nodes were stripped out by `tools/preprocess-trunk.mjs`, and the remaining
  groups were renamed (`Muscles of thorax` → `Thorax - muscles`, etc.) to
  match the `X - muscles` convention used by the runtime classifier.
- `head-neck.glb` — 131 cranial + cervical muscles grouped into
  *Extra-ocular*, *Epicranius*, *Facial*, *Masticatory*, *Tongue*, *Soft
  palate*, *Neck*, *Suprahyoid*, *Infrahyoid*, *Pharyngeal*, and
  *Laryngeal* families, derived from Z-Anatomy's `MuscularSystem100.fbx`.
  The FBX was converted to glTF with
  [facebookincubator/FBX2glTF](https://github.com/facebookincubator/FBX2glTF)
  v0.9.7, then `tools/preprocess-head-neck.mjs` selected only head and
  cervical muscle groups, baked each node's world transform into itself so
  the flattened scene preserves positioning, dropped non-muscle support
  items (eyeball tarsi, common tendinous rings, trochlea of superior
  oblique, epicranial aponeurosis, intermediate digastric tendon), renamed
  groups to the `X - muscles` convention, and re-encoded with DRACO
  compression. AnatomyTOOL's only head/neck model is licensed CC BY-NC-SA
  and therefore excluded; Z-Anatomy's CC BY-SA catalogue fills that gap
  and shares a metre-scale Y-up coord frame with the AnatomyTOOL regional
  GLBs, so the same runtime transform applies to all four.
- `hand.glb` — 24 intrinsic hand muscles (12 .r + 12 .l): thenar
  (abductor / flexor / opponens pollicis brevis, two heads of adductor
  pollicis), hypothenar (abductor / flexor / opponens digiti minimi of
  hand), plus lumbricals and dorsal / palmar interossei — extracted from
  Z-Anatomy `MuscularSystem100.fbx`'s *Muscles of hand.g* group by
  `tools/preprocess-hand-foot.mjs`. The flexor-pollicis-brevis adductor-
  pollicis bellies ship as separate superficial / deep / oblique /
  transverse heads to match the source dissection. World transforms are
  baked into vertex positions and normals; the group is renamed to
  `Hand - muscles` so the runtime classifier matches it. The render path
  HIDES AnatomyTOOL's intrinsic hand meshes inside `upper-limb.glb` (via
  `isHandMuscle` in `MuscularSystem.tsx`) so this is the only source for
  hand intrinsics.
- `foot.glb` — 30 intrinsic foot muscles (15 .r + 15 .l): abductor
  hallucis, abductor / flexor / opponens digiti minimi of foot, extensor
  hallucis brevis, extensor digitorum brevis, flexor digitorum brevis,
  quadratus plantae, lumbricals, dorsal / plantar interossei, plus the
  two heads of flexor hallucis brevis and the oblique / transverse heads
  of adductor hallucis — extracted from `MuscularSystem100.fbx`'s
  *Muscles of foot.g* group (including its nested *Flexor hallucis
  brevis.g* and *Adductor hallucis.g* sub-groups) by the same
  `preprocess-hand-foot.mjs` script. Group renamed to `Foot - muscles`,
  AnatomyTOOL's intrinsic foot meshes hidden in `lower-limb.glb` via
  `isFootMuscle`.
- `hand-bones.glb` — 54 hand bone meshes (27 .r + 27 .l): 8 carpals
  (scaphoid, lunate, triquetrum, pisiform, trapezium, trapezoid,
  capitate, hamate), 5 metacarpals, and 14 phalanges (proximal / middle /
  distal × 5 fingers, except thumb has only proximal + distal) per side —
  extracted from Z-Anatomy `SkeletalSystem100.fbx`'s *Bones of free part
  of upper limb.g* subtree by `tools/preprocess-distal-bones.mjs`. World
  transforms are baked into vertex positions and normals; the group is
  renamed `Hand - bones`. These bones replace the equivalent BP3D distal
  hand bones (filtered out in `SkeletalSystem.tsx` via `isDistalBoneId`)
  so the Z-Anatomy hand muscles in `hand.glb` — sculpted to fit the
  Z-Anatomy hand pose — sit on the same skeleton they were modelled
  against, eliminating the muscle-bone mismatch.
- `foot-bones.glb` — 234 foot bone meshes (117 .r + 117 .l) including
  7 tarsals (talus, calcaneus, navicular, cuboid, three cuneiforms),
  5 metatarsals, 14 phalanges per side, plus their nested anatomical-
  landmark sub-meshes (e.g. *Body of talus*, *Lateral malleolar facet*) —
  extracted from `SkeletalSystem100.fbx`'s *Bones of foot.g* subtree by
  the same script (the aggregated `Bones of foot.j` and
  `Tarsal bones.j` preview meshes are excluded). Group renamed
  `Foot - bones`, BP3D distal foot bones filtered out by `isDistalBoneId`
  so this is the sole render path for foot intrinsics.

Both bone GLBs share the same Z-Anatomy world frame (meters, Y-up,
sacrum at y ≈ 0.923 m) as the muscle GLBs, so the runtime applies the
same `AT_SCALE` / `AT_ROTATION` / `AT_POSITION` transform to all four.
A small per-region Y offset (1.33 cm for hand, 2.87 cm for foot —
defined in `src/components/anatomicaTransforms.ts` as
`HAND_Y_OFFSET_CM` / `FOOT_Y_OFFSET_CM`) closes the proportions gap
between Z-Anatomy's distal anatomy and BP3D's radius/tibia at the
wrist/ankle. The offset is applied identically to the bone GLB and
the matching muscle GLB so the puzzle-fit between bone and muscle is
preserved.

## Open3DModel credits (trunk)

Per the AnatomyTOOL viewer metadata, the *Muscles of thorax, abdomen and
back* model is credited to the Open3D project, Eungyeol Lee, LUMC,
Andreas Herrler, MUMC+, et al.

## Z-Anatomy credits (head-neck, hand, foot)

Z-Anatomy is maintained by the open-source Z-Anatomy project. The PC /
Unity port used here is by Lluís Vinent Sánchez
([github.com/LluisV](https://github.com/LluisV)) and carries the same
CC BY-SA 4.0 licence as the upstream Blender dataset.

## Requirement for derivative works

Because CC BY-SA requires attribution and share-alike, any build of Anatomica
that ships these meshes must:

- Credit both AnatomyTOOL and Z-Anatomy in the UI and/or About page.
- License any derivative of the meshes (e.g. recolored, remeshed, annotated
  geometry) under CC BY-SA 4.0.

Anatomica's source code remains under its own license; this requirement
applies only to the mesh assets and clearly-derivative works of them.
