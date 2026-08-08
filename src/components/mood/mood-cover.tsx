import type { MoodKey } from '@/lib/analytics/mood'
import { moodCoverInner } from '@/lib/analytics/mood-cover-svg'

/**
 * Mood kapakları — her mood için ELDE ÜRETİLMİŞ SVG sanat (Efendim 2026-07-26:
 * "kapak görsellerini de kendin üret svg türüne göre uygun olsun").
 *
 * TEK KAYNAK: grafik `mood-cover-svg.ts`'te string olarak durur (sunucu tarafı
 * `sharp` ile JPEG'e çevirip Spotify'a yükler). Bu bileşen AYNI string'i inline
 * SVG içeriği olarak basar — böylece istemci kapağı ile Spotify kapağı birebir
 * aynı, sapma imkânsız. İçerik %100 SABİT (kullanıcı girdisi yok, moodKey enum'a
 * kısıtlı) → dangerouslySetInnerHTML burada güvenli (XSS yüzeyi yok).
 *
 * Palet SVG içinde sabit — SVG stop-color CSS değişkenini <img>/rasterize
 * bağlamında çözemez; renkler design paletine uyumlu elle seçildi.
 */

interface MoodCoverProps {
  moodKey: MoodKey
  /** kare kenar (px). Kart ~300, hero ~224. */
  size?: number
  className?: string
}

export function MoodCover({ moodKey, size = 300, className }: MoodCoverProps) {
  return (
    <svg
      viewBox="0 0 300 300"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
      style={{ display: 'block' }}
      // İçerik sabit ve enum-kısıtlı — güvenli (yukarıdaki nota bakın).
      dangerouslySetInnerHTML={{ __html: moodCoverInner(moodKey) }}
    />
  )
}
