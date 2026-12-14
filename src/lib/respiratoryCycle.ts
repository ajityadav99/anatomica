// ─── ANATOMICA — Respiratory cycle (shared timing) ──────────────────
//
// Single source of truth for the breathing rhythm so the lungs' tidal motion
// (RespiratorySystem.tsx) and the alveolar gas-exchange animation
// (AlveolarExchangeInset.tsx / LungGasExchangeCue.tsx) stay phase-locked.
// Both read the same wall clock (Date.now), so O₂ uptake surges exactly as
// the lungs visibly inflate.
//
// 12 breaths / minute = 0.2 Hz, period 5 s. Inspiration takes ~40 % of the
// cycle, expiration the slower remaining ~60 % (a healthy I:E ≈ 1:1.5).

export const RESP_RATE_HZ = 0.2;
export const INHALE_FRACTION = 0.4;

/** Normalised position within one breath, 0..1, from a time in seconds. */
export function respiratoryPhase(tSeconds: number): number {
  return (tSeconds * RESP_RATE_HZ) % 1;
}

/** Convenience: current breath phase from the wall clock. */
export function respiratoryPhaseNow(): number {
  return respiratoryPhase(Date.now() * 0.001);
}

/** True during the (faster) inspiration portion of the breath. */
export function isInhaling(phase: number): boolean {
  return phase < INHALE_FRACTION;
}

/**
 * Tidal scale delta applied to the lung group (extracted verbatim from the
 * original inline RespiratorySystem breathing so behaviour is unchanged):
 *   - phase 0 .. 0.4 : ramp up from 0 to peak (sin quarter-cycle)
 *   - phase 0.4 .. 1 : decay back from peak to 0 (slower cos)
 * Peak amplitude 1.2 % so the inflating lung surface doesn't pierce the ribs.
 */
export function tidalScaleDelta(phase: number): number {
  if (phase < INHALE_FRACTION) {
    return Math.sin((phase / INHALE_FRACTION) * (Math.PI / 2)) * 0.012;
  }
  return Math.cos(((phase - INHALE_FRACTION) / (1 - INHALE_FRACTION)) * (Math.PI / 2)) * 0.012;
}

/**
 * Lung "fullness" 0..1 — 0 at the start of inspiration, 1 at end-inspiration
 * (phase 0.4), decaying back to 0 by end-expiration. Just the tidal delta
 * normalised to its peak; handy for driving exchange intensity and the
 * inset's alveolar inflation.
 */
export function lungFullness(phase: number): number {
  return tidalScaleDelta(phase) / 0.012;
}

/**
 * O₂ uptake intensity 0..1 — oxygen floods from fresh alveolar air into the
 * capillary blood, so this tracks lung fullness (peaks at end-inspiration)
 * with a baseline so exchange never fully stops. Drives O₂ particle speed,
 * emission rate, and brightness in the exchange animations.
 */
export function o2Uptake(phase: number): number {
  return 0.35 + 0.65 * lungFullness(phase);
}

/**
 * CO₂ release intensity 0..1 — carbon dioxide diffuses from blood into the
 * alveoli and is expelled on exhalation, so this peaks mid-EXPIRATION (the
 * opposite emphasis to O₂ uptake), again over a non-zero baseline.
 */
export function co2Release(phase: number): number {
  if (phase < INHALE_FRACTION) {
    return 0.35;
  }
  const e = (phase - INHALE_FRACTION) / (1 - INHALE_FRACTION); // 0..1 across exhale
  return 0.35 + 0.65 * Math.sin(e * Math.PI);
}
