/**
 * FİZİK KATMANI — dokunmanın "gerçek" hissetmesinin tek kaynağı (K1).
 *
 * 🔴 NEDEN VAR (2026-08-14, Efendim'in "jarvis" turu): Efendim'in tespiti
 *    *"toggle'lar, butonlar, navbar bana iOS gibi gelmiyor, biraz dandik
 *    geliyor."* Kök nedeni **ölçtüm** — sorun renk ya da yerleşim değildi:
 *
 *    | Ölçüm | Sonuç |
 *    | --- | --- |
 *    | `expo-haptics` | bağımlılıkta bile YOKtu, 0 kullanım |
 *    | `react-native-gesture-handler` | 0 import |
 *    | `react-native-reanimated` | package.json'da vardı, `src`'de **0 import** |
 *    | Basma geri bildirimi | `{ opacity, transform }` **statik stil** |
 *
 *    Statik stil takası, iOS'un yaptığı şeyin karşılığı DEĞİLDİR: iOS'ta
 *    dokunulan yüzey bir **yay** gibi davranır — bastıkça iner, bırakınca
 *    hızını taşıyarak geri gelir ve bu hareket her an kesilebilir. Bizimki
 *    "iki durum arasında anlık takas" yapıyordu. Fark, `apple-design`'ın
 *    §3'te *"the single most important principle"* dediği şeydir:
 *    **kesintiye uğratılabilirlik**.
 *
 * ## Apple'ın iki parametresi — neden mass/stiffness/damping değil
 *
 * `apple-design` §4: Apple, fizik üçlüsünü (mass/stiffness/damping) kasıtlı
 * olarak **iki tasarımcı parametresine** indirger:
 *
 *   · **damping ratio** — taşma (overshoot) miktarı. `1.0` = kritik sönüm,
 *     hiç zıplamaz. `<1.0` = taşar ve salınır.
 *   · **response** — hedefe varış hızı, SANİYE. "Süre" değildir; yayın
 *     oturma zamanı parametrelerden **doğar**.
 *
 * RN'in `Animated.spring`'i `stiffness`/`damping`/`mass` ister, bu yüzden
 * dönüşümü burada bir kez yapıyoruz — her çağrı yerinde elle sayı uydurmak
 * yerine. Standart fizik:
 *
 *   ω (doğal frekans) = 2π / response
 *   stiffness = m · ω²
 *   damping   = 2 · ζ · m · ω        (ζ = damping ratio)
 *
 * ⚠ Bu dosya `motion` token'ını (§11 `{ stiffness: 380, damping: 34 }`)
 *   KALDIRMAZ. O değer Rosso'nun `layoutId` pill kimliğidir
 *   (`rosso-design-system.md` §8.1: *"değiştirilemez"*). Buradaki reçeteler
 *   **dokunma fiziği** içindir — farklı iş, farklı ölçü.
 */

import * as Haptics from 'expo-haptics'
import { AccessibilityInfo } from 'react-native'

/**
 * Apple'ın (damping ratio, response) ikilisini RN `Animated.spring`
 * yapılandırmasına çevirir.
 *
 * @param dampingRatio 1.0 = taşma yok (varsayılan UI) · ~0.8 = hafif zıplama
 *   (yalnız jest momentumu taşıyan hareketlerde — `apple-design` §4)
 * @param response Hedefe varış hızı, saniye. Düşük = daha çevik.
 */
export function spring(dampingRatio: number, response: number) {
  const mass = 1
  const omega = (2 * Math.PI) / response
  return {
    mass,
    stiffness: mass * omega * omega,
    damping: 2 * dampingRatio * mass * omega,
    useNativeDriver: true,
  } as const
}

/**
 * Dokunma fiziği reçeteleri — `apple-design` §4'ün "Concrete values Apple
 * ships" tablosundan.
 *
 * 🚫 Yeni bir yerde elle `stiffness: 420` yazmak YASAK. Yeni bir his
 *    gerekiyorsa buraya isimli bir reçete eklenir — yoksa aynı ürünün iki
 *    yüzeyi farklı hızda hareket eder ve bu, "dandik" hissinin ta kendisidir.
 */
export const springs = {
  /**
   * Basma/bırakma — kritik sönüm, çok çevik. Taşma YOK: parmağın altında
   * zıplayan bir düğme oyuncak gibi okunur.
   */
  press: spring(1.0, 0.22),
  /** Yeniden konumlanma (kart, pill, gösterge) — Apple Design damping: 1.0, response: 0.35 */
  move: spring(1.0, 0.35),
  /**
   * Jest momentumu taşıyan hareket — hafif taşma MEŞRU, çünkü kullanıcının
   * kendi hızı devrediliyor (`apple-design` §4: bounce yalnız fırlatma
   * sonrası).
   */
  momentum: spring(0.8, 0.4),
  /** Sheet/drawer — Apple'ın drawer değeri. */
  sheet: spring(0.8, 0.3),
} as const

