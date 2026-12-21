import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FLOW_PATHS } from '@/data/bloodFlowPaths';
import { createFlow } from '@/lib/bloodFlow';
import { arterialSurge, cardiacPhase } from '@/lib/cardiacCycle';

const { anchors } = JSON.parse(readFileSync('public/models/circulatory/bloodflow-anchors.json', 'utf8')) as {
  anchors: Record<string, [number, number, number]>;
};

// If one of the first two fails: node tools/compute-bloodflow-anchors.mjs
test('every vessel has a place of its own', () => {
  const firstAt = new Map<string, string>();
  const doubles: string[] = [];
  for (const [vessel, middle] of Object.entries(anchors)) {
    const other = firstAt.get(middle.join());
    if (other) doubles.push(`${vessel} is where ${other} is`);
    else firstAt.set(middle.join(), vessel);
  }
  assert.deepEqual(doubles, []);
});

test('every vessel the blood flows through has a place', () => {
  const used = FLOW_PATHS.flatMap((path) => path.waypoints).flatMap(({ anchor }) => anchor ?? []);
  assert.ok(used.length);
  assert.deepEqual(used.filter((vessel) => !anchors[vessel]), []);
});

test('the blood leaves and enters the heart through the right chambers', () => {
  for (const { id, loop, waypoints } of FLOW_PATHS) {
    const [from, to] = loop === 'systemic' ? ['left_ventricle', 'right_atrium'] : ['right_ventricle', 'left_atrium'];
    assert.equal(waypoints[0].anchor, from, id);
    assert.equal(waypoints.at(-1)?.anchor, to, id);
  }
});

test('the blood reaches each lung through its own artery', () => {
  for (const side of ['right', 'left']) {
    const path = FLOW_PATHS.find(({ id }) => id === `pulmonary_${side[0]}`);
    const route = path?.waypoints.map(({ anchor, virtual }) => anchor ?? virtual);
    assert.deepEqual(route?.slice(1, 4), ['pulmonary_trunk', `${side}_pulmonary_artery`, `lung_${side[0]}`]);
  }
});

// About as long as the way through a lung, and as the way to a hand and back.
const ROUTES = [{ length: 0.34, tCap: 0.58, particles: 16 }, { length: 1.41, tCap: 0.5, particles: 20 }];
const FRAME = 1 / 60;

/** The flow after each picture, with the heart beating. */
function* watch(seconds: number) {
  const flow = createFlow(ROUTES);
  for (let time = 0; time < seconds; time += FRAME) {
    flow.step(FRAME, arterialSurge(cardiacPhase(time)));
    let first = 0;
    yield ROUTES.map(({ length, particles }) => [...flow.places.slice(first, (first += particles))].map((t) => t * length));
  }
}

test('the dots never clump together', () => {
  let most = 0;
  let picture = 0;
  for (const paths of watch(10 * 60)) {
    if (picture++ % 600) continue;
    for (const dots of paths) for (const a of dots) most = Math.max(most, dots.filter((b) => Math.abs(a - b) < 0.003).length);
  }
  assert.ok(most <= 2, `${most} dots on the same spot`);
});

test('each heartbeat pushes the blood in the arteries, not in the veins', () => {
  const speeds: Record<'arteries' | 'veins', number[]> = { arteries: [], veins: [] };
  let before: number[] | undefined;
  for (const [, dots] of watch(10)) {
    dots.forEach((place, i) => {
      const part = place > 0.1 && place < 0.3 ? 'arteries' : place > 1.1 && place < 1.3 ? 'veins' : null;
      if (before && part && place > before[i]) speeds[part].push((place - before[i]) / FRAME);
    });
    before = dots;
  }
  const change = (list: number[]) => Math.max(...list) / Math.min(...list);
  assert.ok(change(speeds.arteries) > 2, `arteries ${change(speeds.arteries)}`);
  assert.ok(change(speeds.veins) < 1.01, `veins ${change(speeds.veins)}`);
});

test('frozen blood stands still', () => {
  const flow = createFlow(ROUTES);
  for (let i = 0; i < 100; i++) flow.step(FRAME, 2);
  const before = [...flow.places];
  flow.step(0, 2);
  assert.deepEqual([...flow.places], before);
});
