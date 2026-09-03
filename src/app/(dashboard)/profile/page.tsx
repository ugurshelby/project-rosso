import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import styles from '../settings/settings.module.css'

export const metadata = {
  title: 'Sen',
}

/**
 * Kişisel özet — dating/takip yüzeyi yok.
 * Token ve kart dili ayarlar bento'sundan (dashboard-design).
 */
export default async function ProfilePage() {
  const user = await requireAuth('/profile')
  const supabase = await createClient()
  const { data: sp } = await supabase
    .from('social_profiles')
    .select('display_name, username')
    .eq('user_id', user.id)
    .maybeSingle()

  const name =
    sp?.display_name ??
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Sen'

  return (
    <>
      <PageHeader title={name} subtitle="Your music character lives here." />
      <div className={styles.bentoGrid}>
        <Link href="/taste" className={`${styles.bentoCardLink} ${styles.bentoCardHalf}`}>
          <p className={styles.bentoEyebrow}>Zevk</p>
          <h2 className={styles.bentoTitle}>Zevkin</h2>
          <p className={styles.bentoDesc}>How are you today, who have you become.</p>
        </Link>
        <Link href="/journey" className={`${styles.bentoCardLink} ${styles.bentoCardHalf}`}>
          <p className={styles.bentoEyebrow}>Signature</p>
          <h2 className={styles.bentoTitle}>Yolculuk</h2>
          <p className={styles.bentoDesc}>Years of traces, the selves you forgot.</p>
        </Link>
        <Link href="/settings" className={`${styles.bentoCardLink} ${styles.bentoCardFull}`}>
          <p className={styles.bentoEyebrow}>Hesap</p>
          <h2 className={styles.bentoTitle}>Settings</h2>
          <p className={styles.bentoDesc}>Connection, data, account.</p>
        </Link>
      </div>
    </>
  )
}
