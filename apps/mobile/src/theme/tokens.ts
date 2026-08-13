/**
 * Rosso mobil tema token'ları — TEK PALET: Deep Violet.
 *
 * design.md §3: web ile AYNI palet token'ları — tasarım sistemi ortak, arayüz
 * kodu platforma özel (karar-8). Değerler web `globals.css` Deep Violet
 * paletinden birebir alındı. Palet seçici YOK (2026-08-01: web'de de kaldırıldı).
 *
 * Dark-first: saf siyah (#000) DEĞİL. Nötr griler kasıtlı olarak morun içine
 * hafifçe kaydırılmış — #09090B / #18181B gibi nötr karşılıklarıyla DEĞİŞTİRME.
 *
 * ⚠ Bu dosya renk/ölçü değerlerinin TEK kaynağıdır. Bileşenlerde hardcoded hex
 * yasak (dashboard-design.md §10) — tek istisna gradyan reçetesindeki beyaz
 * (`rgba(255,255,255,…)`) ve maske siyahı, çünkü onlar renk değil ışık/maskedir.
 */

export const colors = {
  bg: '#0A0910',
  /** Tam siyah — yalnız recap kapak letterbox / görsel aynası (web cover-card ile aynı). */
  canvasBlack: '#000000',
  bgElevated: '#16141F',
  bgSunken: '#06050C',
  border: '#2A2637',
  borderStrong: '#3A3550',
  surface: '#16141F',
  surfaceHi: '#1F1C2C',
  accent: '#7C5CFF',
  accentHover: '#9D84FF',
  /**
   * 🔴 ÖLÇÜLDÜ (2026-08-08, WCAG): beyaz (#FFFFFF) accent üstünde yalnız
   * **4.35:1** veriyordu — AA normal metin eşiği 4.5. Mor birincil düğmedeki
   * HER etiketi etkiliyordu.
   *
   * Web bu problemi zaten çözmüş: `globals.css` → `--on-accent: #0A0910`
   * (**4.56:1**). Mobil sapmıştı; web'e hizalandı — tek palet ilkesi
   * (§3: "değerler web globals.css'ten birebir alındı") burada tutmuyordu.
   *
   * ⚠ Accent'i koyulaştırmak da bir seçenekti (#7350F5 → 5.01) ama o
   * paletin kimlik rengini değiştirirdi; metin rengini düzeltmek doğru
   * müdahale — Efendim'in "token ADINI koru değeri değiştir" yöntemi.
   */
  accentFg: '#0A0910',
  accentSubtle: 'rgba(124, 92, 255, 0.18)',
  textPrimary: '#F4F4F5',
  textSecondary: '#A5A0B5',
  /**
   * ⚠ Web'de `--faint` ölçüm sonucu #6E6980 → #8B85A6'ya yükseltildi
   * (dashboard-design.md §3, surface üstünde 3,46:1 = AA altı). Mobilde
   * kontrast eşiği DAHA cömert olmalı (mobil §7: dış mekân faktörü), bu yüzden
   * web'in düzeltilmiş değeri burada da geçerlidir.
   */
  textTertiary: '#8B85A6',
  navBg: '#0C0B13',
  navBorder: '#211E2D',
  success: '#10B981',
  error: '#EF4444',
  /** Dolu hata zemininde metin — açık metin 3,42:1 (AA altı). */
  errorOn: '#0A0910',
  /** Hata zemininin %16 opaklıklı yüzey varyantı — rozet/pill dolgusu (`error`in kendisi). */
  errorSubtle: 'rgba(239, 68, 68, 0.16)',
  warning: '#F59E0B',
  /** Uyarı zemininin %16 opaklıklı yüzey varyantı — rozet/pill dolgusu (`warning`ın kendisi). */
  warningSubtle: 'rgba(245, 158, 11, 0.16)',
  /** Beyaz parıltı — RN `shadowColor` (ışık; marka rengi değil). */
  glowWhite: '#FFFFFF',
  /** Kart yüzeyinde üstten gelen ışık (§3.2) — her yöne glow YASAK. */
  litHighlight: 'rgba(255, 255, 255, 0.05)',
  litHighlightStrong: 'rgba(255, 255, 255, 0.08)',
  /** Görsel üstü metin için scrim (dashboard §7: çıplak metin fotoğrafa konmaz). */
  scrim: 'rgba(10, 9, 16, 0.72)',

  /* ═══════════════════════════════════════════════════════════════
     YÜZEY RAMPASI — web `--elev-*` karşılığı
     (FAZ GÖRÜNMEYEN-KAHRAMANLAR, 2026-08-13)

     Web'de 2026-08-13'te dört basamaklı bir yükseklik rampası kuruldu
     (`globals.css` §"YÜZEY RAMPASI"): eski `bg`/`surface` ikilisi
     arasında yalnız 5,4 luminance puanı vardı, kart zeminden
     ayrışmıyordu. Mobil aynı sorunu taşıyordu (`bg #0A0910` vs
     `surface #16141F`).

     Değerler web'in OKLCH rampasından dönüştürüldü — §3 "tek palet"
     ilkesi gereği birebir aynı basamaklar:
       elev0 oklch(14.5%) → #0A0910   (zemin; mevcut `bg` ile aynı)
       elev1 oklch(20.5%) → #17151F   (liste satırı, input, chip)
       elev2 oklch(25.5%) → #211E2B   (KART — varsayılan)
       elev3 oklch(30.5%) → #2C2838   (modal, sheet, yüzen pill)

     ⚠ `surface`/`bgElevated` DEĞİŞTİRİLMEDİ — 100+ kullanım yeri onlara
     bağlı, blast radius geniş. Yeni yüzeyler rampayı kullanır; eskiler
     kademeli taşınır (web'de de aynı strateji izlendi). */
  elev0: '#0A0910',
  elev1: '#17151F',
  elev2: '#211E2B',
  elev3: '#2C2838',
  /** Kenarlıklar da rampalanır — yükselen yüzeyin kenarı daha parlak. */
  edge1: '#2A2637',
  edge2: '#353044',
  edge3: '#413B52',
} as const

