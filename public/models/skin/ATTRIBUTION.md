# Skin (skin/male.glb, skin/female.glb) — attribution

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
- female.glb: the same surface with smooth outward shaping (breasts, hips,
  buttocks) and a simplified, smoothed genital surface. Z-Anatomy has one
  (male) body, and Anatomica uses that skeleton for both sexes.
- An `underwear` mesh of sports-style garments derived from the skin
  surface: boxer briefs (male); a racerback sports bra and high-cut briefs
  (female). The bra is cut from the torso skin and shrink-wrapped just
  outside it; the pants are cut from a smooth envelope a few millimetres
  outside the lower-body skin (voxelised, flood-filled and remeshed), with
  a pouch over the male genitals. This derived mesh is shared under the
  same CC BY-SA 4.0 license.

## Environment lighting (public/hdri/potsdamer_platz_1k.hdr)
Poly Haven "Potsdamer Platz" HDRI (CC0), via pmndrs/drei-assets. Hosted
locally so the scene does not depend on a third-party CDN.
