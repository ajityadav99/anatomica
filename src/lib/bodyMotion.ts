import { useAnatomyStore } from '@/store/useAnatomyStore';

/**
 * How much the body moves by itself: 1 normally, 0 while it is cut open.
 *
 * Heartbeat, breathing, gut motion and the pulse of a selected part all resize
 * the 3D parts a little. The cut faces are worked out for a body at rest, so
 * those movements pause in the cross-section view.
 */
export function bodyMotion(): number {
  return useAnatomyStore.getState().showCrossSections ? 0 : 1;
}
