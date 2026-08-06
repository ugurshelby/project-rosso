/**
 * Faz kilidi — web `src/lib/phase/read.ts` ile aynı capability kuralları.
 * Mobil yalnızca okuma yüzeylerinde kullanır; RPC: `user_phase`.
 */

export type Phase = 1 | 2 | 3 | 4

export interface PhaseCapabilities {
  canSeeRecap: boolean
  canSeeTaste: boolean
  canSeeHistory: boolean
  canSeeJourney: boolean
}

export interface PhaseState {
  phase: Phase
  naturalPhase: Phase
  isOverride: boolean
  partialPhase4: boolean
  processing: boolean
  capabilities: PhaseCapabilities
}

function toPhase(value: number): Phase {
  if (value >= 4) return 4
  if (value >= 3) return 3
  if (value >= 2) return 2
  return 1
}

function buildCapabilities(phase: Phase): PhaseCapabilities {
  return {
    canSeeRecap: phase >= 3,
    canSeeTaste: phase >= 3,
    canSeeHistory: phase >= 3,
    canSeeJourney: phase >= 3,
  }
}

export interface UserPhaseRow {
  phase: number
  is_override: boolean
  natural_phase: number
  has_spotify: boolean
  has_history: boolean
  has_account_data: boolean
  has_technical_log: boolean
  processing: boolean
}

export function parsePhaseState(row: UserPhaseRow): PhaseState {
  const phase = toPhase(row.phase)
  const naturalPhase = toPhase(row.natural_phase)
  const partialPhase4 =
    naturalPhase >= 3 && (row.has_account_data !== row.has_technical_log)

  return {
    phase,
    naturalPhase,
    isOverride: row.is_override,
    partialPhase4,
    processing: row.processing,
    capabilities: buildCapabilities(phase),
  }
}
