# Nervous Mesh Attribution

The GLB files in `public/models/nervous/` are derived from the
Z-Anatomy open-source 3D anatomical atlas, licensed CC BY-SA 4.0.

## Source

- **Project:** Z-Anatomy (open-source real-scale 3D anatomical atlas)
- **Upstream:** https://www.z-anatomy.com/ · https://github.com/LluisV/Z-Anatomy
- **File used:** `Resources/Models/FBX/NervousSystem100.fbx` from the
  PC-Version branch of [LluisV/Z-Anatomy](https://github.com/LluisV/Z-Anatomy)
  (53,887,724 bytes, sha256
  `3ea1aad64956cad27348a27b8fb50494b7cc307c6bc77bee0810ec2a67dff2b1`).
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0)
- **License URL:** https://creativecommons.org/licenses/by-sa/4.0/

## What was modified

`NervousSystem100.fbx` is a single combined scene containing every
component of the nervous system the Z-Anatomy authors decompose: the
central nervous system (cerebrum, cerebellum, brainstem, spinal cord,
meninges, ventricular ependyma), the peripheral nervous system (12
cranial-nerve pairs, spinal nerves, brachial / cervical / lumbar /
sacral plexuses, named distal nerves, the autonomic chain, dorsal-root
+ autonomic ganglia, nerve roots), and the special-sense organs (eye +
accessory visual structures, external + middle + internal ear). The
file uses metres / Y-up with sacrum at y ≈ 0.923 m — the same world
frame as `MuscularSystem100.fbx`, `SkeletalSystem100.fbx`,
`VisceralSystem100.fbx` and `CardioVascular41.fbx` already used in
this project.

For Anatomica we:

