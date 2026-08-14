/**
 * Ortak stil tablosu — bölünen ui modüllerinin tamamı buradan okur.
 *
 * ⚠ Bu dosya `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07).
 * Bileşenler `@/components/ui` barrel'ından çekilir — çağıran dosyalar
 * değişmedi. Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */



import { StyleSheet } from 'react-native'
import { colors, fontSize, radius, shadow, sizing, space } from '@/theme/tokens'

/** Basili hâl — §8: yalnız `opacity` (layout animasyonu YASAK). */
export const pressedStyle = { opacity: 0.72 } as const

export const sharedStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenInner: { flex: 1 },
  /*
   * 🔴 2026-08-10 — NEFES PAYI. Üst padding 16 → 24px.
   *
   * Web mobil kırılımı `--space-6` (24px) kullanıyor
   * (`dashboard-shell.module.css`); mobil 16px'te kalmıştı. 8 piksel küçük
   * görünür ama sayfanın ilk satırı ile ekranın kenarı arasındaki bu fark,
   * "sıkışık" ile "yerleşmiş" arasındaki farktır.
   *
   * premium-design-philosophy §3: *"Boşluk 'boş' değil, kasıtlı bir
   * araçtır."* Makro-boşluk odağı yönlendirir; ilk ekranda en çok ihtiyaç
   * duyulan yer burası.
   */
  scrollContent: { paddingHorizontal: space[5], paddingTop: space[6] },

  // Atmosfer (§3.3)
  glow: { position: 'absolute', borderRadius: 999 },
  glowTopRight: { width: 460, height: 420, top: -180, right: -160 },
  glowMidLeft: { width: 400, height: 380, top: 180, left: -180 },

  // Kart (§3.2)
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    /*
     * `hairlineWidth` — cihazın gerçek 1 fiziksel pikseli (3x ekranda 0,33dp).
     * Sabit `1` yazmak yüksek yoğunluklu ekranda kalın, çizilmiş bir çerçeve
     * üretiyordu; kart "kutuya konmuş" gibi duruyordu. Kenarlık bir SINIR
     * değil, ışığın değdiği yerin ipucu olmalı (§19.2).
     */
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space[4],
    overflow: 'hidden',
  },
  cardFlat: { backgroundColor: colors.surfaceHi },
  /*
   * Double-Bezel dış kabuk (FAZ FRONTEND-PREMIUM madde 15, spec §1.6) —
   * `bgSunken` zemin (iç çekirdeğin `surface`inden bir ton koyu, "kap"
   * hissi) + hairline kenarlık + büyük radius + küçük padding. İç
   * çekirdek (`cardBezelInner`) bunun içinde bir kademe küçük radius'la
   * oturur — concentric (iç içe geçen) eğriler.
   */
  cardBezelOuter: {
    backgroundColor: colors.bgSunken,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space[1],
  },
  /** İç çekirdek radius'u: dış `radius.xl`den bir kademe küçük (concentric). */
  cardBezelInner: {
    ...shadow.card,
    borderRadius: radius.lg,
  },
  cardTopLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.litHighlight,
  },
  /* Basma geri bildirimi (§1 "respond on pointer-down"). iOS'ta dokunulan
     öğe hem söner hem HAFİFÇE KÜÇÜLÜR — yalnız opaklık "sadece soldu"
     gibi okunur, ölçek dokunuşu fiziksel kılar.
     ⚠ `transform` RN'de `useNativeDriver` gerektirmez (statik stil), bu
     yüzden ek maliyet yok. Reduce-motion'da ölçek istenmez ama bu statik
     bir `Pressable` stili; hareket değil anlık durum — güvenli. */
  pressed: { opacity: 0.72, transform: [{ scale: 0.97 }] },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space[3],
    minHeight: 24,
  },

  // Buton (§6)
  button: {
    minHeight: sizing.buttonHeight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[5],
    flexDirection: 'row',
  },
  /*
   * 🔴 FAZ 14.4 — Efendim: aksiyon düğmeleri (Tanış/Geç/Kabul/Reddet)
   *    *"çok kaba"*. Eski hâl düz dolu bir accent dikdörtgendi: ışık yok,
   *    gölge yok, zeminle aynı düzlemde duruyordu.
   *
   * §19.2 uygulaması — ayrışma renk KOYULAŞTIRARAK değil, **ışık + gölge +
   * kenarlık** üçlüsüyle: accent zemin korunur, üstüne ince aydınlık kenar
   * ve aşağı düşen gölge eklenir. Düğme artık zeminin ÜSTÜNDE duruyor.
   *
   * 🚫 Her yöne yayılan glow eklenmedi — §19.2'nin açık yasağı.
   */
  buttonPrimary: {
    backgroundColor: colors.accent,
    borderWidth: 1,
    // Işık üstten gelir; accent'ten bir tık açık kenar onu "aydınlanmış"
    // gösterir (accentHover bu iş için zaten paletteydi).
    borderColor: colors.accentHover,
    ...shadow.card,
  },
  buttonGhost: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.error },
  buttonDisabled: { opacity: 0.5 },
  buttonLabel: { fontSize: fontSize.base, fontWeight: '700' },

  /*
   * Segment (§6: her segment ≥44pt · §19.8: "düz dikdörtgen" yasağı)
   *
   * 🔴 FAZ 14.1 — Efendim'in tarifi: *"düz bir dikdörtgen çizilmiş ve üçe
   *    bölünmüş gibi duruyor."* Eski hâl bunu birebir yapıyordu: düz `surface`
   *    kap + seçili öğede **sert dolu accent blok**.
   *
   * Yeni dil (§19.8):
   *   kap      → zeminden ayrışan hafif "glass" (bgSunken + kenarlık)
   *   seçili   → YUMUŞAK vurgu (`accentSubtle`) + ince accent kenarlık
   *   metin    → seçilide `textPrimary`, sert `accentFg` kontrastı değil
   */
  /* ── iOS segmented control (FAZ GÖRÜNMEYEN-KAHRAMANLAR, 2026-08-13) ──
     Web `social.module.css` / `public-profile-view.module.css` ile AYNI
     dil: ray içeri gömülü + tam yuvarlak uç; seçili segment rayın
     üstünde YÜZEN açık pill (accent dolu blok DEĞİL).

     🔴 Eski hâlde seçili segment `accentSubtle` zemin + accent kenarlık
     alıyordu — üç segmentli bir şeritte bu, ekranın en büyük accent
     alanı oluyor ve §3.1'in "bir viewport'ta TEK bağıran vurgu"
     bütçesini tek başına tüketiyordu. iOS'ta seçili segment renkli
     değil, yalnız bir basamak AÇIK yüzeydir. */
  segment: {
    flexDirection: 'row',
    gap: 0,
    padding: 3,
    backgroundColor: colors.elev0,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.edge1,
  },
  segmentBtn: {
    flex: 1,
    minHeight: sizing.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[2],
  },
  /*
   * 🔴 K2 (2026-08-14) — KAYAN PILL. Eskiden bu stil `segmentBtnActive`
   *    adıyla seçili DÜĞMEYE uygulanıyordu: pill A'da söner, B'de belirirdi.
   *    Artık tek bir `Animated.View` olarak rayın içinde **kayıyor**
   *    (`controls.tsx`). Seçimin nereden nereye gittiği görünür oluyor —
   *    `apple-design` §7 (spatial consistency) + §8 (hint in the direction).
   *
   * ⚠ `position: absolute` + `top/bottom: RAY_PADDING`: pill rayın iç
   *   boşluğuna oturur. Genişliği `controls.tsx` ölçer ve verir.
   */
  segmentPill: {
    position: 'absolute',
    left: 3,
    top: 3,
    bottom: 3,
    backgroundColor: colors.elev3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.edge3,
    // Yüzen pill: rayın üstünde gerçek gölge (§9 — ışık üstten, gölge alta).
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },

  // İstatistik
  statTile: { justifyContent: 'center' },
  statValueMd: { fontSize: fontSize['2xl'] },
  statValueLg: { fontSize: fontSize['3xl'] },

  ratioTrack: { width: '100%', backgroundColor: colors.surfaceHi, overflow: 'hidden' },

  // Liste (§6: min 56px)
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: sizing.listRow,
    paddingVertical: space[2],
  },
  /*
   * Liste satırı basma zemini (K2, 2026-08-14) — `RowPressable`.
   * Satırın ARKASINDA duran ışık katmanı: dokunulunca açılır.
   * ⚠ Yatayda satır padding'ini aşar (`-space[2]`) ki dokunulan alanın
   *   tamamı aydınlansın; metin kenarında kesilen bir ışık "yarım" görünür.
   */
  rowPressSurface: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: -space[2],
    right: -space[2],
    backgroundColor: colors.elev1,
    borderRadius: radius.md,
  },
  rowIndex: { fontSize: fontSize.sm, width: 24, textAlign: 'right' },
  rowBody: { flex: 1, minWidth: 0 },
  rowValue: { alignItems: 'flex-end' },
  rowValueText: { fontSize: fontSize.sm },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },

  // Ayar satırı
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: sizing.listRow,
    paddingVertical: space[3],
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pill: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },

  // Durumlar
  skeletonCard: { minHeight: 120 },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: sizing.listRow,
    paddingVertical: space[2],
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[6] },
  /*
   * Boş durum ikonu — 2026-08-10'da büyütüldü ve derinlik kazandı.
   *
   * 56 → 72px: boş ekran zaten seyrek; küçük bir ikon orada "kayıp" durur.
   * Ayrıca `bgSunken` + hairline kenarlık ile **içeri gömülü** bir yuva
   * hissi veriliyor — kart gibi yükselen değil, zeminde açılmış bir boşluk.
   * Bu, "burada bir şey YOK" mesajının görsel karşılığı (§19.2 ışık mantığı
   * tersine çevrildi: yukarıdan gelen ışık burada gölge bırakır).
   */
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.bgSunken,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
