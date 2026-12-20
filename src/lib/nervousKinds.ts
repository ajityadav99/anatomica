import type { NervousRegion, NervousType } from '@/data/nervousMetadata';
import type { NervousSubregion } from '@/store/useAnatomyStore';

/**
 * ANATOMICA — telling nerve parts apart by name
 *
 * What kind of part something is decides its colour and which switch in the
 * sidebar shows it. The 3D view and the search both use these rules.
 */

// Refine a kind hint by leaf-name keywords. Used to (a) pull out plexus
// meshes from the surrounding spinal-nerve mat, (b) tag named distal
// nerves as `peripheral_nerve` even though they live under
// "Spinal nerves - peripheral", and (c) catch Z-Anatomy authoring quirks
// (e.g. ganglion meshes occasionally parented under the wrong subgroup).
function refineKindFromLeafName(rawName: string, fallback: NervousType): NervousType {
  const n = rawName.toLowerCase();
  // Order matters — first match wins. Most specific keywords first.
  if (/ventricle|ependyma|choroid plexus/.test(n)) return 'ventricle';
  if (/dura|arachnoid|pia|meninges/.test(n)) return 'meninges';
  if (/ganglion|ganglia/.test(n)) return 'ganglion';
  if (/sympathetic|parasympathetic|splanchnic|vagus.*branch|autonomic/.test(n)) return 'autonomic';
  if (/plexus/.test(n)) return 'plexus';
  if (
    /(median|ulnar|radial|musculocutaneous|axillary|sciatic|tibial|fibular|peroneal|femoral|obturator|saphenous|gluteal|pudendal|sural|phrenic|long thoracic|thoracodorsal|suprascapular|dorsal scapular|lateral antebrachial|medial antebrachial|posterior antebrachial|cutaneous antebrachial|brachial cutaneous|intercostal|iliohypogastric|ilioinguinal|genitofemoral) nerve/.test(n)
  ) {
    return 'peripheral_nerve';
  }
  if (/cranial nerve|olfactory|optic|oculomotor|trochlear|trigeminal|abducens|facial|vestibulocochlear|glossopharyngeal|vagus|accessory|hypoglossal/.test(n)) {
    return 'cranial_nerve';
  }
  if (/cerebellum|cerebellar|folia|vermis|culmen|lingula/.test(n)) return 'cerebellum';
  if (/medulla oblongata|pons|midbrain|brainstem|tectum|tegmentum|cerebral peduncle/.test(n)) {
    return 'brainstem';
  }
  if (/spinal cord|funiculus|fasciculus|posterior horn|anterior horn|intermediate zone/.test(n)) {
    return 'spinal_cord';
  }
  if (/cochlea|vestibule|tympanic|auditory tube|semicircular|stapes|incus|malleus|tympani|labyrinth/.test(n)) {
    return 'ear';
  }
  if (/eyeball|sclera|cornea|iris|lens|retina|vitreous|choroid|ciliary|pupillary|zonular|lacrimal|nasolacrimal|conjunctiva|eyelid/.test(n)) {
    return 'eye';
  }
  if (/cerebrum|cerebral|cortex|gyrus|sulcus|frontal lobe|parietal lobe|temporal lobe|occipital lobe|insula|limbic|telencephalon|diencephalon|thalamus|hypothalamus|striatum|caudate|putamen|globus|amygdala|hippocampus|fornix|corpus callosum|commissural|projection fibre|forebrain/.test(n)) {
    return 'brain';
  }
  return fallback;
}

/** What a part is, from its region, its group in the model and its own name. */
export function nervousKind(region: NervousRegion, group: string, name: string): NervousType {
  const subgroup = group.toLowerCase();
  // Region + subgroup → default kind, then refine by leaf-name keywords.
  let fallback: NervousType;
  if (region === 'central') {
    if (subgroup === 'cerebellum') fallback = 'cerebellum';
    else if (subgroup === 'brainstem') fallback = 'brainstem';
    else if (subgroup === 'spinal cord') fallback = 'spinal_cord';
    else if (subgroup === 'meninges') fallback = 'meninges';
    else if (subgroup === 'ependyma') fallback = 'ventricle';
    else fallback = 'brain'; // cerebrum + reticular + grey/white matter
  } else if (region === 'cranial') {
    fallback = 'cranial_nerve';
  } else if (region === 'peripheral') {
    if (subgroup === 'autonomic') fallback = 'autonomic';
    else if (subgroup === 'ganglia') fallback = 'ganglion';
    else fallback = 'spinal_nerve';
  } else {
    // sense region — eye vs ear by subgroup name
    if (
      subgroup === 'external ear'
      || subgroup === 'middle ear'
      || subgroup === 'internal ear'
    ) {
      fallback = 'ear';
    } else {
      fallback = 'eye';
    }
  }

  return refineKindFromLeafName(name, fallback);
}

// Map a mesh's (region, kind) pair to one of the 9 sub-region toggle
// keys, or null if it lives directly under a region master without a
// finer-grain toggle (cranial nerves are gated by their region master
// alone — there is no per-CN sub-toggle in the coarse hierarchy the
// user signed off on).
//
// Order matters: kind-based rules win over region-based rules so that a
// plexus mesh authored inside the "Spinal nerves" subgroup still routes
// to `pns_plexuses` rather than `pns_spinal_nerves`. Same logic for
// meninges/ventricle (always `cns_meninges`) and autonomic/ganglion
// (always `pns_autonomic`/`pns_ganglia`).
export function nervousSubregion(
  region: NervousRegion,
  kind: NervousType,
): NervousSubregion | null {
  // Kind-driven rules first — these win regardless of which subgroup the
  // mesh was authored under.
  if (kind === 'plexus') return 'pns_plexuses';
  if (kind === 'meninges' || kind === 'ventricle') return 'cns_meninges';
  if (kind === 'autonomic') return 'pns_autonomic';
  if (kind === 'ganglion') return 'pns_ganglia';
  if (kind === 'ear') return 'sense_ear';
  if (kind === 'eye') return 'sense_eye';

  // Region-driven fallbacks for the remaining kinds.
  if (region === 'central') {
    if (kind === 'spinal_cord') return 'cns_cord';
    // brain / cerebellum / brainstem all roll up into the single
    // `cns_brain` toggle per the coarse-hierarchy spec.
    return 'cns_brain';
  }
  if (region === 'peripheral') {
    // Default for anything in the peripheral region that wasn't already
    // pinned to plexus / autonomic / ganglion / meninges by kind.
    return 'pns_spinal_nerves';
  }
  // Cranial nerves have no sub-toggle.
  return null;
}
