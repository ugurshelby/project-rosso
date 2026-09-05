/**
 * Mobil UI primitifleri — barrel.
 *
 * `ui.tsx` 971 satırdı ve tek dosyada 22 bileşen taşıyordu (FAZ 0.1'de
 * bölündü, 2026-08-07). Bu barrel sayesinde **çağıran 46 dosya değişmedi** —
 * `import { Card } from '@/components/ui'` aynen çalışır.
 *
 * Bağlayıcı kurallar burada uygulanır (ekranlar bunları yeniden yazmaz):
 * `docs/design/katmanlar/mobil-design.md`
 *   §4  ışık tek yönlü · sayılar accent almaz
 *   §5  gövde ≥16px, mutlak taban 14px
 *   §6.2 dokunma ≥44pt · liste satırı ≥56px
 *   §6.3 safe area zorunlu
 *   §8  beş durum (yükleniyor · boş · hata · hazırlanıyor · çevrimdışı)
 *   §11 yalnız native-driver animasyon + reduce-motion
 */

// Temel
export { Text, type TextVariant } from './text'
export { Screen, ScreenScroll } from './screen'
export { Card, PressableCard, SectionHeader, Divider } from './card'
// Sinematik yüzeyler (§19.1 · §19.2 · §19.4) — FAZ 14
export { CinematicBackground, CinematicCard, ArtworkAtmosphere } from './cinematic'

// Kontroller
export { Button, SegmentedControl } from './controls'
export { PeriodSelector } from './period-selector'
export { TabBar, type TabItem } from './tab-bar'
export { FreshnessBar } from './freshness-bar'

// Düzen
export { BentoGrid, BentoRow } from './bento'
export { PagedList } from './paged-list'

// Veri gösterimi
export { StatTile, RatioBar } from './stats'
export { ListRow, RowPressable, SettingRow, StatusPill } from './list'

// Durumlar (§8)
export {
  Skeleton,
  SkeletonCard,
  SkeletonList,
  EmptyState,
  PreparingState,
  Loading,
} from './states'

// Hareket
export { FadeIn } from './fade-in'
// Sonsuz kayan şerit (§11 native driver) — FAZ 13.4
export { Marquee } from './marquee'
/** Yatay carousel — web profil deseninin RN uyarlaması (2026-08-25). */
export { Carousel, type CarouselItem } from './carousel'
export { useReduceMotion } from './motion'
/** Basma fiziği — her dokunulabilir yüzeyin tek kaynağı (K2, 2026-08-14). */
export { usePressPhysics } from './use-press-physics'
export type { PressWeight } from './use-press-physics'
/** İkon düğmesi dokunma yüzeyi — küçük hedefler (K2, 2026-08-14). */
export { IconPressable } from './icon-pressable'
/** Bottom sheet — §2.3 kalıbı, sürüklenebilir (K3, 2026-08-14). */
export { Sheet } from './sheet'
/** Apple HIG basma fiziği + haptik birleşik primitifi (Faz 1). */
export { PressableScale, type PressableScaleProps, type HapticTone } from './pressable-scale'
/** Android güvenli BlurView ve GlassSurface yüzeyleri. */
export { BlurView, SafeBlurView, GlassSurface, type SafeBlurViewProps, getAndroidGlassFallback } from './blur-view'

// Stil tablosu — yeni ui modülleri buradan okur (ekranlar kullanmaz)
export { sharedStyles, pressedStyle } from './shared-styles'

