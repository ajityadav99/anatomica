// ─── ANATOMICA — Neuron + Synapse (histology inset, Phase 16) ────────
//
// Second histology block. Unlike the nephron (model-driven), the neuron
// build is **primarily procedural** with an optional Versal CC BY model
// rendered as an aesthetic overlay:
//
//   * Procedural primary — soma, dendrites, axon hillock, axon,
//     myelin sheaths, nodes of Ranvier, axon terminal — all clickable
//     primitives built in NeuronSynapseInset.tsx.
//
//   * Procedural synapse inset — a callout from one axon terminal that
//     magnifies the synaptic cleft, showing the presynaptic terminal,
//     synaptic vesicles, neurotransmitters in the cleft, and the
//     postsynaptic receptors. Source models don't include synaptic
//     detail, so this is built from primitives.
//
//   * Optional model overlay — when /models/nervous/neuron.glb is
//     present (Sketchfab Versal, CC BY 4.0), the renderer draws it as
//     a low-opacity skin around the procedural geometry for visual
//     fidelity. The procedural parts remain the click targets.

export type NeuronKind =
  | 'soma'              // cell body
  | 'nucleus'           // inside the soma
  | 'dendrite'          // input branches
  | 'axon_hillock'      // initial segment
  | 'axon'              // unmyelinated stretch (or whole, when no myelin)
  | 'myelin'            // myelinated segment
  | 'node_of_ranvier'   // gap between myelinated segments
  | 'axon_terminal'     // bouton at axon tip
  | 'presynaptic_terminal'  // bouton magnified in the synapse inset
  | 'synaptic_vesicle'      // vesicle filled with neurotransmitter
  | 'synaptic_cleft'        // ~20-40 nm space
  | 'postsynaptic_membrane' // target cell membrane patch
  | 'postsynaptic_receptor'; // receptor protein on the membrane

export type NeuronZone =
  | 'cell_body'
  | 'dendrites'
  | 'axon'
  | 'synapse';

export interface NeuronData {
  /** Slug — matches userData.neuronId on the clickable mesh. */
  id: string;
  name: string;
  kind: NeuronKind;
  zone: NeuronZone;
  description: string;
  neet?: string[];
}

// Colour palette — pedagogical hues that distinguish input → processing →
// output flow. Procedural parts get the same colours as their model-
// derived counterparts so a hybrid render still reads consistently.
export const NEURON_COLORS: Record<NeuronKind, string> = {
  // Soma — warm purple, the "processor" body.
  soma:                  '#7b5fb0',
  // Nucleus — a darker violet to read as a denser core inside the soma.
  nucleus:               '#4a3672',
  // Dendrites — green, signalling INPUT.
  dendrite:              '#5cae6f',
  // Axon hillock — bright orange, the "trigger zone" where APs initiate.
  axon_hillock:          '#e08d3a',
  // Axon — neutral grey-blue trunk (so the colourful nodes/terminals pop).
  axon:                  '#7a8aa0',
  // Myelin — pale ivory, fatty insulating wrap.
  myelin:                '#e8e0c4',
  // Nodes of Ranvier — bright cyan, the AP "leap" points.
  node_of_ranvier:       '#3fc1d9',
  // Axon terminal — saturated orange-red, output bouton.
  axon_terminal:         '#d85a3a',
  // Presynaptic terminal (synapse callout) — same hue as axon_terminal
  // for continuity, slightly lighter so the callout reads as magnified.
  presynaptic_terminal:  '#e9745a',
  // Synaptic vesicles — yellow dots floating in the bouton.
  synaptic_vesicle:      '#f4d35e',
  // Synaptic cleft — translucent teal "gap" between the two membranes.
  synaptic_cleft:        '#6cdcd0',
  // Postsynaptic membrane — muted magenta, the receiving cell's wall.
  postsynaptic_membrane: '#c267a6',
  // Postsynaptic receptors — saturated magenta dots embedded in the
  // membrane, primed to bind released neurotransmitter.
  postsynaptic_receptor: '#9c2c7c',
};

// ─── Curated catalogue ───────────────────────────────────────────────────

