import type { useAnatomyStore } from '@/store/useAnatomyStore';

/**
 * ANATOMICA — the background of the 3D view, dark or white
 */
export type Background = 'dark' | 'white';

interface Look {
  /** Classes for what is behind the body. */
  page: string;
  /** What the body fades into when it is far away. */
  fog: string;
  /** How bright the body is drawn, and how bright in X-ray. Lower on white, so pale parts such as bones stand out from it. */
  exposure: number;
  xrayExposure: number;
  /** Light from all sides, and from the reflections. Less on white, so the body keeps its shading. */
  ambient: number;
  reflections: number;
  /** Colour of the see-through skin, red, green and blue from 0 to 1. Blue-grey on white, so it shows against the page. */
  skin: [number, number, number];
  /** Lines of the floor: the middle ones, then the rest. */
  floor: [string, string];
  /** Frame and arrows of the cutting plane, and the arrows while dragged. */
  cut: string;
  cutHeld: string;
  /** Line from the body to the magnified skin sample. */
  pointer: string;
}

export const BACKGROUNDS: Record<Background, Look> = {
  dark: {
    page: 'bg-gradient-to-b from-[#040509] via-[#070a10] to-[#020305]',
    fog: '#040509',
    exposure: 1.4,
    xrayExposure: 1.4,
    ambient: 0.4,
    reflections: 0.3,
    skin: [0.78, 0.8, 0.82],
    floor: ['#1a3a5c', '#0d1f33'],
    cut: '#22d3ee',
    cutHeld: '#a5f3fc',
    pointer: '#7dd3fc',
  },
  white: {
    page: 'bg-[#ffffff]',
    fog: '#ffffff',
    exposure: 1.0,
    xrayExposure: 0.7,
    ambient: 0.1,
    reflections: 0.1,
    skin: [0.45, 0.59, 0.77],
    floor: ['#8fa6bd', '#c9d5e1'],
    cut: '#0891b2',
    cutHeld: '#155e75',
    pointer: '#0284c7',
  },
};

/** For the store: the look of the background that is on. */
export const currentLook = (state: { background: Background }): Look => BACKGROUNDS[state.background];

/** Where the browser keeps the choice between visits. */
const KEY = 'anatomica.background';

/**
 * Brings back the background of the last visit, and keeps every change for the
 * next one. Gives back what stops that.
 */
export function rememberBackground(store: typeof useAnatomyStore): () => void {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'white') store.setState({ background: saved });
  } catch {
    // Some browsers keep nothing, for example in a private window.
  }
  return store.subscribe(({ background }, before) => {
    if (background === before.background) return;
    try {
      localStorage.setItem(KEY, background);
    } catch {
      // Then the next visit starts dark again.
    }
  });
}
