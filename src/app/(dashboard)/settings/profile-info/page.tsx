import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PersonalInfoEditor } from '@/components/settings/personal-info-editor'
import styles from './profile-info.module.css'

export const metadata = { title: 'Kişisel Bilgiler — Rosso' }

// FAZ PROFİL P3 — Kişisel bilgi düzenleme: konum, üniversite/meslek, ilgi
// alanları, müzik prompt'ları. Kendi social_profiles kaydına yazar.
export default async function ProfileInfoPage() {
  const user = await requireAuth('/settings/profile-info')
  const supabase = await createClient()

  const [{ data: sp }, { data: interests }, { data: prompts }] = await Promise.all([
    supabase.from('social_profiles')
      .select('city, country, university, occupation')
      .eq('user_id', user.id).maybeSingle(),
    supabase.from('profile_interests').select('interest_key').eq('user_id', user.id),
    supabase.from('profile_prompts').select('prompt_key, answer, track_id').eq('user_id', user.id),
  ])

  if (!sp) redirect('/onboarding')

  return (
    <div className={styles.page}>
      <Link href="/settings" className={styles.back}>
        <ArrowLeft size={18} strokeWidth={1.5} /> Ayarlar
      </Link>
      <h1 className={styles.title}>Kişisel Bilgiler</h1>
      <p className={styles.subtitle}>
        Konum, ilgi alanların ve müzik soruların — profilinde görünür. Doğum tarihin
        gizli kalır (yalnız yaş ve burç gösterilir).
      </p>

      <PersonalInfoEditor
        initial={{
          city: sp.city ?? '',
          university: sp.university ?? '',
          occupation: sp.occupation ?? '',
          interests: (interests ?? []).map((i) => i.interest_key),
          prompts: Object.fromEntries(
            (prompts ?? []).map((p) => [p.prompt_key, { answer: p.answer, trackId: p.track_id }]),
          ),
        }}
      />
    </div>
  )
}
