// ─── ANATOMICA — Digestive metadata (Phase 5) ──────────────────────
//
// Lightweight catalogue describing the alimentary canal and the
// hepatobiliary / pancreatic accessory organs we surface in the UI. The
// full mesh inventory ships in `public/models/digestive/` (split across
// alimentary.glb / hepatobiliary.glb / pancreas.glb) — this module just
// curates the "headline" entries that get a friendly display name + a
// short fact when the user clicks them.
//
// Slug convention matches the rest of the project (see
// MuscularSystem.tsx's slugifyName): lowercase, non-alphanumerics → "_",
// side suffix `.r`/`.l` → trailing `_r` / `_l`. E.g. raw mesh name
// "Body of stomach" → slug "body_of_stomach"; "Right lobe of liver" →
// "right_lobe_of_liver". Slugs not in this catalogue still highlight on
// hover and get their raw name shown in the tooltip — they just don't
// have a curated description.

export type DigestiveRegion = 'alimentary' | 'hepatobiliary' | 'pancreas';
export type DigestiveType =
  | 'oral'
  | 'salivary'
  | 'tooth'
  | 'tube'
  | 'stomach'
  | 'small_intestine'
  | 'large_intestine'
  | 'rectum'
  | 'liver'
  | 'gallbladder'
  | 'duct'
  | 'pancreas';

export interface DigestiveData {
  /** Slug used to identify a clicked mesh — matches slugifyName output. */
  id: string;
  /** Friendly display name shown in tooltip / info panel. */
  name: string;
  /** Optional Latin / TA2 term shown beneath the display name. */
  latin?: string;
  region: DigestiveRegion;
  type: DigestiveType;
  /** One-paragraph anatomical description. Plain prose, no markup. */
  description: string;
}

// Regional palettes. Mucosal organs (mouth, esophagus, intestines) lean
// pink; muscular reservoirs (stomach) get a slightly redder cast; the
// liver picks up the deep maroon you see in cadaveric specimens; the
// gallbladder is the classic bile-tinted teal-green; the pancreas is a
// pale peach so it doesn't compete visually with the stomach above it.
export const DIGESTIVE_COLORS = {
  oral: '#e8a4a4',          // lip / cheek / palate mucosa
  tongue: '#c97070',        // muscular tongue body
  salivary: '#e6c8b0',      // gland parenchyma — pale tan
  tooth: '#f5f0e0',         // enamel cream
  pharynx: '#dc8a8a',       // mucosal pink — between oral cavity and esophagus
  esophagus: '#d68a8a',     // tubal mucosa
  stomach: '#c87878',       // muscular reservoir
  small_intestine: '#e0a08a',
  large_intestine: '#c8987a',
  rectum: '#b87878',
  liver: '#7a2a2a',         // deep maroon
  gallbladder: '#5fa67a',   // bile-tinted serosa
  duct: '#7a8a40',          // bile / pancreatic ducts — yellowish olive
  pancreas: '#ecd49a',      // pale buttery yellow — fat-infiltrated parenchyma
  hover: '#ffd5b3',
  selected: '#ffe066',
} as const;

