# Respiratory Mesh Attribution

The GLB files in `public/models/respiratory/` are derived from the
Z-Anatomy open-source 3D anatomical atlas, licensed CC BY-SA 4.0.

## Source

- **Project:** Z-Anatomy (open-source real-scale 3D anatomical atlas)
- **Upstream:** https://www.z-anatomy.com/ · https://github.com/LluisV/Z-Anatomy
- **File used:** `Resources/Models/FBX/VisceralSystem100.fbx` from the
  PC-Version branch of [LluisV/Z-Anatomy](https://github.com/LluisV/Z-Anatomy).
  Z-Anatomy bundles the respiratory tree inside the visceral catalogue
  (alongside the digestive / urinary / genital systems) — there is no
  standalone `Respiratory*.fbx`, so we extract only the respiratory
  groups from the visceral file and drop the rest on the floor.
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0)
- **License URL:** https://creativecommons.org/licenses/by-sa/4.0/

## What was modified

`VisceralSystem100.fbx` is a single combined scene containing every
thoracic and abdominopelvic viscus — digestive, urinary, genital,
endocrine and the respiratory subtree we care about. The file uses
metres / Y-up with sacrum at y ≈ 0.923 m (the same world frame as
Z-Anatomy's `MuscularSystem100.fbx` and `CardioVascular41.fbx` already
used in this project). For Anatomica we:

1. Converted the FBX to glTF with
   [facebookincubator/FBX2glTF](https://github.com/facebookincubator/FBX2glTF)
   v0.9.7.
2. Loaded the resulting GLB with
   [glTF-Transform](https://gltf-transform.dev/) and walked the scene
   graph, picking only the respiratory subgroups (everything else —
   `Digestive system.g`, `Urinary system.g`, `Genital systems.g`,
   `Endocrine glands.g`, etc. — is left behind):
   - `upper.glb` — `Nose.g`, `Paranasal sinuses.g`, `Pharynx.g`,
     `Larynx.g`, `Fauces.g`
   - `lower.glb` — `Tracheobronchial tree.g` (catches the trachea and
     every segmental / subsegmental bronchus inside it)
   - `lungs.glb` — `Right lung.g`, `Left lung.g`, `Pleura` (the
     pleural sac ships as a single bare leaf mesh in this FBX, not as
     a `.g` group container, so the preprocessor includes the matched
     root itself when it has a mesh attached)
3. For every leaf node we baked the world transform into vertex positions
   and normals (composed matrix of every non-overlapping ancestor group)
   so the flattened scene preserves the original positioning, then
   reparented the leaves under groups renamed to the runtime classifier's
   `${region} - ${kind}` convention (e.g. *Nose - upper*,
   *Tracheobronchial - lower*, *Right - lungs*, *Pleura - lungs*).
4. Preserved the original (un-sanitised) node names — including the `.r` /
   `.l` side suffixes that three.js's `GLTFLoader` strips from `node.name`
   — by attaching them via gltf-transform's `setExtras({ name })`, which
   the loader copies to `node.userData.name`.
5. Filtered out Z-Anatomy "label-leader" probes — small 24-vertex line
   geometries (typically suffixed `.j` / `.i`) that the upstream Unity
   atlas uses to anchor floating text callouts. They look like long
   straight lines extending outward from organs and have no anatomical
   meaning, so the preprocessor drops any leaf with ≤64 vertices. For
   the lungs this prunes 39 of 45 leaves, leaving the 6 real
   anatomical surfaces (3 right lobes, 2 left lobes, pleural sac).
6. Re-encoded with DRACO mesh compression and pruned unreferenced
   resources before exporting each regional GLB.

The splitting pipeline lives in
`tools/preprocess-respiratory.mjs`. The diaphragm is **not** included in
these GLBs — it's a skeletal muscle, ships in `MuscularSystem100.fbx`,
and already renders via the muscular system in this project.

## World-frame alignment

`VisceralSystem100.fbx` shares the metre-scale Y-up coordinate frame of
`MuscularSystem100.fbx` and `CardioVascular41.fbx`, so the same runtime
transform applies — `AT_SCALE = [100, 100, 100]`, `AT_ROTATION =
[0, 0, 0]`, `AT_POSITION = [0, -92.3, 0]` — defined in
`src/components/anatomicaTransforms.ts`. After this transform the
trachea sits in the upper mediastinum, the lung apices clear the first
rib, and the lung bases descend to T10 — anatomically correct relative
to the existing skeleton in this project.

A small 1.5 % uniform shrink (scale-about-pivot at the lung-bbox
centre `(0, 1.300, 0.010)` in source-metre frame) is applied to the
**lungs region only** at render time — see `LUNGS_FIT_*` constants in
`src/components/RespiratorySystem.tsx`. Without it the outer lung
surfaces sit only ~3 mm clear of the surrounding intercostals; the
shrink doubles that clearance so anti-aliasing artefacts don't read as
the lungs poking through the chest wall. The upper-airway and
trachea/bronchi regions render with no fit transform.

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
