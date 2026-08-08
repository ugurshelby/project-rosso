/**
 * Faz kilidi yüzeyleri.
 *
 * `LockedShell`        — bölüm/kart seviyesi: blur + mühür, DÜZEN BOZULMAZ (§7)
 * `PhaseLockedScreen`  — ekran seviyesi tam engel (eski davranış, korunuyor)
 */

export { LockedShell, type LockState } from './locked-shell'
export { PhaseLockedScreen } from './phase-locked'
