# Nervous System — Inventory

Per-region leaf counts, asset sizes, and source-frame bounding boxes
emitted by `tools/preprocess-nervous.mjs`. World-frame conversion: each
GLB renders inside the standard `AT_SCALE = 100` /
`AT_POSITION = [0, -92.3, 0]` group, so render-cm = source-m × 100 −
[0, 92.3, 0].

## Asset summary

| File             | Leaves | Size (Draco) | Source group(s)                                                                   |
| ---------------- | -----: | -----------: | --------------------------------------------------------------------------------- |
| `central.glb`    |    285 |      3.06 MB | Cerebrum.g · Cerebellum.g · Brainstem.g · Spinal cord.g · Meninges.g · Ependyma.g |
| `cranial.glb`    |     52 |      0.98 MB | Cranial nerves.g                                                                  |
| `peripheral.glb` |    203 |      2.03 MB | Spinal nerves.g · Autonomic.g · Roots of nerves.g · Ganglia.g                     |
| `sense.glb`      |     40 |      0.58 MB | Eyeball.g · Accessory visual structures.g · External / Middle / Internal ear.g    |
| **Total**        |    580 |  **6.65 MB** |                                                                                   |

176 of the 756 source leaves were filtered out as Z-Anatomy
"label-leader" probes (24-vertex `.j`/`.i`-suffixed dummy meshes that
anchor floating text in the upstream Unity atlas). Zero real anatomy
was lost — every dropped leaf had ≤ 64 vertices, while the smallest
kept anatomical mesh has 124 verts (lacrimal canaliculus ampulla).

## Source-frame bounding boxes (metres, before AT_SCALE/AT_POSITION)

| File             | x (m)            | y (m)          | z (m)            | Anatomical reading                                                       |
| ---------------- | ---------------- | -------------- | ---------------- | ------------------------------------------------------------------------ |
| `central.glb`    | -0.069 ‥  +0.069 | 1.055 ‥  1.701 | -0.099 ‥  +0.082 | Cord top (foramen magnum) at y≈1.06 → vertex of skull at y≈1.70          |
| `cranial.glb`    | -0.076 ‥  +0.076 | 1.105 ‥  1.664 | -0.046 ‥  +0.088 | Vagus distal at y≈1.10 → olfactory bulbs at y≈1.66                       |
| `peripheral.glb` | -0.334 ‥  +0.334 | 0.007 ‥  1.570 | -0.112 ‥  +0.130 | Plantar branches at the floor (y≈0) → cervical plexus at y≈1.57          |
| `sense.glb`      | -0.051 ‥  +0.051 | 1.555 ‥  1.612 | -0.014 ‥  +0.078 | Eyes + ears clustered at face level (~156–161 cm above floor)            |

All x-ranges are symmetric around 0 — the model is left/right-balanced
by construction. All y-ranges sit inside the existing skeleton's bbox
of y ∈ [0.005, 1.711] m, confirming the puzzle-fit.

## Render kinds (runtime classifier)

The runtime classifier in `src/components/NervousSystem.tsx` walks each
mesh's ancestor chain to find the dash-suffix subgroup name, maps it to
a fallback `NervousKind`, then refines by leaf-name keywords:

| Source subgroup            | Default kind  | Refined to (when leaf name matches)                                                                                |
| -------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Cerebrum - central`       | brain         | (no refinement; cortex + lobes + limbic + insula + corpus striatum)                                                |
| `Cerebellum - central`     | cerebellum    | folia / vermis / culmen / lingula → cerebellum                                                                     |
| `Brainstem - central`      | brainstem     | medulla / pons / midbrain / tegmentum / tectum / cerebral peduncle → brainstem                                     |
| `Spinal cord - central`    | spinal_cord   | funiculus / fasciculus / horn → spinal_cord                                                                        |
| `Meninges - central`       | meninges      | dura / arachnoid / pia → meninges                                                                                  |
| `Ependyma - central`       | ventricle     | ventricle / ependyma / choroid plexus → ventricle                                                                  |
| `Cranial nerves - cranial` | cranial_nerve | (default for the whole region)                                                                                     |
| `Spinal nerves - perif…`   | spinal_nerve  | plexus → plexus; (median \| ulnar \| radial \| sciatic \| femoral \| obturator \| tibial \| …) nerve → peripheral_nerve |
| `Autonomic - peripheral`   | autonomic     | sympathetic / parasympathetic / splanchnic / vagus.*branch → autonomic                                             |
| `Ganglia - peripheral`     | ganglion      | ganglion / ganglia → ganglion                                                                                      |
| `Roots - peripheral`       | spinal_nerve  | (no refinement; all roots are spinal-nerve roots)                                                                  |
| `Eyeball - sense`          | eye           | sclera / cornea / iris / lens / retina / vitreous → eye                                                            |
| `Accessory visual - sense` | eye           | lacrimal / nasolacrimal / conjunctiva → eye                                                                        |
| `External / Middle / Internal ear - sense` | ear | cochlea / vestibule / tympanic / auditory tube / semicircular → ear                                                |

Each kind has a 6-material set (base / hover / selected / xray /
xrayHover / xraySelected) cached at module scope in
`NervousSystem.tsx`. `meninges` and `ventricle` use `THREE.DoubleSide`
because their meshes are thin shells — single-sided rendering would
expose the interior surface as visible "missing back wall" holes.

## Regenerating the GLBs

```bash
# 1. Download the source FBX (~54 MB) into the asset cache.
curl -L -o tools/.cache/NervousSystem100.fbx \
  https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/NervousSystem100.fbx

# 2. Convert to GLB. The narrowed -k flags trim ~20 s off the convert
#    time without dropping any attribute Z-Anatomy actually populates.
node_modules/fbx2gltf/bin/Linux/FBX2glTF \
  -i tools/.cache/NervousSystem100.fbx \
  -o tools/.cache/NervousSystem100 \
  --binary -k position -k normal --khr-materials-unlit

# 3. Run the regional preprocessor. The CLI lets you build one region
#    at a time when sandbox bash budgets are tight:
node tools/preprocess-nervous.mjs                                   # all four regions
node tools/preprocess-nervous.mjs central                            # CNS only
node tools/preprocess-nervous.mjs cranial peripheral                 # subset
node tools/preprocess-nervous.mjs sense --no-draco                   # uncompressed (for fast iteration)
```
