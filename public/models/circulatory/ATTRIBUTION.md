# Cardiovascular Mesh Attribution

The GLB files in `public/models/circulatory/` are derived from the
Z-Anatomy open-source 3D anatomical atlas, licensed CC BY-SA 4.0.

## Source

- **Project:** Z-Anatomy (open-source real-scale 3D anatomical atlas)
- **Upstream:** https://www.z-anatomy.com/ · https://github.com/LluisV/Z-Anatomy
- **File used:** `Resources/Models/FBX/CardioVascular41.fbx` from the
  PC-Version branch of [LluisV/Z-Anatomy](https://github.com/LluisV/Z-Anatomy)
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0)
- **License URL:** https://creativecommons.org/licenses/by-sa/4.0/

## What was modified

The upstream `CardioVascular41.fbx` is a single combined scene containing
the heart, coronary supply, the systemic + pulmonary arterial trees, and
the systemic + pulmonary venous trees, all in metres / Y-up with sacrum
at y ≈ 0.923 m (the same world frame as Z-Anatomy's `MuscularSystem100.fbx`
already used for head/neck/hand/foot muscles in this project). For
Anatomica we:

1. Converted the FBX to glTF with `tools/fbx-to-glb.mjs`, which reads it with
   the FBX loader of [three.js](https://threejs.org/).
2. Loaded the resulting GLB with
   [glTF-Transform](https://gltf-transform.dev/) and walked the scene
   graph, splitting the catalogue into three regional GLBs:
   - `heart.glb` — `Heart.g`, `Arteries of heart.g`, `Cardiac veins.g`
   - `arteries.glb` — `Systemic arteries.g`, `Pulmonary arteries.g`
   - `veins.glb` — `Systemic veins.g`, `Pulmonary veins.g`
3. For every leaf node we baked the world transform into vertex positions
   and normals (using the composed matrix of all non-overlapping ancestor
   groups) so the flattened scene preserves the original positioning, then
   reparented the leaves under groups renamed to the runtime classifier's
   `${region} - ${kind}` convention (e.g. *Heart - heart*, *Coronary -
   heart*, *Systemic - arteries*, *Pulmonary - veins*).
4. Preserved the original (un-sanitised) node names — including the `.r` /
   `.l` side suffixes that three.js's `GLTFLoader` strips from `node.name`
   — by attaching them via gltf-transform's `setExtras({ name })`, which
   the loader copies to `node.userData.name`.
5. Re-encoded with DRACO mesh compression and pruned unreferenced
   resources before exporting each regional GLB.

The pipeline lives in `tools/fbx-to-glb.mjs` and
`tools/preprocess-cardiovascular.mjs`.

## Inventory

- `heart.glb` — 29 leaves: chambers (right/left atrium and ventricle),
  valves and their leaflets, papillary muscles, the left and right
  coronary arteries, the anterior interventricular (LAD) and circumflex
  branches, and the coronary sinus.
- `arteries.glb` — 421 leaves spanning the aorta (ascending, arch,
  thoracic, abdominal), brachiocephalic trunk, common / external /
  internal carotid arteries and their head & neck branches, vertebral
  + cerebral arteries, subclavian and upper-limb arterial tree (axillary,
  brachial, radial, ulnar, palmar arches and digital branches), the
  thoracic and abdominal visceral branches (celiac trunk → splenic /
  hepatic / left gastric, superior + inferior mesenteric, renal,
  suprarenal, gonadal), the iliac and lower-limb arteries (common /
  internal / external iliac → femoral, popliteal, anterior + posterior
  tibial, peroneal, plantar arches and digital branches), and the
  pulmonary trunk + left/right pulmonary arteries.
- `veins.glb` — 226 leaves spanning the superior and inferior venae
  cavae, brachiocephalic veins, internal + external jugulars and dural
  venous sinuses, axillary / cephalic / basilic veins of the upper limb,
  the azygos / hemi-azygos system, the hepatic and portal venous tree,
  renal / suprarenal / gonadal veins, the iliac and lower-limb veins
  (femoral, great + small saphenous, popliteal, tibial, plantar venous
  arches), and the four pulmonary veins.

## World-frame alignment

Z-Anatomy `CardioVascular41.fbx` shares the metre-scale Y-up coordinate
frame of `MuscularSystem100.fbx` and `SkeletalSystem100.fbx`, so the same
runtime transform applies — `AT_SCALE = [100, 100, 100]`, `AT_ROTATION =
[0, 0, 0]`, `AT_POSITION = [0, -92.3, 0]` — defined in
`src/components/anatomicaTransforms.ts`. After this transform the heart's
bounding box sits at y ≈ 31–42 cm above the sacrum, which is anatomically
the correct chest position relative to the BP3D-derived skeleton in this
project.

No per-region offset is applied to the cardiovascular GLBs (unlike the
distal hand / foot GLBs, which carry a small Y nudge to close the
proportions gap with BP3D's radius / tibia).

## Z-Anatomy credits

Z-Anatomy is maintained by the open-source Z-Anatomy project. The PC /
Unity port used here is by Lluís Vinent Sánchez
([github.com/LluisV](https://github.com/LluisV)) and carries the same
CC BY-SA 4.0 licence as the upstream Blender dataset. Anatomy
organisation follows Terminologia Anatomica TA2-2019.

## Requirement for derivative works

CC BY-SA requires attribution and share-alike, so any build of Anatomica
that ships these meshes must:

- Credit Z-Anatomy in the UI and/or About page (the bottom branding bar in
  `src/components/AnatomicaApp.tsx` does this for the live build).
- License any derivative of the meshes (recolored, remeshed, annotated
  geometry) under CC BY-SA 4.0.

Anatomica's source code remains under its own license; this requirement
applies only to the mesh assets and clearly-derivative works of them.
