import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { Color } from 'three';
import { BACKGROUNDS, currentLook, rememberBackground } from '@/lib/backgrounds';
import { useAnatomyStore } from '@/store/useAnatomyStore';

const background = () => useAnatomyStore.getState().background;
const toggle = () => useAnatomyStore.getState().toggleBackground();

beforeEach(() => useAnatomyStore.setState(useAnatomyStore.getInitialState(), true));

test('the view starts dark, and the switch makes it white and dark again', () => {
  assert.equal(background(), 'dark');
  toggle();
  assert.equal(background(), 'white');
  toggle();
  assert.equal(background(), 'dark');
});

test('the 3D view takes the look of the background that is on', () => {
  assert.equal(currentLook(useAnatomyStore.getState()), BACKGROUNDS.dark);
  toggle();
  assert.equal(currentLook(useAnatomyStore.getState()), BACKGROUNDS.white);
});

test('far away, the body fades into the background it is on', () => {
  for (const { page, fog } of Object.values(BACKGROUNDS)) assert.ok(page.includes(fog), `${fog} in ${page}`);
});

/** How far apart two colours are in brightness, from 1 (the same) to 21 (black and white). */
function contrast(a: string, b: string): number {
  const [light, dark] = [a, b]
    .map((hex) => new Color(hex)) // three keeps the parts of a colour in step with its brightness
    .map(({ r, g, b }) => 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
    .sort((x, y) => y - x);
  return light / dark;
}

test('the cutting plane and the lines to names can be seen on both backgrounds', () => {
  for (const { page, cut, cutHeld, pointer } of Object.values(BACKGROUNDS)) {
    for (const behind of page.match(/#[0-9a-f]{6}/g) ?? assert.fail(page)) {
      // 3 is what the web's accessibility rules ask of lines and symbols.
      for (const line of [cut, cutHeld, pointer]) assert.ok(contrast(line, behind) >= 3, `${line} on ${behind}`);
    }
  }
});

// ─── The next visit ─────────────────────────────────────────────────

/** What the browser keeps between visits. */
const keepIn = (storage: unknown) =>
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
const kept = new Map<string, string>();
const browser = {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => { kept.set(key, value); },
};

/** Opens the app anew. Gives back what closes it. */
const visit = () => {
  useAnatomyStore.setState(useAnatomyStore.getInitialState(), true);
  return rememberBackground(useAnatomyStore);
};

beforeEach(() => { kept.clear(); keepIn(browser); });
afterEach(() => { Reflect.deleteProperty(globalThis, 'localStorage'); });

test('the next visit starts with the background that was chosen last', () => {
  let close = visit();
  assert.equal(background(), 'dark');
  toggle();
  close();

  close = visit();
  assert.equal(background(), 'white');
  toggle();
  close();

  close = visit();
  assert.equal(background(), 'dark');
  close();
});

test('opening the app twice at once does not lose the choice', () => {
  // React does this while the app is being developed.
  let close = visit();
  toggle();
  close();

  close = visit();
  close();
  close = rememberBackground(useAnatomyStore);
  assert.equal(background(), 'white');
  close();
  visit()();
  assert.equal(background(), 'white');
});

test('a saved choice that means nothing leaves the view dark', () => {
  let close = visit();
  toggle();
  close();
  assert.equal(kept.size, 1);
  for (const key of kept.keys()) kept.set(key, 'pink');

  close = visit();
  assert.equal(background(), 'dark');
  close();
});

test('the switch still works where the browser keeps nothing', () => {
  const refuse = () => { throw new Error('refused'); };
  keepIn({ getItem: refuse, setItem: refuse });
  const close = visit();
  assert.equal(background(), 'dark');
  toggle();
  assert.equal(background(), 'white');
  close();
});