// Inventory note: Z-Anatomy organises the digestive system as a deeply
// nested set of named subgroups (Stomach.g → Body, Fundus, Antrum;
// Large intestine.g → Cecum, Ascending colon, Transverse colon, …).
// The slugs below are the EXACT runtime slugs `slugifyName` produces
// from the leaf names in the pre-processed GLBs. Anything finer than
// "named anatomical region" (e.g. individual rugae of the stomach, or
// the cellular crypts of the colon) does not exist as separate
// geometry in Z-Anatomy and is not curated here.
//
// Order is for readability — runtime lookup is via the map at the
// bottom of this file.
export const ALL_DIGESTIVE: DigestiveData[] = [
  // ── Oral cavity & pharynx ───────────────────────────────────
  {
    id: 'mouth',
    name: 'Mouth',
    latin: 'Cavitas oris',
    region: 'alimentary',
    type: 'oral',
    description:
      'The entrance to the alimentary canal — bounded by the lips, cheeks, hard and soft palates, and the floor where the tongue sits. Where mechanical breakdown (mastication) and the start of carbohydrate digestion (salivary amylase) take place.',
  },
  {
    id: 'tongue',
    name: 'Tongue',
    latin: 'Lingua',
    region: 'alimentary',
    type: 'oral',
    description:
      'A muscular hydrostat covered in keratinised stratified squamous epithelium and four kinds of papillae (filiform, fungiform, foliate, vallate). Manipulates food during chewing, propels the bolus into the oropharynx, and houses the taste buds.',
  },
  {
    id: 'hard_palate',
    name: 'Hard palate',
    latin: 'Palatum durum',
    region: 'alimentary',
    type: 'oral',
    description:
      'The bony anterior roof of the mouth, formed by the palatine processes of the maxillae and the horizontal plates of the palatine bones. Provides a rigid surface for the tongue to compress food against.',
  },
  {
    id: 'soft_palate',
    name: 'Soft palate',
    latin: 'Palatum molle',
    region: 'alimentary',
    type: 'oral',
    description:
      'The muscular posterior roof of the mouth — elevates during swallowing to seal the nasopharynx so the bolus is directed into the oropharynx and not the nose.',
  },
  // Salivary glands. Z-Anatomy ships paired right/left meshes for the
  // major glands; the slugs match the `_r` / `_l` suffix produced by
  // slugifyName.
  {
    id: 'parotid_gland_r',
    name: 'Parotid gland (right)',
    latin: 'Glandula parotidea',
    region: 'alimentary',
    type: 'salivary',
    description:
      'The largest salivary gland — sits over the masseter, anterior to the ear. Drains into the oral vestibule via the parotid (Stensen) duct opposite the second upper molar. Pure serous secretion, rich in α-amylase.',
  },
  {
    id: 'parotid_gland_l',
    name: 'Parotid gland (left)',
    latin: 'Glandula parotidea',
    region: 'alimentary',
    type: 'salivary',
    description:
      'The largest salivary gland — sits over the masseter, anterior to the ear. Drains into the oral vestibule via the parotid (Stensen) duct opposite the second upper molar. Pure serous secretion, rich in α-amylase.',
  },
  {
    id: 'submandibular_gland_r',
    name: 'Submandibular gland (right)',
    latin: 'Glandula submandibularis',
    region: 'alimentary',
    type: 'salivary',
    description:
      'Mixed serous-and-mucous gland in the submandibular triangle. Its duct (Wharton) opens at the sublingual caruncle beside the lingual frenulum, supplying the bulk of unstimulated resting saliva.',
  },
  {
    id: 'submandibular_gland_l',
    name: 'Submandibular gland (left)',
    latin: 'Glandula submandibularis',
    region: 'alimentary',
    type: 'salivary',
    description:
      'Mixed serous-and-mucous gland in the submandibular triangle. Its duct (Wharton) opens at the sublingual caruncle beside the lingual frenulum, supplying the bulk of unstimulated resting saliva.',
  },
  {
    id: 'sublingual_gland_r',
    name: 'Sublingual gland (right)',
    latin: 'Glandula sublingualis',
    region: 'alimentary',
    type: 'salivary',
    description:
      'The smallest of the major salivary glands — lies beneath the floor of the mouth, mostly mucous secretion drained by the multiple ducts of Rivinus and the larger duct of Bartholin.',
  },
  {
    id: 'sublingual_gland_l',
    name: 'Sublingual gland (left)',
    latin: 'Glandula sublingualis',
    region: 'alimentary',
    type: 'salivary',
    description:
      'The smallest of the major salivary glands — lies beneath the floor of the mouth, mostly mucous secretion drained by the multiple ducts of Rivinus and the larger duct of Bartholin.',
  },

  // ── Esophagus ───────────────────────────────────────────────
  {
    id: 'esophagus',
    name: 'Esophagus',
    latin: 'Oesophagus',
    region: 'alimentary',
    type: 'tube',
    description:
      'A ~25 cm muscular tube descending from the cricopharyngeus (C6) through the posterior mediastinum to the cardiac orifice of the stomach (T11). Upper third is skeletal muscle, middle is mixed, lower third is smooth — peristalsis propels the bolus regardless of body position.',
  },

  // ── Stomach ─────────────────────────────────────────────────
  {
    id: 'stomach',
    name: 'Stomach',
    latin: 'Gaster · Ventriculus',
    region: 'alimentary',
    type: 'stomach',
    description:
      'A J-shaped muscular reservoir in the left upper quadrant. Three muscle layers (oblique, circular, longitudinal) churn food into chyme; parietal cells secrete HCl and intrinsic factor, chief cells secrete pepsinogen, mucous cells protect the epithelium with bicarbonate-rich gel.',
  },
  {
    id: 'fundus_of_stomach',
    name: 'Fundus of stomach',
    latin: 'Fundus gastricus',
    region: 'alimentary',
    type: 'stomach',
    description:
      'The dome-shaped portion of the stomach above the cardiac orifice — sits beneath the left hemidiaphragm. Holds the swallowed gas bubble visible on an upright abdominal radiograph.',
  },
  {
    id: 'body_of_stomach',
    name: 'Body of stomach',
    latin: 'Corpus gastricum',
    region: 'alimentary',
    type: 'stomach',
    description:
      'The largest portion of the stomach, between the fundus above and the pyloric antrum below. Contains the gastric glands responsible for the bulk of acid and pepsinogen secretion.',
  },
  {
    id: 'pyloric_antrum',
    name: 'Pyloric antrum',
    latin: 'Antrum pyloricum',
    region: 'alimentary',
    type: 'stomach',
    description:
      'The funnel-shaped distal segment that grinds chyme and meters its release through the pyloric sphincter into the duodenum. G-cells here secrete gastrin, the master hormone of acid-output regulation.',
  },
  {
    id: 'pylorus',
    name: 'Pylorus',
    latin: 'Pylorus',
    region: 'alimentary',
    type: 'stomach',
    description:
      'The thickened circular smooth-muscle sphincter at the gastroduodenal junction — opens to release ~3 mL aliquots of chyme at a time, ensuring duodenal digestion is not overwhelmed.',
  },

  // ── Small intestine ─────────────────────────────────────────
  {
    id: 'duodenum',
    name: 'Duodenum',
    latin: 'Duodenum',
    region: 'alimentary',
    type: 'small_intestine',
    description:
      'The C-shaped first ~25 cm of small intestine, retroperitoneal except for the proximal cap. Receives chyme from the stomach, bile from the common bile duct and pancreatic enzymes via the major (and accessory) duodenal papillae.',
  },
  {
    id: 'jejunum',
    name: 'Jejunum',
    latin: 'Jejunum',
    region: 'alimentary',
    type: 'small_intestine',
    description:
      'The proximal two-fifths of the mesenteric small intestine. Distinguished by tall plicae circulares, abundant villi, and a thicker wall than the ileum — does most of the nutrient absorption (sugars, amino acids, fats).',
  },
  {
    id: 'ileum',
    name: 'Ileum',
    latin: 'Ileum',
    region: 'alimentary',
    type: 'small_intestine',
    description:
      'The distal three-fifths of the small intestine, ending at the ileocecal valve. Absorbs vitamin B12 (bound to intrinsic factor) and bile salts. Peyer\u2019s patches in the antimesenteric wall sample luminal antigens for the gut immune system.',
  },

  // ── Large intestine ─────────────────────────────────────────
  {
    id: 'cecum',
    name: 'Cecum',
    latin: 'Caecum',
    region: 'alimentary',
    type: 'large_intestine',
    description:
      'The blind-ended pouch of the large intestine, in the right iliac fossa. Receives liquid ileal effluent through the ileocecal valve; the appendix dangles from its posteromedial wall.',
  },
  {
    id: 'vermiform_appendix',
    name: 'Vermiform appendix',
    latin: 'Appendix vermiformis',
    region: 'alimentary',
    type: 'large_intestine',
    description:
      'A narrow ~9 cm worm-shaped diverticulum off the cecum. Rich in lymphoid tissue (gut-associated lymphoid tissue, GALT). Acute inflammation here is the classic "appendicitis" of right-lower-quadrant peritonism.',
  },
  {
    id: 'ascending_colon',
    name: 'Ascending colon',
    latin: 'Colon ascendens',
    region: 'alimentary',
    type: 'large_intestine',
    description:
      'Retroperitoneal segment ascending from the cecum on the right, turning left at the right colic (hepatic) flexure beneath the inferior surface of the liver. Reabsorbs water and electrolytes from chyme.',
  },
  {
    id: 'transverse_colon',
    name: 'Transverse colon',
    latin: 'Colon transversum',
    region: 'alimentary',
    type: 'large_intestine',
    description:
      'The most mobile colonic segment — slung between the right and left colic flexures by the transverse mesocolon. The greater omentum drapes from its anterior taenia like an apron over the small bowel.',
  },
  {
    id: 'descending_colon',
    name: 'Descending colon',
    latin: 'Colon descendens',
    region: 'alimentary',
    type: 'large_intestine',
    description:
      'Retroperitoneal segment running down the left side from the splenic flexure to the pelvic brim, where it continues as the sigmoid colon.',
  },
  {
    id: 'sigmoid_colon',
    name: 'Sigmoid colon',
    latin: 'Colon sigmoideum',
    region: 'alimentary',
    type: 'large_intestine',
    description:
      'A loop of mesenteric colon shaped like an "S" or Greek sigma, in the left iliac fossa and pelvis. Stores formed faeces awaiting defaecation; its tortuous course is a common site for diverticular disease and volvulus.',
  },
  {
    id: 'rectum',
    name: 'Rectum',
    latin: 'Rectum',
    region: 'alimentary',
    type: 'rectum',
    description:
      'The terminal ~12 cm of the large intestine, from the rectosigmoid junction (S3) to the anorectal junction. Three transverse rectal folds (valves of Houston) help support faecal mass; the puborectalis sling angles the rectum forward at rest, the angle straightening during defaecation.',
  },
  {
    id: 'anal_canal',
    name: 'Anal canal',
    latin: 'Canalis analis',
    region: 'alimentary',
    type: 'rectum',
    description:
      'The ~4 cm passage from the puborectalis sling to the anus. Internal anal sphincter (smooth muscle, autonomic) keeps it closed at rest; the external sphincter (skeletal muscle, voluntary) provides continence override.',
  },

  // ── Hepatobiliary ───────────────────────────────────────────
  {
    id: 'liver',
    name: 'Liver',
    latin: 'Hepar',
    region: 'hepatobiliary',
    type: 'liver',
    description:
      'The largest solid organ — ~1.5 kg, occupying most of the right hypochondrium and extending across the epigastrium. Anatomically divided into right and left lobes by the falciform ligament, functionally into eight Couinaud segments by the portal venous and hepatic venous architecture. Bile production, blood detoxification, plasma-protein synthesis, glucose buffering, drug metabolism — the metabolic hub.',
  },
  {
    id: 'right_lobe_of_liver',
    name: 'Right lobe of liver',
    latin: 'Lobus hepatis dexter',
    region: 'hepatobiliary',
    type: 'liver',
    description:
      'The larger of the two anatomical lobes — sits beneath the right hemidiaphragm, extends from the cupula down to the costal margin. Couinaud segments V–VIII drain via the right hepatic duct.',
  },
  {
    id: 'left_lobe_of_liver',
    name: 'Left lobe of liver',
    latin: 'Lobus hepatis sinister',
    region: 'hepatobiliary',
    type: 'liver',
    description:
      'The smaller anatomical lobe — extends across the midline into the epigastrium. Couinaud segments II–IV drain via the left hepatic duct; the caudate (I) and quadrate (IV) lobes are functionally distinct micro-lobes adjacent to the porta hepatis.',
  },
  {
    id: 'caudate_lobe',
    name: 'Caudate lobe',
    latin: 'Lobus caudatus',
    region: 'hepatobiliary',
    type: 'liver',
    description:
      'A thumb-shaped lobe on the posterior surface, between the inferior vena cava and the ligamentum venosum. Functionally distinct: drained by independent short hepatic veins straight into the IVC, which spares it in Budd-Chiari syndrome.',
  },
  {
    id: 'quadrate_lobe',
    name: 'Quadrate lobe',
    latin: 'Lobus quadratus',
    region: 'hepatobiliary',
    type: 'liver',
    description:
      'A rectangular lobe on the inferior surface, between the gallbladder fossa and the ligamentum teres. Functionally part of the left lobe (Couinaud segment IVb).',
  },
  {
    id: 'gallbladder',
    name: 'Gallbladder',
    latin: 'Vesica biliaris',
    region: 'hepatobiliary',
    type: 'gallbladder',
    description:
      'A pear-shaped storage sac on the inferior surface of the right liver lobe, capacity ~50 mL. Concentrates bile by reabsorbing water (10×); contracts via cholecystokinin (CCK) released by duodenal I-cells in response to fat in the chyme.',
  },
  {
    id: 'common_bile_duct',
    name: 'Common bile duct',
    latin: 'Ductus choledochus',
    region: 'hepatobiliary',
    type: 'duct',
    description:
      'Formed by the union of the cystic duct (from the gallbladder) and the common hepatic duct (from the liver). Descends behind the duodenum and the head of the pancreas to open into the duodenum at the ampulla of Vater, joined there by the main pancreatic duct.',
  },
  {
    id: 'cystic_duct',
    name: 'Cystic duct',
    latin: 'Ductus cysticus',
    region: 'hepatobiliary',
    type: 'duct',
    description:
      'The duct draining the gallbladder. Contains spiral folds (valves of Heister) that keep it patent. Joins the common hepatic duct in the porta hepatis to form the common bile duct.',
  },
  {
    id: 'common_hepatic_duct',
    name: 'Common hepatic duct',
    latin: 'Ductus hepaticus communis',
    region: 'hepatobiliary',
    type: 'duct',
    description:
      'The hepatic confluence — formed by the union of the right and left hepatic ducts at the porta hepatis. Joins the cystic duct to form the common bile duct.',
  },

  // ── Pancreas ────────────────────────────────────────────────
  {
    id: 'pancreas',
    name: 'Pancreas',
    latin: 'Pancreas',
    region: 'pancreas',
    type: 'pancreas',
    description:
      'A lobulated retroperitoneal gland straddling L1–L2, with both exocrine (acinar — digestive enzymes) and endocrine (islets of Langerhans — insulin, glucagon, somatostatin, PP) functions. Drains its enzyme-rich juice into the duodenum via the main and accessory pancreatic ducts.',
  },
  {
    id: 'head_of_pancreas',
    name: 'Head of pancreas',
    latin: 'Caput pancreatis',
    region: 'pancreas',
    type: 'pancreas',
    description:
      'Sits in the C-shaped curve of the duodenum. The uncinate process hooks behind the superior mesenteric vessels — the pinch-point that traps the SMA in arteriomesenteric (Wilkie) syndrome.',
  },
  {
    id: 'body_of_pancreas',
    name: 'Body of pancreas',
    latin: 'Corpus pancreatis',
    region: 'pancreas',
    type: 'pancreas',
    description:
      'Crosses the midline anterior to the aorta and the L2 vertebra. Posterior surface contacts the splenic vein, which is the conduit for the splenic-portal axis.',
  },
  {
    id: 'tail_of_pancreas',
    name: 'Tail of pancreas',
    latin: 'Cauda pancreatis',
    region: 'pancreas',
    type: 'pancreas',
    description:
      'The narrow leftward extension reaching toward the splenic hilum. The only intraperitoneal pancreatic part — wrapped in the splenorenal ligament with the splenic artery and vein.',
  },
  {
    id: 'main_pancreatic_duct',
    name: 'Main pancreatic duct',
    latin: 'Ductus pancreaticus',
    region: 'pancreas',
    type: 'duct',
    description:
      'Runs the length of the pancreas, draining acinar secretions. Joins the common bile duct at the ampulla of Vater, regulated by the sphincter of Oddi.',
  },
];

