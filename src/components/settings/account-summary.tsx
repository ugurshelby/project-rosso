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
 */
export function AccountSummary({ avatarUrl, displayName, email, username, bio }: AccountSummaryProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.identity}>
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
          {bio && <p className={styles.bio}>{bio}</p>}
        </div>
      </div>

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
