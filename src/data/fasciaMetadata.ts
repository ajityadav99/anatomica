// ─── ANATOMICA — Fascia metadata (Phase 15) ──────────────────────────
//
// The fascia system is, like the integumentary system, microscopically
// layered tissue that's invisible at body scale. We render a magnified
// LIMB CROSS-SECTION procedurally (see FasciaSystem.tsx) showing every
// layer of connective-tissue investment around a representative limb —
// from skin down through superficial fascia, deep (investing) fascia,
// intermuscular septa, and the three sleeves wrapping each muscle.
//
// Two regional buckets:
//   • limb_cross_section — the magnified procedural cross-section block
//   • body_overview      — placeholder for future sourced fascial sheets
//                          (thoracolumbar, plantar aponeurosis, etc.)
//
// Six kinds:
//   • superficial_fascia  — subcutaneous loose connective tissue + fat
//   • deep_fascia         — dense investing fascia surrounding the limb
//   • intermuscular_septum — septa from deep fascia to bone, defining
//                            muscular compartments
//   • epimysium           — dense connective tissue around each muscle
//   • perimysium          — connective tissue around muscle fascicles
//   • endomysium          — fine connective tissue around individual fibres

export type FasciaRegion = 'limb_cross_section' | 'body_overview';

export type FasciaKind =
  | 'superficial_fascia'
  | 'deep_fascia'
  | 'intermuscular_septum'
  | 'epimysium'
  | 'perimysium'
  | 'endomysium'
  | 'compartment_muscle'
  | 'bone_core'
  | 'subcutaneous_fat'
  | 'skin_overlay';

export interface FasciaData {
  id: string;
  name: string;
  latin?: string;
  region: FasciaRegion;
  kind: FasciaKind;
  description: string;
  facts?: string[];
  clinicalPearl?: string;
}

// ─── COLOUR PALETTE ──────────────────────────────────────────────────
//
// Fascial tissues are mostly pearly-white/cream collagen with variable
// fat content. Compartment muscle is a neutral muscle red; bone core is
// the familiar cortical bone tone. Layered tones go cream → ivory →
// pearl so the user can read the depth from colour alone.

export const FASCIA_COLORS: Record<FasciaKind, string> = {
  skin_overlay:         '#d6b59c', // skin envelope reference (translucent)
  subcutaneous_fat:     '#f7e7a3', // adipose lobules (matches integumentary)
  superficial_fascia:   '#ead9b5', // loose CT + fat, slightly creamy
  deep_fascia:          '#e9e3d4', // dense pearly white investing layer
  intermuscular_septum: '#dac8a8', // septum (denser fibrous tan)
  epimysium:            '#d9d2c2', // pearly sheath of whole muscle
  perimysium:           '#c8b89a', // around fascicles (slightly darker)
  endomysium:           '#b39e7e', // around individual fibres (deepest tone)
  compartment_muscle:   '#a04444', // muscle belly (dark red)
  bone_core:            '#ece2c0', // cortical bone (matches skeletal palette)
};

// ─── CURATED CATALOGUE ───────────────────────────────────────────────

