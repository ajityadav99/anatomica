# Urinary System — Attribution

## Source

**Z-Anatomy** (PC-Version)
- File: `VisceralSystem100.fbx` → `tools/.cache/visceral.glb`
- Source group: `Urinary system.g`
- Licence: **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**
- Project: <https://www.z-anatomy.com>
- Repository: <https://github.com/Z-Anatomy/Z-Anatomy>

The urinary tree is bundled inside the Z-Anatomy *visceral* FBX alongside
the respiratory, digestive, genital and endocrine systems — there is no
standalone urinary FBX. The preprocessor routes only `Urinary system.g`
out of it; the rest of the visceral file is dropped.

## Build pipeline

1. **Conversion** — `FBX2glTF v0.9.7` with flags
   `-k position -k normal --khr-materials-unlit --binary`
   produces `tools/.cache/visceral.glb`.

2. **Preprocessing** — `tools/preprocess-urinary.mjs`:
   - Locates `Urinary system.g` in the source scene tree.
   - Collects its direct mesh children, dropping Z-Anatomy's annotation
     markers (`.t` / `.j` / `.i` label-leader probes, ≤ 64 vertices).
   - Bakes each leaf's world-space transform (ancestor chain × node
     local matrix) into POSITION + NORMAL vertex arrays.
   - Groups baked meshes under `<Label> - kidneys` / `<Label> - ureters` /
     `<Label> - bladder` parent nodes so the runtime classifier
     (`UrinarySystem.tsx`) can route each mesh to the correct region.
   - Applies `prune({ keepLeaves: false })` + `dedup()` to remove empty
     nodes and de-duplicate identical mesh buffers.
   - Registers `KHRDracoMeshCompression` and writes the final GLBs.

3. **Output files** (this directory):
   - `kidneys.glb` — Kidney L/R + Renal pelvis L/R (4 leaves)
   - `ureters.glb` — Ureter L/R (2 leaves)
   - `bladder.glb` — Urinary bladder + Urethra (2 leaves)

## Coordinate frame

All GLBs share the Z-Anatomy world frame (metres, Y-up, patient right = −X).
`UrinarySystem.tsx` applies `AT_SCALE = [100, 100, 100]` and
`AT_POSITION = [0, −92.3, 0]` at render time, placing the organs in
Anatomica's centimetre render frame with the pelvis at Y = 0.