/**
 * Listeler hero — Mood kartı (§4.1 tek bilinçli renk sapması).
 * Web: `--mood-hero-*` (`globals.css`).
 */
export const moodHero = {
  background: '#2A1F2E',
  border: '#5C3A2E',
  icon: '#FCD34D',
} as const

/**
 * Veri yoğunluğu rampası — grafik, ısı haritası, bar (design.md §3.6).
 * Tek renkli grafikler bu rampayı kullanır.
 */
export const dataRamp = [
  'rgba(124, 92, 255, 0.85)',
  'rgba(124, 92, 255, 0.62)',
  'rgba(124, 92, 255, 0.42)',
  'rgba(124, 92, 255, 0.26)',
  'rgba(124, 92, 255, 0.14)',
] as const

/**
 * Veri görselleştirmede kategori renkleri. Kart zeminine, butona veya
 * navigasyona TAŞINMAZ — yalnız bar, yüzde ve tür etiketinde (design.md §3.6).
 * Web `src/lib/genre-colors.ts` ile aynı altı renk.
 */
export const categoryColors = {
  hiphop: '#8B5CF6',
  pop: '#F59E0B',
  alternatif: '#10B981',
  rock: '#3B82F6',
  elektronik: '#EC4899',
  rnb: '#84CC16',
} as const

/** 8pt spacing ölçeği (web ile aynı). */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  // ⚠ 20 (80px) — recap story kartlarının ALT payı: sayfa sayacı + safe-area
  //   üstünde metin kalmasın diye. Beş kart bunu kullanıyordu ama ölçekte
  //   tanımlı değildi → `mobile:check` 5 TS7053 hatası veriyordu (2026-08-06).
  20: 80,
} as const

export const radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const

