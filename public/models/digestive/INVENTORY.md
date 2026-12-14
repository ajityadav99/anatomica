# Digestive — GLB Inventory

Three regional GLBs render the digestive system. Each file is produced
by `tools/preprocess-digestive.mjs` from `tools/.cache/visceral.glb`
(the FBX2glTF conversion of Z-Anatomy's `VisceralSystem100.fbx`,
shared with the respiratory pipeline).

## Files

| GLB        | Region key       | Wrappers | Leaf meshes | Size  | Contents (as actually shipped from Z-Anatomy) |
|------------|------------------|----------|-------------|-------|-----------------------------------------------|
| `alimentary.glb`    | `alimentary`     | 7  | 41 | 559 KB | Mouth (uvula, gingiva, soft palate + label probes), Tongue, Salivary glands (parotid / sublingual / submandibular ± duct, both sides + accessory parotid), Esophagus, Stomach (fundus / body / antrum / pylorus / cardia / curvatures / walls), Small intestine (duodenum / jejunum), Large intestine (ascending / transverse / descending / sigmoid colon, cecum, vermiform appendix, taeniae coli) |
| `hepatobiliary.glb` | `hepatobiliary`  | 3  | 11 | 130 KB | Liver (8 Couinaud segments I–VIII + parent), Gallbladder, Bile duct |
| `pancreas.glb`      | `pancreas`       | 1  | 3  | 186 KB | Pancreas + Pancreatic duct (Wirsung) + Accessory pancreatic duct (Santorini) |

Two notes on what's **not** in these files (because Z-Anatomy's
`VisceralSystem100.fbx` doesn't ship them as separate meshes):

- **Teeth, Rectum, and Anal canal** — absent from the upstream visceral
  FBX entirely. The preprocessor logs a benign warning for each missing
  candidate group; they will be picked up automatically if a future
  Z-Anatomy export adds them.
- **Pharynx and Fauces** — present in the upstream FBX but already
  emitted by `tools/preprocess-respiratory.mjs` into
  `public/models/respiratory/upper.glb` (the pharynx is shared between
  the digestive and respiratory tracts). Adding them to the digestive
  GLBs as well would cause a duplicate render, so the digestive
  preprocessor deliberately skips them.

Mesh count per file depends on the leaf granularity of
`VisceralSystem100.fbx` — Z-Anatomy includes hundreds of named
peritoneal folds, vessels-in-mesentery and serosal patches that
inflate the leaf count well beyond the curated catalogue. Anything
not curated still highlights on hover and gets a prettified label,
but no description.

## Group-name convention

Inside each GLB the preprocessor renames the top-level groups so the
runtime classifier (`classifyDigestiveKind` in
`src/components/DigestiveSystem.tsx`) can tag each mesh by region and
kind. The convention is `${subgroup} - ${region}`, e.g.:

- `Mouth - alimentary` · `Tongue - alimentary` · `Stomach - alimentary`
- `Small intestine - alimentary` · `Large intestine - alimentary`
- `Liver - hepatobiliary` · `Gallbladder - hepatobiliary`
- `Pancreas - pancreas`

The dash-suffix region key matches the GLB filename and the
`visibleDigestiveRegions` slice in the Zustand store.

## Slug convention

Mesh leaves are tagged with a slug derived by `slugifyName` in
`DigestiveSystem.tsx` (lowercase, non-alphanumerics → `_`, side suffix
`.r` / `.l` → trailing `_r` / `_l`). Examples:

| Raw mesh name                | Slug                      |
|------------------------------|---------------------------|
| `Stomach`                    | `stomach`                 |
| `Body of stomach`            | `body_of_stomach`         |
| `Right lobe of liver`        | `right_lobe_of_liver`     |
| `Parotid gland.r`            | `parotid_gland_r`         |
| `Common bile duct`           | `common_bile_duct`        |
| `Vermiform appendix`         | `vermiform_appendix`      |

These slugs are the keys in `src/data/digestiveMetadata.ts` —
`getDigestiveById(slug)` is the runtime lookup used by the
DigestiveInfoPanel and DigestiveHoverTooltip components.

## How to (re)build

```sh
# 1. Download the source FBX (skip if cached from respiratory build)
curl -L -o VisceralSystem100.fbx \
  https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/VisceralSystem100.fbx

# 2. Convert FBX → glTF (skip if tools/.cache/visceral.glb already exists)
FBX2glTF -i VisceralSystem100.fbx -o tools/.cache/visceral --binary

# 3. Optional: confirm the digestive group names exist as expected
node tools/_tmp_inspect-digestive-source.mjs

# 4. Extract digestive subtrees + DRACO-encode regional GLBs
node tools/preprocess-digestive.mjs
```

The output GLBs land in `public/models/digestive/`. Once they exist
the runtime warning (`DigestiveAssetWarning`) hides itself
automatically and the meshes appear when the user toggles the
Digestive system on.