const ENTRIES: FasciaData[] = [
  {
    id: 'skin_overlay',
    name: 'Skin (reference)',
    region: 'limb_cross_section',
    kind: 'skin_overlay',
    description:
      'The outer cutaneous envelope shown here for orientation. Cross-section view: full skin layers (epidermis + dermis) are studied in the Integumentary System; here it just marks where "below the skin" begins.',
  },
  {
    id: 'subcutaneous_fat',
    name: 'Subcutaneous fat lobules',
    region: 'limb_cross_section',
    kind: 'subcutaneous_fat',
    description:
      'Adipose lobules of the hypodermis, embedded within the superficial fascia. Provide insulation, energy storage, and a cushion over deeper structures. Their distribution varies by sex (gynoid vs. android), region (subcutaneous abdomen vs. limbs), and total adiposity.',
  },
  {
    id: 'superficial_fascia',
    name: 'Superficial fascia',
    latin: 'Fascia superficialis / Tela subcutanea',
    region: 'limb_cross_section',
    kind: 'superficial_fascia',
    description:
      'A loose connective-tissue layer between the dermis and the deep fascia. Houses cutaneous nerves, superficial veins (e.g. the great saphenous vein, the cephalic and basilic veins), lymphatics, and lobules of subcutaneous fat. Highly mobile over the deep fascia — pinch your forearm skin to feel it slide.',
    facts: [
      'Contains cutaneous nerves, superficial veins, lymphatics, and adipose lobules.',
      'In the abdomen, has two named layers: fatty Camper\'s + membranous Scarpa\'s.',
      'Site of intradermal / subcutaneous injections (insulin, heparin, vaccines).',
    ],
    clinicalPearl:
      'In Scarpa\'s fascia of the lower abdomen, urine from a ruptured urethra can spread into the scrotum and perineum but is prevented from going to the thigh — basis of classic surgical findings in pelvic fracture.',
  },
  {
    id: 'deep_fascia',
    name: 'Deep (investing) fascia',
    latin: 'Fascia profunda',
    region: 'limb_cross_section',
    kind: 'deep_fascia',
    description:
      'A dense, white, sleeve-like layer of organised collagen that completely surrounds the muscles, bones, vessels and nerves of a limb. In the upper limb it is called the brachial and antebrachial fascia; in the lower limb the fascia lata (thigh) and crural fascia (leg). Septa from its inner surface partition each limb into discrete muscular compartments.',
    facts: [
      'Named per region: brachial fascia, antebrachial fascia, fascia lata, crural fascia.',
      'Fascia lata is unusually thick laterally → iliotibial tract (band).',
      'Sends intermuscular septa inward, defining limb compartments.',
    ],
    clinicalPearl:
      'A constraining deep fascia is what makes compartment syndrome dangerous: bleeding or oedema inside an unyielding fascial envelope raises pressure until perfusion stops. Treatment is fasciotomy.',
  },
  {
    id: 'intermuscular_septum_anterior',
    name: 'Anterior intermuscular septum',
    region: 'limb_cross_section',
    kind: 'intermuscular_septum',
    description:
      'A connective-tissue partition running from the deep fascia inward to attach to the bone, separating the anterior (flexor) muscular compartment from neighbouring compartments. In the arm, the medial and lateral intermuscular septa run from the brachial fascia to the humerus; analogues exist in the thigh (vastoadductor) and leg.',
  },
  {
    id: 'intermuscular_septum_posterior',
    name: 'Posterior intermuscular septum',
    region: 'limb_cross_section',
    kind: 'intermuscular_septum',
    description:
      'The septum separating the posterior (extensor) compartment from neighbouring compartments. Together with the anterior septum it completes the compartmentalisation of the limb cross-section.',
  },
  {
    id: 'epimysium',
    name: 'Epimysium',
    region: 'limb_cross_section',
    kind: 'epimysium',
    description:
      'A dense connective-tissue sheath enveloping the entire belly of an individual muscle, blending peripherally with the deep fascia and centrally with the muscle\'s tendon. Epimysium → perimysium → endomysium is the three-tier connective tissue arrangement that lets each muscle act as a coordinated mechanical unit.',
    facts: [
      'Outermost of the three muscle connective-tissue layers.',
      'Continuous with the tendon at the musculotendinous junction.',
    ],
  },
  {
    id: 'perimysium',
    name: 'Perimysium',
    region: 'limb_cross_section',
    kind: 'perimysium',
    description:
      'Connective tissue dividing each muscle into bundles called fascicles. Carries the blood vessels and nerves that supply the muscle fibres within each fascicle. The grain you can see in raw meat is the perimysium.',
    facts: [
      'Wraps muscle fascicles — bundles of muscle fibres.',
      'Carries the intramuscular blood vessels and nerves.',
    ],
  },
  {
    id: 'endomysium',
    name: 'Endomysium',
    region: 'limb_cross_section',
    kind: 'endomysium',
    description:
      'A fine reticular connective-tissue sheath surrounding each individual muscle fibre. Contains the capillary network and the nerve endings (motor end plates) that activate the fibre, plus the satellite cells responsible for muscle regeneration.',
    facts: [
      'Wraps individual muscle fibres.',
      'Hosts the capillary network and the motor end plates.',
      'Satellite cells beneath the endomysium drive muscle repair.',
    ],
  },
  {
    id: 'anterior_compartment_muscle',
    name: 'Anterior compartment muscle (flexors)',
    region: 'limb_cross_section',
    kind: 'compartment_muscle',
    description:
      'A representative muscle of the anterior (flexor) compartment, shown here to demonstrate compartmentalisation by intermuscular septa. In the arm: biceps brachii and brachialis. In the thigh: quadriceps. In the leg: tibialis anterior and toe extensors.',
  },
  {
    id: 'posterior_compartment_muscle',
    name: 'Posterior compartment muscle (extensors)',
    region: 'limb_cross_section',
    kind: 'compartment_muscle',
    description:
      'A representative muscle of the posterior (extensor) compartment. In the arm: triceps brachii. In the thigh: hamstrings. In the leg: gastrocnemius and soleus.',
  },
  {
    id: 'bone_core',
    name: 'Bone (humerus / femur)',
    region: 'limb_cross_section',
    kind: 'bone_core',
    description:
      'The bone at the centre of a typical limb cross-section — radius/ulna and humerus in the forearm/arm; femur, tibia/fibula in the thigh/leg. The intermuscular septa attach to its surface, anchoring the fascial compartmentalisation to a rigid scaffold.',
  },
];

