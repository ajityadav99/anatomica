/**
 * ANATOMICA — telling muscles apart by name
 *
 * The arm, leg and trunk models also hold bones, vessels and nerves, and the
 * small muscles of the hand and foot come twice. The 3D view and the list of
 * parts for the search both use these rules to decide what counts.
 */

const GROUP_KINDS =
  'muscles?|bones?|cartilages?|ligaments?|arteries|veins|nerves|bursae|fascia|overlays|synovia';
const WHOLE_NAME = new RegExp(`^(${GROUP_KINDS})$`, 'i');
const AFTER_DASH = new RegExp(`-\\s*(${GROUP_KINDS})\\s*$`, 'i');

/** What a group in a model holds: "Arm - muscles" and "Muscles" → "muscle". */
export function groupKind(name: string): string | null {
  const kind = name.match(AFTER_DASH)?.[1] ?? name.match(WHOLE_NAME)?.[1];
  return kind?.toLowerCase().replace(/s$/, '') ?? null;
}

/**
 * Identify *intrinsic* foot muscles — the small bellies that sit inside the
 * foot itself (flexor digitorum brevis, abductor hallucis, abductor digiti
 * minimi, lumbricals, interossei, quadratus plantae, …). We deliberately
 * EXCLUDE leg muscles whose name happens to mention foot anatomy but whose
 * belly lives in the calf/shin:
 *   - "…longus" muscles (belly in leg, tendon crosses into foot)
 *   - "plantaris" (calf muscle — substring collision with "plantar")
 *   - "calcaneal tendon" (Achilles — spans calf→heel)
 *
 * V3: this predicate is used to HIDE these AnatomyTOOL meshes in
 * lower-limb.glb so the Z-Anatomy foot.glb can render the same region with
 * properly fitted geometry. Anything matching here is removed from the AT
 * render path.
 */
export function isFootMuscle(name: string): boolean {
  const n = name.toLowerCase();
  // Long extrinsic *tendons* that AT bundles as their own mesh — the
  // belly lives in the calf (kept under its own name) but the explicit
  // `…longus tendons` mesh is just the distal strand that lands inside
  // the foot region. After the +2.87 cm Z-Anatomy distal bone offset
  // those strands hang ~3 cm below the toe bones and read as dangling
  // ribbons. Hide them; foot.glb covers the foot anatomy. Match BEFORE
  // the generic `/longus/` exclusion below.
  if (/extensor digitorum longus tendons/.test(n)) return true;
  if (/extensor hallucis longus tendons/.test(n)) return true;
  if (/flexor digitorum longus tendons/.test(n)) return true;
  if (/flexor hallucis longus tendons/.test(n)) return true;
  if (/longus/.test(n)) return false;
  if (/plantaris/.test(n)) return false;
  if (/calcaneal tendon/.test(n)) return false;
  return (
    /of foot/.test(n) ||
    /hallucis/.test(n) ||
    /digitorum brevis/.test(n) ||
    /\bplantar\b/.test(n) ||
    /quadratus plantae/.test(n) ||
    /synovial sheaths of toes/.test(n)
  );
}

/**
 * Identify *intrinsic* hand muscles — thenar (abductor / flexor / opponens
 * pollicis brevis, adductor pollicis), hypothenar (abductor / flexor /
 * opponens digiti minimi), and palmar/dorsal interossei + lumbricals. Same
 * logic as isFootMuscle: HIDE any AT mesh that matches so Z-Anatomy
 * hand.glb can take over without z-fight.
 *
 * Excludes:
 *   - "…longus" / "…brevis" muscles whose belly is in the forearm and tendon
 *     crosses into the hand (flexor digitorum profundus/superficialis,
 *     extensor digitorum, etc.). Many of these don't carry "of hand" in
 *     their name so the negative list below catches the few that do.
 *   - The palmaris longus tendon (forearm muscle).
 */
export function isHandMuscle(name: string): boolean {
  const n = name.toLowerCase();
  // Forearm muscles that mention hand-region anatomy in their name — keep
  // these in the AT render so the forearm bellies are still visible.
  if (/palmaris longus/.test(n)) return false;
  if (/flexor digitorum (profundus|superficialis)/.test(n)) return false;
  if (/extensor digitorum/.test(n)) return false;
  if (/extensor (indicis|digiti minimi)/.test(n)) return false;
  if (/(flexor|extensor) (pollicis|carpi) (longus|brevis|radialis|ulnaris)/.test(n)) return false;
  if (/abductor pollicis longus/.test(n)) return false;
  return (
    /of hand/.test(n) ||
    /\binterossei\b|\binterosseous\b/.test(n) ||
    /\blumbrical/.test(n) ||
    /opponens (pollicis|digiti minimi)/.test(n) ||
    /flexor pollicis brevis/.test(n) ||
    /abductor pollicis brevis/.test(n) ||
    /adductor pollicis/.test(n) ||
    /flexor digiti minimi brevis/.test(n) ||
    /abductor digiti minimi/.test(n) ||
    /palmaris brevis/.test(n) ||
    /palmar aponeurosis/.test(n)
  );
}
