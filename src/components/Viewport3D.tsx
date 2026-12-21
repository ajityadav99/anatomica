'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { Environment } from '@react-three/drei';
import SceneLighting from './SceneLighting';
import CameraController from './CameraController';
import HumanSilhouette from './HumanSilhouette';
import SkeletalSystem from './SkeletalSystem';
import MuscularSystem from './MuscularSystem';
import CirculatorySystem from './CirculatorySystem';
import RespiratorySystem from './RespiratorySystem';
import AlveolarExchangeInset from './AlveolarExchangeInset';
import LungGasExchangeCue from './LungGasExchangeCue';
import DigestiveSystem from './DigestiveSystem';
import FoodBolusParticles from './FoodBolusParticles';
import NervousSystem from './NervousSystem';
import NeuronSynapseInset from './NeuronSynapseInset';
import LymphaticSystem from './LymphaticSystem';
import UrinarySystem from './UrinarySystem';
import NephronInset from './NephronInset';
import ReproductiveSystem from './ReproductiveSystem';
import FemaleReproductiveSystem from './FemaleReproductiveSystem';
import EndocrineSystem from './EndocrineSystem';
import IntegumentarySystem from './IntegumentarySystem';
import ArticularSystem from './ArticularSystem';
import FasciaSystem from './FasciaSystem';
import BodyViews from './BodyViews';
import ModelErrorBoundary from './ModelErrorBoundary';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { currentLook } from '@/lib/backgrounds';

/**
 * Main 3D viewport — renders the Three.js scene with lighting, camera, and models.
 * Includes environment map for realistic glass/translucent material reflections.
 */
