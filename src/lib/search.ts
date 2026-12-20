import { COMMON_NAMES } from '@/data/commonNames';
import { allStructures, type Structure, type SystemId } from './structures';

/**
 * ANATOMICA — the search
 *
 * Finds structures by name. The words can come in any order and only need to
 * be the start of a word, so "fem art" finds the femoral artery. The best
 * matches come first.
 */

/** Words people add to a name that the name itself may leave out. */
const KIND: Partial<Record<SystemId, string>> = {
  skeletal: 'bone',
  muscular: 'muscle',
  cardiovascular: 'blood vessel',
  lymphatic: 'lymph',
  integumentary: 'skin',
  articular: 'joint',
};

const SMALL_WORDS = ['the', 'of', 'and', 'in', 'a'];

interface Indexed {
  structure: Structure;
  /** The title without its side. */
  name: string;
  otherNames: string[];
  /** Places on a bone, such as the olecranon of the ulna. */
  landmarks: string[];
  landmarkWords: string[];
  titleWords: string[];
  /** Every word that says what or where it is. */
  words: string[];
  /** The title without spaces, as "ilioinguinal" is "Ilio-inguinal" in the list. */
  joined: string;
}

const simplify = (text: string) => text
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f'’]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const wordsIn = (texts: string[]) => [...new Set(texts.flatMap((text) => simplify(text).split(' ')))];
const commonNames = (text: string) => COMMON_NAMES.flatMap(([pattern, ...names]) => (pattern.test(text) ? names : []));

let index: Indexed[] | undefined;

/** Gets the search ready. Takes a moment, so the box asks for it before anything is typed. */
export function prepareSearch(): Indexed[] {
  if (index) return index;
  const places = new Map<string, string[]>();
  return (index = allStructures().map((structure) => {
    const { title, also, where, system, entry } = structure;
    if (!places.has(where)) places.set(where, [where, ...commonNames(where), KIND[system] ?? '']);
    const others = [...also, ...commonNames(title)];
    const landmarks = (entry?.landmarks ?? []).map(simplify);
    return {
      structure,
      name: simplify(title.replace(/ \((left|right)[^)]*\)$/, '')),
      otherNames: others.map(simplify),
      landmarks,
      landmarkWords: wordsIn(landmarks),
      titleWords: wordsIn([title]),
      words: wordsIn([title, ...others, ...places.get(where)!]),
      joined: simplify(title).replaceAll(' ', ''),
    };
  }));
}

/** The same word, or its plural: "eyes" finds "eye" too. */
const isWord = (one: string, typed: string) => one === typed || (typed.endsWith('s') && one === typed.slice(0, -1));
const startsWord = (one: string, typed: string) => one.startsWith(typed) || isWord(one, typed);

/** How well a structure fits: 0 is best. Null if it doesn't. */
function fit(row: Indexed, query: string, words: string[]): number | null {
  const all = (its: string[], matches: typeof isWord) => words.every((word) => its.some((one) => matches(one, word)));

  if (all(row.words, startsWord)) {
    if (row.name === query) return 0;
    if (row.otherNames.includes(query)) return 1;
    if (row.name.startsWith(query)) return 2;
    if (all(row.titleWords, isWord)) return 4;
    if (all(row.titleWords, startsWord)) return 5;
    return 6;
  }
  if (row.landmarks.includes(query)) return 3;
  if (all(row.landmarkWords, startsWord)) return 7;
  if (query.length > 3 && row.joined.includes(query.replaceAll(' ', ''))) return 8;
  return null;
}

/** The words to look for, without "the" and "of" if there are others. */
function mainWords(query: string): string[] {
  const all = query.split(' ').filter(Boolean);
  const main = all.filter((word) => !SMALL_WORDS.includes(word));
  return main.length > 0 ? main : all;
}

/** The structures whose name fits what was typed, best first. */
export function searchStructures(typed: string): Structure[] {
  const query = simplify(typed);
  if (!query) return [];
  const words = mainWords(query);

  const found = prepareSearch().flatMap((row) => {
    const rank = fit(row, query, words);
    return rank === null ? [] : [{ row, rank }];
  });
  const lacksParts = ({ structure }: Indexed) => Number(structure.parts.length === 0);
  const isPart = ({ structure }: Indexed) => Number(structure.id !== null);
  return found
    .sort((a, b) => a.rank - b.rank
      || lacksParts(a.row) - lacksParts(b.row)
      || isPart(a.row) - isPart(b.row)
      || a.row.name.length - b.row.name.length
      || (a.row.structure.title < b.row.structure.title ? -1 : 1))
    .map(({ row }) => row.structure);
}

/** The structures whose description uses these words, such as "osteoporosis". */
export function searchDescriptions(typed: string): Structure[] {
  const words = mainWords(simplify(typed)).filter((word) => word.length > 3);
  if (words.length === 0) return [];
  return allStructures().filter(({ entry }) => {
    if (!entry) return false;
    const text = JSON.stringify(entry).toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
