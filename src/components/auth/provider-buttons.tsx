import { AUTH_PROVIDERS, authProvidersEnabled } from '@/lib/auth/providers'
import styles from '@/app/(auth)/auth.module.css'

/**
 * Google / Apple ile giriş düğmeleri — FAZ KİMLİK-V2 (2026-08-13).
 *
 * ─── Neden server component ─────────────────────────────────────────────
 * Hiç istemci durumu yok: her düğme bir `<a>`, tıklayınca
 * `/api/auth/oauth/<provider>` ucuna gidiyor. Tarayıcı yönlendirmesi
 * JavaScript gerektirmez — JS yüklenmeden önce bile çalışır ve
 * bundle'a hiçbir şey eklemez.
 *
 * ─── Bayrak neden burada da kontrol ediliyor ────────────────────────────
 * Uç (`route.ts`) zaten bayrağı kontrol ediyor. Burada ikinci kez
 * bakılmasının sebebi farklı: kapalıyken kullanıcı düğmeyi **hiç
 * görmemeli**. Görüp tıklayıp hata sayfasına düşmek, düğmenin hiç
 * olmamasından kötüdür.
 */
export function ProviderButtons({ next }: { next?: string }) {
  if (!authProvidersEnabled(process.env.NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED)) {
    return null
  }

  const query = next ? `?next=${encodeURIComponent(next)}` : ''

  return (
    <>
      <div className={styles.providerDivider} aria-hidden="true">
        <span>veya</span>
      </div>

      <div className={styles.providerList}>
        {AUTH_PROVIDERS.map((p) => (
          <a
            key={p.id}
            className={styles.providerButton}
            href={`/api/auth/oauth/${p.id}${query}`}
            /*
             * ⚠ `rel="nofollow"`: bu bağlantı bir EYLEM başlatıyor
             * (OAuth akışı), bir belgeye gitmiyor. Arama motoru
             * botlarının tıklaması anlamsız istek üretir.
             */
            rel="nofollow"
          >
            <ProviderIcon id={p.id} />
            {p.label} ile devam et
          </a>
        ))}
      </div>
    </>
  )
}

/**
 * Marka logoları — inline SVG.
 *
 * ⚠ Emoji veya dış CDN kullanılmıyor: CSP `img-src` dış kaynağa açık
 * olsa da marka logosu için ağ isteği atmak gereksiz gecikme; ayrıca
 * proje kuralı ikonların SVG olmasını istiyor (emoji ikon yasağı).
 *
 * Google logosu resmî dört renklidir ve `currentColor` ALMAZ — marka
 * kılavuzu renk değişikliğine izin vermiyor. Apple logosu tek renk,
 * `currentColor` ile temaya uyar.
 */
function ProviderIcon({ id }: { id: 'google' | 'apple' }) {
  if (id === 'google') {
    return (
      <svg className={styles.providerIcon} viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.06 12.25c0-.85-.08-1.67-.22-2.45H12v4.64h6.2a5.3 5.3 0 0 1-2.3 3.48v2.9h3.72c2.18-2 3.44-4.96 3.44-8.57Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.11 0 5.72-1.03 7.62-2.79l-3.72-2.89c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.54-2.03-6.45-4.75H1.7v2.98A11.5 11.5 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.55 14.67a6.9 6.9 0 0 1 0-4.41V7.28H1.7a11.5 11.5 0 0 0 0 10.37l3.85-2.98Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.69 0 3.2.58 4.4 1.72l3.3-3.3C17.72 1.24 15.1 0 12 0 7.44 0 3.5 2.62 1.7 6.44l3.85 2.98C6.46 6.78 9 4.75 12 4.75Z"
        />
      </svg>
    )
  }

  return (
    <svg
      className={styles.providerIcon}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.05 12.7c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.1-2.01-3.77-2.04-1.6-.16-3.13.94-3.94.94-.82 0-2.07-.92-3.4-.9-1.75.03-3.36 1.02-4.26 2.58-1.82 3.15-.46 7.82 1.3 10.38.86 1.25 1.88 2.66 3.22 2.61 1.3-.05 1.79-.84 3.36-.84 1.56 0 2.01.84 3.38.81 1.4-.02 2.28-1.27 3.13-2.53.99-1.45 1.4-2.86 1.42-2.93-.03-.01-2.72-1.04-2.75-4.15ZM14.5 4.6c.71-.87 1.19-2.07 1.06-3.27-1.02.04-2.26.68-3 1.54-.66.77-1.24 2-1.08 3.17 1.14.09 2.3-.58 3.02-1.44Z" />
    </svg>
  )
}
