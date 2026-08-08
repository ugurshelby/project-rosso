import { getLoyalArtists } from '@/lib/analytics/identity'
import { LoyalArtists } from '@/components/taste/loyal-artists'

interface LoyalArtistsSectionProps {
  userId: string
}

/**
 * B2.4 (2026-07-19, gece oturumu performans turu): Taste'in en ağır sorgusu
 * (get_yearly_champion_artists RPC — tüm geçmişi yıl yıl tarar) ayrı async
 * bileşene taşındı — sayfanın hero/DNA bölümleri bunu beklemeden render olur,
 * bu bölüm <Suspense> ile ayrıca akar (page.tsx).
 */
export async function LoyalArtistsSection({ userId }: LoyalArtistsSectionProps) {
  const loyalArtists = await getLoyalArtists(userId)
  return <LoyalArtists artists={loyalArtists} />
}