export const ALL_FASCIA: FasciaData[] = ENTRIES;

const _map = new Map<string, FasciaData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Kind → region ──────────────────────────────────────────────────

const KIND_REGION: Record<FasciaKind, FasciaRegion> = {
  skin_overlay:         'limb_cross_section',
  subcutaneous_fat:     'limb_cross_section',
  superficial_fascia:   'limb_cross_section',
  deep_fascia:          'limb_cross_section',
  intermuscular_septum: 'limb_cross_section',
  epimysium:            'limb_cross_section',
  perimysium:           'limb_cross_section',
  endomysium:           'limb_cross_section',
  compartment_muscle:   'limb_cross_section',
  bone_core:            'limb_cross_section',
};

// ─── Kind → sidebar switch ──────────────────────────────────────────

/**
 * Which of the five sidebar switches shows each kind. The "context" switch
 * covers the bone and muscle, so the fascia can be seen on its own.
 */
export const FASCIA_LAYER: Record<
  FasciaKind,
  'superficial' | 'deep' | 'septa' | 'sheaths' | 'context'
> = {
  skin_overlay:         'superficial',
  subcutaneous_fat:     'superficial',
  superficial_fascia:   'superficial',
  deep_fascia:          'deep',
  intermuscular_septum: 'septa',
  epimysium:            'sheaths',
  perimysium:           'sheaths',
  endomysium:           'sheaths',
  compartment_muscle:   'context',
  bone_core:            'context',
};

// ─── Lookups ────────────────────────────────────────────────────────

export function getFasciaByIdStrict(id: string): FasciaData | undefined {
  return _map.get(id);
}

export function getFasciaById(id: string): FasciaData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  return {
    id,
    name: prettifyFasciaName(id),
    region: 'limb_cross_section',
    kind: 'deep_fascia',
    description: 'No curated entry for this structure yet.',
  };
}

export function prettifyFasciaName(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

// ─── UI labels ──────────────────────────────────────────────────────

export const FASCIA_REGION_LABEL: Record<FasciaRegion, string> = {
  limb_cross_section: 'Limb cross-section',
  body_overview:      'Body-wide sheets',
};

export const FASCIA_KIND_LABEL: Record<FasciaKind, string> = {
  skin_overlay:         'Skin (reference)',
  subcutaneous_fat:     'Subcutaneous fat',
  superficial_fascia:   'Superficial fascia',
  deep_fascia:          'Deep (investing) fascia',
  intermuscular_septum: 'Intermuscular septum',
  epimysium:            'Epimysium',
  perimysium:           'Perimysium',
  endomysium:           'Endomysium',
  compartment_muscle:   'Compartment muscle',
  bone_core:            'Bone (core)',
};

void KIND_REGION; // currently unused but kept for future fallback paths
