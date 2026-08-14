/**
 * Sheet kapanma kararı — saf mantık (K6, 2026-08-14).
 *
 * 🔴 NEDEN AYRI DOSYA: §14 test kuralı — *"saf mantık (biçimlendirme, renk,
 *    türetme) RN'e bağımlı modüllerden AYRI tutulur; RN'in Flow sözdizimi
 *    Node test ortamında parse edilemez."* `sheet.tsx` `react-native` ve
 *    `gesture-handler` import ettiği için test edilemez; karar mantığı
 *    burada yaşar ve sınanır.
 *
 * ⚠ Bu, K3'te yazılan davranışın **kopyası değil**, kaynağıdır —
 *   `sheet.tsx` bu fonksiyonu çağırır. İki ayrı implementasyon bırakmak
 *   ([[feedback_mevcut_bileseni_yeniden_kullan]]) zamanla birbirinden kopar.
 */

/** Panel yüksekliğinin bu oranından fazlası sürüklendiyse kapanır. */
export const KAPANMA_MESAFE_ORANI = 0.32
/** px/s — bunun üstünde bir savurma, konumdan BAĞIMSIZ olarak kapatır. */
export const KAPANMA_HIZI = 900

/**
 * Sheet kapanmalı mı?
 *
 * 🔴 `apple-design` §6 + Quick Reference: *"Decide reverse vs. commit — use
 *    velocity SIGN, not position."* Kullanıcı paneli hızlıca aşağı
 *    fırlattıysa parmağını nerede bıraktığı önemsizdir; niyeti bellidir.
 *    Yalnız mesafeye bakan bir sheet, hızlı savurmadan sonra geri zıplayarak
 *    kullanıcıyla tartışır.
 *
 * İki kapıdan biri yeterlidir: **yeterince hızlı** VEYA **yeterince aşağı**.
 *
 * @param translationY Parmağın dikey yer değiştirmesi (px, aşağı pozitif)
 * @param velocityY Bırakma anındaki dikey hız (px/s, aşağı pozitif)
 * @param panelYuksekligi Ölçülen panel yüksekliği (px)
 */
export function sheetKapanmali(
  translationY: number,
  velocityY: number,
  panelYuksekligi: number,
): boolean {
  /* ⚠ Yukarı savurma (negatif hız) ASLA kapatmaz — yukarı çekmek
     "kapat" değil, olsa olsa "daha çok göster" demektir. */
  if (velocityY > KAPANMA_HIZI) return true
  return translationY > panelYuksekligi * KAPANMA_MESAFE_ORANI
}
