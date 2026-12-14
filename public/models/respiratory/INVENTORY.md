# Respiratory System — Parts Inventory

This file maps the user-facing respiratory parts checklist to the actual
runtime mesh slugs in `upper.glb`, `lower.glb`, and `lungs.glb`.

**Bottom line:** every part on the checklist is already present in the
Z-Anatomy assets we already pull. No third-party / open-source models
need to be sourced. The earlier confusion was a catalog-id mismatch
inside `src/data/respiratoryMetadata.ts` — the catalog has now been
realigned to the exact `slugifyName` outputs of the runtime GLBs and a
`RESPIRATORY_ALIASES` table covers the legacy / umbrella ids.

Status legend: ✅ present and curated · 🟡 covered via alias · ⚠ source
limitation noted · 🔗 owned by another system.

## Upper Airway (`upper.glb` — 13 leaves)

| Checklist part      | Runtime slug              | Verts | Status |
|---------------------|---------------------------|------:|:------:|
| Nasal cavity        | `mucosa_of_nasal_cavity`  | 4957  | ✅ (alias `nasal_cavity` → this) |
| Pharynx             | `nasopharynx`             |  978  | ✅ (split into 3 regions) |
|                     | `oropharynx`              | 1274  | ✅ (alias `pharynx` → this) |
|                     | `laryngopharynx`          | 1238  | ✅ |
| Larynx              | _(assembly)_              |   —   | 🟡 represented as the cartilage + epiglottis cluster — Z-Anatomy has no monolithic "larynx" mesh |
| Epiglottis          | `epiglottis`              | 1650  | ✅ |
| Thyroid cartilage   | `thyroid_cartilage`       | 2246  | ✅ |
| Cricoid cartilage   | `cricoid_cartilage`       |  948  | ✅ |
| Arytenoid (R/L)     | `arytenoid_cartilage_r/l` | 1909  | ✅ bonus cartilages now wired |
| Corniculate (R/L)   | `corniculate_cartilage_r/l`|   70 | ✅ bonus cartilages now wired |

Stragglers in source (low priority cleanup):
* ~~`Nose.j` (154v), `Pharynx.j` (104v)~~ — fixed. The visceral
  upper-airway sources now opt into `dropProbes: true` in
  `tools/preprocess-respiratory.mjs`, which prunes any mesh whose name
  ends in `.j` / `.i` (Z-Anatomy's label-leader convention) regardless
  of vertex count. Both probes were leaking through the 64-vert
  annotation filter and rendering as stray "wires" out of the nasal
  cavity and pharynx mucosa.
* `Thyrohyoid muscle.el/.er` (590v each) — extralaryngeal muscles
  Z-Anatomy groups under the larynx. They are skeletal muscle and
  duplicate what the muscular system already renders. Filter out by
  name in the upper-airway preprocessor pass if duplication shows in
  the viewer.

## Lower Airway (`lower.glb` — 29 leaves)

| Checklist part        | Runtime slug                     | Verts | Status |
|-----------------------|----------------------------------|------:|:------:|
| Trachea               | `trachea`                        | 2400  | ✅ |
| Right main bronchus   | `right_main_bronchus`            |  169  | ✅ |
| Left main bronchus    | `left_main_bronchus`             |  325  | ✅ |
| Bronchial tree        | _(29-leaf tree)_                 |   —   | ✅ alias `bronchial_tree` → `trachea` so the umbrella concept resolves |

The 29-leaf tree under the trachea covers:

* Right lobar/intermediate: `right_superior_lobar_bronchus` (169v),
  `middle_lobar_bronchus_r` (169v), `right_inferior_lobar_bronchus`
  (637v), `intermediate_bronchus_r` (169v).
* Left lobar: `left_superior_lobar_bronchus` (650v),
  `left_inferior_lobar_bronchus` (481v).
* Segmental (both sides) — apical/apicoposterior, anterior, posterior,
  lateral, medial, lingular (sup/inf), and basal (anterior, lateral,
  medial, posterior, anteromedial) — slugs of the form
  `<adj>_segmental_bronchus_of_<side>_lung_b<roman>` (e.g.
  `superior_segmental_bronchus_of_right_lung_bvi`). All 18 segmental
  bronchi present.

Anything finer than segmental (subsegmental, terminal, respiratory
bronchioles, alveolar ducts) is **not** in Z-Anatomy at the geometric
level — those would need a procedurally-generated tree if we ever want
to render them.

## Lungs & Pleura (`lungs.glb` — 6 leaves)

| Checklist part          | Runtime slug                       | Verts  | Status |
|-------------------------|------------------------------------|-------:|:------:|
| Right lung (whole)      | _(no mesh — 3 lobes)_              |   —    | 🟡 alias `right_lung` → `superior_lobe_of_right_lung`; toggle whole lung via the parent group in the sidebar |
| Left lung (whole)       | _(no mesh — 2 lobes)_              |   —    | 🟡 alias `left_lung` → `superior_lobe_of_left_lung` |
| Right upper lobe        | `superior_lobe_of_right_lung`      | 4064   | ✅ |
| Right middle lobe       | `middle_lobe_of_right_lung`        | 3838   | ✅ |
| Right lower lobe        | `inferior_lobe_of_right_lung`      | 4529   | ✅ |
| Left upper lobe         | `superior_lobe_of_left_lung`       | 4933   | ✅ (lingula included as upper-lobe geometry) |
| Left lower lobe         | `inferior_lobe_of_left_lung`       | 4872   | ✅ |
| Pleura                  | `pleura`                           | 56 160 | ✅ |
| Visceral pleura         | `pleura` (combined)                |   —    | ⚠ Z-Anatomy authors visceral + parietal as a single mesh; aliased to `pleura` and described as both layers in the same blurb. Splitting would require a new source or a re-author pass. |
| Parietal pleura         | `pleura` (combined)                |   —    | ⚠ same as above; alias `parietal_pleura` → `pleura`. |

## Diaphragm

The diaphragm is a skeletal muscle and lives in `MuscularSystem100.fbx`
(slug `diaphragm` inside the muscular system). The respiratory render
path does **not** load its own diaphragm mesh — the muscular system is
the single source of truth, and the respiratory info panel can describe
it via the alias resolver. 🔗 owned by Muscular System.

## Source provenance

All meshes above come from **Z-Anatomy** (CC BY-SA 4.0), distributed via
`VisceralSystem100.fbx` (airways, lung lobes, pleura) and
`SkeletalSystem100.fbx` (laryngeal cartilages, extracted into
`tools/.cache/laryngeal.glb` by `tools/extract-laryngeal-cache.mjs` and
re-baked into `upper.glb` by `tools/preprocess-respiratory.mjs`). See
`ATTRIBUTION.md` in this folder for the full credit line.

## What is *not* covered (would need new source if wanted)

* Respiratory bronchioles, terminal bronchioles, alveolar ducts,
  alveoli — not in Z-Anatomy as discrete meshes (they would need a
  procedural tree generator + alveolar sac instancing).
* Vasa privata of the lungs (bronchial circulation) — covered by the
  cardiovascular pull, not respiratory.
* Mediastinal pleura subdivisions, pleural recesses (costodiaphragmatic,
  costomediastinal) — geometry exists in the unified pleura mesh, but
  not as separable nodes.
* Distinct visceral / parietal pleura layers — see ⚠ above.
