import { Platform, StyleSheet } from 'react-native'
import { space } from '@/theme/tokens'

/**
 * Alt sekme çubuğu stilleri — tek kaynak.
 * Immersive ekranlar (recap story) gizler; çıkışta aynı nesneyle geri getirir.
 */
export const tabBarStyles = StyleSheet.create({
  tabBar: {
    /*
     * 🔴 2026-08-10 — CAM YÜZEY. Zemin artık `TabBarBackground` (blur +
     *    taban + üst ışık) tarafından çiziliyor; bu yüzden buradaki
     *    `backgroundColor` **transparent** olmak ZORUNDA. Opak kalsaydı
     *    blur'un üstünü örter ve hiçbir şey değişmezdi.
     *
     *    Eskiden düz opak `navBg` idi: içerik çubuğun altında kesiliyordu,
     *    akmıyordu — ekran "iki ayrı parça" gibi okunuyordu.
     */
    backgroundColor: 'transparent',
    /*
     * Sert `borderTop` çizgisi kaldırıldı — yerini `TabBarBackground`'un
     * yumuşak üst ışık gradyanı aldı (§19.2: ışık üstten gelir).
     */
    borderTopWidth: 0,
    /*
     * Blur'un altındaki içeriğin görünmesi için `position: absolute` şart:
     * çubuk artık içeriği "itmiyor", üstünde yüzüyor. Ekranların alt
     * boşluğunu `ScreenScroll` zaten `space[16] + insets.bottom` ile
     * veriyordu — içerik çubuğun altında kaybolmaz.
     */
    position: 'absolute',
    elevation: 0,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingTop: space[1],
    paddingBottom: Platform.OS === 'ios' ? space[6] : space[2],
  },
})

export const DEFAULT_TAB_BAR_STYLE = tabBarStyles.tabBar

/** React Navigation `tabBarStyle` — alt menüyü tamamen gizler. */
export const HIDDEN_TAB_BAR_STYLE = { display: 'none' } as const
