import { LastPlayedWidget } from './LastPlayedWidget'
import type { LastPlayedTrack } from '@/lib/profile/queries'

export interface LastPlayedCardProps {
  track: LastPlayedTrack | null
}

export function LastPlayedCard({ track }: LastPlayedCardProps) {
  return <LastPlayedWidget track={track} />
}
