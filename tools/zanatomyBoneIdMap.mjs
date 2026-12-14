// ─── Z-ANATOMY → ANATOMICA BONE-ID MAPPING ──────────────────────────
//
// Translates Z-Anatomy SkeletalSystem100 leaf names into the
// English-snake-case bone IDs used by Anatomica's existing
// /public/models/bones/bone_{id}.glb URL contract.
//
// Three classification calls per leaf:
//
//   shouldSkip(leafName, topGroupName)  → true  ⇒ ignore (teeth handled
//                                                by dental.glb;
//                                                laryngeal/nasal
//                                                cartilages out of
//                                                scope for skeletal
//                                                pipeline)
//
//   bundleInto(leafName)                → string|null  ⇒ if non-null,
//                                                this leaf's mesh is
//                                                appended as another
//                                                primitive in the
//                                                returned bone's GLB
//                                                rather than emitting
//                                                its own (paranasal
//                                                sinuses, ethmoid air
//                                                cells).
//
//   nameToId(leafName)                  → string|null  ⇒ canonical ID;
//                                                null means "I don't
//                                                know how to map this"
//                                                (verifier flags it).
//
// Naming-convention rules (see existing IDs in src/data/boneMetadata.ts
// and public/models/bones/):
//
//   - All-lowercase, snake_case
//   - Side suffix `_l` or `_r` for paired bones (NOT `_left`/`_right`)
//   - Numeric ordinals as digits: `first` → `1`, `twelfth` → `12`
//   - Hand phalanges: `prox_phalanx_{1-5}_{l|r}`,
//     `mid_phalanx_{2-5}_{l|r}`,
//     `dist_phalanx_{1-5}_{l|r}`
//   - Foot phalanges (BP3D pattern): `prox_phalanx_toe_{1-5}_{l|r}`,
//     `mid_phalanx_toe_{2-5}_{l|r}`,
//     `dist_phalanx_toe_{1-5}_{l|r}`
//   - Carpals: `scaphoid`, `lunate`, `triquetral`, `pisiform`,
//     `trapezium`, `trapezoid`, `capitate`, `hamate`
//     (note: BP3D used `triquetral`, Z-Anatomy says "Triquetrum bone";
//      we keep BP3D's spelling for stability)
//   - Tarsals: `talus`, `calcaneus`, `navicular_foot`, `cuboid`,
//     `cuneiform_medial`, `cuneiform_intermediate`, `cuneiform_lateral`
//     (BP3D used `navicular_foot` — kept for stability)
//   - Sternum: `manubrium`, `sternum_body`, `xiphoid`
//   - Vertebrae: `c1_atlas`, `c2_axis`, `c3`–`c7`, `t1`–`t12`,
//     `l1`–`l5`, `sacrum`, `coccyx`
//   - Auxiliary (no BP3D equivalent): `costal_cartilage_{1-10}_{l|r}`,
//     `sesamoid_foot_{l|r}`

// ─── word-to-number ─────────────────────────────────────────────────
const ORDINAL = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
  sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
  eleventh: 11, twelfth: 12,
};
function ord(word) {
  return ORDINAL[word.toLowerCase()] ?? null;
}

// ─── side suffix detection ──────────────────────────────────────────
function splitSide(name) {
  const m = name.match(/^(.*)\.([lr])$/i);
  if (!m) return { stem: name, side: null };
  return { stem: m[1], side: m[2].toLowerCase() };
}

// ─── 1. SKIP rules ──────────────────────────────────────────────────
//
// Outright drop these leaves — they don't belong in the skeletal pipeline.
const SKIP_GROUPS = new Set([
  'Teeth.g',                  // outer teeth container (kept for safety)
  'Anterior teeth.g',         // handled by tools/preprocess-dental.mjs
  'Posterior teeth.g',        // handled by tools/preprocess-dental.mjs
  'Laryngeal cartilages.g',   // out of scope (future respiratory pass)
  'Nasal cartilages.g',       // out of scope (future respiratory pass)
]);

export function shouldSkip(_leafName, groupChain) {
  // groupChain = array of every *.g ancestor name (innermost first).
  for (const g of groupChain) if (SKIP_GROUPS.has(g)) return true;
  return false;
}

