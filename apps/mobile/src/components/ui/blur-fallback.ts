/**
 * Android Glass Fallback — Apple HIG Glass Stack.
 *
 * 🔴 SAF MANTIK (mobil-design.md §14 test kuralı):
 *    RN bağımlılıklarından (react-native, expo-blur) ayrı tutulur,
 *    böylece Vitest / Node ortamında Flow parser hatası olmadan test edilir.
 */

export type SafeBlurTint =
  | 'light'
  | 'dark'
  | 'default'
  | 'extraLight'
  | 'regular'
  | 'prominent'
  | 'systemUltraThinMaterial'
  | 'systemThinMaterial'
  | 'systemMaterial'
  | 'systemThickMaterial'
  | 'systemChromeMaterial'
  | 'systemUltraThinMaterialLight'
  | 'systemThinMaterialLight'
  | 'systemMaterialLight'
  | 'systemThickMaterialLight'
  | 'systemChromeMaterialLight'
  | 'systemUltraThinMaterialDark'
  | 'systemThinMaterialDark'
  | 'systemMaterialDark'
  | 'systemThickMaterialDark'
  | 'systemChromeMaterialDark'

/**
 * Tint moduna göre Android için optimize edilmiş temiz yarı-saydam renk üretir.
 */
export function getAndroidGlassFallback(tint: SafeBlurTint | string = 'dark'): string {
  switch (tint) {
    case 'light':
    case 'extraLight':
    case 'systemUltraThinMaterialLight':
    case 'systemThinMaterialLight':
    case 'systemMaterialLight':
    case 'systemThickMaterialLight':
    case 'systemChromeMaterialLight':
      return 'rgba(255, 255, 255, 0.85)'
    case 'prominent':
      return 'rgba(26, 23, 37, 0.94)'
    case 'dark':
    case 'systemUltraThinMaterialDark':
    case 'systemThinMaterialDark':
    case 'systemMaterialDark':
    case 'systemThickMaterialDark':
    case 'systemChromeMaterialDark':
    default:
      return 'rgba(18, 16, 26, 0.88)'
  }
}
