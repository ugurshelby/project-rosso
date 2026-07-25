import { describe, expect, it } from 'vitest'

/**
 * Uygulama paletleri — WCAG AA kontrast doğrulaması (Plan 04 §7 başarı kriteri).
 *
 * ── Neden bu test var ──
 * Plan 04 (renk redesign) "tüm metin kontrastları WCAG AA'yı geçiyor" diyor ama
 * bunu doğrulayan bir koruma yoktu. Journey paletinde (palette.test.ts) aynı
 * dersi yaşamıştık: göze güzel gelen tonlar ölçünce 1.9:1 çıkmıştı. Göz kararı
 * YETMİYOR — hesaplanır. Bu test 4 ana paletin kritik metin/zemin çiftlerini
 * hesaplar; bir token değişince kontrast düşerse CI kırılır.
 *
 * ⚠ Değerler globals.css ile MANUEL senkron tutulur (CSS'i test runtime'ında
 * parse etmiyoruz). globals.css'te bir palet token'ı değişirse buradaki kopya
 * da güncellenmeli — test o değişikliğin kontrastı bozmadığını doğrular.
 * Son senkron: 2026-07-25 (Katman 2 turu, bg-elevated açıldı).
 */

interface Palette {
  name: string
  bg: string
  bgElevated: string
  bgSunken: string
  textPrimary: string
  textSecondary: string
  textTertiary: string
  accent: string
  accentFg: string
  border: string
  borderStrong: string
}

const PALETTES: Palette[] = [
  {
    name: 'Amber Dark (palette-v1)',
    bg: '#080808', bgElevated: '#252521', bgSunken: '#030303',
    textPrimary: '#FAFAF8', textSecondary: '#B5AEA2', textTertiary: '#7A736C',
    accent: '#F59E0B', accentFg: '#3D1F00', border: '#383831', borderStrong: '#4E4E46',
  },
  {
    name: 'Green Butter (palette-v2)',
    bg: '#002B26', bgElevated: '#024038', bgSunken: '#001F1B',
    textPrimary: '#ffefb3', textSecondary: '#A0D1CD', textTertiary: '#6E9E95',
    accent: '#FFB020', accentFg: '#3D1F00', border: '#0C5C51', borderStrong: '#1F7367',
  },
  {
    name: 'Monochrome Shadow (palette-alternative)',
    bg: '#050505', bgElevated: '#242424', bgSunken: '#000000',
    textPrimary: '#FFFFFF', textSecondary: '#9E9E9E', textTertiary: '#666666',
    accent: '#A3A3A3', accentFg: '#0A0A0A', border: '#363636', borderStrong: '#5B5B5B',
  },
  {
    name: 'Roland & Clay (palette-clay)',
    bg: '#110A07', bgElevated: '#32231C', bgSunken: '#080504',
    textPrimary: '#F6EFE3', textSecondary: '#D2C0AF', textTertiary: '#93816F',
    accent: '#D96B43', accentFg: '#1F0A04', border: '#5A4237', borderStrong: '#7B5A4C',
  },
]

/** WCAG bağıl parlaklık (sRGB). */
function luminance(hex: string): number {
  const h = hex.replace('#', '')
  const ch = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe('Uygulama paletleri — WCAG AA kontrast', () => {
  for (const p of PALETTES) {
    describe(p.name, () => {
      // Gövde metni ≥ 4.5:1 — hem zeminde hem kartta okunmalı.
      it('birincil metin gövde eşiğini (≥4.5) geçer — zemin + kart', () => {
        expect(contrast(p.textPrimary, p.bg), 'zeminde').toBeGreaterThanOrEqual(4.5)
        expect(contrast(p.textPrimary, p.bgElevated), 'kartta').toBeGreaterThanOrEqual(4.5)
      })

      it('ikincil metin gövde eşiğini (≥4.5) geçer — zemin + kart', () => {
        expect(contrast(p.textSecondary, p.bg), 'zeminde').toBeGreaterThanOrEqual(4.5)
        expect(contrast(p.textSecondary, p.bgElevated), 'kartta').toBeGreaterThanOrEqual(4.5)
      })

      // Üçüncül metin genelde büyük/az kritik → ≥3:1 (büyük metin eşiği) kabul.
      it('üçüncül metin en az büyük-metin eşiğini (≥3) geçer', () => {
        expect(contrast(p.textTertiary, p.bg)).toBeGreaterThanOrEqual(3)
      })

      // Accent üstündeki metin (accent-fg): buton dolgusu üstünde okunmalı ≥4.5.
      it('accent üstündeki metin (accent-fg) ≥4.5 geçer', () => {
        expect(contrast(p.accentFg, p.accent)).toBeGreaterThanOrEqual(4.5)
      })

      // Katman ayrışması (Plan 04 §1 "kütle birleşmesi" sorunu): kart zemini
      // ana zeminden görünür ölçüde ayrışmalı. WCAG değil ama tasarım kriteri —
      // bg↔elevated kontrast oranı ≥1.18 (redesign hedefi bu ayrışmayı çözmekti).
      it('kart zemini ana zeminden ayrışıyor (elevation ≥1.18)', () => {
        expect(contrast(p.bg, p.bgElevated)).toBeGreaterThanOrEqual(1.18)
      })

      // Border görünürlüğü: kenarlık kart zemininden ayrışmalı (silik border
      // sorunu, §1). ≥1.10 makul alt sınır.
      it('kenarlık kart zemininden ayrışıyor (≥1.10)', () => {
        expect(contrast(p.border, p.bgElevated)).toBeGreaterThanOrEqual(1.10)
      })
    })
  }
})
