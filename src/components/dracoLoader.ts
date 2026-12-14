// ─── SHARED DRACO LOADER ────────────────────────────────────────────
//
// Most Anatomica GLBs (regional muscles, distal bones) are Draco-mesh-
// compressed. three.js's GLTFLoader needs a DRACOLoader attached to
// decode them — without it you get the runtime error
//   "THREE.GLTFLoader: No DRACOLoader instance provided."
//
// We keep ONE module-level DRACOLoader shared across all callers (both
// SkeletalSystem and MuscularSystem). DRACOLoader internally manages a
// WorkerPool that serialises decode work across concurrent loads, so
// sharing is the recommended pattern: spawning multiple instances would
// create competing WorkerPools that thrash the main thread on initial
// page load.
//
// GLTFLoader itself is created per-call (it stores per-load state and is
// effectively free to construct).

import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let sharedDracoLoader: DRACOLoader | null = null;

export function getDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    // Using Google's hosted decoder avoids shipping ~1 MB of wasm in our
    // own bundle. The trailing slash matters — three appends
    // `draco_decoder.js` / `draco_wasm_wrapper.js` directly to this URL.
    sharedDracoLoader.setDecoderPath(
      'https://www.gstatic.com/draco/versioned/decoders/1.5.7/',
    );
    // `type: 'js'` forces the JS decoder path. WASM is faster but its
    // worker init races with concurrent GLB loads on some browsers and
    // was the suspected cause of regions being silently stuck during the
    // V2 multi-region launch.
    sharedDracoLoader.setDecoderConfig({ type: 'js' });
  }
  return sharedDracoLoader;
}

/**
 * Configures a fresh GLTFLoader with the shared DRACOLoader attached.
 * Suitable for use as the `extensions` callback to
 * `useLoader(GLTFLoader, url, attachDracoLoader)`.
 */
export function attachDracoLoader(loader: GLTFLoader): void {
  loader.setDRACOLoader(getDracoLoader());
}
