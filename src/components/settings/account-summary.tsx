import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { UserAvatar } from '@/components/user-avatar'
import { SignOutButton } from '@/components/settings/sign-out-button'
import { DisplayNameField } from '@/components/settings/display-name-field'
import styles from './account-summary.module.css'

interface AccountSummaryProps {
  avatarUrl: string | null
  displayName: string
  email: string | undefined
  /** KATMAN 6: social profil kimliği (önceden placeholder gösteriyordu). */
  username?: string | null
}

/**
 * Hesap kartı — D-FAZ 1 (2026-08-02) yeniden kurgu.
 *
 * ÖNCEKİ HÂL ve neden değişti (Efendim'in teşhisi ST1–ST4):
 *   • Kartın işlevi belirsizdi: hero bandı + bio + "profilde düzenle" linki.
 *   • `bio` kartın amacı dışıydı — profil sayfasının işi.
 *   • Ad değiştirmek için `/profile`'a yönlendiriyordu; kartın kendi işiydi.
 *
 * ŞİMDİ üç net iş: **görünen ad** (yerinde düzenleme) · **şifre** · **çıkış**.
 *
 * Hero bandı korunuyor (progressive blur tekniği —
 * `docs/design/teknik/progressive-blur-card-design.md`: TEK katman
 * blur+gradient+mask) ama metin kontrastı sertleştirildi (ST1): isim artık
 * scrim üzerinde text-shadow ile basılıyor.
 *
 * Fotoğraf düzenleme profil sayfasında kalır (PhotoManagerModal + kırpma akışı
 * orada) — burada yalnız bilgi notu var, link değil.
 */
export function AccountSummary({ avatarUrl, displayName, email, username }: AccountSummaryProps) {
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

      <p className={styles.photoNote}>
        You can change your photo from your profile.
      </p>

      <div className={styles.fields}>
        <DisplayNameField initialName={displayName} />

        <div className={styles.fieldRow}>
          <span className={styles.fieldLabel}>Password</span>
          <span className={styles.fieldValue} aria-hidden>
            ••••••••
          </span>
          <Link href="/update-password" className={styles.fieldAction}>
            Update
            <ChevronRight size={14} strokeWidth={1.75} aria-hidden />
          </Link>
        </div>
      </div>

      <div className={styles.actions}>
        <div className={styles.divider} />
        <SignOutButton />
      </div>
    </div>
  )
}
