/**
 * Sahne çerçevesi — chrome ↔ içerik SÖZLEŞMESİ (mobil-design.md §9.1).
 *
 * 🔴 NEDEN VAR — B1 arızasının yapısal çözümü (2026-08-07 ölçümü):
 *    `recap-story-chrome.tsx` → `absoluteFillObject`, `zIndex: 2` (üstte yüzer)
 *    kartlar → `flex: 1` (tam ekranı kaplar)
 *    `recap-card-frame.tsx` yorumu: *"chrome overlay ile uyumlu padding"*
 *      → **kodda hiç padding yoktu**
 *    13 kartın hiçbirinde `useSafeAreaInsets` YOKTU (ölçüldü: 0 dosya)
 *
 *    Sonuç: story-bar ve sayaç metinleri eziyordu, içerik üstten/alttan
 *    kırpılıyordu. Efendim: *"progress bar gibi değişmeyen öğeler her ekranda
 *    içeriğin üstüne binmiş, metinler üstten alttan kırpık."*
 *
 * **Sözleşme:**
 *   1. Chrome kendi yüksekliğini **hesaplar ve yayınlar** (bu context)
 *   2. Kart çerçevesi bu değerleri **padding olarak alır** — sabit tahmin DEĞİL
 *   3. Hiçbir kart kendi başına safe-area hesaplamaz — çerçeveden gelir
 *   4. Yorum bir şey iddia ediyorsa **kod onu yapmalı**
 */

import React, { createContext, useContext, useMemo } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export interface StageChrome {
  /** Üstte chrome'un kapladığı toplam yükseklik (safe-area DAHİL). */
  top: number
  /** Altta chrome'un kapladığı toplam yükseklik (safe-area DAHİL). */
  bottom: number
}

const StageContext = createContext<StageChrome>({ top: 0, bottom: 0 })

/**
 * Sahne kökü — chrome ölçülerini alır, çocuklarına yayınlar.
 *
 * @param chromeTop     safe-area DIŞINDA üst chrome yüksekliği
 *                      (story-bar + kapatma düğmesi gibi)
 * @param chromeBottom  safe-area DIŞINDA alt chrome yüksekliği
 *                      (sayaç, ilerleme göstergesi gibi)
 */
export function StageFrame({
  chromeTop = 0,
  chromeBottom = 0,
  children,
  style,
}: {
  chromeTop?: number
  chromeBottom?: number
  children: React.ReactNode
  style?: ViewStyle
}) {
  const insets = useSafeAreaInsets()

  // Safe-area BURADA eklenir — kartlar bir daha hesaplamaz (sözleşme 3).
  const chrome = useMemo<StageChrome>(
    () => ({
      top: insets.top + chromeTop,
      bottom: insets.bottom + chromeBottom,
    }),
    [insets.top, insets.bottom, chromeTop, chromeBottom],
  )

  return (
    <StageContext.Provider value={chrome}>
      <View style={[styles.stage, style]}>{children}</View>
    </StageContext.Provider>
  )
}

/**
 * Chrome ölçülerini okur. Kart bileşenleri bunu kullanır —
 * `useSafeAreaInsets`'i DOĞRUDAN çağırmazlar (sözleşme 3).
 */
export function useStageChrome(): StageChrome {
  return useContext(StageContext)
}

/**
 * Kart gövdesi — chrome payını padding olarak UYGULAR.
 *
 * ⚠ Bu bileşenin varlık sebebi budur: `flex: 1` verip padding vermemek,
 *    tam olarak B1 arızasını üretir. Buraya sarılan içerik asla chrome'un
 *    altında kalmaz.
 */
export function StageContent({
  children,
  style,
  /** Yatay iç boşluk — sahneye göre değişebilir. */
  horizontal = 20,
}: {
  children: React.ReactNode
  style?: ViewStyle
  horizontal?: number
}) {
  const chrome = useStageChrome()

  return (
    <View
      style={[
        styles.content,
        {
          paddingTop: chrome.top,
          paddingBottom: chrome.bottom,
          paddingHorizontal: horizontal,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  stage: { flex: 1 },
  content: { flex: 1 },
})
