// How the blood dots move: fast in the arteries, slow in the capillaries,
// moderate in the veins, with a push in the arteries at every heartbeat.
//
// All dots share one clock and only set off at different moments, so they can
// never catch up with each other and clump together.

/** Metres a second; each part of the way has its own share of it. */
const BASE_SPEED = 0.2;
/** How finely a round trip is written down, in seconds. */
const STEP = 1 / 120;

export interface FlowRoute {
  /** Metres from start to end. */
  length: number;
  /** Where the capillaries are, as a share of the way. */
  tCap: number;
  /** How many dots are on their way. */
  particles: number;
}

// Velocity multiplier at fraction t: fast in arteries (before the capillary),
// a smooth deep dip through the capillary bed, moderate in the veins (after).
// Continuous (both sides reach `min` at tCap), so there is no visible snap.
function speedMul(t: number, tCap: number): number {
  const band = 0.16;
  const min = 0.28;
  const dt = t - tCap;
  const base = dt < 0 ? 1.8 : 1.05; // arterial fast vs venous moderate
  const a = Math.min(Math.abs(dt) / band, 1);
  const s = a * a * (3 - 2 * a); // smoothstep 0→1 out of the dip
  return min + (base - min) * s;
}

/** One round trip: how far a dot has come (0..1) after every STEP. */
function tripAlong({ length, tCap }: FlowRoute): number[] {
  const trip: number[] = [];
  for (let t = 0; t < 1; t += ((BASE_SPEED * speedMul(t, tCap)) / length) * STEP) trip.push(t);
  return trip;
}

/** How far a dot has come after so many seconds. */
function placeAfter(trip: number[], seconds: number): number {
  const at = Math.max(0, seconds / STEP);
  const i = Math.floor(at);
  return trip[i] + ((trip[i + 1] ?? 1) - trip[i]) * (at - i);
}

export function createFlow(routes: FlowRoute[]) {
  const trips = routes.map((route) => {
    const trip = tripAlong(route);
    return {
      trip,
      dots: route.particles,
      seconds: trip.length * STEP,
      toCapillaries: trip.findIndex((t) => t >= route.tCap) * STEP,
    };
  });
  /** How far each dot has come (0..1), path by path. */
  const places = new Float32Array(routes.reduce((sum, { particles }) => sum + particles, 0));
  let clock = 0;
  let push = 0; // how far the heartbeat has sent the blood ahead, in seconds

  /** Lets the blood flow on; `surge` is the arteries' speed at this point of the heartbeat. */
  function step(seconds: number, surge: number) {
    clock += seconds;
    // What is left of earlier pushes dies down, so it can't add up
    push += (surge - 1 - push / 2) * seconds;
    let dot = 0;
    for (const { trip, dots, seconds: whole, toCapillaries } of trips) {
      for (let i = 0; i < dots; i++) {
        const onTheWay = (clock + (i / dots) * whole) % whole;
        // Strongest at the heart, gone at the capillaries
        const ahead = push * Math.max(0, 1 - onTheWay / toCapillaries);
        places[dot++] = placeAfter(trip, onTheWay + ahead);
      }
    }
  }

  step(0, 1);
  return { places, step };
}
