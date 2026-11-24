'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { yerelYol } from '@/lib/marketing/dil'
import { SOZLUK } from '@/lib/marketing/sozluk'
import { SITE_IDENTITY, isPersonalInstance, kimlikMailto } from '@/lib/site-identity'
import { destekEpostasi } from '@/lib/iletisim'
import styles from '@/app/(marketing)/marketing.module.css'
import { useMarketingDil } from './use-marketing-dil'
import { DilDegistirici } from './dil-degistirici'

/*
 * Blog ve Planlar bağlantıları 2026-09-22'de eklendi: iki sayfaya da hiçbir
 * menüden link yoktu (yalnız 404 sayfasından). İç bağlantısı olmayan sayfayı
 * hem ziyaretçi hem arama motoru zor bulur.
 *
 * 2026-10-12: Hakkında, Kullanım Şartları, İletişim (mailto) ve kurucunun
 * LinkedIn/GitHub profilleri eklendi; telif satırı kurucuyu adıyla anıyor.
 * Hepsi `lib/site-identity.ts`ten okunur. Dış bağlantılar yeni sekmede
 * açılır (`noopener noreferrer`) ve bunu ekran okuyucuya da söyler.
 */
export function MarketingFooter() {
  const { dil } = useMarketingDil()
  const t = SOZLUK[dil].kabuk
  const personal = isPersonalInstance()
  const email = destekEpostasi()

  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span className={styles.footerNote}>{t.footerNotu}</span>
        <nav className={styles.footerLinks} aria-label={t.footerMenuEtiketi}>
          <Link href={yerelYol(dil, '/modules')} className={styles.footerLink}>
            {t.moduller}
          </Link>
          <Link href={yerelYol(dil, '/blog')} className={styles.footerLink}>
            {t.blog}
          </Link>
          <Link href={yerelYol(dil, '/help')} className={styles.footerLink}>
            {t.yardim}
          </Link>
          {personal && (
            <>
              <Link href={yerelYol(dil, '/about')} className={styles.footerLink}>
                {t.hakkinda}
              </Link>
              <Link href={yerelYol(dil, '/terms')} className={styles.footerLink}>
                {t.kullanimSartlari}
              </Link>
            </>
          )}
          <Link href={yerelYol(dil, '/privacy')} className={styles.footerLink}>
            {t.gizlilik}
          </Link>
          {email && (
            <a href={kimlikMailto(email)} className={styles.footerLink}>
              {t.iletisim}
            </a>
          )}
          {personal && (
            <>
              <a
                href={SITE_IDENTITY.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.footerLink}
                aria-label={`${t.linkedin} (${t.yeniSekme})`}
              >
                {t.linkedin}
                <ArrowUpRight size={10} className={styles.footerLinkIcon} aria-hidden />
              </a>
              <a
                href={SITE_IDENTITY.github}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.footerLink}
                aria-label={`${t.github} (${t.yeniSekme})`}
              >
                {t.github}
                <ArrowUpRight size={10} className={styles.footerLinkIcon} aria-hidden />
              </a>
            </>
          )}
          <DilDegistirici className={styles.footerLink} />
          <Link href="/login" prefetch={false} className={styles.footerLink}>
            {t.girisYap}
          </Link>
        </nav>
      </div>
    </footer>
  )
}
