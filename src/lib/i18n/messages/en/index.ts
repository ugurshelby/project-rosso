import { common } from './common'
import { nav } from './nav'
import { lock } from './lock'
import { quickStart } from './quick-start'
import { onboarding } from './onboarding'

/**
 * İngilizce sözlük — TEK DOĞRULUK KAYNAĞI. Yeni bir yüzey eklerken:
 *   1) `en/<yuzey>.ts` oluştur ve buraya ekle,
 *   2) `tr/<yuzey>.ts` oluştur (tip, eksik anahtarı derleme hatası yapar),
 *   3) `tr/index.ts`'e ekle.
 * Her yüzeyin ayrı dosyası olması, iki agent'ın aynı dosyada çakışmasını önler.
 */
export const en = { common, nav, lock, quickStart, onboarding } as const
