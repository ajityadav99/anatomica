// ─── ANATOMICA — Neuron + Synapse lesson (Phase 16) ──────────────────
//
// Add to lessonsData.ts:
//   import { NEURON_LESSON } from './neuronLesson';
//   export const ALL_LESSONS = [ ...existing, NEURON_LESSON ];
//
// Steps flow with the action potential: soma → dendrite input → axon
// hillock summation → AP propagation along myelinated axon (saltatory)
// → axon terminal → magnified synapse → postsynaptic effect.

import type { Lesson } from './lessonsData';

export const NEURON_LESSON: Lesson = {
  id: 'nervous-neuron-tour',
  title: 'The Neuron — from input to synapse',
  subtitle: 'Follow one action potential from dendrite to postsynaptic receptor.',
  description:
    'A guided tour of one neuron — soma, dendrites, axon hillock, myelinated axon with nodes of Ranvier, axon terminal, and the magnified synapse. We follow a single action potential from input to release, then watch it light up postsynaptic receptors across the cleft.',
  systemId: 'nervous',
  estimatedMinutes: 7,
  steps: [
    {
      id: 'step-context',
      title: 'Open the magnified neuron',
      narration:
        'A single cortical neuron is about 50 micrometres across at the soma — too small to see at body scale. We open the magnified inset to the right of the body. The procedural geometry shows soma, dendrites, axon hillock, axon, myelin sheaths, nodes of Ranvier, and the axon terminal. A second callout further right magnifies the synapse.\n\nThe "AP: On" toggle in the panel makes the action potential pulse 1× per second so you can watch it travel.',
      setup: {
        enabledSystems: ['nervous'],
        cameraPreset: '1',
        neuronInsetVisible: true,
        selection: null,
      },
    },
    {
      id: 'step-soma',
      title: 'Soma — the metabolic centre',
      narration:
        'The cell body. Houses the nucleus and the protein-synthesis machinery (Nissl bodies = clumps of rough ER and free ribosomes). Everything the axon needs — receptors, channels, neurotransmitter-making enzymes — is made here and shipped along the axon by kinesin / dynein.',
      setup: { selection: { system: 'neuron', id: 'soma' } },
    },
    {
      id: 'step-dendrite',
      title: 'Dendrites — input collection',
      narration:
        'Branched processes that receive most synaptic input. Excitatory (EPSP) and inhibitory (IPSP) potentials summate along the dendritic tree as they travel passively toward the soma. Conduction is decremental — signal dies with distance — so distal inputs have less influence than proximal ones unless boosted by active dendritic currents.',
      setup: { selection: { system: 'neuron', id: 'dendrite_1' } },
    },
    {
      id: 'step-hillock',
      title: 'Axon hillock — the trigger zone',
      narration:
        'The cone where the axon emerges from the soma. Highest density of voltage-gated Na⁺ channels anywhere on the neuron, which means the lowest threshold for action-potential initiation. Summed dendritic potentials are integrated here — cross threshold and an AP fires; stay below and nothing happens. "All-or-nothing".',
      setup: { selection: { system: 'neuron', id: 'axon_hillock' } },
    },
    {
      id: 'step-axon',
      title: 'Axon — the output cable',
      narration:
        'The cylindrical process that carries the action potential away from the soma. Uniform diameter, no Nissl bodies (no protein synthesis), supports active regenerative propagation — each patch re-amplifies the AP. Conduction speed scales with diameter and myelination (Group A > B > C fibres).',
      setup: { selection: { system: 'neuron', id: 'axon' } },
    },
    {
      id: 'step-myelin',
      title: 'Myelin sheath — the insulator',
      narration:
        'Concentric wraps of oligodendrocyte (CNS) or Schwann-cell (PNS) membrane. Up to ~50 layers of pure lipid bilayer make each segment a high-resistance, low-capacitance insulator. Current can\'t leak out under the wrap, so the AP doesn\'t need to be regenerated between nodes. This is what multiple sclerosis (CNS) and Guillain-Barré (PNS) attack.',
      setup: { selection: { system: 'neuron', id: 'myelin_1' } },
    },
    {
      id: 'step-node',
      title: 'Node of Ranvier — saltatory leap',
      narration:
        'A ~1 µm gap between myelinated segments where the axon membrane is naked and crowded with voltage-gated Na⁺ channels. The AP "leaps" from node to node — saltatory conduction. Watch the cyan flashes travel down the axon in step with the 1 Hz AP loop. This is orders of magnitude faster than continuous propagation along an unmyelinated axon.',
      setup: { selection: { system: 'neuron', id: 'node_1' } },
    },
    {
      id: 'step-terminal',
      title: 'Axon terminal — vesicle release',
      narration:
        'The orange bouton at the end of the axon. When the AP arrives, voltage-gated Ca²⁺ channels open, Ca²⁺ floods in, and synaptic vesicles dock and fuse at the active zone via SNARE proteins. Botulinum and tetanus toxins cleave SNARE proteins — that\'s why they block neurotransmitter release.',
      setup: { selection: { system: 'neuron', id: 'axon_terminal' } },
    },
    {
      id: 'step-synapse-pre',
      title: 'Presynaptic terminal — the magnified view',
      narration:
        'The callout to the right shows the synapse magnified. The presynaptic terminal is the sending half — its active zone is the docking patch where vesicles fuse. The readily releasable pool (vesicles already at the membrane) fires within microseconds of Ca²⁺ entry; the reserve pool, tethered by synapsin, refills it.',
      setup: { selection: { system: 'neuron', id: 'presynaptic_terminal' } },
    },
    {
      id: 'step-vesicle',
      title: 'Synaptic vesicles — quanta of neurotransmitter',
      narration:
        'Each vesicle holds ~1000–10 000 neurotransmitter molecules — one quantum. The vesicular transporter (VMAT / VGAT / VGLUT / VAChT) loaded the vesicle in the first place; SNARE proteins ratchet it onto the membrane; Ca²⁺ triggers fusion. Reserpine depletes VMAT-loaded vesicles — that\'s how it blunts sympathetic transmission.',
      setup: { selection: { system: 'neuron', id: 'vesicle_1' } },
    },
    {
      id: 'step-cleft',
      title: 'Synaptic cleft — the 20-nm gap',
      narration:
        'The translucent ring is the cleft. Released neurotransmitter diffuses across in microseconds, binds postsynaptic receptors, and is then cleared by reuptake (SERT, DAT, NET, EAAT) or enzymatic breakdown (acetylcholinesterase in the cleft itself; MAO and COMT inside cells). Antidepressants and stimulants mostly act on these clearance steps.',
      setup: { selection: { system: 'neuron', id: 'synaptic_cleft' } },
    },
    {
      id: 'step-receptor',
      title: 'Postsynaptic receptors — the signal arrives',
      narration:
        'The magenta dots are receptor proteins on the postsynaptic membrane. Two big classes: ionotropic (fast, ms-scale, gated ion channels — AMPA / NMDA / nAChR / GABA-A) and metabotropic (slower, GPCRs — mGluR / GABA-B / muscarinic / D1/D2). Ionotropic generates EPSPs or IPSPs immediately; metabotropic modulates excitability over 100 ms to seconds.\n\nLong-term potentiation (LTP) — the cellular basis of memory — needs both AMPA and NMDA receptors firing together.',
      setup: { selection: { system: 'neuron', id: 'receptor_1' } },
    },
    {
      id: 'step-recap',
      title: 'Recap — dendrite to receptor',
      narration:
        'Input arrives at dendrites → summates along the dendritic tree → reaches the axon hillock → crosses threshold → AP fires → leaps node-to-node along the myelinated axon → arrives at the axon terminal → Ca²⁺ enters, vesicles fuse → neurotransmitter crosses the ~20 nm cleft → binds receptors → postsynaptic potential.\n\nOne neuron can fan out to thousands of targets (divergence) or thousands can converge on one neuron (convergence). 86 billion neurons × ~7000 synapses each = ~6 × 10¹⁴ connections in the human brain.',
      setup: { selection: null },
    },
  ],
};
