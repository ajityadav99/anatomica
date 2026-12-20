/**
 * Lists every named part inside the body models, so the search can find parts
 * of systems that are switched off and not loaded yet.
 *
 *   npm run list-parts      → writes src/data/modelParts.json
 *
 * Run it again after changing a model. The list is sorted the way the app shows
 * it: system → region (the sidebar switch that shows it) → group → names.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { groupKind, isFootMuscle, isHandMuscle } from '../src/lib/muscleNames.ts';

const models = new URL('../public/models/', import.meta.url);
const listFile = new URL('../src/data/modelParts.json', import.meta.url);

const isMuscle = ({ groups }) => groups.map(groupKind).find(Boolean) === 'muscle';

/** The files each system draws. Keep in step with REGIONAL_SOURCES there. */
const SOURCES = [
  { system: 'muscular', region: 'head_neck', file: 'regions/head-neck', only: isMuscle },
  { system: 'muscular', region: 'trunk', file: 'regions/trunk', only: isMuscle, mirrored: true },
  // The hand and foot have models of their own, with better fitting muscles.
  { system: 'muscular', region: 'upper_limb', file: 'regions/upper-limb', only: (part) => isMuscle(part) && !isHandMuscle(part.name), mirrored: true },
  { system: 'muscular', region: 'upper_limb', file: 'regions/hand', only: isMuscle },
  { system: 'muscular', region: 'lower_limb', file: 'regions/lower-limb', only: (part) => isMuscle(part) && !isFootMuscle(part.name), mirrored: true },
  { system: 'muscular', region: 'lower_limb', file: 'regions/foot', only: isMuscle },
  { system: 'cardiovascular', region: 'heart', file: 'circulatory/heart' },
  { system: 'cardiovascular', region: 'arteries', file: 'circulatory/arteries' },
  { system: 'cardiovascular', region: 'veins', file: 'circulatory/veins' },
  { system: 'respiratory', region: 'upper', file: 'respiratory/upper' },
  { system: 'respiratory', region: 'lower', file: 'respiratory/lower' },
  { system: 'respiratory', region: 'lungs', file: 'respiratory/lungs' },
  { system: 'digestive', region: 'alimentary', file: 'digestive/alimentary' },
  { system: 'digestive', region: 'alimentary', file: 'digestive/dental' },
  { system: 'digestive', region: 'hepatobiliary', file: 'digestive/hepatobiliary' },
  { system: 'digestive', region: 'pancreas', file: 'digestive/pancreas' },
  { system: 'nervous', region: 'central', file: 'nervous/central' },
  { system: 'nervous', region: 'cranial', file: 'nervous/cranial' },
  { system: 'nervous', region: 'peripheral', file: 'nervous/peripheral' },
  { system: 'nervous', region: 'sense', file: 'nervous/sense' },
  { system: 'endocrine', region: 'cranial', file: 'endocrine/cranial' },
  { system: 'endocrine', region: 'cervical', file: 'endocrine/cervical' },
  { system: 'endocrine', region: 'thoracic', file: 'endocrine/thoracic' },
  { system: 'endocrine', region: 'abdominal', file: 'endocrine/abdominal' },
  { system: 'lymphatic', region: 'organs', file: 'lymphatic/organs' },
  { system: 'lymphatic', region: 'nodes', file: 'lymphatic/nodes' },
  { system: 'lymphatic', region: 'vessels', file: 'lymphatic/vessels' },
  { system: 'urinary', region: 'kidneys', file: 'urinary/kidneys' },
  { system: 'urinary', region: 'ureters', file: 'urinary/ureters' },
  { system: 'urinary', region: 'bladder', file: 'urinary/bladder' },
  { system: 'reproductive', region: 'gonads', file: 'reproductive/gonads' },
  { system: 'reproductive', region: 'ducts', file: 'reproductive/ducts' },
  { system: 'reproductive', region: 'external', file: 'reproductive/external' },
  { system: 'reproductive', region: 'uterine', file: 'reproductive/female-uterine' },
  { system: 'reproductive', region: 'tubes_ovaries', file: 'reproductive/female-tubes_ovaries' },
  { system: 'reproductive', region: 'vaginal', file: 'reproductive/female-vaginal' },
  // The joint models are not split by region; the app sorts their parts by name.
  { system: 'articular', region: 'upper', file: 'articular/upper' },
  { system: 'articular', region: 'lower', file: 'articular/lower' },
];

/** The parts in a GLB file, each with the groups around it, nearest first. */
function partsIn(file) {
  const bytes = readFileSync(new URL(`${file}.glb`, models));
  const { nodes } = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const parents = new Map();
  for (const node of nodes) for (const child of node.children ?? []) parents.set(nodes[child], node);
  return nodes.filter((node) => node.mesh !== undefined).map((node) => {
    const groups = [];
    for (let up = parents.get(node); up; up = parents.get(up)) groups.push(up.name ?? '');
    return { name: node.name, groups };
  });
}

export function listModelParts() {
  const list = {};
  for (const { system, region, file, only = () => true, mirrored } of SOURCES) {
    const groups = ((list[system] ??= {})[region] ??= {});
    for (const part of partsIn(file).filter(only)) {
      // "Internal ear - sense" → "Internal ear"
      const names = (groups[(part.groups[0] ?? '').replace(/\s+-\s[^-]*$/, '')] ??= []);
      names.push(part.name);
      if (mirrored && /\.r\s*$/.test(part.name)) names.push(part.name.replace(/\.r\s*$/, '.l'));
    }
  }
  return list;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = listModelParts();
  // One group to a line keeps the file small and its changes easy to read.
  const text = JSON.stringify(list, (key, value) => (Array.isArray(value) ? JSON.stringify(value) : value), 1)
    .replace(/"(\[.*\])"/g, (_, names) => JSON.parse(`"${names}"`));
  writeFileSync(listFile, `${text}\n`);
  const count = Object.values(list).flatMap((r) => Object.values(r)).flatMap((g) => Object.values(g)).flat().length;
  console.log(`${count} parts written to src/data/modelParts.json`);
}
