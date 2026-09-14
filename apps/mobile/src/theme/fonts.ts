/**
 * Tipografi kimliği — **mobilin en büyük görsel eksiğinin kapatılması**.
 *
 * 🔴 TEŞHİS (2026-08-10, Efendim'in APK turu): *"web'de sinematik estetiğe
 *    vardık, mobilde çok büyük bir gecikme var."* Kök nedeni aradım ve
 *    **ölçtüm**:
 *
 *    | | Web | Mobil (önce) |
 *    | --- | --- | --- |
 *    | Font ailesi | **4 display + 2 sistem** | **0** — hepsi sistem fontu |
 *    | `expo-font` | — | bağımlılıkta VAR, kullanım **0** |
 *
 *    Web'in kimliği `Archivo Black` · `Bebas Neue` · `Barlow Semi Condensed` ·
 *    `Bodoni Moda Italic` üzerine kurulu (`src/app/layout.tsx`). Mobil
 *    tamamen platform fontuyla çiziliyordu — yani aynı ürünün iki yüzü
 *    **farklı sesle** konuşuyordu. Renk, boşluk ve gölge doğru olsa bile
 *    tipografi farkı "ikinci sınıf" hissinin tek başına en büyük sebebi.
 *
 * ## Rol dağılımı — web ile BİREBİR
 *
 * | Rol | Font | Nerede |
 * | --- | --- | --- |
 * | `display` | Archivo Black | Recap story · kimlik anları · büyük başlık |
 * | `analytics` | Bebas Neue | Sayısal başlıklar, "veri yoğun müzik platformu" imzası |
 * | `social` | Barlow Semi Condensed | Sosyal katman · Journey kalın sans |
 * | gövde | Sistem | Okunabilirlik önce — §5 |
 *
 * ⚠ **Bodoni Moda taşınmadı.** Web'de yalnız Journey serif'i; mobilde
 *   Journey immersive tek ekran ve italik serif küçük ekranda okunurluğu
 *   düşürüyor. Kimliği taşıyan üç font yeterli — dördüncüsü bundle'a
 *   ~200KB ekleyip tek yüzeyde kullanılırdı.
 *
 * ## Performans
 *
 * ⚠ Fontlar **paket içinde** (bundled asset), ağdan inmiyor — web'in
 *   `preload: false` tartışmasının mobilde karşılığı yok. Açılışta tek
 *   seferlik yükleme; `App.tsx` fontlar hazır olana kadar splash tutar
 *   (yoksa metin önce sistem fontuyla çizilip sonra sıçrar — FOUT).
 */

import {
  ArchivoBlack_400Regular,
  useFonts as useArchivo,
} from '@expo-google-fonts/archivo-black'
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue'
import {
  BarlowSemiCondensed_400Regular,
  BarlowSemiCondensed_600SemiBold,
  BarlowSemiCondensed_700Bold,
} from '@expo-google-fonts/barlow-semi-condensed'
import {
  BodoniModa_400Regular_Italic,
  BodoniModa_700Bold_Italic,
} from '@expo-google-fonts/bodoni-moda'

/**
 * Font ailesi adları — `fontFamily` değerleri.
 *
 * ⚠ Bu adlar `useFonts()` haritasının anahtarlarıyla **birebir** aynı olmak
 *   zorunda. Uyuşmazlık hata vermez; RN sessizce sistem fontuna düşer ve
 *   kimlik kaybolur — tam da düzeltmeye çalıştığımız sorun.
 */
export const fontFamily = {
  /** Kimlik anları — Recap kapak, story başlıkları, büyük vurgu. */
  display: 'ArchivoBlack_400Regular',
  /** Sayısal başlık — condensed, doğal uppercase. */
  analytics: 'BebasNeue_400Regular',
  /** Sosyal + Journey kalın sans. */
  social: 'BarlowSemiCondensed_400Regular',
  socialSemibold: 'BarlowSemiCondensed_600SemiBold',
  socialBold: 'BarlowSemiCondensed_700Bold',
  /** Journey editoryal başlık ve yıl manşetleri — zarif serif italic. */
  serifItalic: 'BodoniModa_400Regular_Italic',
  serifBoldItalic: 'BodoniModa_700Bold_Italic',
} as const

/** `useFonts()` haritası — tek kaynak; `App.tsx` bunu yükler. */
export const FONT_MAP = {
  ArchivoBlack_400Regular,
  BebasNeue_400Regular,
  BarlowSemiCondensed_400Regular,
  BarlowSemiCondensed_600SemiBold,
  BarlowSemiCondensed_700Bold,
  BodoniModa_400Regular_Italic,
  BodoniModa_700Bold_Italic,
}

/** Fontları yükler; `[loaded, error]` döner. */
export const useAppFonts = () => useArchivo(FONT_MAP)
