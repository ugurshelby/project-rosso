import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { EMPTY_FILTERS, parseMatchFilters, type MatchFilters } from '@/lib/social/match-filters-shared'

/**
 * Kullanıcının kendi eşleşme filtrelerini okur (get_match_filters RPC).
 * Hata / kayıt yoksa hepsi kapalı varsayılan döner — panel her durumda açılır.
 */
export async function getMatchFilters(): Promise<MatchFilters> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_match_filters')
    if (error) return EMPTY_FILTERS
    return parseMatchFilters(data)
  } catch (error) {
    console.error('[Social:Filters] getMatchFilters error:', error)
    return EMPTY_FILTERS
  }
}
