import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

export interface InferencesComparison {
  spotifyLabels: string[]
  hasData: boolean
}

/**
 * Returns the "Spotify vs Rosso" (Ayna Tezatı) data by reading user_export_signals.
 */
export async function getInferencesComparison(userId: string): Promise<InferencesComparison> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('user_export_signals')
      .select('signal_data')
      .eq('user_id', userId)
      .eq('signal_source', 'inferences')
      .maybeSingle()

    if (error) throw error

    if (!data || !data.signal_data) {
      return { spotifyLabels: [], hasData: false }
    }

    // Spotify Inferences is usually stored inside the JSON directly, or within an 'inferences' array
    const payload = data.signal_data as Record<string, unknown>
    let inferencesList: string[] = []

    if (Array.isArray(payload)) {
      inferencesList = payload
    } else if (payload.inferences && Array.isArray(payload.inferences)) {
      inferencesList = payload.inferences
    } else {
      // Fallback if the object itself has keys as inferences
      inferencesList = Object.keys(payload).slice(0, 5)
    }

    return {
      spotifyLabels: inferencesList.map(String).slice(0, 3), // Get top 3 labels
      hasData: true,
    }
  } catch (err) {
    void systemLog({
      operation: 'inferences_comparison',
      userId,
      severity: 'warn',
      errorCode: 'inferences_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return { spotifyLabels: [], hasData: false }
  }
}
