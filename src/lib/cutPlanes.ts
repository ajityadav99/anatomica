import type { Axis } from './meshSection';

/**
 * The three standard anatomical planes. Each slider runs from `from` to `to`
 * (cm along the axis), and everything on the `from` side of the cut is removed.
 */
export type CutPlane = 'transverse' | 'sagittal' | 'coronal';

interface CutPlaneInfo {
  name: string;
  axis: Axis;
  from: number;
  to: number;
  fromLabel: string;
  toLabel: string;
}

export const CUT_PLANES: Record<CutPlane, CutPlaneInfo> = {
  transverse: { name: 'Transverse', axis: 1, from: 79, to: -92.5, fromLabel: 'Head', toLabel: 'Feet' },
  sagittal: { name: 'Sagittal', axis: 0, from: 34.5, to: -34.5, fromLabel: 'Left', toLabel: 'Right' },
  coronal: { name: 'Coronal', axis: 2, from: 16.5, to: -16, fromLabel: 'Front', toLabel: 'Back' },
};

/** Where the plane sits, in cm along its axis, for a slider value from 0 to 1. */
export function cutPosition(plane: CutPlane, depth: number): number {
  const { from, to } = CUT_PLANES[plane];
  return from + (to - from) * depth;
}