/** design.md §4: minimum dokunulabilir metin 14px. */
export const fontSize = {
  xs: 12, // yalnız etiket/eyebrow (gövde DEĞİL)
  sm: 14, // minimum gövde
  base: 16,
  lg: 18,
  xl: 22,
  '2xl': 28,
  '3xl': 36,
  display: 48,
} as const

/** design.md §6: dokunma hedefi min 44×44pt, liste satırı min 56px, buton min 48px. */
export const sizing = {
  touchTarget: 44,
  listRow: 56,
  buttonHeight: 48,
} as const

/** design.md §8: geçiş süreleri web'den bir tık kısa (200-250ms). */
export const motion = {
  fast: 180,
  base: 220,
  slow: 300,
  spring: { stiffness: 380, damping: 34 },
} as const

/**
 * Gölge — design.md §9: RN'de platform-bağımlı (`elevation` Android /
 * `shadow*` iOS), token katmanında soyutlanır.
 *
 * Işık üstten gelir, gölge ALTA düşer (§3.2) — bu yüzden `height` daima pozitif.
 * Her yöne yayılan accent glow YASAK.
 */
export const shadow = {
  /** Zemindeki öğe — gölge almaz (§9: yükselen öğe gölge alır, zemindeki almaz). */
  none: {
    shadowColor: 'transparent',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  /*
   * 🔴 2026-08-10 — WEB REÇETESİNE HİZALANDI.
   *
   * Web (`dashboard-design.md` §3.2): `0 12px 28px -18px rgba(0,0,0,.9)`.
   * Negatif yayılma (-18px) gölgeyi kartın **altında toplar**: geniş ve
   * yumuşak ama kenarlara taşmayan bir düşüş. Mobildeki eski değerler
   * (`radius:14`, `opacity:.45`) hem daha SERT hem daha SIĞ idi — kart
   * zeminin üstünde durmuyor, ona yapışık görünüyordu. Efendim'in
   * *"kart zeminden ayrışmıyor"* şikâyetinin ölçülebilir yarısı buydu.
   *
   * ⚠ RN'de negatif `spread` yok; karşılığı **daha büyük radius + daha
   *   yüksek offset + daha düşük opacity** üçlüsü. Aynı optik sonucu verir.
   */
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.55,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  /** Yükseltilmiş yüzey — sheet, modal, hero kartı, sabit üst şerit. */
  raised: {
    shadowColor: '#000000',
    shadowOpacity: 0.7,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 18 },
    elevation: 14,
  },
} as const

/**
 * Kart yüzeyi gradyanı (§3.2 "ışık tek yönlüdür").
 * Web reçetesi: linear-gradient(155deg, #fff 4% → surface, surface 46%).
 * RN'de `expo-linear-gradient` start/end ile ~155° taklit edilir.
 */
export const surfaceGradient = {
  colors: ['rgba(255,255,255,0.045)', 'rgba(255,255,255,0.008)'] as const,
  start: { x: 0.15, y: 0 },
  end: { x: 0.85, y: 1 },
} as const

/** Sayfa atmosferi (§3.3): işaretlenemeyecek kadar zayıf mor ışık. */
export const atmosphere = {
  primary: 'rgba(124, 92, 255, 0.16)',
  secondary: 'rgba(59, 130, 246, 0.09)',
} as const

/**
 * Tipografi rolleri (design.md §4). Mobilde sistem fontuna düşüş kabul
 * edilebilir (performans önceliği) — bu yüzden aile adı değil AĞIRLIK ve
 * `fontVariant` üzerinden ayrışırlar.
 *
 * ⚠ `tabular` istatistik/metrik sayılarında ZORUNLU (dashboard §3.5) —
 * sayılar veri gibi dizilir, sıçramaz.
 */
export const fontRole = {
  /** Tüm istatistik/metrik sayıları — mono + tabular. */
  numeric: {
    fontVariant: ['tabular-nums'] as const,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  /** Eyebrow/etiket — küçük, harf aralığı açık. */
  eyebrow: {
    fontWeight: '600' as const,
    letterSpacing: 0.8,
  },
} as const