1. Converted the FBX to glTF with
   [facebookincubator/FBX2glTF](https://github.com/facebookincubator/FBX2glTF)
   v0.9.7, with a narrowed attribute keep
   (`-k position -k normal --khr-materials-unlit`) so the conversion
   skips the UV / colour / tangent buffers and PBR material guessing
   that Z-Anatomy doesn't use anyway. This trims the conversion from
   ~60 s to ~37 s, which lets the step run inside a tight CI / sandbox
   bash budget.
2. Loaded the resulting GLB with
   [glTF-Transform](https://gltf-transform.dev/) and walked the scene
   graph, splitting the catalogue into four regional GLBs:
   - `central.glb` — `Cerebrum.g`, `Cerebellum.g`, `Brainstem.g`,
     `Spinal cord.g`, `Meninges.g`, `Ependyma.g`, plus the three
     single-leaf summary surfaces Z-Anatomy ships at the CNS root
     (`Reticular formation.g`, `Grey matter.g`, `White matter.g`).
   - `cranial.glb` — `Cranial nerves.g` (the entire 12-pair tree,
     including their named distal branches like the trigeminal
     ophthalmic / maxillary / mandibular divisions).
   - `peripheral.glb` — `Spinal nerves.g`, `Autonomic division of
     peripheral nervous system.g`, `Roots of nerves.g`, `Ganglia.g`.
   - `sense.glb` — `Eyeball.g`, `Accessory visual structures.g`
     (lacrimal apparatus + suspensory ligaments), `External ear.g`,
     `Middle ear.g`, `Internal ear.g`.
3. For every leaf node we baked the world transform into vertex
   positions and normals (using the composed matrix of all
   non-overlapping ancestor groups) so the flattened scene preserves
   the original positioning, then reparented the leaves under groups
   renamed to the runtime classifier's `${region} - ${kind}` convention
   (e.g. _Cerebrum - central_, _Cranial nerves - cranial_,
   _Spinal nerves - peripheral_, _Eyeball - sense_).
4. Preserved the original (un-sanitised) node names — including the
   `.r` / `.l` side suffixes that three.js's `GLTFLoader` strips from
   `node.name` — by attaching them via gltf-transform's
   `setExtras({ name })`, which the loader copies to
   `node.userData.name`.
5. Filtered out Z-Anatomy "label-leader" probes — small 24-vertex line
   geometries (always suffixed `.j` or `.i`) that the upstream Unity
   atlas uses to anchor floating text callouts. They look like long
   straight lines extending outward from organs and have no anatomical
   meaning. The 64-vert vertex-count threshold cleanly separates them
   from real anatomy: every probe in the source is exactly 24 verts,
   while the smallest real anatomical mesh in this catalogue is the
   124-vert lacrimal-canaliculus ampulla. 176 of the 756 source leaves
   were filtered out as probes, leaving 580 anatomical leaves split
   across the four regional GLBs.
6. Re-encoded with DRACO mesh compression and pruned unreferenced
   resources before exporting each regional GLB.

The splitting pipeline lives in `tools/preprocess-nervous.mjs`.

## Inventory

- `central.glb` — 285 leaves: cerebrum (cortical hemispheres, four
  lobes per side, insula, limbic lobe, telencephalic + diencephalic
  white matter, basal forebrain, corpus striatum, lateral-ventricle
  walls), cerebellum (folia, peduncles), brainstem (pons, midbrain,
  cerebral peduncle, tegmentum, tectum, central mesencephalic
  structures), spinal cord (white-matter funiculi, anterior + posterior
  + intermediate grey-matter horns), meninges (cranial dura, cranial
  pia), and the three CNS overview surfaces.
- `cranial.glb` — 52 leaves: the 12 cranial-nerve pairs and their
  major named branches. Includes the trigeminal nerve's three divisions
  (ophthalmic, maxillary, mandibular) and the vagus nerve's principal
  branches in the neck and thorax.
- `peripheral.glb` — 203 leaves: spinal-nerve segments (cervical,
  thoracic, lumbar, sacral), the brachial plexus (supraclavicular and
  infraclavicular parts, branches of all three cords), the lumbosacral
  plexus (lumbar plexus + sacral plexus + named branches), the
  thoracolumbar autonomic chain, and the small set of explicit
  ganglion meshes Z-Anatomy ships.
- `sense.glb` — 40 leaves: eyeball (sclera, cornea, iris, lens,
  retina, vitreous body, anterior + posterior chambers and segments,
  zonular fibres), accessory visual structures (lacrimal gland and
  drainage apparatus, suspensory ligament), external ear (tympanic
  membrane), middle ear (auditory tube), and internal ear (cochlea +
  vestibule per side).

## World-frame alignment

`NervousSystem100.fbx` shares the metre-scale Y-up coordinate frame of
the other Z-Anatomy FBX files used in Anatomica, so the same runtime
transform applies — `AT_SCALE = [100, 100, 100]`,
`AT_ROTATION = [0, 0, 0]`, `AT_POSITION = [0, -92.3, 0]` — defined in
`src/components/anatomicaTransforms.ts`. After this transform the brain
sits inside the cranial vault, the spinal cord runs through the
vertebral canal from foramen magnum to L1/L2, the cranial nerves emerge
through the correct skull-base foramina, and the peripheral nerves run
alongside the existing arteries — all puzzle-fit by construction
because they come from the same cadaver scan as every other Z-Anatomy
system.

No per-region offset is applied to the nervous GLBs (unlike the
respiratory lungs, which carry a small uniform shrink to widen the
intercostal clearance). The single-source-scan provenance means the
nervous structures already clear the surrounding tissue without any
fit transform.

## Z-Anatomy credits

Z-Anatomy is maintained by the open-source Z-Anatomy project. The PC /
Unity port used here is by Lluís Vinent Sánchez
([github.com/LluisV](https://github.com/LluisV)) and carries the same
CC BY-SA 4.0 licence as the upstream Blender dataset. Anatomy
organisation follows Terminologia Anatomica TA2-2019.

## Requirement for derivative works

CC BY-SA requires attribution and share-alike, so any build of
Anatomica that ships these meshes must:

- Credit Z-Anatomy in the UI and/or About page (the bottom branding
  bar in `src/components/AnatomicaApp.tsx` does this for the live
  build).
- License any derivative of the meshes (recoloured, remeshed,
  annotated geometry) under CC BY-SA 4.0.

Anatomica's source code remains under its own license; this requirement
applies only to the mesh assets and clearly-derivative works of them.
