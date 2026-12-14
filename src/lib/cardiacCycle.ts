// ─── ANATOMICA — Cardiac cycle (shared timing) ──────────────────────
//
// Single source of truth for the cardiac rhythm so the heart's contraction
// wobble (CirculatorySystem.tsx) and the arterial blood-flow surge
// (BloodFlowParticles.tsx) stay phase-locked. Both read the same absolute
// clock (Date.now), so a particle's systolic surge coincides with the
// visible squeeze of the heart.
//
// ~70 bpm ≈ 1.17 Hz.

export const HEART_RATE_HZ = 1.17;

/** Normalised position within one beat, 0..1, from a time in seconds. */
export function cardiacPhase(tSeconds: number): number {
  return (tSeconds * HEART_RATE_HZ) % 1;
}

/** Convenience: current cardiac phase from the wall clock. */
export function cardiacPhaseNow(): number {
  return cardiacPhase(Date.now() * 0.001);
}

/**
 * Scale delta applied to the heart group to mimic the systolic contraction →
 * diastolic relaxation pattern (extracted verbatim from the original inline
 * CirculatorySystem heartbeat so behaviour is unchanged):
 *   - S1 rapid contraction (~first 12 % of the beat)
 *   - brief plateau
 *   - S2 smaller secondary contraction
 *   - diastolic relaxation back to neutral
 * Returns a small negative number (the heart shrinks slightly as it squeezes).
 */
export function heartScaleDelta(phase: number): number {
  if (phase < 0.12) {
    return -Math.sin((phase / 0.12) * Math.PI) * 0.006;
  }
  if (phase < 0.18) {
    return -0.001;
  }
  if (phase < 0.28) {
    return -Math.sin(((phase - 0.18) / 0.1) * Math.PI) * 0.0035;
  }
  return 0;
}

/**
 * Arterial flow-velocity multiplier across the beat. Blood is ejected during
 * systole, so arterial velocity spikes early-systole then tapers through
 * diastole. Veins are NOT pulsatile (the pulse damps out at the capillaries),
 * so callers should apply this only to the arterial side of a path.
 *
 * Shaped to average ≈ 1.0 over a full beat, so enabling the pulse changes the
 * *texture* of arterial flow (visible throb) without changing the mean loop
 * time. Peak ≈ 1.9×, diastolic trough ≈ 0.6×.
 */
export function arterialSurge(phase: number): number {
  // Triangular ejection pulse: rise to a peak just after the beat starts,
  // decay back to zero by mid-cycle, flat-low through late diastole.
  const peak = 0.13;
  const end = 0.46;
  let s: number;
  if (phase < peak) {
    s = phase / peak; // 0 → 1 rise
  } else if (phase < end) {
    s = 1 - (phase - peak) / (end - peak); // 1 → 0 decay
  } else {
    s = 0; // diastolic baseline
  }
  // Map the 0..1 ejection envelope to a 0.6×..~1.9× velocity multiplier.
  // mean(s) ≈ 0.23 over the cycle → mean multiplier ≈ 0.6 + 0.23*1.7 ≈ 0.99.
  return 0.6 + s * 1.7;
}
