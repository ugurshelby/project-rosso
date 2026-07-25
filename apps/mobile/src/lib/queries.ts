import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'

/**
 * Mobil veri çekme hook'ları — web ile AYNI Supabase RPC'leri (karar-8).
 * TanStack Query cache'ler (design.md §10: cache baştan mimarinin parçası;
 * offline'da son veriyi gösterir, boş ekran değil).
 *
 * Tüm RPC'ler RLS/SECURITY DEFINER korumalı — mobil anon key ile çağırır,
 * kullanıcının kendi verisini auth.uid() üzerinden alır.
 */

// ── Recap listesi (arşiv) ──
export interface RecapRow {
  id: string
  period_type: string
  period_label: string
  period_start: string
  period_end: string
}

export function useRecaps(periodType: 'month' | 'year') {
  return useQuery({
    queryKey: ['recaps', periodType],
    queryFn: async (): Promise<RecapRow[]> => {
      const { data, error } = await supabase.rpc('list_recaps', { p_period_type: periodType })
      if (error) throw error
      return (data ?? []) as RecapRow[]
    },
    staleTime: 5 * 60 * 1000, // 5 dk — cache'ten hızlı açılış
  })
}

// ── Journey yılları (Zevkin/Ana Sayfa istatistik kaynağı) ──
export interface JourneyYearRow {
  year: number
  play_count: number
  total_minutes: number
  artist_count: number
  new_artist_count: number
  discovery_rate: number
  genre_label: string | null
  genre_variety: number
}

export function useJourneyYears() {
  return useQuery({
    queryKey: ['journey-years'],
    queryFn: async (): Promise<JourneyYearRow[]> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []
      const { data, error } = await supabase.rpc('get_journey_years', { p_user_id: user.user.id })
      if (error) throw error
      return (data ?? []) as JourneyYearRow[]
    },
    staleTime: 10 * 60 * 1000,
  })
}

// ── Sosyal profil (Profil sekmesi) ──
export interface MyProfile {
  user_id: string
  username: string | null
  display_name: string | null
  bio: string | null
}

export function useMyProfile() {
  return useQuery({
    queryKey: ['my-profile'],
    queryFn: async (): Promise<MyProfile | null> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return null
      const { data, error } = await supabase
        .from('social_profiles')
        .select('user_id, username, display_name, bio')
        .eq('user_id', user.user.id)
        .maybeSingle()
      if (error) throw error
      return (data as MyProfile | null) ?? { user_id: user.user.id, username: null, display_name: null, bio: null }
    },
    staleTime: 10 * 60 * 1000,
  })
}
