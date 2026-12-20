import type { Object3D } from 'three';

/**
 * ANATOMICA — names of the parts inside the 3D model files
 *
 * A part is called something like "Angular gyrus.l": its name, then its side.
 * The app uses that name to make the id the rest of the code knows it by, and
 * a title people can read.
 *
 * This file imports nothing that runs, so the scripts in tools/ can use it too.
 */

const SIDE = /\.([rl])\s*$/;

/** Which side of the body a part belongs to, or null if it has no side. */
export function partSide(name: string): 'left' | 'right' | null {
  const side = name.match(SIDE)?.[1];
  return side === 'l' ? 'left' : side === 'r' ? 'right' : null;
}

/** "Angular gyrus.l" → "angular_gyrus_l" */
export function partId(name: string): string {
  const id = name
    .replace(SIDE, '')
    .toLowerCase()
    .replace(/[\u200b()']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const side = partSide(name);
  return side ? `${id}_${side[0]}` : id;
}

/** Names that read badly in the models, and how to write them instead. */
const REWORDED: [RegExp, string][] = [
  [/^Lat_Fis-post$/, 'Lateral sulcus (posterior branch)'],
  [/^Lat_Fis-ant-Vertical$/, 'Lateral sulcus (ascending branch)'],
  [/^Lat_Fis-ant-Horizont$/, 'Lateral sulcus (horizontal branch)'],
  [/^Sulcus interm_prim-Jensen$/, 'Intermediate sulcus of Jensen'],
  [/^Intertransverse lig\. \/ /, ''],
  [/^Interossea \/ Posterior sacro-iliac ligament$/, 'Interosseous and posterior sacro-iliac ligaments'],
  [/^Sup, Inf, Ant, Post, Pubic/, 'Superior, inferior, anterior and posterior pubic'],
  [/^Cruciform ligaments or/, 'Cruciform ligaments of'],
  [/\(\/\/Posterior \)/, '(posterior)'],
  [/ overlay\b/, ''],
  [/\blig\./, 'ligament'],
  [/\.$/, ''],
  [/(\w)\(/, '$1 ('],
  [/Bucinator/, 'Buccinator'],
  [/Ishcio/, 'Ischio'],
  [/collatertal/, 'collateral'],
  [/steroclavicular/, 'sternoclavicular'],
];

/**
 * "Angular gyrus.l" → "Angular gyrus (left)". Null for the few shapes nobody
 * has named, which are just question marks in the models.
 */
export function partTitle(name: string): string | null {
  const side = name.match(/\.e?([rl])\s*$/)?.[1];
  const written = name
    .replace(/\.e?[rl]\s*$/, '')
    .replace(/[\u200b'*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\((.*)\)$/, '$1');
  const title = REWORDED.reduce((text, [from, to]) => text.replace(from, to), written);
  if (!/[a-z]{2}/i.test(title)) return null;
  const start = title[0].toUpperCase() + title.slice(1);
  return side ? `${start} (${side === 'l' ? 'left' : 'right'})` : start;
}

const ownName = ({ name, userData }: Object3D): string => userData.name || name;

/**
 * The object that stands for the whole part a mesh belongs to. The model
 * loader turns a part made of several pieces into a group with the part's
 * name; the pieces inside have made-up names.
 */
export function partRoot(mesh: Object3D): Object3D {
  const { parent } = mesh;
  const isPiece = parent?.type === 'Group' && parent.userData.name && !mesh.userData.name;
  return isPiece ? parent! : mesh;
}

/** A part's name as written in the model file. Also works for groups. */
export const partName = (object: Object3D): string => ownName(partRoot(object));
