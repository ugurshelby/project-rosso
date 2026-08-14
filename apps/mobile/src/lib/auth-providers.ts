import type { AuthProviderId } from './auth'

/**
 * Sağlayıcı envanteri (mobil) — FAZ KİMLİK-V2.1, 2026-08-14.
 *
 * Web'deki `src/lib/auth/providers.ts`'in mobil aynası: aynı sağlayıcılar,
 * aynı sıra, aynı bayrak mantığı. Efendim'in şartı: *"hem web hem mobil
 * için sabit aynı standart giriş kayıt doğrulama ekranları."*
 *
 * ⚠ Neden kopya, neden paylaşılan paket değil: web `NEXT_PUBLIC_`, mobil
 * `EXPO_PUBLIC_` önekli env okur ve ikisi de **derleme anında** gömülür —
 * ortak bir modül iki bundler'da farklı davranırdı. Kopyalanan tek şey
 * liste; kural (sıra + bayrak semantiği) yorumlarda bağlı tutuluyor.
 */

export interface MobileAuthProvider {
  id: AuthProviderId
  label: string
  /**
   * Arkasında çalışan bir Supabase sağlayıcısı var mı?
   * `false` iken düğme **görünür ama pasif** — Efendim Apple'ı tasarımda
   * istiyor ama Developer hesabı yok (2026-08-14). Gizlemek yerine pasif
   * göstermek "bu yol var, henüz açılmadı" der.
   */
  ready: boolean
}

/** Web'deki `AUTH_PROVIDERS` ile birebir aynı sıra. */
const ORDER: { id: AuthProviderId; label: string }[] = [
  { id: 'google', label: 'Google' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'apple', label: 'Apple' },
]

/**
 * ⚠ Expo'da istemciye inen env değişkenleri `EXPO_PUBLIC_` önekli olmak
 * ZORUNDA — öneksiz olanlar bundle'a hiç girmez ve değer `undefined`
 * kalırdı (sessiz kırık).
 *
 * Modül seviyesinde okunuyor: değerler çalışma zamanında değişmiyor.
 */
const flag = (v: string | undefined) => v?.trim().toLowerCase() === 'true'

const MASTER = flag(process.env.EXPO_PUBLIC_AUTH_PROVIDERS_ENABLED)

const READY: Record<AuthProviderId, boolean> = {
  google: flag(process.env.EXPO_PUBLIC_AUTH_GOOGLE_ENABLED),
  spotify: flag(process.env.EXPO_PUBLIC_AUTH_SPOTIFY_ENABLED),
  apple: flag(process.env.EXPO_PUBLIC_AUTH_APPLE_ENABLED),
}

/**
 * Bu derlemede gösterilecek sağlayıcılar.
 *
 * Ana şalter kapalıysa boş dizi döner — o zaman "Veya" ayracı ve boş bir
 * düğme öbeği hiç render edilmez.
 */
export const MOBILE_AUTH_PROVIDERS: MobileAuthProvider[] = MASTER
  ? ORDER.map((p) => ({ ...p, ready: READY[p.id] }))
  : []