const ENTRIES: NeuronData[] = [
  // ── Cell body ───────────────────────────────────────────────────────
  {
    id: 'soma',
    name: 'Soma (cell body)',
    kind: 'soma',
    zone: 'cell_body',
    description:
      'The metabolic centre of the neuron. Contains the nucleus, ribosomes, rough endoplasmic reticulum (Nissl bodies), Golgi apparatus, mitochondria, and the cytoskeleton that maintains the cell\'s shape. Synthesises all the proteins the cell needs — including the membrane channels, vesicle proteins, and neurotransmitter-synthesising enzymes — and ships them out along the axon by axonal transport.',
    neet: [
      'Cytoplasmic Nissl bodies are clumped rough ER + free ribosomes — a histological hallmark of neurons.',
      'Axonal transport: anterograde (kinesin, along microtubules) carries cargo out; retrograde (dynein) brings it back.',
      'No mitotic activity in mature neurons — DNA damage cannot be diluted by cell division.',
      'Size: typical cortical neuron soma ~10–30 µm, motor neuron soma up to ~100 µm.',
    ],
  },
  {
    id: 'nucleus',
    name: 'Nucleus',
    kind: 'nucleus',
    zone: 'cell_body',
    description:
      'Large, central, pale-staining nucleus with a prominent nucleolus — a giveaway under the microscope that you\'re looking at a neuron. Houses the cell\'s genome and the transcriptional machinery that drives ongoing protein synthesis. Active throughout the neuron\'s lifetime even though mature neurons no longer divide.',
    neet: [
      'Centrally placed, vesicular ("open chromatin") with a distinct nucleolus.',
      'Prominent nucleolus reflects high rates of rRNA synthesis — neurons make a lot of protein.',
      'Chromatolysis = dispersal of Nissl bodies after axotomy; the nucleus shifts to the periphery.',
    ],
  },

  // ── Dendrites ───────────────────────────────────────────────────────
  {
    id: 'dendrite',
    name: 'Dendrite',
    kind: 'dendrite',
    zone: 'dendrites',
    description:
      'Branched, tapering processes radiating from the soma. They are the primary site of synaptic input — most synapses on a neuron land on dendrites or their tiny protrusions (dendritic spines). Local potentials generated by inhibitory and excitatory synapses summate along the dendritic tree as they propagate toward the soma and axon hillock, where the decision to fire an action potential is made.',
    neet: [
      'Dendrites contain Nissl bodies (rough ER) — unlike the axon, which does not.',
      'Dendritic spines are postsynaptic; their density and shape change with learning (synaptic plasticity).',
      'Both spatial and temporal summation of postsynaptic potentials happen on dendrites before reaching the hillock.',
      'Conduction is passive (electrotonic) and decremental — signal dies with distance.',
    ],
  },

  // ── Axon ────────────────────────────────────────────────────────────
  {
    id: 'axon_hillock',
    name: 'Axon hillock (trigger zone)',
    kind: 'axon_hillock',
    zone: 'axon',
    description:
      'The cone-shaped region where the axon emerges from the soma. Its membrane carries the highest density of voltage-gated sodium channels in the neuron, which makes it the location with the lowest threshold for triggering an action potential. Summed postsynaptic potentials arriving from the dendrites and soma are integrated here — if the resulting depolarisation crosses threshold, an AP is generated and travels down the axon.',
    neet: [
      'Highest density of voltage-gated Na⁺ channels in the neuron.',
      'Lowest threshold for AP generation — the "decision-making" site.',
      'All-or-nothing: subthreshold summation produces no AP; above threshold, an AP of fixed amplitude fires.',
      'Lacks Nissl bodies (no rough ER) — same as the axon itself.',
    ],
  },
  {
    id: 'axon',
    name: 'Axon',
    kind: 'axon',
    zone: 'axon',
    description:
      'The long, cylindrical process that carries the action potential from the cell body to the axon terminals. Unlike dendrites, the axon is uniform in diameter, lacks rough ER (and therefore Nissl bodies), and supports active, regenerative propagation — each patch of membrane re-amplifies the AP via voltage-gated Na⁺/K⁺ channels. Conduction velocity scales with axon diameter and degree of myelination (Group A fibres > B > C).',
    neet: [
      'No rough ER (no Nissl bodies) and no protein synthesis — relies on axonal transport.',
      'Propagation is active and non-decremental — AP amplitude stays constant along the axon.',
      'Conduction velocity ∝ diameter (and ∝ myelination presence).',
      'Group A fibres (myelinated, large) conduct fastest; Group C (unmyelinated, small) slowest.',
    ],
  },
  {
    id: 'myelin_sheath',
    name: 'Myelin sheath',
    kind: 'myelin',
    zone: 'axon',
    description:
      'Concentric wraps of plasma membrane laid down by oligodendrocytes (in the CNS) or Schwann cells (in the PNS). Each cell wraps a segment of the axon dozens of times, displacing nearly all cytoplasm so the sheath becomes essentially pure lipid bilayer — a high-resistance, low-capacitance insulator that prevents charge from leaking out of the membrane between nodes. Demyelinating diseases (MS, Guillain-Barré) disrupt this insulation and slow or block conduction.',
    neet: [
      'CNS myelin: oligodendrocyte — one cell wraps up to ~50 segments on different axons.',
      'PNS myelin: Schwann cell — one cell wraps ONE segment of one axon.',
      'Lipid-rich (cholesterol + galactocerebroside + sphingomyelin).',
      'Multiple sclerosis = CNS demyelination; Guillain-Barré = PNS demyelination.',
    ],
  },
  {
    id: 'node_of_ranvier',
    name: 'Node of Ranvier',
    kind: 'node_of_ranvier',
    zone: 'axon',
    description:
      'A short (~1 µm) gap between adjacent myelinated segments where the axon membrane is naked and densely packed with voltage-gated Na⁺ channels. The action potential "leaps" from node to node — saltatory conduction — by depolarising the next node electrotonically through the low-capacitance internodal segment. This dramatically speeds conduction without proportionally increasing axon diameter.',
    neet: [
      'Saltatory conduction = AP jumps node to node; orders of magnitude faster than continuous propagation.',
      'Internode length is ~1 mm for large myelinated axons; node is ~1 µm.',
      'Highest density of voltage-gated Na⁺ channels on the entire axon is here.',
      'Demyelination unmasks K⁺ channels under the old myelin and slows or blocks the AP.',
    ],
  },
  {
    id: 'axon_terminal',
    name: 'Axon terminal (bouton)',
    kind: 'axon_terminal',
    zone: 'axon',
    description:
      'The expanded tip at the end of an axon branch. Houses mitochondria, the synaptic-vesicle pool, voltage-gated Ca²⁺ channels, and the SNARE machinery for vesicle fusion. When an AP arrives, Ca²⁺ flows in, triggers vesicle docking and fusion at the active zone, and releases neurotransmitter into the synaptic cleft. A single neuron can have thousands of such terminals fanning out to thousands of target cells (divergence) or converging onto one target (convergence).',
    neet: [
      'Action potential → voltage-gated Ca²⁺ channels open → vesicle fusion (SNARE).',
      'Tetanus toxin / botulinum toxin cleave SNARE proteins — block neurotransmitter release.',
      'Quantal release — one vesicle = one quantum of neurotransmitter.',
      'Divergence: one neuron → thousands of targets. Convergence: thousands of inputs → one neuron.',
    ],
  },

  // ── Synapse (procedural inset) ─────────────────────────────────────
  {
    id: 'presynaptic_terminal',
    name: 'Presynaptic terminal',
    kind: 'presynaptic_terminal',
    zone: 'synapse',
    description:
      'The "sending" half of the synapse — a magnified view of the axon terminal you just saw on the parent neuron. The active zone is the patch of membrane where vesicles dock and fuse; immediately adjacent is the readily releasable pool (a small group of vesicles primed for fast release), with a larger reserve pool tethered further back by synapsin. When an action potential arrives, voltage-gated Ca²⁺ channels at the active zone open, Ca²⁺ floods in, and vesicle fusion follows within microseconds.',
    neet: [
      'Active zone = vesicle docking + fusion site, opposite a postsynaptic density.',
      'Two vesicle pools: readily-releasable (immediate) and reserve (synapsin-tethered).',
      'Calcium influx and exocytosis are completed in <1 ms after the AP arrives.',
      'Synaptic delay ≈ 0.5 ms, almost entirely due to Ca²⁺ entry + vesicle fusion.',
    ],
  },
  {
    id: 'synaptic_vesicle',
    name: 'Synaptic vesicle',
    kind: 'synaptic_vesicle',
    zone: 'synapse',
    description:
      'A small (~40 nm) lipid vesicle inside the presynaptic terminal, packed with one neurotransmitter (glutamate, GABA, ACh, dopamine, etc., depending on the neuron). Vesicles are loaded by vesicular transporters (VMAT, VGAT, VGLUT, VAChT) and stored ready for release. Each vesicle holds ~1000–10 000 neurotransmitter molecules — one quantum of release.',
    neet: [
      'Vesicular loaders: VMAT (monoamines), VGAT (GABA + glycine), VGLUT (glutamate), VAChT (acetylcholine).',
      'Quantal hypothesis (Katz): one vesicle = one quantum.',
      'Reserpine depletes VMAT-loaded vesicles → blunts sympathetic + serotonergic transmission.',
      'After fusion, vesicle membrane is recycled by clathrin-mediated endocytosis.',
    ],
  },
  {
    id: 'synaptic_cleft',
    name: 'Synaptic cleft',
    kind: 'synaptic_cleft',
    zone: 'synapse',
    description:
      'The ~20–40 nm gap between the presynaptic and postsynaptic membranes. Released neurotransmitter diffuses across this narrow space in microseconds, binds receptors on the postsynaptic membrane, and is then cleared by reuptake transporters (SERT, DAT, NET, EAAT), enzymatic degradation (acetylcholinesterase, monoamine oxidase), or diffusion. The cleft is so narrow that the post-AP postsynaptic effect begins within ~0.5 ms.',
    neet: [
      'Width: ~20–40 nm.',
      'Acetylcholinesterase in the cleft degrades ACh in <1 ms — neostigmine inhibits it (used in myasthenia gravis).',
      'Reuptake transporters: SERT (serotonin), DAT (dopamine), NET (norepinephrine), EAAT (glutamate) — antidepressant + stimulant targets.',
      'COMT and MAO also clear monoamines (intracellularly + extracellularly respectively).',
    ],
  },
  {
    id: 'postsynaptic_membrane',
    name: 'Postsynaptic membrane',
    kind: 'postsynaptic_membrane',
    zone: 'synapse',
    description:
      'The patch of target-cell membrane directly opposite the active zone, identifiable by the thick postsynaptic density (PSD) underneath. The PSD is a meshwork of scaffolding proteins (PSD-95, gephyrin), receptors, and signalling enzymes that anchor receptor positioning and downstream signalling. Excitatory PSDs (asymmetric, type I synapses) are thicker than inhibitory ones (symmetric, type II).',
    neet: [
      'Postsynaptic density (PSD) is electron-dense on EM — scaffolds receptors and signalling enzymes.',
      'Type I (asymmetric) synapses are excitatory (usually glutamatergic).',
      'Type II (symmetric) synapses are inhibitory (usually GABAergic or glycinergic).',
      'Long-term potentiation (LTP) increases AMPA receptor insertion into the PSD.',
    ],
  },
  {
    id: 'postsynaptic_receptor',
    name: 'Postsynaptic receptor',
    kind: 'postsynaptic_receptor',
    zone: 'synapse',
    description:
      'The receptor protein embedded in the postsynaptic membrane. Two broad classes — ionotropic (ligand-gated ion channel, fast, ms-scale, e.g. AMPA / NMDA / nicotinic / GABA-A) and metabotropic (G-protein-coupled receptor, slow, 100 ms–seconds, e.g. mGluR, GABA-B, muscarinic, dopamine D1/D2). The ionotropic class produces excitatory or inhibitory postsynaptic potentials (EPSP / IPSP); the metabotropic class modulates excitability over longer timescales.',
    neet: [
      'Ionotropic = fast, direct ion flow (AMPA, NMDA, nAChR, GABA-A, glycine).',
      'Metabotropic = slower, GPCR-mediated (mGluR, GABA-B, mAChR, D1/D2).',
      'AMPA → fast EPSP; NMDA → slower EPSP, voltage-dependent (Mg²⁺ block).',
      'GABA-A → Cl⁻ influx → IPSP (benzodiazepines + barbiturates modulate this).',
      'LTP at glutamatergic synapses requires AMPA + NMDA co-activation.',
    ],
  },
];

