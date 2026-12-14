# Male skin (skin/male.glb) — attribution

Z-Anatomy open-source 3D anatomical atlas, licensed CC BY-SA 4.0.

## Source
- **Project:** Z-Anatomy (open-source real-scale 3D anatomical atlas)
- **Upstream:** https://www.z-anatomy.com/ · https://github.com/LluisV/Z-Anatomy
- **File used:** `Resources/Models/FBX/Regions of human body100.fbx` from the
  PC-Version branch.
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0) — https://creativecommons.org/licenses/by-sa/4.0/

## Changes made (tools/preprocess-skin.mjs)
- Body-region surface meshes merged into one skin mesh; hair and label
  markers removed; region seams welded.
- The urogenital region kept as a separate `genitals` mesh.
- A simple `underwear` mesh derived from the hip/groin skin (offset outward,
  smoothed over the genital area). This derived mesh is shared under the
  same CC BY-SA 4.0 license.

## Environment lighting (public/hdri/potsdamer_platz_1k.hdr)
Poly Haven "Potsdamer Platz" HDRI (CC0), via pmndrs/drei-assets. Hosted
locally so the scene does not depend on a third-party CDN.
