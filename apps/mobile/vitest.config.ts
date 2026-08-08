import { defineConfig } from 'vitest/config'
import path from 'node:path'

/**
 * Mobil test yapılandırması.
 *
 * Kapsam bilinçli olarak SAF MANTIK katmanı: biçimlendirme, deterministik
 * kapak üretimi, tür renkleri, kronotip türetimi. Bunlar React Native
 * çalışma zamanı gerektirmez — node ortamında koşar, saniyeler sürer.
 *
 * Bileşen render testleri (react-native-testing-library) bu turda YOK:
 * RN preset'i kurmak ayrı bir bağımlılık zinciri ve ayrı bir tur işi.
 * Buradaki testler yine de gerçek hata yakalar — üretilen sayı/kapak/renk
 * yanlışsa build/lint bunu ASLA görmez, kullanıcı görür.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