export const ALL_NEURON: NeuronData[] = ENTRIES;

const _map = new Map<string, NeuronData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Kind-level generic fallback ─────────────────────────────────────

type KindGeneric = Pick<NeuronData, 'zone' | 'description'>;

const KIND_GENERICS: Record<NeuronKind, KindGeneric> = {
  soma:                  { zone: 'cell_body', description: 'The metabolic centre of the neuron — houses the nucleus and synthesises all the cell\'s proteins.' },
  nucleus:               { zone: 'cell_body', description: 'The neuron\'s nucleus — large, central, pale, with a prominent nucleolus.' },
  dendrite:              { zone: 'dendrites', description: 'An input branch of the neuron. Receives most synaptic input; signal sums along the tree as it propagates to the soma.' },
  axon_hillock:          { zone: 'axon',      description: 'The cone-shaped trigger zone where the axon leaves the soma. Highest density of voltage-gated Na⁺ channels — lowest AP threshold.' },
  axon:                  { zone: 'axon',      description: 'The neuron\'s output cable. Carries action potentials from the hillock to the axon terminals.' },
  myelin:                { zone: 'axon',      description: 'Lipid-rich insulating wraps of oligodendrocyte (CNS) or Schwann-cell (PNS) membrane that speed conduction.' },
  node_of_ranvier:       { zone: 'axon',      description: 'A naked, channel-dense gap between myelin segments — the leap-point for saltatory conduction.' },
  axon_terminal:         { zone: 'axon',      description: 'The output bouton where vesicles fuse and release neurotransmitter into the synaptic cleft.' },
  presynaptic_terminal:  { zone: 'synapse',   description: 'The sending half of the synapse — magnified view of the axon terminal with its active zone and vesicle pools.' },
  synaptic_vesicle:      { zone: 'synapse',   description: 'A ~40 nm vesicle filled with one type of neurotransmitter, primed for fusion when Ca²⁺ floods in.' },
  synaptic_cleft:        { zone: 'synapse',   description: 'The ~20–40 nm gap between presynaptic and postsynaptic membranes that neurotransmitter crosses in microseconds.' },
  postsynaptic_membrane: { zone: 'synapse',   description: 'The receiving cell\'s membrane patch, marked by the electron-dense postsynaptic density (PSD).' },
  postsynaptic_receptor: { zone: 'synapse',   description: 'The receptor protein on the postsynaptic membrane — either ionotropic (fast) or metabotropic (slower, GPCR).' },
};