/**
 * Friendly aliases for high-level concepts the user may search for that
 * don't map to a single mesh — we resolve them to the closest curated
 * leaf so the info panel can still surface a description. The whole
 * "small intestine" snaps to the duodenum (the named first segment),
 * the whole "colon" snaps to the ascending colon (the start of the
 * colon proper).
 */
export const DIGESTIVE_ALIASES: Record<string, string> = {
  small_intestine: 'duodenum',
  large_intestine: 'ascending_colon',
  colon: 'ascending_colon',
  bile_duct: 'common_bile_duct',
  hepatic_duct: 'common_hepatic_duct',
  oesophagus: 'esophagus',
  caecum: 'cecum',
  appendix: 'vermiform_appendix',
  // Many users search for the salivary glands without specifying side
  // — point both umbrella searches at the right-side mesh by default.
  parotid_gland: 'parotid_gland_r',
  submandibular_gland: 'submandibular_gland_r',
  sublingual_gland: 'sublingual_gland_r',
};

// Index for O(1) lookup by mesh slug.
const DIGESTIVE_BY_ID = new Map(ALL_DIGESTIVE.map((d) => [d.id, d]));
export function getDigestiveById(id: string): DigestiveData | undefined {
  // Direct hit first; if the caller passed an alias / umbrella slug
  // (e.g. `colon`, `appendix`) we redirect through the alias table.
  const direct = DIGESTIVE_BY_ID.get(id);
  if (direct) return direct;
  const aliased = DIGESTIVE_ALIASES[id];
  if (aliased) return DIGESTIVE_BY_ID.get(aliased);
  return undefined;
}

