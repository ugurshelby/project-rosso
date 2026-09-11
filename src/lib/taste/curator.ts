import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

export interface CuratorBehavior {
  addedCount: number
  removedCount: number
  curationStrictnessPct: number
  hasData: boolean
}

/**
 * Returns the "Küratör Davranışı" Bento data based on playlist and liked songs events.
 */
export async function getCuratorBehavior(userId: string): Promise<CuratorBehavior> {
  try {
    const supabase = await createClient()

    // Query added events
    const { count: addedCount, error: addedErr } = await supabase
      .from('playlist_track_events')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (addedErr) throw addedErr

    // Query liked/unliked to get removed count and added count
    // Just an approximation using unliked events + playlist additions/removals if available
    const { count: unlikedCount, error: unlikedErr } = await supabase
      .from('liked_songs_events')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('event_type', 'unliked')
      
    if (unlikedErr) throw unlikedErr

    const { count: likedCount, error: likedErr } = await supabase
      .from('liked_songs_events')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('event_type', 'liked')

    if (likedErr) throw likedErr

    const totalAdds = (addedCount || 0) + (likedCount || 0)
    const totalRemoves = unlikedCount || 0
    const totalInteractions = totalAdds + totalRemoves

    if (totalInteractions === 0) {
      return { addedCount: 0, removedCount: 0, curationStrictnessPct: 0, hasData: false }
    }

    const curationStrictnessPct = Math.round((totalRemoves / totalInteractions) * 100)

    return {
      addedCount: totalAdds,
      removedCount: totalRemoves,
      curationStrictnessPct,
      hasData: true,
    }
  } catch (err) {
    void systemLog({
      operation: 'curator_behavior',
      userId,
      severity: 'warn',
      errorCode: 'curator_behavior_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return { addedCount: 0, removedCount: 0, curationStrictnessPct: 0, hasData: false }
  }
}
