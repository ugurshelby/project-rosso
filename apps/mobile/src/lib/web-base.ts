import Constants from 'expo-constants'

/** Web uygulama kökü — vibe-cards ve marketing statik dosyaları. */
export function getWebBase(): string {
  const extra = Constants.expoConfig?.extra ?? {}
  return (
    process.env.EXPO_PUBLIC_WEB_BASE ?? (extra.webBase as string | undefined) ?? ''
  )
}