function classifyKindFromSlug(slug: string): NeuronKind {
  if (/postsynaptic.*receptor|receptor/.test(slug)) return 'postsynaptic_receptor';
  if (/postsynaptic/.test(slug)) return 'postsynaptic_membrane';
  if (/cleft/.test(slug)) return 'synaptic_cleft';
  if (/vesicle/.test(slug)) return 'synaptic_vesicle';
  if (/presynaptic/.test(slug)) return 'presynaptic_terminal';
  if (/axon.*terminal|bouton/.test(slug)) return 'axon_terminal';
  if (/node|ranvier/.test(slug)) return 'node_of_ranvier';
  if (/myelin/.test(slug)) return 'myelin';
  if (/hillock/.test(slug)) return 'axon_hillock';
  if (/axon/.test(slug)) return 'axon';
  if (/dendrit/.test(slug)) return 'dendrite';
  if (/nucleus/.test(slug)) return 'nucleus';
  if (/soma|cell_body/.test(slug)) return 'soma';
  return 'soma';
}

export function getNeuronByIdStrict(id: string): NeuronData | undefined {
  return _map.get(id);
}

export function getNeuronById(id: string): NeuronData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  // Procedural parts that are multi-instance (dendrite_1..5, myelin_1..6,
  // node_1..5, vesicle_1..8, receptor_1..6) share an anatomical role
  // with a curated prototype of the same kind. Inherit the curated
  // entry's description + NEET hooks rather than collapsing to the
  // sparser kind-generic. Caller can still distinguish via
  // getNeuronByIdStrict if needed (e.g. for the "Kind-level entry"
  // InfoPanel badge).
  const prototype = ENTRIES.find((e) => e.kind === kind);
  if (prototype) {
    return {
      id,
      name: prettifyNeuronName(id),
      kind,
      zone: prototype.zone,
      description: prototype.description,
      neet: prototype.neet,
    };
  }
  const generic = KIND_GENERICS[kind];
  return {
    id,
    name: prettifyNeuronName(id),
    kind,
    zone: generic.zone,
    description: generic.description,
  };
}

