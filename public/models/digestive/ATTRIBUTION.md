# Digestive Mesh Attribution

The GLB files in `public/models/digestive/` are derived from the
Z-Anatomy open-source 3D anatomical atlas, licensed CC BY-SA 4.0.

## Source

- **Project:** Z-Anatomy (open-source real-scale 3D anatomical atlas)
- **Upstream:** https://www.z-anatomy.com/ · https://github.com/LluisV/Z-Anatomy
- **File used:** `Resources/Models/FBX/VisceralSystem100.fbx` from the
  PC-Version branch of [LluisV/Z-Anatomy](https://github.com/LluisV/Z-Anatomy).
  Z-Anatomy bundles the digestive tract inside the visceral catalogue
  alongside the respiratory / urinary / genital systems — there is no
  standalone `Digestive*.fbx`, so we extract only the digestive groups
  from the visceral file and drop the rest on the floor (the
  respiratory groups end up in `public/models/respiratory/` via the
  symmetric `tools/preprocess-respiratory.mjs` pipeline).
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0)
- **License URL:** https://creativecommons.org/licenses/by-sa/4.0/

## What was modified

`VisceralSystem100.fbx` is a single combined scene containing every
thoracic and abdominopelvic viscus — respiratory, urinary, genital,
endocrine and the digestive subtree we extract here. The file uses
metres / Y-up with sacrum at y ≈ 0.923 m (the same world frame as
Z-Anatomy's `MuscularSystem100.fbx` and `CardioVascular41.fbx` already
used in this project). For Anatomica we:

1. Converted the FBX to glTF with
   [facebookincubator/FBX2glTF](https://github.com/facebookincubator/FBX2glTF)
   v0.9.7 (cached as `tools/.cache/visceral.glb`, shared with the
   respiratory pipeline).
2. Loaded the resulting GLB with
   [glTF-Transform](https://gltf-transform.dev/) and walked the scene
   graph, picking only the digestive subgroups (everything else is
   left behind):
   - `alimentary.glb` — `Mouth.g`, `Tongue.g`, `Salivary glands.g` (all
     three pairs — parotid, submandibular, sublingual), `Esophagus.g`
     (with the `Oesophagus.g` British-spelling fallback), `Stomach.g`,
     `Small intestine.g` (duodenum / jejunum / ileum), `Large
     intestine.g` (cecum / appendix / colon segments), `Rectum.g`,
     `Anal canal.g`.
   - `hepatobiliary.glb` — `Liver.g` (with right / left / caudate /
     quadrate lobes), `Gallbladder.g`, `Biliary tract.g` (common
     hepatic / cystic / common bile ducts).
   - `pancreas.glb` — `Pancreas.g` (head / body / tail) + main
     pancreatic duct.
3. For every leaf node we baked the world transform into vertex
   positions and normals (composed matrix of every non-overlapping
   ancestor group) so the flattened scene preserves the original
   positioning, then reparented the leaves under groups renamed to the
   runtime classifier's `${subgroup} - ${region}` convention (e.g.
   *Stomach - alimentary*, *Liver - hepatobiliary*,
   *Pancreas - pancreas*).
4. Preserved the original (un-sanitised) node names — including the
   `.r` / `.l` side suffixes that three.js's `GLTFLoader` strips from
   `node.name` — by attaching them via gltf-transform's
   `setExtras({ name })`, which the loader copies to
   `node.userData.name`.
5. Filtered out Z-Anatomy "label-leader" probes — small ≤64-vertex
   line geometries (typically suffixed `.j` / `.i`) that the upstream
   Unity atlas uses to anchor floating text callouts. They look like
   long straight lines extending outward from organs and have no
   anatomical meaning.
6. Re-encoded with DRACO mesh compression and pruned unreferenced
   resources before exporting each regional GLB.

The splitting pipeline lives in `tools/preprocess-digestive.mjs`. The
diaphragm — although it forms the muscular roof of the abdominal
cavity — is **not** included in these GLBs; it ships in
`MuscularSystem100.fbx` and already renders via the muscular system
(and is decorative-only for the respiratory render).

## World-frame alignment

`VisceralSystem100.fbx` shares the metre-scale Y-up coordinate frame of
`MuscularSystem100.fbx` and `CardioVascular41.fbx`, so the same runtime
transform applies — `AT_SCALE = [100, 100, 100]`, `AT_ROTATION =
[0, 0, 0]`, `AT_POSITION = [0, -92.3, 0]` — defined in
`src/components/anatomicaTransforms.ts`. After this transform the
stomach sits in the left upper quadrant under the diaphragm, the liver
fills the right hypochondrium, the small bowel coils centrally,
and the colon frames the periphery — anatomically correct relative to
the existing skeleton, muscles and vasculature.

No per-region fit transform is needed. Z-Anatomy's digestive geometry
fits the abdominal cavity defined by the lower ribs, vertebral column
and pelvic girdle without any rescaling, because all four asset sets
(skeleton, muscles, viscera, vessels) come from the same atlas with a
shared frame.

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