// ─── 2. BUNDLE rules ────────────────────────────────────────────────
//
// These leaves are anatomical sub-features of a parent bone (sinuses,
// air cells). Append their mesh to the parent's GLB rather than emitting
// a separate file. Returns the parent bone-id (which nameToId() also
// produces for the parent leaf).
export function bundleInto(leafName) {
  const lower = leafName.toLowerCase();
  // "Sinus of frontal bone" → frontal
  if (/^sinus of frontal bone$/i.test(leafName)) return 'frontal';
  // "Sinus of sphenoid bone" → sphenoid
  if (/^sinus of sphenoid bone$/i.test(leafName)) return 'sphenoid';
  // "Anterior cells of ethmoid bone.[lr]" → ethmoid (single GLB; ethmoid
  // is unpaired in BP3D ID space)
  if (/cells of ethmoid bone(\.[lr])?$/i.test(leafName)) return 'ethmoid';
  return null;
}

// ─── 3. nameToId ────────────────────────────────────────────────────
export function nameToId(leafName) {
  const { stem, side } = splitSide(leafName);
  const sideSuf = side ? `_${side}` : '';
  // Match against an explicit table FIRST — this is the authoritative
  // mapping. The fall-through generic transformer is never reached for
  // documented bones, only for novel ones we want to flag.

  // ─── Cranium ─────────────────────────────────────────────────────
  if (stem === 'Frontal bone') return 'frontal';
  if (stem === 'Parietal bone') return `parietal${sideSuf}`;
  if (stem === 'Occipital bone') return 'occipital';
  if (stem === 'Temporal bone') return `temporal${sideSuf}`;
  if (stem === 'Sphenoid bone') return 'sphenoid';
  if (stem === 'Ethmoid bone') return 'ethmoid';
  if (stem === 'Maxilla') return `maxilla${sideSuf}`;
  if (stem === 'Zygomatic bone') return `zygomatic${sideSuf}`;
  if (stem === 'Nasal bone') return `nasal${sideSuf}`;
  if (stem === 'Lacrimal bone') return `lacrimal${sideSuf}`;
  if (stem === 'Palatine bone') return `palatine${sideSuf}`;
  if (stem === 'Inferior nasal concha bone') return `inferior_concha${sideSuf}`;
  if (stem === 'Vomer') return 'vomer';

  // ─── Extracranial head + ossicles + hyoid ────────────────────────
  if (stem === 'Mandible') return 'mandible';
  if (stem === 'Hyoid bone') return 'hyoid';
  if (stem === 'Incus') return `incus${sideSuf}`;
  if (stem === 'Malleus') return `malleus${sideSuf}`;
  if (stem === 'Stapes') return `stapes${sideSuf}`;

  // ─── Vertebrae ───────────────────────────────────────────────────
  if (leafName === 'Atlas (C1)') return 'c1_atlas';
  if (leafName === 'Axis (C2)') return 'c2_axis';
  let m = leafName.match(/^Vertebra ([CTL])(\d+)$/);
  if (m) return `${m[1].toLowerCase()}${m[2]}`;
  if (leafName === 'Sacrum') return 'sacrum';
  if (leafName === 'Coccyx') return 'coccyx';

  // ─── Sternum ─────────────────────────────────────────────────────
  if (leafName === 'Manubrium of sternum') return 'manubrium';
  if (leafName === 'Body of sternum') return 'sternum_body';
  if (leafName === 'Xiphoid process') return 'xiphoid';

  // ─── Pelvis ──────────────────────────────────────────────────────
  if (stem === 'Hip bone') return `hip_bone${sideSuf}`;

  // ─── Ribs ────────────────────────────────────────────────────────
  // "First rib.l", "Twelfth rib.l" → rib_1_l, rib_12_l
  m = stem.match(/^([A-Za-z]+) rib$/);
  if (m) {
    const n = ord(m[1]);
    if (n) return `rib_${n}${sideSuf}`;
  }

  // Costal cartilages: "Costal cartilage of first rib.l" → costal_cartilage_1_l
  m = stem.match(/^Costal cartilage of ([A-Za-z]+) rib$/);
  if (m) {
    const n = ord(m[1]);
    if (n) return `costal_cartilage_${n}${sideSuf}`;
  }

  // ─── Pectoral girdle + free upper limb ───────────────────────────
  if (stem === 'Clavicle') return `clavicle${sideSuf}`;
  if (stem === 'Scapula') return `scapula${sideSuf}`;
  if (stem === 'Humerus') return `humerus${sideSuf}`;
  if (stem === 'Radius') return `radius${sideSuf}`;
  if (stem === 'Ulna') return `ulna${sideSuf}`;

  // Carpals (Z-Anatomy spelling → BP3D spelling)
  if (stem === 'Scaphoid bone') return `scaphoid${sideSuf}`;
  if (stem === 'Lunate bone') return `lunate${sideSuf}`;
  if (stem === 'Triquetrum bone') return `triquetral${sideSuf}`;
  if (stem === 'Pisiform bone') return `pisiform${sideSuf}`;
  if (stem === 'Trapezium bone') return `trapezium${sideSuf}`;
  if (stem === 'Trapezoid bone') return `trapezoid${sideSuf}`;
  if (stem === 'Capitate bone') return `capitate${sideSuf}`;
  if (stem === 'Hamate bone') return `hamate${sideSuf}`;

  // Metacarpals: "First metacarpal bone.l" → metacarpal_1_l
  m = stem.match(/^([A-Za-z]+) metacarpal bone$/);
  if (m) {
    const n = ord(m[1]);
    if (n) return `metacarpal_${n}${sideSuf}`;
  }

  // Hand phalanges
  // "Distal phalanx of first finger of hand.l"  → dist_phalanx_1_l
  // "Middle phalanx of fifth finger of hand.l"  → mid_phalanx_5_l
  // "Proximal phalanx of third finger of hand.l" → prox_phalanx_3_l
  m = stem.match(/^(Distal|Middle|Proximal) phalanx of ([A-Za-z]+) finger of hand$/);
  if (m) {
    const prefix = { Distal: 'dist', Middle: 'mid', Proximal: 'prox' }[m[1]];
    const n = ord(m[2]);
    if (n && prefix) return `${prefix}_phalanx_${n}${sideSuf}`;
  }

  // ─── Free lower limb + foot ──────────────────────────────────────
  if (stem === 'Femur') return `femur${sideSuf}`;
  if (stem === 'Patella') return `patella${sideSuf}`;
  if (stem === 'Tibia') return `tibia${sideSuf}`;
  if (stem === 'Fibula') return `fibula${sideSuf}`;

  // Tarsals
  if (stem === 'Talus') return `talus${sideSuf}`;
  if (stem === 'Calcaneus') return `calcaneus${sideSuf}`;
  if (stem === 'Navicular bone') return `navicular_foot${sideSuf}`;
  if (stem === 'Cuboid bone') return `cuboid${sideSuf}`;
  if (stem === 'Medial cuneiform bone') return `cuneiform_medial${sideSuf}`;
  if (stem === 'Intermediate cuneiform bone') return `cuneiform_intermediate${sideSuf}`;
  if (stem === 'Lateral cuneiform bone') return `cuneiform_lateral${sideSuf}`;

  // Metatarsals: "First metatarsal bone.l" → metatarsal_1_l
  m = stem.match(/^([A-Za-z]+) metatarsal bone$/);
  if (m) {
    const n = ord(m[1]);
    if (n) return `metatarsal_${n}${sideSuf}`;
  }

  // Foot phalanges (Z-Anatomy says "finger of foot"; BP3D uses "_toe_")
  m = stem.match(/^(Distal|Middle|Proximal) phalanx of ([A-Za-z]+) finger of foot$/);
  if (m) {
    const prefix = { Distal: 'dist', Middle: 'mid', Proximal: 'prox' }[m[1]];
    const n = ord(m[2]);
    if (n && prefix) return `${prefix}_phalanx_toe_${n}${sideSuf}`;
  }

  // Sesamoid bones of foot
  if (stem === 'Sesamoid bones of foot') return `sesamoid_foot${sideSuf}`;

  return null; // unmapped — verifier flags this
}

// ─── 4. utility: list every *.g ancestor of a node (innermost first) ──
export function ancestorGroupChain(node) {
  const out = [];
  let cur = node;
  while (cur) {
    const nm = cur.getName ? cur.getName() : '';
    if (nm && nm.endsWith('.g')) out.push(nm);
    cur = cur.getParentNode ? cur.getParentNode() : null;
  }
  return out;
}
