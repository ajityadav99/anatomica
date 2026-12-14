// ─── ANATOMICA — Nephron lesson (Phase 16) ────────────────────────────
//
// Add to lessonsData.ts:
//   import { NEPHRON_LESSON } from './nephronLesson';
//   export const LESSONS: Lesson[] = [ ...existingLessons, NEPHRON_LESSON ];
//
// The setup field reuses the existing LessonStepSetup shape; the
// `nephronInsetVisible` toggle is dispatched by the LessonPlayer via
// the SET_SELECTED_ID_KEY dispatch mechanism noted in the project's
// learn-mode architecture memo (Phase 12).

import type { Lesson } from './lessonsData';

export const NEPHRON_LESSON: Lesson = {
  id: 'urinary-nephron-tour',
  title: 'The Nephron — functional unit of the kidney',
  subtitle: 'Zoom from the kidney down to a single filtering unit.',
  description:
    'A guided tour of one nephron — afferent arteriole, glomerulus, Bowman\'s capsule, the proximal and distal tubules, the loop of Henle, and the collecting duct. Each step highlights one segment and explains its role in turning ~180 L of filtered plasma per day into ~1.5 L of urine.',
  systemId: 'urinary',
  estimatedMinutes: 6,
  steps: [
    {
      id: 'step-context',
      title: 'Why zoom in?',
      narration:
        'A nephron is only ~5 millimetres long — too small to see at body scale. Each of your kidneys holds about a million of them. We open the magnified inset to the right of the body so the whole functional unit fits on screen.\n\nClick the "Nephron inset" toggle on the urinary toolbar to bring it up. The bobbing label says "Nephron · magnified inset".',
      setup: {
        enabledSystems: ['urinary'],
        cameraPreset: '1',
        // Light up the magnified inset automatically — the rest of the
        // lesson references its segments by slug.
        nephronInsetVisible: true,
        selection: null,
      },
    },
    {
      id: 'step-afferent',
      title: 'Afferent arteriole — the high-pressure inlet',
      narration:
        'Blood enters the nephron through the afferent arteriole. Its wall contains juxtaglomerular (JG) cells that secrete renin when renal perfusion drops. Because the afferent vessel is wider than the efferent, blood backs up at the tuft, generating the ~55 mmHg of glomerular hydrostatic pressure that drives filtration.',
      setup: {
        selection: { system: 'nephron', id: 'afferent_arteriole' },
      },
    },
    {
      id: 'step-glomerulus',
      title: 'Glomerulus — the three-layer filter',
      narration:
        'The glomerulus is a tuft of fenestrated capillaries. Plasma crosses three layers — fenestrated endothelium, glomerular basement membrane (GBM), and podocyte slit diaphragms — to produce ~125 mL/min of ultrafiltrate. Charge- and size-selectivity keep albumin out of the urine.',
      setup: {
        selection: { system: 'nephron', id: 'glomerulus' },
      },
    },
    {
      id: 'step-bowmans',
      title: 'Bowman\'s capsule — catching the filtrate',
      narration:
        'The glomerulus sits inside a double-walled cup: the visceral layer is composed of podocytes (whose foot processes form the slit-diaphragm filter), and the parietal layer is simple squamous epithelium. The space between them holds the ultrafiltrate before it spills into the proximal tubule.',
      setup: {
        selection: { system: 'nephron', id: 'bowmans_capsule' },
      },
    },
    {
      id: 'step-pct',
      title: 'Proximal tubule — bulk reabsorption',
      narration:
        'Tall cuboidal cells with a dense brush border, packed with mitochondria. Reabsorbs about two-thirds of filtered Na⁺ and water, and (under normal conditions) 100 % of filtered glucose and amino acids. Also the segment most vulnerable to ischaemic and toxic injury (acute tubular necrosis).',
      setup: {
        selection: { system: 'nephron', id: 'proximal_tubule' },
      },
    },
    {
      id: 'step-loop',
      title: 'Loop of Henle — the countercurrent multiplier',
      narration:
        'The thin descending limb is water-permeable but solute-impermeable; water leaves, concentrating the filtrate as it descends into the hyperosmotic medulla. The thick ascending limb does the opposite — water-impermeable, actively pumping Na⁺/K⁺/Cl⁻ via NKCC2 (the target of loop diuretics). Together they build the medullary gradient that lets the kidney concentrate urine.',
      setup: {
        selection: { system: 'nephron', id: 'loop_of_henle_descending' },
      },
    },
    {
      id: 'step-dct',
      title: 'Distal tubule — fine-tuning',
      narration:
        'Site of the thiazide-sensitive NCC cotransporter, plus aldosterone-driven principal cells (Na⁺ in / K⁺ out via ENaC) and acid-base–handling intercalated cells. The macula densa at the start of the DCT senses luminal NaCl and feeds back onto the afferent arteriole — the tubuloglomerular feedback loop.',
      setup: {
        selection: { system: 'nephron', id: 'distal_tubule' },
      },
    },
    {
      id: 'step-cd',
      title: 'Collecting duct — the ADH switch',
      narration:
        'Many nephrons fuse into one collecting duct, which descends through the medullary pyramid into a minor calyx. ADH (vasopressin) inserts aquaporin-2 into principal-cell apical membranes — when ADH is high, water leaves into the hyperosmotic medulla and concentrated urine results; when ADH is low, the duct stays water-tight and dilute urine is excreted.',
      setup: {
        selection: { system: 'nephron', id: 'collecting_duct' },
      },
    },
    {
      id: 'step-recap',
      title: 'Recap — 180 L in, 1.5 L out',
      narration:
        'Glomerulus filters → proximal tubule bulk-reabsorbs → loop of Henle multiplies the medullary gradient → distal tubule fine-tunes ions and pH → collecting duct dials water in or out with ADH.\n\nResult: ~180 L of plasma filtered per day reduced to ~1.5 L of urine. Multiply by two million nephrons and you have the kidney.',
      setup: {
        selection: null,
      },
    },
  ],
};
