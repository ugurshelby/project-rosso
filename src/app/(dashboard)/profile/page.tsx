import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getPublicProfile } from '@/lib/social/profile'
import { PublicProfileView } from '@/components/social/public-profile-view'

export const metadata = {
  title: 'Profile',
}

/**
 * FAZ PROFİL P1 / FAZ 2 — Kendi profil sayfası zengin birleşik viewer bileşenini
 * kullanır (isSelf=true). Tek kaynak public-profile-view (kendi + başkası aynı zenginlik).
 * Kişi kendi profilinde Takip/Mesaj görmez (isSelf guard), fotoğraf yönetimi, müzik kimliği,
 * streak, dinleme yoğunluğu ve son çalınanları tam ayna zenginliğinde görüntüler.
 */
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
