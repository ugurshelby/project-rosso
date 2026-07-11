import modulesData from '../../../data/narrative-modules.json'

export type CareerPreset = 'focused' | 'chaotic' | 'static' | 'searching'
export type LovePreset = 'stormy' | 'peaceful' | 'lone_wolf' | 'complicated'
export type SocialPreset = 'lone_ranger' | 'crowded' | 'safe_harbor' | 'selective'
export type VibePreset = 'transformation' | 'struggle' | 'pause' | 'discovery'

export interface NarrativeModules {
  intro: Record<VibePreset, string>
  core: Record<string, string>
  ending: Record<SocialPreset, string>
}

export interface JourneySelection {
  career: CareerPreset
  love: LovePreset
  social: SocialPreset
  vibe: VibePreset
}

export interface AssembledJourneyNarrative extends JourneySelection {
  narrative: string
  parts: {
    intro: string
    core: string
    ending: string
  }
}

export const NARRATIVE_MODULES = modulesData as NarrativeModules

export function coreKey(career: CareerPreset, love: LovePreset): string {
  return `${career}_${love}`
}

/** intro[vibe] + core[career_love] + ending[social] */
export function assembleJourneyNarrative(
  career: CareerPreset,
  love: LovePreset,
  social: SocialPreset,
  vibe: VibePreset,
): AssembledJourneyNarrative {
  const intro = NARRATIVE_MODULES.intro[vibe]
  const core = NARRATIVE_MODULES.core[coreKey(career, love)]
  const ending = NARRATIVE_MODULES.ending[social]

  if (!intro || !core || !ending) {
    throw new Error(
      `Missing narrative module for ${career}|${love}|${social}|${vibe}`,
    )
  }

  const narrative = [intro, core, ending].join(' ')

  return {
    career,
    love,
    social,
    vibe,
    narrative,
    parts: { intro, core, ending },
  }
}

/** @deprecated Use assembleJourneyNarrative — kept for call-site compatibility */
export function getJourneyNarrative(
  career: CareerPreset,
  love: LovePreset,
  social: SocialPreset,
  vibe: VibePreset,
): AssembledJourneyNarrative {
  return assembleJourneyNarrative(career, love, social, vibe)
}
