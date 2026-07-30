import Link from 'next/link'
import { Pencil } from 'lucide-react'
import { UserAvatar } from '@/components/user-avatar'
import { SignOutButton } from '@/components/settings/sign-out-button'
import styles from './account-summary.module.css'

interface AccountSummaryProps {
  avatarUrl: string | null
  displayName: string
  email: string | undefined
  /** KATMAN 6: social profil kimliği (önceden placeholder gösteriyordu). */
  username?: string | null
  bio?: string | null
}

/**
 * Salt-okunur hesap özeti — fotoğraf/isim düzenleme profil sayfasında
 * (PhotoManagerModal) yaşar, burada tekrarlanmaz (2026-07-17 Efendim notu).
 *
 * HERO BANT REVİZYONU (2026-07-30): avatar tek başına küçük bir daire olarak
 * sıkışık duruyordu (bkz. `vibe-card-hero.tsx` progressive blur tekniği).
 * Artık profil fotoğrafı, kartın üstünde bulanıklaştırılmış bir "atmosfer"
 * bandı olarak da kullanılıyor — aynı `docs/design/teknik/progressive-blur-card-design.md`
 * tekniği: TEK katman blur+gradient+mask, isim/kullanıcı adı bu bandın en
 * yoğun kontrast bölgesine oturuyor. Net (bulanık olmayan) avatar dairesi
 * bandın üstünde ayrı katmanda kalıyor — düşük çözünürlük sorunu kaynağı
 * (`getMyMainPhotoUrl`, 128px sabit) ayrıca büyütüldü (bkz. settings/page.tsx).
 */
export function AccountSummary({ avatarUrl, displayName, email, username, bio }: AccountSummaryProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.heroBand}>
        {avatarUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- yalnız atmosfer/blur kaynağı, dekoratif
          <img src={avatarUrl} alt="" aria-hidden className={styles.heroBg} referrerPolicy="no-referrer" />
        )}
        <div className={styles.heroScrim} aria-hidden />
        <div className={styles.heroContent}>
          <UserAvatar
            src={avatarUrl}
            name={displayName}
            className={styles.avatar}
            imgClassName={styles.avatarImg}
            initialClassName={styles.avatarInitial}
          />
          <div className={styles.identityText}>
            <p className={styles.name}>{displayName}</p>
            {username ? (
              <p className={styles.username}>@{username}</p>
            ) : (
              <p className={styles.email}>{email}</p>
            )}
          </div>
        </div>
      </div>

      {bio && <p className={styles.bio}>{bio}</p>}

      <div className={styles.actions}>
        <Link href="/profile" className={styles.editLink}>
          <Pencil size={13} aria-hidden />
          Fotoğraf ve adı profilde düzenle
        </Link>
        <div className={styles.divider} />
        <SignOutButton />
      </div>
    </div>
  )
}