/**
 * Turn a runtime slug (output of slugifyName) back into a readable label
 * for parts that aren't in the curated catalogue. Trailing `_r` / `_l`
 * become `(right)` / `(left)`; remaining underscores become spaces;
 * the first letter is capitalised.
 */
export function prettifyDigestiveSlug(slug: string): string {
  let side = '';
  let core = slug;
  if (slug.endsWith('_r')) {
    side = ' (right)';
    core = slug.slice(0, -2);
  } else if (slug.endsWith('_l')) {
    side = ' (left)';
    core = slug.slice(0, -2);
  }
  const text = core.replace(/_/g, ' ').trim();
  if (text.length === 0) return slug;
  const titled = text.charAt(0).toUpperCase() + text.slice(1);
  return titled + side;
}

/**
 * Friendly-name resolver for any digestive slug — returns the curated
 * name when one exists, otherwise falls back to `prettifyDigestiveSlug`.
 */
export function getDigestiveDisplayName(id: string): string {
  const curated = getDigestiveById(id);
  if (curated) return curated.name;
  return prettifyDigestiveSlug(id);
}

/** Side detector — derived from the slug's `_r` / `_l` suffix. */
export function getDigestiveSide(id: string): 'left' | 'right' | 'center' {
  if (id.endsWith('_r')) return 'right';
  if (id.endsWith('_l')) return 'left';
  return 'center';
}