/**
 * Basılan yüzeyin ölçeği. Yüzey büyüdükçe ölçek düşüşü KÜÇÜLÜR — büyük bir
 * kartın %6 küçülmesi grotesk, küçük bir ikonun %2 küçülmesi görünmez olur.
 * (Apple'ın kendi kontrolleri de bu ilişkiyi korur.)
 */
export const pressScale = {
  /** Kart, geniş satır, bento bloğu. */
  card: 0.98,
  /** Buton, pill, segment. */
  control: 0.96,
  /** İkon düğmesi, avatar, küçük dokunma hedefi. */
  compact: 0.94,
} as const

/* ══════════════════════════════════════════════════════════════════
   HAPTİK — `apple-design` §13 (Causality · Harmony · Utility)
   ══════════════════════════════════════════════════════════════════ */

/**
 * 🔴 UTILITY KURALI (`apple-design` §13.3): *"Add feedback only where it
 *    earns its place… Over-feedback trains users to ignore all of it."*
 *
 *    Bu yüzden haptik **her dokunuşta değil**, yalnız şu üç sınıfta:
 *      ① seçim DEĞİŞTİ (segment, sekme, toggle) → `selection`
 *      ② bir eşik/sınır aşıldı veya iş bitti      → `success` / `warning`
 *      ③ yıkıcı ya da geri alınamaz bir şey oldu  → `error`
 *
 *    🚫 Sıradan bir kart açılışı haptik ALMAZ. Navigasyon zaten görsel
 *       geri bildirim veriyor; her dokunuşa titreşim eklemek telefonu
 *       "ucuz oyuncak" hissettirir — düzeltmeye çalıştığımız şeyin tam tersi.
 *
 * ⚠ HARMONY (§13.2): haptik, görsel geri bildirimle **aynı karede**
 *   tetiklenmeli. Bu yüzden `onPressIn`'de çağrılır (basma anı), `onPress`te
 *   değil — `onPress` parmak kalkınca koşar ve titreşim görselin gerisinde
 *   kalır.
 *
 * ⚠ Haptik çağrıları **await edilmez ve hata yutulur**: titreşim donanımı
 *   olmayan/kapalı cihazda `reject` eder. Geri bildirim eksikliği bir arıza
 *   değildir — ama yakalanmamış promise reddi uygulamayı kırar.
 */

/** Sistemin "hareketi azalt" ayarı — haptik de buna saygı gösterir. */
let reduceMotionAktif = false
AccessibilityInfo.isReduceMotionEnabled()
  .then((v) => {
    reduceMotionAktif = v
  })
  .catch(() => {})
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => {
  reduceMotionAktif = v
})

/**
 * ⚠ Reduce-motion haptiği KAPATMAZ.
 *
 * Bu bilinçli: "hareketi azalt" *vestibüler* bir ayardır (baş dönmesi,
 * mide bulantısı) — dokunsal geri bildirimle ilgisi yoktur. Aksine,
 * animasyonu kısılmış bir kullanıcı için haptik, kaybolan görsel
 * geri bildirimin **yerine geçen** kanaldır (`apple-design` §14:
 * *"Reduced motion doesn't mean no feedback"*).
 *
 * Kullanıcı titreşimi istemiyorsa bunu sistem ayarından kapatır ve
 * `expo-haptics` zaten sessizce hiçbir şey yapmaz.
 */
function tetikle(fn: () => Promise<void>) {
  fn().catch(() => {})
}

export const haptics = {
  /** ① Seçim değişti — segment, sekme, toggle. iOS'un en hafif dokunuşu. */
  selection: () => tetikle(Haptics.selectionAsync),
  /** Birincil eylem basıldı — düğme. `light` = fark edilir ama rahatsız etmez. */
  tap: () => tetikle(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Bir sınıra dayandı / bir şey yerine oturdu (snap). */
  snap: () => tetikle(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** ② İş başarıyla bitti — kaydedildi, gönderildi, kilit açıldı. */
  success: () => tetikle(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** ② Dikkat — geri alınabilir ama beklenmedik bir sonuç. */
  warning: () => tetikle(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  /** ③ Hata — işlem yapılamadı. */
  error: () => tetikle(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
} as const

/** Test/denetim için — reduce-motion durumunu okur (dışarıdan yazılamaz). */
export function reduceMotionOkunan(): boolean {
  return reduceMotionAktif
}