export default function Viewport3D() {
  const look = useAnatomyStore(currentLook);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  // "isolate" keeps the labels in the 3D scene behind the panels and the search label.
  return (
    <div className={`isolate w-full h-full ${look.page}`}>
      <Canvas
        camera={{
          position: [0, 0, 280],
          fov: 40,
          near: 0.1,
          far: 2000,
        }}
        shadows
        gl={{
          antialias: true,
          toneMapping: 3, // ACESFilmicToneMapping
          toneMappingExposure: xrayMode ? look.xrayExposure : look.exposure,
        }}
        dpr={[1, 2]}
      >
        <Suspense fallback={null}>
          <SceneLighting />
          <CameraController />
          <ModelErrorBoundary name="HumanSilhouette"><HumanSilhouette /></ModelErrorBoundary>

          {/* Phase 1: Skeletal System */}
          <ModelErrorBoundary name="SkeletalSystem"><SkeletalSystem /></ModelErrorBoundary>

          {/* Phase 2: Muscular System (MVP) */}
          <ModelErrorBoundary name="MuscularSystem"><MuscularSystem /></ModelErrorBoundary>

          {/* Phase 3: Cardiovascular System (heart + major vessels) */}
          <ModelErrorBoundary name="CirculatorySystem"><CirculatorySystem /></ModelErrorBoundary>

          {/* Phase 4: Respiratory System (airways + lungs + diaphragm) */}
          <ModelErrorBoundary name="RespiratorySystem"><RespiratorySystem /></ModelErrorBoundary>

          {/* Phase 17: Alveolar-capillary gas exchange. A subtle O₂/CO₂ cue
              over the lungs in the main scene + a magnified inset (left of
              body) showing the membrane swap. Both self-gate on the
              respiratory system + oxygenExchangeEnabled; the inset also needs
              alveolarInsetVisible. */}
          <ModelErrorBoundary name="LungGasExchangeCue"><LungGasExchangeCue /></ModelErrorBoundary>
          <ModelErrorBoundary name="AlveolarExchangeInset"><AlveolarExchangeInset /></ModelErrorBoundary>

          {/* Phase 5: Digestive System (alimentary canal + liver + pancreas) */}
          <ModelErrorBoundary name="DigestiveSystem"><DigestiveSystem /></ModelErrorBoundary>

          {/* Phase 5b: Food-bolus journey — single bolus travels the GI tract
              triggered by the peristalsis flag. Colour & spread morph through
              food → chyme → feces as the bolus crosses station boundaries.
              Self-gates on digestive enabled + bolusEnabled; freezes when
              peristalsis is paused. */}
          <ModelErrorBoundary name="FoodBolusParticles"><FoodBolusParticles /></ModelErrorBoundary>

          {/* Phase 6: Nervous System (brain + cord + cranial / peripheral nerves + sense organs) */}
          <ModelErrorBoundary name="NervousSystem"><NervousSystem /></ModelErrorBoundary>

          {/* Phase 16: Neuron + Synapse histology insets — magnified
              functional unit of the nervous system. Primarily
              procedural; an optional /models/nervous/neuron.glb overlay
              is loaded automatically when present. Renders nothing
              unless nervous system is enabled AND neuronInsetVisible. */}
          <ModelErrorBoundary name="NeuronSynapseInset"><NeuronSynapseInset /></ModelErrorBoundary>

          {/* Phase 7: Lymphatic System (spleen, thymus, tonsils, node clusters, ducts) */}
          <ModelErrorBoundary name="LymphaticSystem"><LymphaticSystem /></ModelErrorBoundary>

          {/* Phase 8: Urinary System (kidneys, renal pelves, ureters, bladder, urethra) */}
          <ModelErrorBoundary name="UrinarySystem"><UrinarySystem /></ModelErrorBoundary>

          {/* Phase 16: Nephron histology inset — magnified functional unit
              of the kidney rendered beside the body when the urinary
              system is enabled and the user toggles `nephronInsetVisible`.
              Renders nothing otherwise; safe to leave mounted. */}
          <ModelErrorBoundary name="NephronInset"><NephronInset /></ModelErrorBoundary>

          {/* Phase 9: Reproductive System (male — gonads, ducts & glands, external genitalia).
              Renders only when the gender toggle is 'male'. */}
          <ModelErrorBoundary name="ReproductiveSystem"><ReproductiveSystem /></ModelErrorBoundary>

          {/* Phase 14: Female Reproductive System — procedural geometry
              for uterus, cervix, vagina, fallopian tubes, fimbriae,
              ovaries, ovarian ligaments. Renders only when the gender
              toggle is 'female'. */}
          <ModelErrorBoundary name="FemaleReproductiveSystem"><FemaleReproductiveSystem /></ModelErrorBoundary>

          {/* Phase 10: Endocrine System (hypothalamus, pituitary, pineal, thyroid,
              parathyroids, thymus, adrenals, pancreatic islets, gonads). Pulls
              from three Z-Anatomy sources; testis leaves are gender-gated. */}
          <ModelErrorBoundary name="EndocrineSystem"><EndocrineSystem /></ModelErrorBoundary>

          {/* Phase 11: Integumentary System (skin layers + appendages +
              sensory receptors). Unlike the other systems this one is
              procedurally generated — a magnified cross-section "skin
              block" beside the body, swappable between thick / thin /
              scalp reference sites. See IntegumentarySystem.tsx for why. */}
          <ModelErrorBoundary name="IntegumentarySystem"><IntegumentarySystem /></ModelErrorBoundary>

          {/* Phase 13: Articular System (joint capsules, articular
              cartilages, named ligaments, bursae, labra, menisci,
              synovial membranes, retinacula). Source: Open3Dmodel
              (LUMC/AnatomyTOOL) — CC BY-SA 4.0. */}
          <ModelErrorBoundary name="ArticularSystem"><ArticularSystem /></ModelErrorBoundary>

          {/* Phase 15: Fascia System — procedural limb cross-section
              showing superficial fascia, deep investing fascia,
              intermuscular septa, and epi/peri/endomysium sheaths. */}
          <ModelErrorBoundary name="FasciaSystem"><FasciaSystem /></ModelErrorBoundary>

          {/* Cross-section and explode views: both act on the systems above. */}
          <ModelErrorBoundary name="BodyViews"><BodyViews /></ModelErrorBoundary>

          {/* Environment map for glass-like reflections on the body */}
          {/* Self-hosted copy of drei's "city" preset (Poly Haven, CC0), so the
              scene never depends on a third-party CDN; wrapped so a failed
              download only drops reflections instead of blanking the scene. */}
          <ModelErrorBoundary name="Environment">
            <Environment files="/hdri/potsdamer_platz_1k.hdr" environmentIntensity={look.reflections} />
          </ModelErrorBoundary>

          {/* Fog for depth atmosphere */}
          <fog attach="fog" args={[look.fog, 400, 700]} />
        </Suspense>
      </Canvas>
    </div>
  );
}