export function prettifyNeuronName(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bOf\b/g, 'of')
    .trim();
}

export const NEURON_KIND_LABEL: Record<NeuronKind, string> = {
  soma:                  'Soma',
  nucleus:               'Nucleus',
  dendrite:              'Dendrite',
  axon_hillock:          'Axon hillock',
  axon:                  'Axon',
  myelin:                'Myelin sheath',
  node_of_ranvier:       'Node of Ranvier',
  axon_terminal:         'Axon terminal',
  presynaptic_terminal:  'Presynaptic terminal',
  synaptic_vesicle:      'Synaptic vesicle',
  synaptic_cleft:        'Synaptic cleft',
  postsynaptic_membrane: 'Postsynaptic membrane',
  postsynaptic_receptor: 'Postsynaptic receptor',
};

export const NEURON_ZONE_LABEL: Record<NeuronZone, string> = {
  cell_body:  'Cell body',
  dendrites:  'Dendritic input',
  axon:       'Axon (output)',
  synapse:    'Synapse (magnified)',
};

/**
 * Attribution for the optional Versal model overlay (CC BY 4.0). Even
 * when the GLB isn't present, the InfoPanel still surfaces this so users
 * understand the visual reference the procedural model is mimicking.
 */
export const NEURON_ATTRIBUTION = {
  title:   'Neuron',
  author:  'Versal',
  license: 'CC BY 4.0',
  url:     'https://sketchfab.com/3d-models/neuron-d40557a1e4154267b78117433bc51296',
  note:    'Optional aesthetic overlay. The procedural geometry remains the source of truth for click targets.',
};
