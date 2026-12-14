# Female reproductive system geometry

Source: **Maastricht 3D Female Pelvis** — University of Maastricht
(MUMC+) / Leiden University Medical Center collaboration. Built from
Visible Human histological sections.

Source file: `tools/.cache/maastricht/femalepelvis.babylon` (10.5 MB
Babylon scene from https://fhmloisrv1501.unimaas.nl/anatomie/3dviewer/3dmodels/femalepelvis/3dmodel.babylon).

Reference paper: <https://doi.org/10.1002/ca.23508>

License: **Creative Commons Attribution-NonCommercial-ShareAlike 4.0
International (CC BY-NC-SA 4.0)** — the NonCommercial restriction
applies to Anatomica as long as this asset is included.

Credits:
- Dr. Jill Hikspoors, MUMC+
- Dr. Yi Wu, Chongqing Army Medical University
- Drs. Greet Mommen, MUMC+ (medical illustrator)
- Prof. dr. Wout Lamers, MUMC+

Preprocessor: `tools/preprocess-female-reproductive.mjs` reads the
.babylon JSON directly, filters to female reproductive structures,
applies the Maastricht→Z-Anatomy coordinate transform (×0.1 scale,
Z-flip, pelvis-centred translation) and Draco-compresses the output
into three regional partitions matching the male reproductive layout.

Active GLBs:
- `female-uterine.glb` — uterus (incl. cervix) + round ligaments
- `female-tubes_ovaries.glb` — uterine tubes L/R + ovaries L/R
- `female-vaginal.glb` — vagina + clitoris + Bartholin's glands +
  vestibular bulb
