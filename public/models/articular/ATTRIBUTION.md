# Articular system geometry

Source: **Open3Dmodel** project by AnatomyTOOL / LUMC + 6 universities
(https://anatomytool.org/open3dmodel-create).

Source files: upper-limb-glb.zip and lower-limb-glb.zip (July 2025).

License: **Creative Commons Attribution-ShareAlike 4.0 International**
(CC BY-SA 4.0).

Citation: "Open 3D Anatomical Model for Education" by LUMC, UMCU, UM,
Amsterdam UMC, Radboud UMC, KU Leuven, UGent, and the Dutch Anatomical
Society (NAV), built on Z-Anatomy by Gauthier Kervyn and BodyParts3D by
the Database Center for Life Science (Japan).

Original Open3Dmodel project page: https://anatomytool.org/open3dmodel-about

Preprocessor: `tools/preprocess-articular.mjs` (run with 'upper' and
'lower' arguments) filters the source GLBs to articular structures
only (capsules, cartilages, ligaments, bursae, labra, menisci,
synovial membranes, retinacula) — tendons, aponeuroses and fasciae
are stripped (they belong to muscular / fascia systems).

Active GLBs:
- `upper.glb` — 110 mesh-nodes (shoulder, elbow, wrist, hand articular structures)
- `lower.glb` — 141 mesh-nodes (hip, knee, ankle, foot articular structures)

Note: any `shoulder-elbow.glb` / `wrist-hand.glb` files in this folder
are stale outputs from an earlier preprocessor design and are not
referenced by any code. Safe to delete manually.
