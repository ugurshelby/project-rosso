import { Platform, StyleSheet } from 'react-native'
import { colors, space } from '@/theme/tokens'

/**
 * Alt sekme çubuğu stilleri — tek kaynak.
 * Immersive ekranlar (recap story) gizler; çıkışta aynı nesneyle geri getirir.
 */
export const tabBarStyles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.navBg,
    borderTopColor: colors.navBorder,
    borderTopWidth: StyleSheet.hairlineWidth,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingTop: space[1],
    paddingBottom: Platform.OS === 'ios' ? space[6] : space[2],
  },
})

export const DEFAULT_TAB_BAR_STYLE = tabBarStyles.tabBar

/** React Navigation `tabBarStyle` — alt menüyü tamamen gizler. */
export const HIDDEN_TAB_BAR_STYLE = { display: 'none' } as const
