# Lymphatic System — Attribution

## Source

**Z-Anatomy** (PC-Version)
- File: `LymphoidOrgans100.fbx`
- Licence: **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**
- Project: <https://www.z-anatomy.com>
- Repository: <https://github.com/Z-Anatomy/Z-Anatomy>

## Build pipeline

1. **Conversion** — `FBX2glTF v0.9.7` with flags
   `-k position -k normal --khr-materials-unlit --binary`
   produces `tools/.cache/lymphatic.glb`.

2. **Preprocessing** — `tools/preprocess-lymphatic.mjs`:
   - Walks the source scene tree, locates each source group by name.
   - Recursively collects leaf mesh nodes, dropping Z-Anatomy's
     annotation markers (`.j` / `.i` suffix, ≤ 64 vertices).
   - Bakes each leaf's world-space transform (ancestor chain × node
     local matrix) into POSITION + NORMAL vertex arrays.
   - Groups baked meshes under `<Label> - organs` / `<Label> - nodes`
     parent nodes so the runtime classifier (`LymphaticSystem.tsx`) can
     route each mesh to the correct region.
   - Applies `prune({ keepLeaves: false })` + `dedup()` to remove
     empty nodes and de-duplicate identical mesh buffers.
   - Registers `KHRDracoMeshCompression` and writes the final GLBs.

3. **Output files** (this directory):
   - `organs.glb` — spleen, thymus, palatine/pharyngeal/lingual/tubal tonsils
   - `nodes.glb`  — regional lymph-node clusters, thoracic duct, right
                    lymphatic duct, cisterna chyli

## Coordinate frame

All GLBs share the Z-Anatomy world frame (metres, Y-up, patient right = −X).
`LymphaticSystem.tsx` applies `AT_SCALE = [100, 100, 100]` and
`AT_POSITION = [0, −92.3, 0]` at render time, placing the organs in
Anatomica's centimetre render frame with the pelvis at Y = 0.
