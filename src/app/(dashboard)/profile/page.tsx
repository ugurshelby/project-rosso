import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getPublicProfile } from '@/lib/social/profile'
import { PublicProfileView } from '@/components/social/public-profile-view'

export const metadata = {
  title: 'Profil — Rosso',
}

// FAZ PROFİL P1 — Kendi profil sayfası artık birleşik viewer-bazlı bileşeni
// kullanır (isSelf=true). Eski ProfileHeader + ayrı kartlar emekli edildi;
// tek kaynak public-profile-view (kendi + başkası aynı zenginlik). Kişi kendi
// profilinde Takip/Mesaj görmez (isSelf guard), takipçi sayısı gerçek, top-5
// görselli + gizlenebilir.
export default async function ProfilePage() {
  const user = await requireAuth('/profile')

  // Kendi username'i (social_profiles). Onboarding tamamlanmamışsa yönlendir.
  const supabase = await createClient()
  const { data: sp } = await supabase
    .from('social_profiles')
    .select('username')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!sp?.username) redirect('/onboarding')

  const profile = await getPublicProfile(sp.username)
  if (!profile.available) redirect('/onboarding')

  return <PublicProfileView profile={profile} />
}
